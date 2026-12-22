import { apiGet, apiPost } from '../services/apiClient';
import { PUBLIC_GATEWAY_CONFIG } from './gatewayConfig';

/**
 * Payment Service (Frontend Integration Layer)
 *
 * SECURITY RULE:
 * - Never sends authoritative amount from the browser.
 * - Never trusts redirect params or button clicks as payment success.
 * - All final status transitions come from backend verification/webhooks.
 */
export const createBankPaymentOrder = async ({ registrationId, idempotencyKey }) => {
  return apiPost(
    PUBLIC_GATEWAY_CONFIG.endpoints.createOrder,
    { registrationId, idempotencyKey },
    idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {}
  );
};

export const fetchPaymentStatus = async (ref) => {
  return apiGet(`${PUBLIC_GATEWAY_CONFIG.endpoints.status}/${encodeURIComponent(ref)}?t=${Date.now()}`);
};

export const handleBankRedirectReturn = async (orderId) => {
  return apiPost(PUBLIC_GATEWAY_CONFIG.endpoints.callback, { orderId });
};

/**
 * Opens bank-hosted checkout once live bank integration returns `order.checkoutUrl`.
 * Returns `{ launched: false }` while credentials are pending.
 */
export const launchBankCheckout = (order) => {
  if (order && typeof order.checkoutUrl === 'string' && /^https:\/\//.test(order.checkoutUrl)) {
    window.location.assign(order.checkoutUrl);
    return { launched: true };
  }
  return {
    launched: false,
    reason:
      'Bank gateway credentials are pending. Order payload is ready below for the bank technical team.',
  };
};
