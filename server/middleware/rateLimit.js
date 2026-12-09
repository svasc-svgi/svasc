/**
 * Lightweight bounded in-memory sliding-window rate limiter.
 */
const createRateLimiter = ({
    windowMs = 60 * 1000,
    max = 25,
    maxEntries = 10000,
    keyGenerator,
    message = 'Too many requests. Please wait a moment before trying again.'
} = {}) => {
    const hits = new Map();

    const pruneTimer = setInterval(() => {
        const now = Date.now();
        for (const [key, timestamps] of hits.entries()) {
            const valid = timestamps.filter((t) => now - t < windowMs);
            if (valid.length === 0) {
                hits.delete(key);
            } else {
                hits.set(key, valid);
            }
        }
    }, Math.max(30000, Math.min(windowMs, 5 * 60 * 1000)));
    if (typeof pruneTimer.unref === 'function') {
        pruneTimer.unref();
    }

    const middleware = (req, res, next) => {
        const now = Date.now();
        const key = typeof keyGenerator === 'function'
            ? keyGenerator(req)
            : (req.ip || req.headers['x-forwarded-for'] || 'unknown');

        const existing = hits.get(key) || [];
        const recent = existing.filter((t) => now - t < windowMs);

        if (recent.length >= max) {
            const retryAfterSec = Math.ceil((recent[0] + windowMs - now) / 1000);
            res.set('Retry-After', String(Math.max(1, retryAfterSec)));
            return res.status(429).json({
                success: false,
                message,
                retryAfterSeconds: Math.max(1, retryAfterSec)
            });
        }

        recent.push(now);
        if (!hits.has(key) && hits.size >= maxEntries) {
            // Evict oldest entry to keep memory strictly bounded
            const firstKey = hits.keys().next().value;
            if (firstKey !== undefined) hits.delete(firstKey);
        }
        hits.set(key, recent);
        return next();
    };

    middleware._reset = () => hits.clear();
    return middleware;
};

module.exports = { createRateLimiter };
