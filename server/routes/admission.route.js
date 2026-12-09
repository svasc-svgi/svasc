const express = require('express');
const router = express.Router();
const AdmissionController = require('../controllers/admission.controller');
const ChatbotController = require('../controllers/chatbot.controller');
const { requireAdmin } = require('../utils/adminAuth');
const { createRateLimiter } = require('../middleware/rateLimit');

const admissionSubmitLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 15,
    message: 'Too many admission submissions from this device. Please try again in a few minutes.'
});

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

router.post('/enquiry', admissionSubmitLimiter, ChatbotController.submitAdmissionEnquiry);
router.post('/', admissionSubmitLimiter, AdmissionController.createAdmission);
router.get('/export', requireAdmin, AdmissionController.exportAdmissions);
router.get('/', requireAdmin, AdmissionController.getAllAdmissions);
router.patch('/mark-all-read', requireAdmin, AdmissionController.markAllAsRead);
router.patch('/:id/read', requireAdmin, AdmissionController.markAsRead);
router.patch('/:id/status', requireAdmin, AdmissionController.updateStatus);
router.delete('/:id', requireAdmin, AdmissionController.deleteAdmission);

module.exports = router;
