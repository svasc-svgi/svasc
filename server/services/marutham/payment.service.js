const crypto = require('crypto');
const {
    getIobPayConfig,
    getIobPayReadiness,
    getPublicIobPaySummary,
    buildInternalOrderRef,
} = require('./iobpay');

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';

/**
 * Payment Gateway Orchestrator for Marutham – Intelligent Farming (Vibrance 27).
 *
 * Primary Provider: Indian Overseas Bank (IOBPAY) via `MARUTHAM_PAYMENT_PROVIDER=iobpay` (default).
 * Legacy / Optional Provider: Razorpay Standard Checkout when `MARUTHAM_PAYMENT_PROVIDER=razorpay`
 *   AND valid Razorpay credentials are explicitly configured.
 *
 * SECURITY RULES:
 * - Default mode fails closed (`iobpay_pending_spec_and_credentials`) when bank API spec
 *   or merchant credentials are missing.
 * - Never simulates/mocks a successful payment or returns secrets/tokens.
 * - Every successful payment MUST be verified server-side before issuing an Event ID.
 */
const getActiveProvider = () => {
    const raw = String(process.env.MARUTHAM_PAYMENT_PROVIDER || 'iobpay').trim().toLowerCase();
    if (raw === 'razorpay') return 'razorpay';
    return 'iobpay';
};

const getGatewayConfig = () => {
    const provider = getActiveProvider();
    if (provider === 'iobpay') {
        const iobCfg = getIobPayConfig();
        const readiness = getIobPayReadiness(iobCfg);
        return {
            provider: 'iobpay',
            mode: readiness.mode,
            gatewayName: readiness.ready ? 'iobpay' : readiness.mode,
            merchantId: iobCfg.merchantId,
            merchantName: iobCfg.merchantName,
            environment: iobCfg.env,
            ready: readiness.ready,
            currency: iobCfg.currency,
            callbackUrl: iobCfg.callbackUrl,
            returnUrl: iobCfg.returnUrl,
            keyId: '',
            keySecret: '',
            webhookSecret: '',
        };
    }

    const keyId = (
        process.env.RAZORPAY_KEY_ID ||
        process.env.MARUTHAM_GATEWAY_KEY_ID ||
        ''
    ).trim();
    const keySecret = (
        process.env.RAZORPAY_KEY_SECRET ||
        process.env.MARUTHAM_GATEWAY_KEY_SECRET ||
        ''
    ).trim();
    const webhookSecret = (
        process.env.RAZORPAY_WEBHOOK_SECRET ||
        process.env.MARUTHAM_GATEWAY_WEBHOOK_SECRET ||
        ''
    ).trim();
    const rawMode = (process.env.MARUTHAM_PAYMENT_MODE || '').trim().toLowerCase();
    const inferredMode =
        rawMode && rawMode !== 'pending_credentials'
            ? rawMode
            : keyId && keySecret
                ? keyId.startsWith('rzp_test_')
                    ? 'razorpay_test'
                    : 'razorpay_live'
                : 'pending_credentials';

    return {
        provider: 'razorpay',
        mode: inferredMode,
        gatewayName:
            keyId && keySecret
                ? 'razorpay'
                : (process.env.MARUTHAM_GATEWAY_NAME || 'pending_razorpay_credentials').trim(),
        keyId,
        keySecret,
        webhookSecret,
        callbackUrl: (process.env.MARUTHAM_CALLBACK_URL || '').trim(),
        currency: 'INR',
        ready: Boolean(keyId && keySecret && inferredMode !== 'pending_credentials' && inferredMode !== 'disabled'),
    };
};

const isGatewayConfigured = () => {
    const cfg = getGatewayConfig();
    if (cfg.provider === 'iobpay') return Boolean(cfg.ready);
    if (!cfg.keyId || !cfg.keySecret) return false;
    return cfg.mode !== 'pending_credentials' && cfg.mode !== 'disabled';
};

