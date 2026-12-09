const express = require('express');
const router = express.Router();
const ChatbotController = require('../controllers/chatbot.controller');
const { createRateLimiter } = require('../middleware/rateLimit');

const chatMessageLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 25,
    keyGenerator: (req) => `${req.ip || 'ip'}:${req.body?.sessionId || 'anon'}`,
    message: 'Too many messages sent in a short time. Please wait a few seconds.'
});

const mobileGateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: 'Too many verification attempts. Please wait a few minutes.'
});

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

router.post('/session', ChatbotController.createOrResumeSession);
router.get('/session/:sessionId', ChatbotController.getSessionById);
router.post('/verify-mobile', mobileGateLimiter, ChatbotController.verifyMobile);
router.post('/skip-mobile', mobileGateLimiter, ChatbotController.skipMobile);
router.post('/message', chatMessageLimiter, ChatbotController.postMessage);
router.get('/programs', ChatbotController.getProgramsForChat);

module.exports = router;
