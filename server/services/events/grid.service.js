const EventsGrid = require('../../models/events/grid.model');
const fs = require('fs');
const path = require('path');

const toSlug = (s) =>
    (s || '').toString().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const deleteLocalUploadIfLocal = (imageUrl) => {
    if (!imageUrl || typeof imageUrl !== 'string') return;
    if (/^https?:\/\//i.test(imageUrl)) return;
    const normalized = imageUrl.replace(/\\/g, '/');
    if (!normalized.startsWith('/uploads/') && !normalized.startsWith('uploads/')) return;
    const filename = path.basename(normalized);
    if (!filename || filename === '.' || filename === '..') return;
    const imagePath = path.join(__dirname, '../..', 'uploads', filename);
    if (fs.existsSync(imagePath)) {
        try {
            fs.unlinkSync(imagePath);
        } catch (err) {
            console.warn('Could not delete local event upload:', imagePath, err.message);
        }
    }
};

const normalizeEventDoc = (doc) => {
    if (!doc) return doc;
    const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
    const pubStatus = plain.publicationStatus || (plain.isPublished === false ? 'unpublished' : 'published');
    return {
        ...plain,
        publicationStatus: pubStatus,
        isPublished: pubStatus === 'published' && plain.isPublished !== false,
    };
};

const getAllEventsGrid = async (filters = {}) => {
    const conditions = [];
    if (!filters.includeDrafts) {
        conditions.push({ isPublished: { $ne: false } });
        conditions.push({ publicationStatus: { $nin: ['draft', 'unpublished'] } });
    }
    if (filters.section) {
        conditions.push({ eventSection: filters.section });
    }
    if (filters.featuredOnHome === true) {
        conditions.push({ featuredOnHome: true });
    }
    if (filters.isUpcoming === true) {
        conditions.push({ isUpcoming: { $ne: false } });
    }
    const query = conditions.length > 0 ? { $and: conditions } : {};
    const docs = await EventsGrid.find(query).sort({ order: 1, createdAt: -1 }).lean();
    return docs.map(normalizeEventDoc);
};

const getEventGridById = async (id, { includeDrafts = false } = {}) => {
    if (!id) return null;
    const raw = String(id).trim();
    let doc = null;
    if (/^[0-9a-fA-F]{24}$/.test(raw)) {
        doc = await EventsGrid.findById(raw).lean();
    } else {
        doc = await EventsGrid.findOne({ slug: toSlug(raw) }).lean();
    }
    if (!doc) return null;
    if (!includeDrafts && doc.isPublished === false) return null;
    return doc;
};

const getEventGridCount = async () => {
    return await EventsGrid.countDocuments();
};

const getMaruthamRecordExists = async () => {
    const count = await EventsGrid.countDocuments({ eventSection: 'marutham' });
    return count > 0;
};

const ensureUniqueSlug = async (baseSlug, excludeId = null) => {
    const base = toSlug(baseSlug) || `event-${Date.now()}`;
    const existing = await EventsGrid.find(
        excludeId ? { _id: { $ne: excludeId } } : {},
        { slug: 1 }
    ).lean();
    const used = new Set(existing.map((e) => e.slug).filter(Boolean));
    if (!used.has(base)) return base;
    let counter = 2;
    while (used.has(`${base}-${counter}`)) counter += 1;
    return `${base}-${counter}`;
};

const createEventGrid = async (data) => {
    const slug = await ensureUniqueSlug(data.slug || data.title);
    const event = new EventsGrid({
        ...data,
        slug,
    });
    return await event.save();
};

const updateEventGrid = async (id, data) => {
    const payload = { ...data };
    if (payload.slug !== undefined && payload.slug !== '') {
        payload.slug = await ensureUniqueSlug(payload.slug, id);
    }
    return await EventsGrid.findByIdAndUpdate(id, payload, { new: true, runValidators: true });
};

const setEventGridPublishStatus = async (id, isPublished, explicitStatus = null) => {
    const pubStatus = explicitStatus && ['draft', 'published', 'unpublished'].includes(explicitStatus)
        ? explicitStatus
        : (isPublished ? 'published' : 'unpublished');
    const updated = await EventsGrid.findByIdAndUpdate(
        id,
        { isPublished: pubStatus === 'published', publicationStatus: pubStatus },
        { new: true, runValidators: true }
    );
    return normalizeEventDoc(updated);
};

const reorderEventsGrid = async (orderedIds = []) => {
    for (let i = 0; i < orderedIds.length; i++) {
        await EventsGrid.findByIdAndUpdate(orderedIds[i], { order: i });
    }
    return await EventsGrid.find().sort({ order: 1, createdAt: -1 }).lean();
};

const deleteEventGrid = async (id) => {
    const event = await EventsGrid.findById(id);
    if (event) {
        deleteLocalUploadIfLocal(event.image);
    }
    return await EventsGrid.findByIdAndDelete(id);
};

const CANONICAL_MARUTHAM_EVENT = {
    title: 'MARUTHAM – Vibrance 2K27',
    subtitle: 'National Level Intercollegiate Meet',
    slug: 'marutham-national-level-inter-college-meet',
    date: '29 January 2027',
    time: '9:00 AM',
    venue: 'Shree Venkateshwara Arts and Science (Co-Education) College, Othakuthirai, Gobi – 638455',
    shortDescription: 'National Level Intercollegiate Meet at Shree Venkateshwara Arts and Science (Co-Education) College.',
    description:
        'Marutham – Vibrance 27 is a fun-filled inter-collegiate cultural fest organised by Shree Venkateshwara Arts and Science (Co-Education) College on 29 January 2027.',
    image: '/marutham/marutham-vibrance-2k27-banner-poster.jpg',
    status: 'Upcoming',
    publicationStatus: 'published',
    eventSection: 'marutham',
    featuredOnHome: true,
    isUpcoming: true,
    isPublished: true,
    exploreUrl: '/marutham',
    registrationUrl: '/marutham/register',
    order: 0,
    spanTwoCols: false,
};

const ensureMaruthamEventSeed = async () => {
    const existing = await EventsGrid.findOne({
        $or: [
            { slug: CANONICAL_MARUTHAM_EVENT.slug },
            { eventSection: 'marutham' },
        ],
    }).lean();

    if (existing) {
        return { created: false, event: existing };
    }

    const created = await new EventsGrid(CANONICAL_MARUTHAM_EVENT).save();
    return { created: true, event: created.toObject() };
};

module.exports = {
    toSlug,
    getAllEventsGrid,
    getEventGridById,
    getEventGridCount,
    getMaruthamRecordExists,
    createEventGrid,
    updateEventGrid,
    setEventGridPublishStatus,
    reorderEventsGrid,
    deleteEventGrid,
    CANONICAL_MARUTHAM_EVENT,
    ensureMaruthamEventSeed,
};
