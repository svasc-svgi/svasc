/**
 * Lightweight in-memory sliding-window rate limiter for MARUTHAM payment endpoints.
 * Protects initiate/verify/callback endpoints against spam clicks and accidental loops.
 *
 * NOTE: For multi-instance horizontal scaling, pair this with reverse-proxy or
 * Redis-backed rate limiting at the hosting/load-balancer layer.
 */
const createPaymentRateLimiter = ({
    windowMs = 60 * 1000,
    maxRequests = 15,
    keyPrefix = 'marutham-pay',
    message = 'Too many payment requests. Please wait a moment before trying again.',
} = {}) => {
    const buckets = new Map();

    // Opportunistic cleanup so long-running processes stay bounded in memory
    const cleanupInterval = setInterval(() => {
        const now = Date.now();
        for (const [k, timestamps] of buckets.entries()) {
            const active = timestamps.filter((t) => now - t < windowMs);
            if (active.length === 0) buckets.delete(k);
            else buckets.set(k, active);
        }
    }, Math.max(windowMs, 60 * 1000));
    if (typeof cleanupInterval.unref === 'function') cleanupInterval.unref();

    return (req, res, next) => {
        const ip =
            req.ip ||
            req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
            req.socket?.remoteAddress ||
            'unknown';
        const key = `${keyPrefix}:${ip}`;
        const now = Date.now();
        const prev = buckets.get(key) || [];
        const recent = prev.filter((t) => now - t < windowMs);

        if (recent.length >= maxRequests) {
            const oldest = recent[0];
            const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
            res.setHeader('Retry-After', String(retryAfterSec));
            return res.status(429).json({
                success: false,
                code: 'RATE_LIMITED',
                message,
                retryAfterSeconds: retryAfterSec,
            });
        }

        recent.push(now);
        buckets.set(key, recent);
        return next();
    };
};

module.exports = { createPaymentRateLimiter };
