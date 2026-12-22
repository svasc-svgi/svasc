const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const apiRoutes = require('./routes/api.routes');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || env.allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error(`Origin ${origin} not allowed by CORS`));
    },
    methods: ['GET', 'POST', 'PUT', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Idempotency-Key', 'X-Admin-Key', 'X-Gateway-Signature'],
  })
);

// Preserve raw wire bytes so HMAC-SHA256 webhook verification matches bank signatures exactly
app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'marutham-payment-gateway-backend',
    paymentMode: env.payment.mode,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', apiRoutes);
app.use(errorHandler);

if (require.main === module) {
  app.listen(env.port, () => {
    console.log(
      `[MARUTHAM Backend] Running on http://localhost:${env.port} (payment mode: ${env.payment.mode})`
    );
    if (!env.adminApiKey) {
      console.log(
        '[MARUTHAM Backend] Note: ADMIN_API_KEY is unset; /api/admin/* endpoints return 503 until set in backend/.env'
      );
    }
  });
}

module.exports = app;