const getPublicModeLabel = () => {
    const cfg = getGatewayConfig();
    if (cfg.provider === 'iobpay') return cfg.mode;
    if (!isGatewayConfigured()) return 'pending_credentials';
    return cfg.keyId.startsWith('rzp_test_') ? 'razorpay_test' : 'razorpay_live';
};

const getAuthHeader = (cfg) =>
    `Basic ${Buffer.from(`${cfg.keyId}:${cfg.keySecret}`, 'utf8').toString('base64')}`;

const createPaymentOrder = async ({ registrationId, amount, idempotencyKey }) => {
    const cfg = getGatewayConfig();
    const numericAmount = Number(amount);
    const amountPaise = Math.round(numericAmount * 100);

    if (cfg.provider === 'iobpay') {
        const iobCfg = getIobPayConfig();
        const readiness = getIobPayReadiness(iobCfg);
        const orderId = buildInternalOrderRef(registrationId);
        return {
            provider: 'iobpay',
            orderId,
            idempotencyKey: idempotencyKey || undefined,
            amount: numericAmount,
            amountPaise,
            currency: iobCfg.currency,
            status: 'PENDING',
            gateway: readiness.ready ? 'iobpay' : readiness.mode,
            gatewayMode: readiness.mode,
            merchantId: iobCfg.merchantId,
            merchantName: iobCfg.merchantName,
            environment: iobCfg.env,
            returnUrl: iobCfg.returnUrl || '',
            keyId: null,
            checkoutEnabled: false,
            checkoutUrl: null,
            readinessCode: readiness.code,
            notes: readiness.ready
                ? `IOBPAY order prepared for MID ${iobCfg.merchantId} (${iobCfg.merchantName}). Call /api/marutham/payments/iobpay/initiate to start bank handoff.`
                : readiness.message,
        };
    }

    if (!isGatewayConfigured()) {
        const orderSuffix = crypto.randomBytes(4).toString('hex').toUpperCase();
        const orderId = `ORD-${registrationId}-${orderSuffix}`;
        return {
            orderId,
            idempotencyKey: idempotencyKey || undefined,
            amount: numericAmount,
            amountPaise,
            currency: cfg.currency,
            status: 'PENDING',
            gateway: 'razorpay_pending_credentials',
            gatewayMode: 'pending_credentials',
            keyId: null,
            checkoutEnabled: false,
            checkoutUrl: null,
            notes:
                'Payment gateway credentials are not yet configured on the server. Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET in server environment variables to activate checkout.',
        };
    }

    const res = await fetch(`${RAZORPAY_API_BASE}/orders`, {
        method: 'POST',
        headers: {
            Authorization: getAuthHeader(cfg),
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            amount: amountPaise,
            currency: cfg.currency,
            receipt: String(registrationId).slice(0, 40),
            notes: {
                registrationId,
                event: 'MARUTHAM - Intelligent Farming',
                ...(idempotencyKey ? { idempotencyKey: String(idempotencyKey).slice(0, 64) } : {}),
            },
        }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.id) {
        const reason =
            data?.error?.description ||
            data?.error?.reason ||
            `Razorpay order creation failed (HTTP ${res.status}).`;
        const err = new Error(reason);
        err.status = 502;
        throw err;
    }

    const gatewayMode = getPublicModeLabel();
    return {
        orderId: data.id,
        idempotencyKey: idempotencyKey || undefined,
        amount: numericAmount,
        amountPaise: data.amount,
        currency: data.currency || cfg.currency,
        status: 'PENDING',
        gateway: 'razorpay',
        gatewayMode,
        keyId: cfg.keyId, // Public Key ID only — NEVER keySecret!
        checkoutEnabled: true,
        checkoutUrl: null,
        notes: `Razorpay order created in ${gatewayMode} mode.`,
    };
};

/**
 * Verifies Razorpay Standard Checkout HMAC-SHA256 signature:
 * expected = HMAC-SHA256(keySecret, `${orderId}|${paymentId}`)
 */
const verifyRazorpayPaymentSignature = ({ orderId, paymentId, signature }) => {
    const cfg = getGatewayConfig();
    if (!cfg.keySecret || !orderId || !paymentId || !signature) {
        return { valid: false, reason: 'Missing payment verification parameters or gateway secret.' };
    }
    const payload = `${String(orderId).trim()}|${String(paymentId).trim()}`;
    const expected = crypto
        .createHmac('sha256', cfg.keySecret)
        .update(payload)
        .digest('hex');

    const a = Buffer.from(String(signature).trim(), 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return { valid: false, reason: 'Invalid payment signature.' };
    }
    return { valid: true };
};

/**
 * Verifies HMAC-SHA256 webhook signature against exact raw request body bytes.
 * Always fails closed when secret or signature is missing.
 */
const verifyWebhookSignature = (rawBody, signatureHeader) => {
    const cfg = getGatewayConfig();
    if (!cfg.webhookSecret || !signatureHeader || !rawBody) {
        return { valid: false, reason: 'Webhook secret or signature missing.' };
    }
    const payload = typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody);
    const expected = crypto
        .createHmac('sha256', cfg.webhookSecret)
        .update(payload)
        .digest('hex');

    const a = Buffer.from(String(signatureHeader).trim(), 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return { valid: false, reason: 'Invalid webhook signature.' };
    }
    return { valid: true };
};

