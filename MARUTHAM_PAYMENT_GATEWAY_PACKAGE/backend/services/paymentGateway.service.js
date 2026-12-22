const crypto = require('crypto');
const env = require('../config/env');

const PAYMENT_STATUSES = [
  'NOT_INITIATED',
  'PENDING',
  'SUCCESS',
  'FAILED',
  'CANCELLED',
  'REFUNDED',
];

const isLiveGatewayConfigured = () => {
  const p = env.payment;
  return Boolean(
    p.mode === 'live' &&
      p.merchantId &&
      p.merchantKey &&
      p.gatewayUrl &&
      p.webhookSecret
  );
};

/**
 * Builds a payment order object ready for the bank gateway adapter.
 *
 * SECURITY RULE:
 * - Default mode is `pending_credentials`.
 * - Test/integration-ready mode NEVER marks real registrations as paid.
 * - Drop bank-provided credentials into backend/.env and implement the
 *   marked live bank request block below.
 */
const buildPaymentOrder = async ({ registration, idempotencyKey }) => {
  const p = env.payment;
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  const orderId = `ORD-${registration.registrationId}-${suffix}`;
  const liveReady = isLiveGatewayConfigured();

  const order = {
    orderId,
    idempotencyKey: idempotencyKey || '',
    registrationId: registration.registrationId,
    amount: registration.amount,
    serviceCharge: registration.serviceCharge || 0,
    totalPayable: registration.totalPayable,
    currency: registration.currency || env.currency,
    status: 'PENDING',
    gatewayName: p.gatewayName,
    gatewayMode: liveReady ? 'live_pending_adapter' : 'pending_credentials',
    checkoutUrl: null,
    returnUrl: p.returnUrl,
    callbackUrl: p.callbackUrl,
    webhookUrl: p.webhookUrl,
    customer: {
      name: registration.fullName,
      email: registration.email,
      mobile: registration.mobile,
      collegeName: registration.collegeName,
    },
    pendingBankRequirements: liveReady
      ? ['Connect official bank SDK/API order creation call in paymentGateway.service.js']
      : [
          'BANK_MERCHANT_ID',
          'BANK_MERCHANT_KEY / BANK_API_SECRET',
          'BANK_GATEWAY_URL & BANK_API_ENDPOINT',
          'BANK_WEBHOOK_SECRET (for HMAC-SHA256 / signature verification)',
          'BANK_VERIFY_ENDPOINT (server-to-server status verification API)',
        ],
    notes: liveReady
      ? 'Credentials detected. Plug in the official bank SDK/API call to receive checkoutUrl.'
      : 'Bank payment gateway credentials are pending. Order saved as PENDING — never marked paid automatically.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    webhookVerified: false,
    transactionId: '',
    gatewayReferenceId: '',
    verifiedAt: null,
  };

  return order;
};

/**
 * Verifies HMAC-SHA256 webhook signature against exact raw JSON wire bytes.
 * Fails closed when secret or signature is missing.
 */
const verifyWebhookSignature = (rawBody, signatureHeader) => {
  const secret = env.payment.webhookSecret;
  if (!secret || !signatureHeader || !rawBody) {
    return {
      valid: false,
      reason: 'Webhook secret or X-Gateway-Signature header is missing.',
    };
  }
  const payloadBuf = Buffer.isBuffer(rawBody)
    ? rawBody
    : Buffer.from(typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody), 'utf8');

  const expectedHex = crypto.createHmac('sha256', secret).update(payloadBuf).digest('hex');
  const providedBuf = Buffer.from(String(signatureHeader).trim(), 'utf8');
  const expectedBuf = Buffer.from(expectedHex, 'utf8');

  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return { valid: false, reason: 'Invalid HMAC-SHA256 webhook signature.' };
  }
  return { valid: true };
};

/**
 * Server-to-server payment status verification placeholder.
 * Implement with the bank gateway's official status enquiry API.
 */
const verifyWithBankServer = async ({ orderId }) => {
  if (!isLiveGatewayConfigured()) {
    return {
      verified: false,
      reason: 'Bank gateway credentials pending; server-to-server verification not active.',
      orderId,
    };
  }
  return {
    verified: false,
    reason: 'Implement bank gateway status query call in verifyWithBankServer().',
    orderId,
  };
};

module.exports = {
  PAYMENT_STATUSES,
  isLiveGatewayConfigured,
  buildPaymentOrder,
  verifyWebhookSignature,
  verifyWithBankServer,
};
