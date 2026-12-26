const EventsGridService = require('../../services/events/grid.service');
const { uploadToCloudinary } = require('../../middlewares/uploadMiddleware');

const parseBool = (val, fallback = undefined) => {
    if (val === undefined || val === null || val === '') return fallback;
    if (typeof val === 'boolean') return val;
    const lower = String(val).trim().toLowerCase();
    if (lower === 'true' || lower === '1') return true;
    if (lower === 'false' || lower === '0') return false;
    return fallback;
};

const sanitizeUrl = (raw) => {
    if (typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
    return trimmed;
};

const VALID_SECTIONS = new Set(['campus', 'marutham', 'featured']);
const VALID_PUB_STATUSES = new Set(['draft', 'published', 'unpublished']);

const resolvePublicationState = ({ publicationStatus, isPublished }, fallbackPublished = true) => {
    if (publicationStatus && VALID_PUB_STATUSES.has(String(publicationStatus).trim().toLowerCase())) {
        const s = String(publicationStatus).trim().toLowerCase();
        return { publicationStatus: s, isPublished: s === 'published' };
    }
    const boolVal = parseBool(isPublished, fallbackPublished);
    return {
        publicationStatus: boolVal ? 'published' : 'unpublished',
        isPublished: boolVal,
    };
};

const getAllEventsGrid = async (req, res) => {
    try {
        const filters = { includeDrafts: false };
        if (req.query?.section && VALID_SECTIONS.has(req.query.section)) {
            filters.section = req.query.section;
        }
        if (req.query?.featuredOnHome === 'true' || req.query?.featuredOnHome === '1') {
            filters.featuredOnHome = true;
        }
        if (req.query?.isUpcoming === 'true' || req.query?.isUpcoming === '1') {
            filters.isUpcoming = true;
        }
        const [events, maruthamExistsInDb] = await Promise.all([
            EventsGridService.getAllEventsGrid(filters),
            EventsGridService.getMaruthamRecordExists(),
        ]);
        res.status(200).json({
            success: true,
            data: events,
            meta: { maruthamExistsInDb },
            message: 'Events grid fetched successfully',
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const getAllEventsGridAdmin = async (req, res) => {
    try {
        res.setHeader('Cache-Control', 'no-store');
        const events = await EventsGridService.getAllEventsGrid({ includeDrafts: true });
        res.status(200).json({
            success: true,
            data: events,
            message: 'Admin events fetched successfully',
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const getEventGridById = async (req, res) => {
    try {
        const { id } = req.params;
        const event = await EventsGridService.getEventGridById(id, { includeDrafts: false });
        if (!event) {
            return res.status(404).json({ success: false, message: 'Event not found' });
        }
        res.status(200).json({
            success: true,
            data: event,
            message: 'Event fetched successfully',
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const createEventGrid = async (req, res) => {
    try {
        const {
            title,
            subtitle,
            slug,
            date,
            time,
            venue,
            shortDescription,
            description,
            spanTwoCols,
            image: textImage,
            status,
            publicationStatus,
            eventSection,
            featuredOnHome,
            isUpcoming,
            isPublished,
            exploreUrl,
            registrationUrl,
            order,
        } = req.body || {};

        if (!title || !String(title).trim()) {
            return res.status(400).json({ success: false, message: 'Event title is required' });
        }

        let imageUrl = sanitizeUrl(textImage || '');
        if (req.file) {
            const uploadResult = await uploadToCloudinary(req.file.buffer, 'svasc/events/grid', 'image');
            imageUrl = uploadResult.secure_url;
        }

        if (!imageUrl) {
            return res.status(400).json({ success: false, message: 'Event poster or image is required' });
        }

        const currentCount = await EventsGridService.getEventGridCount();
        const sectionVal = VALID_SECTIONS.has(eventSection) ? eventSection : 'campus';
        const pubState = resolvePublicationState({ publicationStatus, isPublished }, true);

        const event = await EventsGridService.createEventGrid({
            title: String(title).trim(),
            subtitle: subtitle !== undefined ? String(subtitle).trim() : '',
            slug: slug ? EventsGridService.toSlug(slug) : EventsGridService.toSlug(title),
            date: date !== undefined ? String(date).trim() : '',
            time: time !== undefined ? String(time).trim() : '',
            venue: venue !== undefined ? String(venue).trim() : '',
            shortDescription: shortDescription !== undefined ? String(shortDescription) : '',
            description: description || shortDescription || '',
            image: imageUrl,
            status: status !== undefined && String(status).trim() ? String(status).trim() : 'Upcoming',
            publicationStatus: pubState.publicationStatus,
            eventSection: sectionVal,
            featuredOnHome: parseBool(featuredOnHome, false),
            isUpcoming: parseBool(isUpcoming, true),
            isPublished: pubState.isPublished,
            exploreUrl: sanitizeUrl(exploreUrl || ''),
            registrationUrl: sanitizeUrl(registrationUrl || ''),
            spanTwoCols: parseBool(spanTwoCols, false),
            order: order !== undefined && order !== '' && !Number.isNaN(Number(order)) ? Number(order) : currentCount,
        });

        res.status(201).json({
            success: true,
            data: event,
            message: 'Event created successfully',
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const updateEventGrid = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            title,
            subtitle,
            slug,
            date,
            time,
            venue,
            shortDescription,
            description,
            spanTwoCols,
            image: textImage,
            status,
            publicationStatus,
            eventSection,
            featuredOnHome,
            isUpcoming,
            isPublished,
            exploreUrl,
            registrationUrl,
            order,
        } = req.body || {};

        const updateData = {};
        if (title !== undefined) updateData.title = String(title).trim();
        if (subtitle !== undefined) updateData.subtitle = String(subtitle).trim();
        if (slug !== undefined) updateData.slug = EventsGridService.toSlug(slug);
        if (date !== undefined) updateData.date = String(date).trim();
        if (time !== undefined) updateData.time = String(time).trim();
        if (venue !== undefined) updateData.venue = String(venue).trim();
        if (shortDescription !== undefined) updateData.shortDescription = String(shortDescription);
        if (description !== undefined) updateData.description = description;
        if (status !== undefined) updateData.status = String(status).trim() || 'Upcoming';
        if (eventSection !== undefined && VALID_SECTIONS.has(eventSection)) {
            updateData.eventSection = eventSection;
        }
        if (featuredOnHome !== undefined) updateData.featuredOnHome = parseBool(featuredOnHome, false);
        if (isUpcoming !== undefined) updateData.isUpcoming = parseBool(isUpcoming, true);
        if (publicationStatus !== undefined || isPublished !== undefined) {
            const pubState = resolvePublicationState({ publicationStatus, isPublished }, true);
            updateData.publicationStatus = pubState.publicationStatus;
            updateData.isPublished = pubState.isPublished;
        }
        if (exploreUrl !== undefined) updateData.exploreUrl = sanitizeUrl(exploreUrl);
        if (registrationUrl !== undefined) updateData.registrationUrl = sanitizeUrl(registrationUrl);
        if (spanTwoCols !== undefined) updateData.spanTwoCols = parseBool(spanTwoCols, false);
        if (order !== undefined && order !== '' && !Number.isNaN(Number(order))) {
            updateData.order = Number(order);
        }

        if (req.file) {
            const uploadResult = await uploadToCloudinary(req.file.buffer, 'svasc/events/grid', 'image');
            updateData.image = uploadResult.secure_url;
        } else if (textImage !== undefined && String(textImage).trim() !== '') {
            updateData.image = sanitizeUrl(textImage);
        }

        const updatedEvent = await EventsGridService.updateEventGrid(id, updateData);
        if (!updatedEvent) {
            return res.status(404).json({ success: false, message: 'Event not found' });
        }

        res.status(200).json({
            success: true,
            data: updatedEvent,
            message: 'Event updated successfully',
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const setEventGridPublishStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const explicitStatus = req.body?.publicationStatus
            ? String(req.body.publicationStatus).trim().toLowerCase()
            : null;
        if (explicitStatus && !VALID_PUB_STATUSES.has(explicitStatus)) {
            return res.status(400).json({ success: false, message: 'Invalid publicationStatus.' });
        }
        const isPublished = explicitStatus
            ? explicitStatus === 'published'
            : parseBool(req.body?.isPublished, undefined);
        if (typeof isPublished !== 'boolean') {
            return res.status(400).json({ success: false, message: 'isPublished boolean or publicationStatus is required.' });
        }

        const updated = await EventsGridService.setEventGridPublishStatus(id, isPublished, explicitStatus);
        if (!updated) {
            return res.status(404).json({ success: false, message: 'Event not found' });
        }

        res.status(200).json({
            success: true,
            data: updated,
            message: updated.publicationStatus === 'published'
                ? 'Event published successfully'
                : updated.publicationStatus === 'draft'
                    ? 'Event saved as draft'
                    : 'Event unpublished successfully',
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const reorderEventsGrid = async (req, res) => {
    try {
        const orderedIds = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds : [];
        if (!orderedIds.length) {
            return res.status(400).json({ success: false, message: 'orderedIds array is required.' });
        }
        const events = await EventsGridService.reorderEventsGrid(orderedIds);
        res.status(200).json({
            success: true,
            data: events,
            message: 'Events reordered successfully',
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const deleteEventGrid = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedEvent = await EventsGridService.deleteEventGrid(id);
        if (!deletedEvent) {
            return res.status(404).json({ success: false, message: 'Event not found' });
        }
        res.status(200).json({ success: true, message: 'Event deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
    getAllEventsGrid,
    getAllEventsGridAdmin,
    getEventGridById,
    createEventGrid,
    updateEventGrid,
    setEventGridPublishStatus,
    reorderEventsGrid,
    deleteEventGrid,
};
