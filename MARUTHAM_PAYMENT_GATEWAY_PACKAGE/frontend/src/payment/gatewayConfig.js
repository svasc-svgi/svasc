/**
 * Public non-sensitive payment configuration for the standalone frontend.
 * CONFIDENTIAL BANK CREDENTIALS (Merchant Key, API Secret, Webhook Secret)
 * MUST NEVER be added to frontend code or frontend/.env.
 */
export const PUBLIC_GATEWAY_CONFIG = {
  apiBaseUrl: (import.meta.env.VITE_API_URL || 'http://localhost:5050/api').replace(/\/+$/, ''),
  expectedCurrency: 'INR',
  integrationStatus: 'PENDING_BANK_CREDENTIALS',
  returnRoute: '/payment/return',
  endpoints: {
    createOrder: '/payments/orders',
    status: '/payments/status',
    callback: '/payments/callback',
  },
};
