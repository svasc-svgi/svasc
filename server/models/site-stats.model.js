const mongoose = require('mongoose');

const siteStatsSchema = new mongoose.Schema({
    key: {
        type: String,
        default: 'site-stats',
        unique: true,
        trim: true,
    },
    totalVisitors: {
        type: Number,
        default: 0,
        min: 0,
    },
    lastUpdatedAt: {
        type: Date,
        default: Date.now,
    },
    contentVersion: {
        type: String,
        default: '',
        trim: true,
    },
}, {
    timestamps: true,
});

module.exports = mongoose.model('SiteStats', siteStatsSchema);
