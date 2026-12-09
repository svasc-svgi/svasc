const ChatbotService = require('../services/chatbot.service');

const createOrResumeSession = async (req, res) => {
    try {
        const session = await ChatbotService.initOrResumeSession({
            sessionId: req.body?.sessionId || req.query?.sessionId,
            visitorId: req.body?.visitorId || req.query?.visitorId
        });
        return res.status(200).json({
            success: true,
            data: session
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || 'Could not initialize chat session.'
        });
    }
};

const getSessionById = async (req, res) => {
    try {
        const session = await ChatbotService.initOrResumeSession({
            sessionId: req.params.sessionId,
            visitorId: req.query?.visitorId
        });
        return res.status(200).json({
            success: true,
            data: session
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || 'Could not restore chat session.'
        });
    }
};

const verifyMobile = async (req, res) => {
    try {
        const { sessionId, visitorId, mobile, consent } = req.body || {};
        const session = await ChatbotService.verifyMobileGate({
            sessionId,
            visitorId,
            mobile,
            consent
        });
        return res.status(200).json({
            success: true,
            message: 'Mobile number verified successfully.',
            data: session
        });
    } catch (error) {
        return res.status(error.statusCode || 400).json({
            success: false,
            message: error.message || 'Invalid mobile number.'
        });
    }
};

const skipMobile = async (req, res) => {
    try {
        const { sessionId, visitorId } = req.body || {};
        const session = await ChatbotService.skipMobileGate({
            sessionId,
            visitorId
        });
        return res.status(200).json({
            success: true,
            message: 'Mobile verification skipped for this session.',
            data: session
        });
    } catch (error) {
        return res.status(error.statusCode || 400).json({
            success: false,
            message: error.message || 'Failed to update preference.'
        });
    }
};

const postMessage = async (req, res) => {
    try {
        const { sessionId, visitorId, message, quickAction } = req.body || {};
        const result = await ChatbotService.handleChatMessage({
            sessionId,
            visitorId,
            message,
            quickAction
        });
        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || 'Unable to process your question right now.'
        });
    }
};

const getProgramsForChat = async (req, res) => {
    try {
        const data = await ChatbotService.getVerifiedPrograms();
        return res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to load verified SVASC programmes.',
            error: error.message
        });
    }
};

const submitAdmissionEnquiry = async (req, res) => {
    try {
        const data = await ChatbotService.submitChatAdmissionEnquiry(req.body || {});
        return res.status(201).json({
            success: true,
            message: `Admission enquiry recorded successfully (Ref: ${data.enquiryId}).`,
            data
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || 'Failed to submit admission enquiry.'
        });
    }
};

module.exports = {
    createOrResumeSession,
    getSessionById,
    verifyMobile,
    skipMobile,
    postMessage,
    getProgramsForChat,
    submitAdmissionEnquiry
};
