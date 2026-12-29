const {
    getIobPayConfig,
    getIobPayReadiness,
    validateEndpointUrl,
} = require('./iobpay.config');
const { getAccessToken, fetchWithTimeout, clearCachedToken } = require('./iobpay.token.service');
const { recordIobPayAudit, safeLogError } = require('./iobpay.audit.service');

/**
 * IOBPAY Server-to-Server Transaction Status Verification Service targeting:
 *   https://netbanking.iob.bank.in/iobpay/iobpayRESTService/apitxnstatusservice/gettxnstatus/
 *
 * SECURITY & ANTI-FABRICATION RULES:
 * - Never trusts browser return URLs or frontend query flags.
 * - Never marks a registration PAID/CONFIRMED unless ALL invariants verify:
 *     1. merchantId matches configured MID (`14229` or `IOBPAY_MERCHANT_ID`)
 *     2. orderId matches the stored internal orderId
 *     3. bankTransactionRef is present
 *     4. exact amount matches in paise
 *     5. currency === 'INR'
 *     6. bank signature/checksum verified flag === true
 * - On timeout, network failure, or unknown bank status: stays `PENDING` (never marks FAILED).
 */

let customStatusVerifier = null;
let customCallbackVerifier = null;

/**
 * Hook for plugging in the verified IOBPAY `gettxnstatus/` API implementation once
 * Indian Overseas Bank supplies the official API technical specification kit.
 */
const setStatusProtocolAdapter = (fn) => {
    customStatusVerifier = typeof fn === 'function' ? fn : null;
};

/**
 * Hook for plugging in the verified IOBPAY callback/return signature verification
 * logic once Indian Overseas Bank supplies the official callback specification.
 */
const setCallbackProtocolVerifier = (fn) => {
    customCallbackVerifier = typeof fn === 'function' ? fn : null;
};

const evaluateBankStatusResult = ({ rawResult, expectedOrderId, expectedAmount, expectedMerchantId }) => {
    if (!rawResult || typeof rawResult !== 'object') {
        return {
            verified: false,
            status: 'PENDING',
            code: 'IOBPAY_EMPTY_RESPONSE',
            reason: 'Empty response from bank status verification; keeping status PENDING.',
        };
    }

    const mappedStatus = String(rawResult.status || '').trim().toUpperCase();
    const bankRef = String(rawResult.bankTransactionRef || rawResult.transactionId || '').trim();
    const paymentMode = String(rawResult.paymentMode || '').trim();

    if (mappedStatus === 'FAILED') {
        return {
            verified: rawResult.signatureVerified === true,
            status: 'FAILED',
            bankTransactionRef: bankRef,
            paymentMode,
            reason: rawResult.reason || 'Bank reported transaction FAILED.',
            rawRedacted: rawResult.rawRedacted || null,
        };
    }

    if (mappedStatus === 'CANCELLED') {
        return {
            verified: rawResult.signatureVerified === true,
            status: 'CANCELLED',
            bankTransactionRef: bankRef,
            paymentMode,
            reason: rawResult.reason || 'Bank reported transaction CANCELLED.',
            rawRedacted: rawResult.rawRedacted || null,
        };
    }

    if (mappedStatus === 'REFUNDED') {
        return {
            verified: rawResult.signatureVerified === true,
            status: 'REFUNDED',
            bankTransactionRef: bankRef,
            paymentMode,
            reason: rawResult.reason || 'Bank reported transaction REFUNDED.',
            rawRedacted: rawResult.rawRedacted || null,
        };
    }

    if (mappedStatus !== 'SUCCESS') {
        // Timeout, ambiguous, initiated, or unknown code -> keep PENDING!
        return {
            verified: false,
            status: 'PENDING',
            bankTransactionRef: bankRef,
            paymentMode,
            reason: rawResult.reason || `Bank status is ${mappedStatus || 'UNKNOWN'}; keeping PENDING.`,
            rawRedacted: rawResult.rawRedacted || null,
        };
    }

    // Strict invariants for SUCCESS confirmation
    if (rawResult.signatureVerified !== true) {
        return {
            verified: false,
            status: 'PENDING',
            code: 'IOBPAY_SIGNATURE_UNVERIFIED',
            reason: 'Bank response checksum/signature could not be verified; refusing to confirm.',
        };
    }

    if (expectedMerchantId && String(rawResult.merchantId || '').trim() !== String(expectedMerchantId).trim()) {
        return {
            verified: false,
            status: 'PENDING',
            code: 'IOBPAY_MERCHANT_MISMATCH',
            reason: 'Merchant ID in bank status response does not match configured merchant.',
        };
    }

    if (expectedOrderId && String(rawResult.orderId || '').trim() !== String(expectedOrderId).trim()) {
        return {
            verified: false,
            status: 'PENDING',
            code: 'IOBPAY_ORDER_MISMATCH',
            reason: 'Order ID in bank status response does not match stored order.',
        };
    }

    const expectedPaise = Math.round(Number(expectedAmount) * 100);
    const actualPaise = Math.round(Number(rawResult.amount) * 100);
    if (!Number.isFinite(actualPaise) || actualPaise !== expectedPaise) {
        return {
            verified: false,
            status: 'PENDING',
            code: 'IOBPAY_AMOUNT_MISMATCH',
            reason: 'Amount in bank status response does not match server-computed order amount.',
        };
    }

    if (String(rawResult.currency || 'INR').trim().toUpperCase() !== 'INR') {
        return {
            verified: false,
            status: 'PENDING',
            code: 'IOBPAY_CURRENCY_MISMATCH',
            reason: 'Currency in bank status response is not INR.',
        };
    }

    if (!bankRef) {
        return {
            verified: false,
            status: 'PENDING',
            code: 'IOBPAY_MISSING_BANK_REF',
            reason: 'Bank status response missing transaction reference number.',
        };
    }

    return {
        verified: true,
        status: 'SUCCESS',
        transactionId: bankRef,
        bankTransactionRef: bankRef,
        gatewayReferenceId: String(rawResult.gatewayReferenceId || bankRef).trim(),
        paymentMode,
        reason: 'Verified via IOBPAY server-to-server status enquiry.',
        rawRedacted: rawResult.rawRedacted || null,
    };
};

