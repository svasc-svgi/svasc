const errorHandler = (err, req, res, _next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON request body.' });
  }
  console.error('[Marutham Standalone API Error]:', err?.message || err);
  return res.status(err?.statusCode || 500).json({
    success: false,
    message: err?.message || 'Internal server error.',
  });
};

module.exports = { errorHandler };
