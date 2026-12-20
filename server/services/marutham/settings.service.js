const MaruthamSettings = require('../../models/marutham/settings.model');
const MaruthamCounter = require('../../models/marutham/counter.model');
const MaruthamAuditLog = require('../../models/marutham/audit-log.model');

const REG_COUNTER_ID = 'registration-mv27';
const CELEBRITY_KEY = 'celebrity-reveal';

const getEventIdPrefix = () =>
    (process.env.MARUTHAM_EVENT_ID_PREFIX || 'MAR-2026').trim().toUpperCase();

/**
 * Atomically generates internal registration reference (e.g., MV27-0001).
 */
const getNextRegistrationId = async () => {
    const doc = await MaruthamCounter.findOneAndUpdate(
        { _id: REG_COUNTER_ID },
        { $inc: { seq: 1 }, $setOnInsert: { _id: REG_COUNTER_ID } },
        { upsert: true, new: true }
    ).lean();
    const padded = String(doc?.seq || 1).padStart(4, '0');
    return `MV27-${padded}`;
};

/**
 * Atomically generates permanent unique Marutham Event ID (e.g., MAR-2026-000001).
 * MUST ONLY be called by backend after verified payment SUCCESS.
 */
const getNextEventId = async () => {
    const prefix = getEventIdPrefix();
    const counterId = `event-id-${prefix}`;
    const doc = await MaruthamCounter.findOneAndUpdate(
        { _id: counterId },
        { $inc: { seq: 1 }, $setOnInsert: { _id: counterId } },
        { upsert: true, new: true }
    ).lean();
    const padded = String(doc?.seq || 1).padStart(6, '0');
    return `${prefix}-${padded}`;
};

/**
 * Writes an immutable audit log entry for registration, payment, or Event ID changes.
 */
const logMaruthamAudit = async ({
    registrationId = '',
    eventId = '',
    orderId = '',
    action,
    previousStatus = '',
    newStatus = '',
    actor = 'system',
    message = '',
    meta = null,
}) => {
    try {
        await MaruthamAuditLog.create({
            registrationId,
            eventId,
            orderId,
            action,
            previousStatus,
            newStatus,
            actor,
            message,
            meta,
        });
    } catch (err) {
        console.error('[Marutham Audit] Failed to write audit log:', err?.message || err);
    }
};

const getCelebritySettings = async () => {
    const doc = await MaruthamSettings.findOne({ key: CELEBRITY_KEY }).lean();
    if (doc && doc.celebrity) {
        return doc.celebrity;
    }
    return {
        heading: 'A LEGEND IS COMING…',
        promoLine:
            "Three shadows. One unforgettable surprise. Can you guess who's making Marutham extraordinary?",
        supportingText:
            'A special celebrity guest is coming to Marutham! The identity remains a mystery for now. Stay tuned for the grand reveal!',
        ctaLabel: 'THE REVEAL IS COMING SOON',
        celebrityName: '',
        celebrityTitle: '',
        celebrityImage: '',
        revealAnnouncement: '',
        isRevealed: false,
        isVisible: true,
    };
};

const updateCelebritySettings = async (payload = {}) => {
    const current = await getCelebritySettings();
    const next = {
        heading: payload.heading !== undefined ? String(payload.heading).trim() : current.heading,
        promoLine:
            payload.promoLine !== undefined ? String(payload.promoLine).trim() : current.promoLine,
        supportingText:
            payload.supportingText !== undefined
                ? String(payload.supportingText).trim()
                : current.supportingText,
        ctaLabel:
            payload.ctaLabel !== undefined ? String(payload.ctaLabel).trim() : current.ctaLabel,
        celebrityName:
            payload.celebrityName !== undefined
                ? String(payload.celebrityName).trim()
                : current.celebrityName,
        celebrityTitle:
            payload.celebrityTitle !== undefined
                ? String(payload.celebrityTitle).trim()
                : current.celebrityTitle,
        celebrityImage:
            payload.celebrityImage !== undefined
                ? String(payload.celebrityImage).trim()
                : current.celebrityImage,
        revealAnnouncement:
            payload.revealAnnouncement !== undefined
                ? String(payload.revealAnnouncement).trim()
                : current.revealAnnouncement,
        isRevealed:
            typeof payload.isRevealed === 'boolean' ? payload.isRevealed : current.isRevealed,
        isVisible:
            typeof payload.isVisible === 'boolean' ? payload.isVisible : current.isVisible,
    };

    const updated = await MaruthamSettings.findOneAndUpdate(
        { key: CELEBRITY_KEY },
        { $set: { celebrity: next }, $setOnInsert: { key: CELEBRITY_KEY } },
        { upsert: true, new: true }
    ).lean();

    return updated.celebrity;
};

module.exports = {
    getEventIdPrefix,
    getNextRegistrationId,
    getNextEventId,
    logMaruthamAudit,
    getCelebritySettings,
    updateCelebritySettings,
};
