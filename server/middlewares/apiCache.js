/**
 * Lightweight in-memory GET response cache for public read endpoints.
 * Automatically bypassed for authenticated admin requests, dynamic stats,
 * chatbot endpoints, and admission endpoints, and cleared on mutations.
 */
const DEFAULT_TTL_MS = 60 * 1000;
const MAX_CACHE_ENTRIES = 250;
const responseCache = new Map();

const BYPASS_PREFIXES = [
    '/api/visitors',
    '/api/chat',
    '/api/admin',
    '/api/auth',
    '/api/admissions',
    '/api/upload',
    '/api/about/teacher-awards',
    '/api/marutham',
];

const shouldBypass = (req) => {
    if ((req.method || '').toUpperCase() !== 'GET') return true;
    if (req.headers.authorization) return true;
    const url = req.originalUrl || req.url || '';
    if (BYPASS_PREFIXES.some((prefix) => url.startsWith(prefix))) return true;
    return false;
};

const apiCacheMiddleware = (ttlMs = DEFAULT_TTL_MS) => (req, res, next) => {
    if (shouldBypass(req)) {
        return next();
    }

    const cacheKey = req.originalUrl || req.url;
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
        res.setHeader('X-Cache', 'HIT');
        return res.status(cached.statusCode).json(cached.body);
    }

    if (cached) {
        responseCache.delete(cacheKey);
    }

    res.setHeader('X-Cache', 'MISS');
    const originalJson = res.json.bind(res);
    res.json = (body) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
            if (responseCache.size >= MAX_CACHE_ENTRIES) {
                const oldestKey = responseCache.keys().next().value;
                if (oldestKey !== undefined) {
                    responseCache.delete(oldestKey);
                }
            }
            responseCache.set(cacheKey, {
                statusCode: res.statusCode,
                body,
                expiresAt: Date.now() + ttlMs,
            });
        }
        return originalJson(body);
    };

    return next();
};

const invalidateApiCache = (prefix = '') => {
    if (!prefix) {
        responseCache.clear();
        return;
    }
    for (const key of responseCache.keys()) {
        if (key.includes(prefix)) {
            responseCache.delete(key);
        }
    }
};

const getApiCacheStats = () => ({
    size: responseCache.size,
    maxEntries: MAX_CACHE_ENTRIES,
});

module.exports = {
    apiCacheMiddleware,
    invalidateApiCache,
    getApiCacheStats,
};
