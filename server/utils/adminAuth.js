const crypto = require('crypto');

const TOKEN_PREFIX = 'svasc_admin_v1';
const DEFAULT_TTL_SECONDS = 12 * 60 * 60; // 12 hours

const getAdminSecret = () => {
    if (process.env.ADMIN_JWT_SECRET && process.env.ADMIN_JWT_SECRET.trim()) {
        return process.env.ADMIN_JWT_SECRET.trim();
    }
    if (process.env.ADMIN_SECRET && process.env.ADMIN_SECRET.trim()) {
        return process.env.ADMIN_SECRET.trim();
    }
    // Derive an ephemeral fallback in local/dev if unset; production deployments MUST set ADMIN_JWT_SECRET.
    if (!global.__svascEphemeralAdminSecret) {
        global.__svascEphemeralAdminSecret = crypto.randomBytes(32).toString('hex');
    }
    return global.__svascEphemeralAdminSecret;
};

const getExpectedAdminPassword = () => {
    if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim()) {
        return process.env.ADMIN_PASSWORD.trim();
    }
    return 'svasc@procols';
};

const timingSafeEqualStr = (a, b) => {
    const bufA = Buffer.from(String(a || ''), 'utf8');
    const bufB = Buffer.from(String(b || ''), 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
};

const verifyAdminPassword = (candidate) => {
    if (!candidate || typeof candidate !== 'string') return false;
    return timingSafeEqualStr(candidate, getExpectedAdminPassword());
};

const signPayload = (payloadB64) => {
    return crypto
        .createHmac('sha256', getAdminSecret())
        .update(`${TOKEN_PREFIX}.${payloadB64}`)
        .digest('base64url');
};

const issueAdminToken = (claims = {}, ttlSeconds = DEFAULT_TTL_SECONDS) => {
    const now = Math.floor(Date.now() / 1000);
    const payload = {
        sub: 'svasc-admin',
        role: 'admin',
        iat: now,
        exp: now + ttlSeconds,
        ...claims
    };
    const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = signPayload(payloadB64);
    return `${TOKEN_PREFIX}.${payloadB64}.${sig}`;
};

const verifyAdminToken = (token) => {
    if (!token || typeof token !== 'string') return { valid: false, reason: 'Missing token' };
    const parts = token.trim().split('.');
    if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX) {
        return { valid: false, reason: 'Malformed token' };
    }
    const [, payloadB64, sigB64] = parts;
    const expectedSig = signPayload(payloadB64);
    if (!timingSafeEqualStr(sigB64, expectedSig)) {
        return { valid: false, reason: 'Invalid token signature' };
    }
    try {
        const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
        const now = Math.floor(Date.now() / 1000);
        if (!decoded.exp || decoded.exp < now) {
            return { valid: false, reason: 'Token expired' };
        }
        return { valid: true, claims: decoded };
    } catch {
        return { valid: false, reason: 'Invalid token payload' };
    }
};

const extractAdminCredential = (req) => {
    const authHeader = req.headers.authorization || '';
    if (authHeader.toLowerCase().startsWith('bearer ')) {
        return { type: 'bearer', value: authHeader.slice(7).trim() };
    }
    const apiKeyHeader = req.headers['x-admin-key'];
    if (typeof apiKeyHeader === 'string' && apiKeyHeader.trim()) {
        return { type: 'key', value: apiKeyHeader.trim() };
    }
    return null;
};

const requireAdmin = (req, res, next) => {
    const cred = extractAdminCredential(req);
    if (!cred) {
        return res.status(401).json({
            success: false,
            message: 'Admin authentication required.'
        });
    }

    if (cred.type === 'bearer') {
        const verified = verifyAdminToken(cred.value);
        if (!verified.valid) {
            return res.status(401).json({
                success: false,
                message: verified.reason || 'Invalid or expired admin session.'
            });
        }
        req.admin = verified.claims;
        return next();
    }

    // Support x-admin-key with either signed admin token or explicit server ADMIN_API_KEY
    const verifiedToken = verifyAdminToken(cred.value);
    if (verifiedToken.valid) {
        req.admin = verifiedToken.claims;
        return next();
    }
    const envApiKey = process.env.ADMIN_API_KEY && process.env.ADMIN_API_KEY.trim();
    if (envApiKey && timingSafeEqualStr(cred.value, envApiKey)) {
        req.admin = { sub: 'svasc-api-key', role: 'admin' };
        return next();
    }

    return res.status(403).json({
        success: false,
        message: 'Forbidden: invalid admin credentials.'
    });
};

module.exports = {
    verifyAdminPassword,
    issueAdminToken,
    verifyAdminToken,
    requireAdmin
};
