const MaruthamSettings = require('../../models/marutham/settings.model');

const COUNTER_KEY = 'counter-mv27';
const CELEBRITY_KEY = 'celebrity-reveal';

const getNextRegistrationId = async () => {
    const doc = await MaruthamSettings.findOneAndUpdate(
        { key: COUNTER_KEY },
        { $inc: { seq: 1 }, $setOnInsert: { key: COUNTER_KEY } },
        { upsert: true, new: true }
    ).lean();
    const padded = String(doc?.seq || 1).padStart(4, '0');
    return `MV27-${padded}`;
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
    getNextRegistrationId,
    getCelebritySettings,
    updateCelebritySettings,
};
