/**
 * Idempotent seed script to ensure ONE canonical MARUTHAM event record exists
 * inside EventsGrid without duplicating or overwriting Admin edits.
 *
 * Usage:
 *   cd server && node scripts/seed-marutham-event.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { ensureMaruthamEventSeed } = require('../services/events/grid.service');

const run = async () => {
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
    if (!uri) {
        console.error('Missing MONGO_URI / MONGODB_URI in environment.');
        process.exit(1);
    }

    await mongoose.connect(uri);
    const result = await ensureMaruthamEventSeed();
    if (result.created) {
        console.log('Seeded canonical MARUTHAM event:', result.event._id, result.event.slug);
    } else {
        console.log('Canonical MARUTHAM event already exists:', result.event._id, result.event.slug);
    }
    await mongoose.disconnect();
};

run().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
});
