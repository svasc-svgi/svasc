const mongoose = require('mongoose');

const citationSchema = new mongoose.Schema({
    title: { type: String, required: true },
    url: { type: String, required: true }
}, { _id: false });

const messageSchema = new mongoose.Schema({
    role: {
        type: String,
        enum: ['user', 'assistant'],
        required: true
    },
    text: {
        type: String,
        required: true
    },
    citations: {
        type: [citationSchema],
        default: []
    },
    language: {
        type: String,
        enum: ['en', 'ta', 'tanglish'],
        default: 'en'
    },
    provider: {
        type: String,
        default: ''
    },
    cached: {
        type: Boolean,
        default: false
    },
    suggestDirectAdmission: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, { _id: false });

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

const chatSessionSchema = new mongoose.Schema({
    sessionId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    visitorId: {
        type: String,
        required: true,
        index: true
    },
    mobileGateStatus: {
        type: String,
        enum: ['pending', 'verified', 'skipped'],
        default: 'pending'
    },
    mobileNumber: {
        type: String,
        default: null
    },
    mobileMasked: {
        type: String,
        default: null
    },
    countryCode: {
        type: String,
        default: '+91'
    },
    consentGiven: {
        type: Boolean,
        default: false
    },
    consentTimestamp: {
        type: Date,
        default: null
    },
    preferredLanguage: {
        type: String,
        enum: ['en', 'ta', 'tanglish'],
        default: 'en'
    },
    conversationHistory: {
        type: [messageSchema],
        default: []
    },
    lastActiveAt: {
        type: Date,
        default: Date.now
    },
    expiresAt: {
        type: Date,
        default: () => new Date(Date.now() + THIRTY_DAYS_MS),
        index: { expires: 0 }
    }
}, {
    timestamps: true,
    collection: 'chat_sessions'
});

module.exports = mongoose.model('ChatSession', chatSessionSchema);
