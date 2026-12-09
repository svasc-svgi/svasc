require('dotenv').config();
const mongoose = require('mongoose');
const { reindexKnowledgeBase } = require('../services/knowledge/rag.service');

const run = async () => {
    const mongoUri = (process.env.MONGO_URI || '').trim();
    const dryRun = process.argv.includes('--dry-run');

    if (mongoUri && !dryRun) {
        await mongoose.connect(mongoUri);
        console.log('Connected to MongoDB for knowledge base indexing.');
    } else {
        console.log('Running local knowledge base extraction (no DB connection or --dry-run set).');
    }

    const meta = await reindexKnowledgeBase({ force: process.argv.includes('--force') });
    console.log('SVASC Knowledge Base Index Result:', JSON.stringify(meta, null, 2));

    if (mongoose.connection.readyState === 1) {
        await mongoose.disconnect();
    }
};

run().catch((err) => {
    console.error('Knowledge indexing failed:', err);
    process.exit(1);
});
