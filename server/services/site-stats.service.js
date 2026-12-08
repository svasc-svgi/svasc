const SiteStats = require('../models/site-stats.model');

const SITE_STATS_KEY = 'site-stats';
const getCurrentReleaseId = () => process.env.RENDER_GIT_COMMIT || '2026-12-09-svasc-v1';

const getStats = async () => {
    let doc = await SiteStats.findOne({ key: SITE_STATS_KEY }).lean();
    if (!doc) {
        doc = await SiteStats.findOneAndUpdate(
            { key: SITE_STATS_KEY },
            {
                $setOnInsert: {
                    key: SITE_STATS_KEY,
                    totalVisitors: 0,
                    lastUpdatedAt: new Date(),
                    contentVersion: getCurrentReleaseId(),
                },
            },
            { upsert: true, new: true }
        ).lean();
    }
    return {
        totalVisitors: Number(doc.totalVisitors) || 0,
        lastUpdatedAt: doc.lastUpdatedAt || new Date(),
    };
};

const recordHomeVisit = async () => {
    const doc = await SiteStats.findOneAndUpdate(
        { key: SITE_STATS_KEY },
        {
            $inc: { totalVisitors: 1 },
            $setOnInsert: {
                key: SITE_STATS_KEY,
                lastUpdatedAt: new Date(),
                contentVersion: getCurrentReleaseId(),
            },
        },
        { upsert: true, new: true }
    ).lean();

    return {
        totalVisitors: Number(doc.totalVisitors) || 0,
        lastUpdatedAt: doc.lastUpdatedAt || new Date(),
    };
};

const touchLastUpdated = async () => {
    const now = new Date();
    const doc = await SiteStats.findOneAndUpdate(
        { key: SITE_STATS_KEY },
        {
            $set: { lastUpdatedAt: now },
            $setOnInsert: {
                key: SITE_STATS_KEY,
                totalVisitors: 0,
                contentVersion: getCurrentReleaseId(),
            },
        },
        { upsert: true, new: true }
    ).lean();

    return {
        totalVisitors: Number(doc.totalVisitors) || 0,
        lastUpdatedAt: doc.lastUpdatedAt || now,
    };
};

const syncContentVersion = async () => {
    const releaseId = getCurrentReleaseId();
    const existing = await SiteStats.findOne({ key: SITE_STATS_KEY }).lean();

    if (!existing) {
        await SiteStats.findOneAndUpdate(
            { key: SITE_STATS_KEY },
            {
                $setOnInsert: {
                    key: SITE_STATS_KEY,
                    totalVisitors: 0,
                    lastUpdatedAt: new Date(),
                    contentVersion: releaseId,
                },
            },
            { upsert: true, new: true }
        );
        return;
    }

    if (existing.contentVersion !== releaseId) {
        await SiteStats.updateOne(
            { key: SITE_STATS_KEY },
            {
                $set: {
                    lastUpdatedAt: new Date(),
                    contentVersion: releaseId,
                },
            }
        );
    }
};

module.exports = {
    getStats,
    recordHomeVisit,
    touchLastUpdated,
    syncContentVersion,
};
