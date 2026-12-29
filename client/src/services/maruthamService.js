import apiClient from './apiClient';

const getBaseApiUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    const raw = import.meta.env.VITE_API_URL.trim().replace(/\/+$/, '');
    return raw.endsWith('/api') ? raw : `${raw}/api`;
  }
  const base = (import.meta.env.VITE_BASE_URL || 'http://localhost:5000').trim().replace(/\/+$/, '');
  return `${base}/api`;
};

// Public endpoints
export const getMaruthamEvents = () => apiClient.get('/marutham/events');
export const getMaruthamCelebrity = () => apiClient.get(`/marutham/celebrity?t=${Date.now()}`);

export const submitMaruthamRegistration = (payload, idempotencyKey) =>
  apiClient.post('/marutham/registrations', payload, {
    headers: idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {},
  });

export const createMaruthamPaymentOrder = (registrationId, idempotencyKey) =>
  apiClient.post(
    '/marutham/payments/orders',
    { registrationId, idempotencyKey },
    { headers: idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {} }
  );

export const verifyMaruthamPayment = (payload) =>
  apiClient.post('/marutham/payments/verify', payload);

export const recordMaruthamPaymentFailure = (payload) =>
  apiClient.post('/marutham/payments/failure', payload);

export const getMaruthamPaymentStatus = (ref) =>
  apiClient.get(`/marutham/payments/status/${encodeURIComponent(ref)}?t=${Date.now()}`);

// Indian Overseas Bank (IOBPAY) endpoints
export const initiateIobPayPayment = (registrationId, idempotencyKey) =>
  apiClient.post(
    '/marutham/payments/iobpay/initiate',
    { registrationId, idempotencyKey },
    { headers: idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {} }
  );

export const verifyIobPayPayment = ({ orderId = '', registrationId = '' } = {}) =>
  apiClient.post('/marutham/payments/iobpay/verify', { orderId, registrationId });

export const getMaruthamReceipt = (id, contact = '') =>
  apiClient.get(`/marutham/receipt/${encodeURIComponent(id)}`, {
    params: { t: Date.now(), ...(contact ? { contact } : {}) },
  });

export const lookupMaruthamRegistration = (referenceId, contact) =>
  apiClient.post('/marutham/lookup', { referenceId, contact });

// Protected Admin endpoints (reuses existing Bearer token via apiClient interceptor)
export const getMaruthamAdminStats = () =>
  apiClient.get(`/marutham/admin/stats?t=${Date.now()}`);

export const getMaruthamAdminPaymentConfig = () =>
  apiClient.get(`/marutham/admin/payments/config?t=${Date.now()}`);

export const recheckMaruthamAdminPayment = (orderId) =>
  apiClient.post(`/marutham/admin/payments/${encodeURIComponent(orderId)}/recheck`);

export const getMaruthamAdminRegistrations = (params = {}) =>
  apiClient.get('/marutham/admin/registrations', { params: { ...params, t: Date.now() } });

export const getMaruthamAdminRegistrationDetail = (id) =>
  apiClient.get(`/marutham/admin/registrations/${encodeURIComponent(id)}?t=${Date.now()}`);

export const getMaruthamAdminCelebrity = () =>
  apiClient.get(`/marutham/admin/celebrity?t=${Date.now()}`);

export const updateMaruthamAdminCelebrity = (payload) =>
  apiClient.put('/marutham/admin/celebrity', payload);

export const downloadMaruthamExport = async ({
  format = 'csv',
  eventId = 'all',
  foodPreference = 'all',
  paymentStatus = 'all',
  registrationStatus = 'all',
} = {}) => {
  const token = localStorage.getItem('token') || '';
  const qs = new URLSearchParams({
    format,
    eventId,
    foodPreference,
    paymentStatus,
    registrationStatus,
  }).toString();
  const url = `${getBaseApiUrl()}/marutham/admin/export?${qs}`;
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    let msg = 'Export failed.';
    try {
      const json = await res.json();
      if (json?.message) msg = json.message;
    } catch {}
    throw new Error(msg);
  }
  const blob = await res.blob();
  const ext = format === 'csv' ? 'csv' : 'xls';
  const filename =
    eventId && eventId !== 'all'
      ? `marutham-${eventId}.${ext}`
      : `marutham-all-registrations.${ext}`;
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
};
