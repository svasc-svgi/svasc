const { getIobPayConfig, getIobPayReadiness, validateEndpointUrl } = require('./iobpay.config');
const { safeLogError } = require('./iobpay.audit.service');

/**
 * Server-side IOBPAY token manager targeting:
 *   https://netbanking.iob.bank.in/iobpay/iobpayRESTService/apitokenservice/generatenewtoken/
 *
 * SECURITY & ANTI-FABRICATION RULES:
 * - Tokens are cached ONLY in server memory (never in DB, frontend, or logs).
 * - Single-flight lock prevents duplicate concurrent token requests.
 * - Does NOT invent a request body, HTTP method, auth header format, or response
 *   field name because IOB has not yet supplied the official API specification kit.
 * - TLS certificate validation is strictly enforced (Node default HTTPS behavior).
 */

const TOKEN_SAFETY_BUFFER_MS = 60 * 1000;
const tokenCache = new Map();
const inflightTokenRequests = new Map();

let customTokenFetcher = null;

/**
 * Hook for plugging in the verified IOBPAY token exchange implementation once
 * Indian Overseas Bank supplies the official API technical specification kit.
 * Pass `null` to reset.
 */
const setTokenProtocolFetcher = (fn) => {
    customTokenFetcher = typeof fn === 'function' ? fn : null;
};

const getCacheKey = (cfg) => `${cfg.env}:${cfg.merchantId}`;

const clearCachedToken = (cfgOverride = null) => {
    if (cfgOverride) {
        tokenCache.delete(getCacheKey(cfgOverride));
        return;
    }
    tokenCache.clear();
};

const createIobPayError = (message, code, status = 503, readiness = null) => {
    const err = new Error(message);
    err.code = code;
    err.status = status;
    if (readiness) err.readiness = readiness;
    return err;
};

/**
 * Performs a timeout-bounded HTTPS fetch helper keeping TLS verification ON.
 */
const fetchWithTimeout = async (url, options = {}, timeoutMs = 15000) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, { ...options, signal: controller.signal });
    } catch (err) {
        if (err && err.name === 'AbortError') {
            throw createIobPayError(
                `IOBPAY request timed out after ${timeoutMs}ms.`,
                'IOBPAY_TIMEOUT',
                504
            );
        }
        throw err;
    } finally {
        clearTimeout(timer);
    }
};

/**
 * Returns a valid server-side access token for IOBPAY API calls.
 * Fails closed until the official bank API specification & credentials exist.
 */
const getAccessToken = async ({ forceRefresh = false } = {}) => {
    const cfg = getIobPayConfig();
    const readiness = getIobPayReadiness(cfg);

    const tokenCheck = validateEndpointUrl(cfg.tokenUrl, 'IOBPAY_TOKEN_URL', {
        allowCustomUatHost: cfg.allowCustomUatHost,
        env: cfg.env,
    });
    if (!tokenCheck.valid) {
        throw createIobPayError(tokenCheck.reason, 'IOBPAY_INVALID_ENDPOINT', 503, readiness);
    }

    if (!readiness.ready) {
        throw createIobPayError(readiness.message, readiness.code, 503, readiness);
    }

    const key = getCacheKey(cfg);
    if (!forceRefresh) {
        const cached = tokenCache.get(key);
        if (cached && cached.accessToken && Date.now() < cached.expiresAtMs - TOKEN_SAFETY_BUFFER_MS) {
            return {
                accessToken: cached.accessToken,
                expiresAtMs: cached.expiresAtMs,
                fromCache: true,
            };
        }
    }

    if (inflightTokenRequests.has(key)) {
        return inflightTokenRequests.get(key);
    }

    const task = (async () => {
        if (!customTokenFetcher) {
            throw createIobPayError(
                'IOBPAY token protocol adapter is not installed yet. Integrate the official IOBPAY generatenewtoken/ request & response specification from IOB before calling the live bank endpoint.',
                'IOBPAY_SPEC_REQUIRED',
                503,
                readiness
            );
        }

        const result = await customTokenFetcher({ cfg, fetchWithTimeout });
        if (!result || !result.accessToken) {
            throw createIobPayError(
                'IOBPAY token endpoint did not return a valid access token.',
                'IOBPAY_TOKEN_INVALID_RESPONSE',
                502
            );
        }

        const ttlMs =
            Number.isFinite(result.expiresInMs) && result.expiresInMs > 0
                ? result.expiresInMs
                : 10 * 60 * 1000;
        const expiresAtMs = result.expiresAtMs || Date.now() + ttlMs;
        tokenCache.set(key, {
            accessToken: String(result.accessToken),
            expiresAtMs,
        });

        return {
            accessToken: String(result.accessToken),
            expiresAtMs,
            fromCache: false,
        };
    })()
        .catch((err) => {
            safeLogError('Token acquisition failed', {
                code: err?.code || 'TOKEN_ERROR',
                env: cfg.env,
                merchantId: cfg.merchantId,
                message: err?.message,
            });
            throw err;
        })
        .finally(() => {
            inflightTokenRequests.delete(key);
        });

    inflightTokenRequests.set(key, task);
    return task;
};

module.exports = {
    setTokenProtocolFetcher,
    clearCachedToken,
    fetchWithTimeout,
    getAccessToken,
};
