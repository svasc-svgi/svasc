import { PUBLIC_GATEWAY_CONFIG } from '../payment/gatewayConfig';

const parseJson = async (res) => {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
};

export const apiGet = async (path, headers = {}) => {
  const res = await fetch(`${PUBLIC_GATEWAY_CONFIG.apiBaseUrl}${path}`, {
    method: 'GET',
    headers: { Accept: 'application/json', ...headers },
  });
  return parseJson(res);
};

export const apiPost = async (path, body = {}, headers = {}) => {
  const res = await fetch(`${PUBLIC_GATEWAY_CONFIG.apiBaseUrl}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...headers,
    },
    body: JSON.stringify(body),
  });
  return parseJson(res);
};
