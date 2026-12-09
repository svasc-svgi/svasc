const express = require('express');
const router = express.Router();
const AdminChatbotController = require('../controllers/adminChatbot.controller');
const AdmissionController = require('../controllers/admission.controller');
const { requireAdmin } = require('../utils/adminAuth');
const { createRateLimiter } = require('../middleware/rateLimit');

const loginLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 15,
    message: 'Too many admin login attempts. Please try again later.'
});

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

// Public admin auth endpoint
router.post('/auth/login', loginLimiter, AdminChatbotController.login);

// Protected admin endpoints (require Bearer JWT/HMAC token or X-Admin-Key)
router.get('/admissions/export', requireAdmin, AdmissionController.exportAdmissions);
router.get('/admissions', requireAdmin, AdminChatbotController.getAdminAdmissions);
router.patch('/admissions/:id/status', requireAdmin, AdminChatbotController.updateAdminAdmissionStatus);

router.get('/knowledge/status', requireAdmin, AdminChatbotController.getKnowledgeStatusController);
router.post('/knowledge/reindex', requireAdmin, AdminChatbotController.triggerReindex);
router.get('/ai/status', requireAdmin, AdminChatbotController.getAiStatusController);
router.put('/ai/config', requireAdmin, AdminChatbotController.updateAiConfigController);

module.exports = router;