/**
 * Server-to-server Razorpay payment lookup to verify order_id, amount (paise),
 * currency, and captured/authorized status independently of frontend callbacks.
 */
const verifyServerToServerPayment = async ({ orderId, paymentId, expectedAmount }) => {
    const cfg = getGatewayConfig();
    if (!isGatewayConfigured()) {
        return {
            verified: false,
            reason: 'Gateway credentials pending — server-to-server verification unavailable.',
            orderId,
        };
    }
    if (!paymentId) {
        return { verified: false, reason: 'paymentId is required for server verification.', orderId };
    }

    const res = await fetch(`${RAZORPAY_API_BASE}/payments/${encodeURIComponent(paymentId)}`, {
        method: 'GET',
        headers: {
            Authorization: getAuthHeader(cfg),
        },
    });
    const entity = await res.json().catch(() => ({}));
    if (!res.ok || !entity?.id) {
        return {
            verified: false,
            reason: entity?.error?.description || `Unable to verify payment with Razorpay (HTTP ${res.status}).`,
            orderId,
        };
    }

    if (entity.order_id && orderId && entity.order_id !== orderId) {
        return {
            verified: false,
            reason: 'Payment does not belong to the specified order.',
            orderId,
        };
    }
    const expectedPaise = Math.round(Number(expectedAmount) * 100);
    if (Number(entity.amount) !== expectedPaise || (entity.currency || 'INR') !== 'INR') {
        return {
            verified: false,
            reason: 'Verified payment amount or currency does not match order amount.',
            orderId,
        };
    }

    if (entity.status === 'failed') {
        return {
            verified: false,
            status: 'FAILED',
            reason: entity.error_description || 'Payment failed at gateway.',
            orderId,
            entity,
        };
    }

    if (!['captured', 'authorized'].includes(entity.status)) {
        return {
            verified: false,
            status: 'PENDING',
            reason: `Payment is currently in "${entity.status}" state.`,
            orderId,
            entity,
        };
    }

    return {
        verified: true,
        status: 'SUCCESS',
        transactionId: entity.id,
        gatewayReferenceId: entity.acquirer_data?.bank_transaction_id || entity.acquirer_data?.rrn || entity.order_id || '',
        method: entity.method || '',
        entity,
    };
};

module.exports = {
    getActiveProvider,
    getGatewayConfig,
    getPublicIobPaySummary,
    isGatewayConfigured,
    getPublicModeLabel,
    createPaymentOrder,
    verifyRazorpayPaymentSignature,
    verifyWebhookSignature,
    verifyServerToServerPayment,
};
