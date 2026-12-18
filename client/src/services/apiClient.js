import axios from 'axios';

const getBaseApiUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    const raw = import.meta.env.VITE_API_URL.trim().replace(/\/+$/, '');
    return raw.endsWith('/api') ? raw : `${raw}/api`;
  }
  const base = (import.meta.env.VITE_BASE_URL || 'http://localhost:5000').trim().replace(/\/+$/, '');
  return `${base}/api`;
};

const apiClient = axios.create({
  baseURL: getBaseApiUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000,
});

// Shared in-flight GET coalescing and short-TTL memory cache
const GET_CACHE_TTL_MS = 30 * 1000;
const MAX_CACHE_ENTRIES = 100;
const inFlightGets = new Map();
const getResponseCache = new Map();

const shouldBypassCache = (url = '', config = {}) => {
  if (!url) return true;
  if (
    url.includes('/visitors') ||
    url.includes('/chat') ||
    url.includes('/admin') ||
    url.includes('/auth') ||
    /[?&]t=/.test(url) ||
    Boolean(config?.params?.t)
  ) {
    return true;
  }
  return false;
};

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => {
    const method = (response.config?.method || 'get').toLowerCase();
    if (method !== 'get') {
      getResponseCache.clear();
      try {
        // Clear stale public localStorage caches so admin updates appear immediately
        const keysToClear = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith('svasc_cached_')) keysToClear.push(k);
        }
        keysToClear.forEach((k) => localStorage.removeItem(k));
      } catch (e) {
        // Ignore storage errors
      }
    }
    return response.data;
  },
  (error) => {
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }

    if (error.response && error.response.status === 401) {
      const requestUrl = error.config?.url || '';
      if (!requestUrl.includes('/admin/auth/login')) {
        localStorage.removeItem('token');
        if (!window.location.pathname.startsWith('/admin')) {
          window.location.href = '/';
        }
      }
    }
    const errorMsg =
      error.response?.data?.message || error.message || 'Something went wrong';
    const err = new Error(errorMsg);
    err.status = error.response?.status;
    return Promise.reject(err);
  }
);

const rawGet = apiClient.get.bind(apiClient);
apiClient.get = (url, config = {}) => {
  const bypass = shouldBypassCache(url, config);
  const key = `${url}::${JSON.stringify(config?.params || {})}`;

  if (!bypass) {
    const cached = getResponseCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return Promise.resolve(cached.data);
    }
    if (cached) {
      getResponseCache.delete(key);
    }
  }

  if (inFlightGets.has(key)) {
    return inFlightGets.get(key);
  }

  const requestPromise = rawGet(url, config)
    .then((data) => {
      if (!bypass) {
        if (getResponseCache.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = getResponseCache.keys().next().value;
          if (oldestKey !== undefined) getResponseCache.delete(oldestKey);
        }
        getResponseCache.set(key, {
          data,
          expiresAt: Date.now() + GET_CACHE_TTL_MS,
        });
      }
      return data;
    })
    .finally(() => {
      inFlightGets.delete(key);
    });

  inFlightGets.set(key, requestPromise);
  return requestPromise;
};

/**
 * Non-blocking warm-up ping to wake Render backend from sleep on user entry
 */
export const warmUpBackend = () => {
  try {
    const base = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BASE_URL || 'http://localhost:5000').trim().replace(/\/+$/, '');
    const healthUrl = base.endsWith('/api') ? `${base}/health` : `${base}/api/health`;
    fetch(healthUrl, { mode: 'cors' }).catch(() => {});
  } catch (e) {
    // Ignore warm-up failure
  }
};

export default apiClient;