const verifyIobPayTransactionStatus = async ({
    orderId,
    registrationId = '',
    expectedAmount,
    bankTransactionRef = '',
    actor = 'status_check',
}) => {
    const cfg = getIobPayConfig();
    const readiness = getIobPayReadiness(cfg);

    const statusCheck = validateEndpointUrl(cfg.txnStatusUrl, 'IOBPAY_TXN_STATUS_URL', {
        allowCustomUatHost: cfg.allowCustomUatHost,
        env: cfg.env,
    });
    if (!statusCheck.valid) {
        return {
            verified: false,
            status: 'PENDING',
            code: 'IOBPAY_INVALID_ENDPOINT',
            reason: statusCheck.reason,
        };
    }

    if (!readiness.ready || !customStatusVerifier) {
        const code = !readiness.ready ? readiness.code : 'IOBPAY_SPEC_REQUIRED';
        const reason = !readiness.ready
            ? readiness.message
            : 'IOBPAY status verification adapter is awaiting the official gettxnstatus/ API specification kit from IOB. Registration remains PENDING.';
        await recordIobPayAudit({
            registrationId,
            orderId,
            action: 'IOBPAY_STATUS_CHECK_PENDING_SPEC',
            actor,
            message: reason,
            meta: { code, env: cfg.env, merchantId: cfg.merchantId },
        });
        return {
            verified: false,
            status: 'PENDING',
            code,
            reason,
        };
    }

    try {
        let tokenObj = await getAccessToken();
        let rawResult;
        try {
            rawResult = await customStatusVerifier({
                cfg,
                token: tokenObj.accessToken,
                orderId,
                registrationId,
                expectedAmount,
                bankTransactionRef,
                fetchWithTimeout,
            });
        } catch (firstErr) {
            // Retry once with refreshed token if bank indicates expired/unauthorized token
            if (firstErr?.status === 401 || firstErr?.code === 'IOBPAY_TOKEN_EXPIRED') {
                clearCachedToken(cfg);
                tokenObj = await getAccessToken({ forceRefresh: true });
                rawResult = await customStatusVerifier({
                    cfg,
                    token: tokenObj.accessToken,
                    orderId,
                    registrationId,
                    expectedAmount,
                    bankTransactionRef,
                    fetchWithTimeout,
                });
            } else {
                throw firstErr;
            }
        }

        return evaluateBankStatusResult({
            rawResult,
            expectedOrderId: orderId,
            expectedAmount,
            expectedMerchantId: cfg.merchantId,
        });
    } catch (err) {
        safeLogError('Status check failed (keeping PENDING)', {
            registrationId,
            orderId,
            code: err?.code || 'STATUS_ERROR',
            message: err?.message,
        });
        // Network/timeout/unknown errors must NEVER falsely mark FAILED or SUCCESS
        return {
            verified: false,
            status: 'PENDING',
            code: err?.code || 'IOBPAY_STATUS_UNAVAILABLE',
            reason: `Could not reach IOBPAY status endpoint (${err?.message || 'error'}). Transaction remains PENDING.`,
        };
    }
};

const verifyIobPayCallbackSignature = ({ rawBody, headers = {}, parsedBody = {} }) => {
    const cfg = getIobPayConfig();
    const readiness = getIobPayReadiness(cfg);

    if (!readiness.ready || !customCallbackVerifier) {
        return {
            valid: false,
            code: !readiness.ready ? readiness.code : 'IOBPAY_SPEC_REQUIRED',
            reason:
                'IOBPAY callback verification rule is not yet configured (awaiting official bank API kit). Unverified callbacks are rejected.',
        };
    }

    try {
        const res = customCallbackVerifier({ cfg, rawBody, headers, parsedBody });
        if (!res || res.valid !== true) {
            return {
                valid: false,
                code: 'IOBPAY_CALLBACK_SIGNATURE_INVALID',
                reason: res?.reason || 'Invalid IOBPAY callback signature/checksum.',
            };
        }
        return res;
    } catch (err) {
        return {
            valid: false,
            code: 'IOBPAY_CALLBACK_VERIFY_ERROR',
            reason: err?.message || 'Callback signature verification failed.',
        };
    }
};

module.exports = {
    setStatusProtocolAdapter,
    setCallbackProtocolVerifier,
    evaluateBankStatusResult,
    verifyIobPayTransactionStatus,
    verifyIobPayCallbackSignature,
};
