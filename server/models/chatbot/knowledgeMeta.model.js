const mongoose = require('mongoose');

const knowledgeMetaSchema = new mongoose.Schema({
    key: {
        type: String,
        required: true,
        unique: true,
        default: 'svasc_knowledge_meta'
    },
    lastIndexedAt: {
        type: Date,
        default: null
    },
    totalChunks: {
        type: Number,
        default: 0
    },
    totalSources: {
        type: Number,
        default: 0
    },
    embeddedChunks: {
        type: Number,
        default: 0
    },
    embeddingModel: {
        type: String,
        default: 'gemini-embedding-001'
    },
    indexDurationMs: {
        type: Number,
        default: 0
    },
    lastError: {
        type: String,
        default: ''
    },
    aiConfig: {
        primaryProvider: { type: String, default: 'gemini' },
        geminiModel: { type: String, default: 'gemini-2.5-flash' },
        backupProvider: { type: String, default: 'groq' },
        groqModel: { type: String, default: 'llama-3.3-70b-versatile' }
    },
    usageStats: {
        totalQueries: { type: Number, default: 0 },
        cacheHits: { type: Number, default: 0 },
        geminiSuccess: { type: Number, default: 0 },
        geminiErrors: { type: Number, default: 0 },
        groqSuccess: { type: Number, default: 0 },
        groqErrors: { type: Number, default: 0 },
        fallbackExtractive: { type: Number, default: 0 },
        lastErrorMessage: { type: String, default: '' },
        lastErrorAt: { type: Date, default: null }
    }
}, {
    timestamps: true,
    collection: 'knowledge_index_meta'
});

module.exports = mongoose.model('KnowledgeIndexMeta', knowledgeMetaSchema);
