const crypto = require('crypto');

/**
 * Pluggable Payment Gateway Adapter for Marutham – Vibrance 27.
 *
 * SECURITY RULE:
 * - Default mode is `pending_credentials`.
 * - Never simulates a successful payment or marks any registration `SUCCESS`/`CONFIRMED`
 *   without a cryptographically verified server-side gateway verification.
 * - Add bank-provided credentials to server `.env` to activate live checkout.
 */
const getGatewayConfig = () => ({
    mode: (process.env.MARUTHAM_PAYMENT_MODE || 'pending_credentials').trim(),
    gatewayName: (process.env.MARUTHAM_GATEWAY_NAME || 'pending_bank_credentials').trim(),
    keyId: (process.env.MARUTHAM_GATEWAY_KEY_ID || '').trim(),
    keySecret: (process.env.MARUTHAM_GATEWAY_KEY_SECRET || '').trim(),
    webhookSecret: (process.env.MARUTHAM_GATEWAY_WEBHOOK_SECRET || '').trim(),
    callbackUrl: (process.env.MARUTHAM_CALLBACK_URL || '').trim(),
    currency: 'INR',
});

const isGatewayConfigured = () => {
    const cfg = getGatewayConfig();
    return Boolean(cfg.mode === 'live' && cfg.keyId && cfg.keySecret && cfg.webhookSecret);
};

const createPaymentOrder = async ({ registrationId, amount, idempotencyKey }) => {
    const cfg = getGatewayConfig();
    const orderSuffix = crypto.randomBytes(4).toString('hex').toUpperCase();
    const orderId = `ORD-${registrationId}-${orderSuffix}`;

    if (!isGatewayConfigured()) {
        return {
            orderId,
            idempotencyKey: idempotencyKey || undefined,
            amount,
            currency: cfg.currency,
            status: 'PENDING',
            gateway: cfg.gatewayName,
            gatewayMode: 'pending_credentials',
            checkoutUrl: null,
            notes:
                'Payment gateway activation is pending bank merchant credentials. Registration is saved as PENDING PAYMENT and will only be confirmed after verified payment.',
        };
    }

    // LIVE BANK GATEWAY INTEGRATION POINT:
    // Plug in the official bank SDK/API order creation call here using
    // cfg.keyId, cfg.keySecret, amount (INR/paise), orderId, and cfg.callbackUrl.
    return {
        orderId,
        idempotencyKey: idempotencyKey || undefined,
        amount,
        currency: cfg.currency,
        status: 'PENDING',
        gateway: cfg.gatewayName,
        gatewayMode: 'live_pending_adapter',
        checkoutUrl: null,
        notes: 'Bank gateway credentials detected; connect official provider SDK order call here.',
    };
};

/**
 * Verifies HMAC-SHA256 webhook signature from the payment gateway.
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
 * Server-to-server payment status verification hook.
 * Implement with the bank gateway's order status query API once credentials arrive.
 */
const verifyServerToServerPayment = async ({ orderId }) => {
    if (!isGatewayConfigured()) {
        return {
            verified: false,
            reason: 'Gateway credentials pending — server-to-server verification unavailable.',
            orderId,
        };
    }
    return {
        verified: false,
        reason: 'Connect bank gateway status API here.',
        orderId,
    };
};

module.exports = {
    getGatewayConfig,
    isGatewayConfigured,
    createPaymentOrder,
    verifyWebhookSignature,
    verifyServerToServerPayment,
};
