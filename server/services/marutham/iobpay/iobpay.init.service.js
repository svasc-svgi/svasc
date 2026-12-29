const crypto = require('crypto');
const {
    getIobPayConfig,
    getIobPayReadiness,
    validateEndpointUrl,
} = require('./iobpay.config');
const { getAccessToken, fetchWithTimeout } = require('./iobpay.token.service');
const { recordIobPayAudit, safeLogError } = require('./iobpay.audit.service');

/**
 * IOBPAY Transaction Initiation Service targeting:
 *   https://netbanking.iob.bank.in/iobpay/apitxninit.do
 *
 * SECURITY & ANTI-FABRICATION RULES:
 * - Always uses the server-computed INR amount (never browser-supplied amounts).
 * - Never fabricates `apitxninit.do` request fields, checksums, or encrypted payloads.
 * - Fails closed with HTTP 503 until the official IOB API specification kit and
 *   server-side credentials are installed and verified.
 */

let customInitBuilder = null;

/**
 * Hook to register the verified IOBPAY transaction initiation builder once
 * Indian Overseas Bank supplies the official API technical specification kit.
 */
const setInitProtocolAdapter = (fn) => {
    customInitBuilder = typeof fn === 'function' ? fn : null;
};

const buildInternalOrderRef = (registrationId) => {
    const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
    return `IOB-${String(registrationId).trim().toUpperCase()}-${suffix}`;
};

const initiateIobPayTransaction = async ({
    registration,
    orderId,
    idempotencyKey,
    actor = 'student_checkout',
}) => {
    const cfg = getIobPayConfig();
    const readiness = getIobPayReadiness(cfg);

    const initCheck = validateEndpointUrl(cfg.txnInitUrl, 'IOBPAY_TXN_INIT_URL', {
        allowCustomUatHost: cfg.allowCustomUatHost,
        env: cfg.env,
    });
    if (!initCheck.valid) {
        await recordIobPayAudit({
            registrationId: registration?.registrationId || '',
            orderId: orderId || '',
            action: 'IOBPAY_INIT_BLOCKED_INVALID_ENDPOINT',
            actor,
            message: initCheck.reason,
        });
        const err = new Error(initCheck.reason);
        err.code = 'IOBPAY_INVALID_ENDPOINT';
        err.status = 503;
        err.readiness = readiness;
        throw err;
    }

    const numericAmount = Number(registration?.amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        const err = new Error('Authoritative registration amount must be a positive INR value.');
        err.code = 'INVALID_SERVER_AMOUNT';
        err.status = 400;
        throw err;
    }

    if (!readiness.ready || !customInitBuilder) {
        const code = !readiness.ready ? readiness.code : 'IOBPAY_SPEC_REQUIRED';
        const message = !readiness.ready
            ? readiness.message
            : 'IOBPAY transaction initiation adapter is awaiting the official IOB apitxninit.do specification kit (request schema, encryption/checksum, and redirect format).';
        await recordIobPayAudit({
            registrationId: registration?.registrationId || '',
            orderId: orderId || '',
            action: 'IOBPAY_INIT_PENDING_SPEC',
            previousStatus: registration?.paymentStatus || 'PENDING',
            newStatus: registration?.paymentStatus || 'PENDING',
            actor,
            message,
            meta: {
                code,
                env: cfg.env,
                merchantId: cfg.merchantId,
                merchantName: cfg.merchantName,
                amount: numericAmount,
            },
        });
        const err = new Error(message);
        err.code = code;
        err.status = 503;
        err.readiness = readiness;
        throw err;
    }

    try {
        const tokenObj = await getAccessToken();
        const result = await customInitBuilder({
            cfg,
            token: tokenObj.accessToken,
            registration: {
                registrationId: registration.registrationId,
                contactName: registration.contactName,
                email: registration.email,
                mobile: registration.mobile,
                collegeName: registration.collegeName,
                amount: numericAmount,
                currency: cfg.currency,
            },
            orderId,
            idempotencyKey,
            returnUrl: cfg.returnUrl,
            callbackUrl: cfg.callbackUrl,
            fetchWithTimeout,
        });

        await recordIobPayAudit({
            registrationId: registration.registrationId,
            orderId,
            action: 'IOBPAY_INIT_DISPATCHED',
            previousStatus: 'PENDING',
            newStatus: 'PENDING',
            actor,
            message: `Prepared IOBPAY initiation handoff for MID ${cfg.merchantId} (${cfg.env}).`,
            meta: {
                merchantId: cfg.merchantId,
                merchantName: cfg.merchantName,
                amount: numericAmount,
                env: cfg.env,
                redirectType: result?.redirectType || 'unknown',
            },
        });

        return result;
    } catch (err) {
        safeLogError('Transaction initiation failed', {
            registrationId: registration?.registrationId,
            orderId,
            code: err?.code || 'INIT_ERROR',
            message: err?.message,
        });
        throw err;
    }
};

module.exports = {
    setInitProtocolAdapter,
    buildInternalOrderRef,
    initiateIobPayTransaction,
};
