const crypto = require('crypto');
const env = require('../config/env');

/**
 * Protects /api/admin/* endpoints using X-Admin-Key header.
 * Fails closed when ADMIN_API_KEY is not configured.
 */
const requireAdminKey = (req, res, next) => {
  if (!env.adminApiKey) {
    return res.status(503).json({
      success: false,
      message: 'ADMIN_API_KEY is not configured on the backend server. Set it in backend/.env.',
    });
  }
  const provided = String(req.headers['x-admin-key'] || '').trim();
  if (!provided) {
    return res.status(401).json({
      success: false,
      message: 'Missing X-Admin-Key header.',
    });
  }
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(env.adminApiKey, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(403).json({
      success: false,
      message: 'Invalid admin key.',
    });
  }
  return next();
};

module.exports = { requireAdminKey };
