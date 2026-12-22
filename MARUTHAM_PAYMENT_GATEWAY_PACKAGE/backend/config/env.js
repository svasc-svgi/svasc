const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const parseCsvList = (raw, fallback) => {
  const val = String(raw || '').trim();
  if (!val) return fallback;
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
};

const env = {
  port: Number(process.env.PORT || 5050),
  nodeEnv: (process.env.NODE_ENV || 'development').trim(),
  allowedOrigins: parseCsvList(process.env.ALLOWED_ORIGINS, [
    'http://localhost:5175',
    'http://127.0.0.1:5175',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]),
  eventIdPrefix: (process.env.EVENT_ID_PREFIX || 'MAR-2026').trim().toUpperCase(),
  registrationIdPrefix: (process.env.REGISTRATION_ID_PREFIX || 'MV27').trim().toUpperCase(),
  feePerParticipant: Math.max(0, Number(process.env.FEE_PER_PARTICIPANT || 250)),
  bankServiceCharge: Math.max(0, Number(process.env.BANK_SERVICE_CHARGE || 0)),
  currency: (process.env.CURRENCY || 'INR').trim().toUpperCase(),
  // Strict hard ceiling: never exceeds 3 even if env is misconfigured higher
  maxEventsPerStudent: Math.min(3, Math.max(1, Number(process.env.MAX_EVENTS_PER_STUDENT || 3))),
  adminApiKey: (process.env.ADMIN_API_KEY || '').trim(),

  // Bank payment gateway configuration (confidential — server-only)
  payment: {
    mode: (process.env.PAYMENT_MODE || 'pending_credentials').trim(),
    gatewayName: (process.env.BANK_GATEWAY_NAME || 'pending_bank_confirmation').trim(),
    merchantId: (process.env.BANK_MERCHANT_ID || '').trim(),
    merchantKey: (process.env.BANK_MERCHANT_KEY || '').trim(),
    apiSecret: (process.env.BANK_API_SECRET || '').trim(),
    gatewayUrl: (process.env.BANK_GATEWAY_URL || '').trim(),
    apiEndpoint: (process.env.BANK_API_ENDPOINT || '').trim(),
    webhookSecret: (process.env.BANK_WEBHOOK_SECRET || '').trim(),
    verifyEndpoint: (process.env.BANK_VERIFY_ENDPOINT || '').trim(),
    returnUrl: (process.env.PAYMENT_RETURN_URL || 'http://localhost:5175/payment/return').trim(),
    callbackUrl: (process.env.PAYMENT_CALLBACK_URL || 'http://localhost:5050/api/payments/callback').trim(),
    webhookUrl: (process.env.PAYMENT_WEBHOOK_URL || 'http://localhost:5050/api/payments/webhook').trim(),
  },
};

module.exports = env;
