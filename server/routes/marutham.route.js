const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/marutham/marutham.controller');
const { requireAdmin } = require('../utils/adminAuth');

// Public routes
router.get('/events', ctrl.getEvents);
router.get('/celebrity', ctrl.getCelebrity);
router.post('/registrations', ctrl.createRegistration);
router.post('/payments/orders', ctrl.createPaymentOrderEndpoint);
router.post('/payments/verify', ctrl.verifyPaymentEndpoint);
router.post('/payments/failure', ctrl.recordPaymentFailureEndpoint);
router.get('/payments/status/:id', ctrl.getPaymentStatusEndpoint);
router.post('/payments/webhook', ctrl.handlePaymentWebhook);
router.post('/lookup', ctrl.lookupRegistration);
router.get('/receipt/:id', ctrl.getReceipt);

// Protected Admin routes (reuses existing SVASC requireAdmin auth/RBAC)
router.get('/admin/stats', requireAdmin, ctrl.getAdminStats);
router.get('/admin/registrations', requireAdmin, ctrl.listAdminRegistrations);
router.get('/admin/registrations/:id', requireAdmin, ctrl.getAdminRegistrationDetail);
router.get('/admin/export', requireAdmin, ctrl.exportAdminRegistrations);
router.get('/admin/celebrity', requireAdmin, ctrl.getAdminCelebrity);
router.put('/admin/celebrity', requireAdmin, ctrl.updateAdminCelebrity);

module.exports = router;
