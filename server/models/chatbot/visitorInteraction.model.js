const mongoose = require('mongoose');

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

const visitorInteractionSchema = new mongoose.Schema({
    sessionId: {
        type: String,
        required: true,
        index: true
    },
    visitorId: {
        type: String,
        required: true,
        index: true
    },
    eventType: {
        type: String,
        enum: [
            'session_start',
            'mobile_verified',
            'mobile_skipped',
            'chat_message',
            'quick_action',
            'enquiry_started',
            'enquiry_submitted'
        ],
        required: true,
        index: true
    },
    language: {
        type: String,
        enum: ['en', 'ta', 'tanglish'],
        default: 'en'
    },
    providerUsed: {
        type: String,
        default: ''
    },
    cacheHit: {
        type: Boolean,
        default: false
    },
    latencyMs: {
        type: Number,
        default: 0
    },
    expiresAt: {
        type: Date,
        default: () => new Date(Date.now() + NINETY_DAYS_MS),
        index: { expires: 0 }
    }
}, {
    timestamps: true,
    collection: 'visitor_interactions'
});

module.exports = mongoose.model('VisitorInteraction', visitorInteractionSchema);
