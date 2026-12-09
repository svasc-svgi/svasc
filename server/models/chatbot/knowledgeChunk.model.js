const mongoose = require('mongoose');

const knowledgeChunkSchema = new mongoose.Schema({
    chunkId: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    contentHash: {
        type: String,
        required: true,
        index: true
    },
    pageTitle: {
        type: String,
        required: true,
        trim: true
    },
    sourceUrl: {
        type: String,
        required: true,
        trim: true
    },
    section: {
        type: String,
        required: true,
        trim: true,
        index: true
    },
    content: {
        type: String,
        required: true
    },
    keywords: [{
        type: String,
        trim: true
    }],
    embedding: {
        type: [Number],
        default: undefined
    },
    embeddingModel: {
        type: String,
        default: 'lexical-hybrid'
    },
    sourceType: {
        type: String,
        enum: ['page', 'database', 'file', 'url'],
        default: 'page'
    },
    lastIndexedAt: {
        type: Date,
        default: Date.now
    },
    status: {
        type: String,
        enum: ['active', 'stale'],
        default: 'active',
        index: true
    }
}, {
    timestamps: true,
    collection: 'college_knowledge_base'
});

knowledgeChunkSchema.index({ pageTitle: 'text', section: 'text', content: 'text' });

module.exports = mongoose.model('CollegeKnowledgeBase', knowledgeChunkSchema);
