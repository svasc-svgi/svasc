const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/marutham/marutham.controller');
const { requireAdmin } = require('../utils/adminAuth');
const { createPaymentRateLimiter } = require('../middlewares/maruthamRateLimit');

const initiateLimiter = createPaymentRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 12,
    keyPrefix: 'marutham-pay-init',
    message: 'Too many payment initiation attempts. Please wait a minute and try again.',
});
const verifyLimiter = createPaymentRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 20,
    keyPrefix: 'marutham-pay-verify',
    message: 'Too many payment status checks. Please wait a moment and try again.',
});
const callbackLimiter = createPaymentRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 30,
    keyPrefix: 'marutham-pay-callback',
    message: 'Too many callback requests.',
});

// Public routes
router.get('/events', ctrl.getEvents);
router.get('/celebrity', ctrl.getCelebrity);
router.post('/registrations', ctrl.createRegistration);

// Payment routes (IOBPAY primary + legacy Razorpay endpoints preserved)
router.post('/payments/orders', initiateLimiter, ctrl.createPaymentOrderEndpoint);
router.post('/payments/verify', verifyLimiter, ctrl.verifyPaymentEndpoint);
router.post('/payments/failure', initiateLimiter, ctrl.recordPaymentFailureEndpoint);
router.get('/payments/status/:id', verifyLimiter, ctrl.getPaymentStatusEndpoint);
router.post('/payments/webhook', callbackLimiter, ctrl.handlePaymentWebhook);

// Official Indian Overseas Bank (IOBPAY) endpoints
router.post('/payments/iobpay/initiate', initiateLimiter, ctrl.initiateIobPayEndpoint);
router.post('/payments/iobpay/verify', verifyLimiter, ctrl.verifyIobPayEndpoint);
router.post('/payments/iobpay/callback', callbackLimiter, ctrl.handleIobPayCallback);
router.get('/payments/iobpay/return', verifyLimiter, ctrl.handleIobPayReturn);

router.post('/lookup', ctrl.lookupRegistration);
router.get('/receipt/:id', ctrl.getReceipt);

// Protected Admin routes (reuses existing SVASC requireAdmin auth/RBAC)
router.get('/admin/stats', requireAdmin, ctrl.getAdminStats);
router.get('/admin/payments/config', requireAdmin, ctrl.getAdminPaymentConfig);
router.post('/admin/payments/:orderId/recheck', requireAdmin, ctrl.recheckAdminPaymentStatus);
router.get('/admin/registrations', requireAdmin, ctrl.listAdminRegistrations);
router.get('/admin/registrations/:id', requireAdmin, ctrl.getAdminRegistrationDetail);
router.get('/admin/export', requireAdmin, ctrl.exportAdminRegistrations);
router.get('/admin/celebrity', requireAdmin, ctrl.getAdminCelebrity);
router.put('/admin/celebrity', requireAdmin, ctrl.updateAdminCelebrity);

module.exports = router;
