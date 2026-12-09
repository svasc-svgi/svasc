const mongoose = require('mongoose');
const { verifyAdminPassword, issueAdminToken } = require('../utils/adminAuth');
const { reindexKnowledgeBase, getKnowledgeStatus } = require('../services/knowledge/rag.service');
const { getAiStatus, updateAiConfig } = require('../services/ai/provider.service');
const AdmissionService = require('../services/admission.service');
const VisitorInteraction = require('../models/chatbot/visitorInteraction.model');
const ChatSession = require('../models/chatbot/chatSession.model');

const login = async (req, res) => {
    try {
        const { password } = req.body || {};
        if (!verifyAdminPassword(password)) {
            return res.status(401).json({
                success: false,
                message: 'Incorrect security code. Please try again.'
            });
        }
        const token = issueAdminToken({ sub: 'svasc-admin', role: 'admin' });
        return res.status(200).json({
            success: true,
            token,
            expiresInSeconds: 12 * 60 * 60
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Authentication error.'
        });
    }
};

const getKnowledgeStatusController = async (req, res) => {
    try {
        const status = await getKnowledgeStatus();
        return res.status(200).json({
            success: true,
            data: status
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to load knowledge base status.',
            error: error.message
        });
    }
};

const triggerReindex = async (req, res) => {
    try {
        const force = Boolean(req.body?.force);
        const meta = await reindexKnowledgeBase({ force });
        return res.status(200).json({
            success: true,
            message: `Knowledge base indexed ${meta.totalChunks} SVASC chunks from ${meta.totalSources} sources.`,
            data: meta
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to re-index knowledge base.',
            error: error.message
        });
    }
};

const getAiStatusController = async (req, res) => {
    try {
        const ai = await getAiStatus();
        let sessionStats = { totalSessions: 0, totalInteractions: 0 };

        if (mongoose.connection.readyState === 1) {
            const [sessionsCount, interactionsCount] = await Promise.all([
                ChatSession.countDocuments(),
                VisitorInteraction.countDocuments()
            ]);
            sessionStats = {
                totalSessions: sessionsCount,
                totalInteractions: interactionsCount
            };
        }

        return res.status(200).json({
            success: true,
            data: {
                ...ai,
                sessionStats
            }
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to load AI provider status.',
            error: error.message
        });
    }
};

const updateAiConfigController = async (req, res) => {
    try {
        const updated = await updateAiConfig(req.body || {});
        return res.status(200).json({
            success: true,
            message: 'AI configuration updated.',
            data: updated
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message || 'Failed to update AI configuration.'
        });
    }
};

const getAdminAdmissions = async (req, res) => {
    try {
        const { items, unreadCount } = await AdmissionService.getAllAdmissions(req.query);
        return res.status(200).json({
            success: true,
            unreadCount,
            data: items
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to load admission enquiries.',
            error: error.message
        });
    }
};

const updateAdminAdmissionStatus = async (req, res) => {
    try {
        const { status } = req.body || {};
        const updated = await AdmissionService.updateStatus(req.params.id, status);
        if (!updated) {
            return res.status(404).json({ success: false, message: 'Admission enquiry not found.' });
        }
        return res.status(200).json({ success: true, data: updated });
    } catch (error) {
        return res.status(error.statusCode || 400).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    login,
    getKnowledgeStatusController,
    triggerReindex,
    getAiStatusController,
    updateAiConfigController,
    getAdminAdmissions,
    updateAdminAdmissionStatus
};
