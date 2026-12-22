const express = require('express');
const router = express.Router();
const regCtrl = require('../controllers/registration.controller');
const payCtrl = require('../controllers/payment.controller');
const adminCtrl = require('../controllers/admin.controller');
const { requireAdminKey } = require('../middleware/adminAuth');
const { createRateLimiter } = require('../middleware/rateLimit');

const writeLimiter = createRateLimiter({ windowMs: 60000, max: 30 });

// Public config & events
router.get('/config', regCtrl.getPublicConfig);

// Registration flow
router.post('/registrations', writeLimiter, regCtrl.createOrUpdateRegistration);
router.get('/registrations/:ref', regCtrl.getRegistrationByRef);

// Bank Payment Gateway integration routes
router.post('/payments/orders', writeLimiter, payCtrl.createPaymentOrder);
router.post('/payments/callback', payCtrl.handleBrowserCallback);
router.get('/payments/callback', payCtrl.handleBrowserCallback);
router.post('/payments/webhook', payCtrl.handleBankWebhook);
router.get('/payments/status/:ref', payCtrl.getPaymentStatus);

// Protected Admin Registration & Transaction Management
router.get('/admin/registrations', requireAdminKey, adminCtrl.listRegistrations);
router.get('/admin/registrations/export', requireAdminKey, adminCtrl.exportCsv);
router.get('/admin/transactions', requireAdminKey, adminCtrl.listTransactionLogs);

module.exports = router;
