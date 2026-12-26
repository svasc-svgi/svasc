const ActivitiesService = require('../services/activities.service');
const { uploadToCloudinary } = require('../middlewares/uploadMiddleware');
const { verifyAdminToken } = require('../utils/adminAuth');

const findUploadedFile = (req, fieldname) => {
    if (!req) return null;
    if (req.file && req.file.fieldname === fieldname) return req.file;
    if (req.files) {
        if (Array.isArray(req.files)) {
            return req.files.find((f) => f.fieldname === fieldname) || null;
        }
        if (req.files[fieldname]) {
            return Array.isArray(req.files[fieldname]) ? req.files[fieldname][0] : req.files[fieldname];
        }
    }
    return null;
};

const parseBoolean = (val, fallback = false) => {
    if (val === undefined || val === null || val === '') return fallback;
    if (typeof val === 'boolean') return val;
    const lower = String(val).trim().toLowerCase();
    if (lower === 'true' || lower === '1' || lower === 'published') return true;
    if (lower === 'false' || lower === '0' || lower === 'draft') return false;
    return fallback;
};

const parseJsonArray = (val, fallback = []) => {
    if (Array.isArray(val)) return val;
    if (typeof val === 'string' && val.trim()) {
        try {
            const parsed = JSON.parse(val);
            return Array.isArray(parsed) ? parsed : fallback;
        } catch {
            return fallback;
        }
    }
    return fallback;
};

const sanitizeUrl = (raw) => {
    if (typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
    return trimmed;
};

const hasValidAdminAuth = (req) => {
    const authHeader = req.headers?.authorization || '';
    if (authHeader.toLowerCase().startsWith('bearer ')) {
        const res = verifyAdminToken(authHeader.slice(7).trim());
        if (res.valid) return true;
    }
    const apiKeyHeader = req.headers?.['x-admin-key'];
    if (typeof apiKeyHeader === 'string' && apiKeyHeader.trim()) {
        const res = verifyAdminToken(apiKeyHeader.trim());
        if (res.valid) return true;
        const envKey = process.env.ADMIN_API_KEY && process.env.ADMIN_API_KEY.trim();
        if (envKey && apiKeyHeader.trim() === envKey) return true;
    }
    return false;
};

const normalizeMembers = (members) =>
    parseJsonArray(members, [])
        .filter((m) => m && typeof m === 'object')
        .map((m) => ({
            name: (m.name || '').trim(),
            designation: (m.designation || '').trim(),
            category: (m.category || '').trim(),
            phone: (m.phone || '').trim(),
            email: (m.email || '').trim(),
        }));

const normalizeRoles = (roles) =>
    parseJsonArray(roles, [])
        .filter((r) => r && typeof r === 'object')
        .map((r) => ({
            role: (r.role || '').trim(),
            responsibility: (r.responsibility || '').trim(),
        }));

const normalizeLinks = (links) =>
    parseJsonArray(links, [])
        .filter((l) => l && typeof l === 'object' && (l.label || l.url))
        .map((l) => ({
            label: (l.label || '').trim(),
            url: sanitizeUrl(l.url || ''),
        }))
        .filter((l) => l.url);

const normalizeGallery = (gallery) =>
    parseJsonArray(gallery, [])
        .filter((g) => g && typeof g === 'object' && (g.image || g.title))
        .map((g) => ({
            title: (g.title || '').trim(),
            category: (g.category || '').trim(),
            date: (g.date || '').trim(),
            image: sanitizeUrl(g.image || ''),
            description: g.description || '',
        }));

const buildCardPayload = (c, imageUrl, existingCard, defaultOrder = 0) => {
    const payload = {
        title: (c.title !== undefined ? c.title : (existingCard?.title || '')).trim(),
        slug: c.slug !== undefined ? ActivitiesService.toSlug(c.slug) : (existingCard?.slug || ''),
        link: c.link !== undefined ? sanitizeUrl(c.link) : (existingCard?.link || ''),
        shortDescription: c.shortDescription !== undefined ? c.shortDescription : (existingCard?.shortDescription || ''),
        fullDescription: c.fullDescription !== undefined ? c.fullDescription : (existingCard?.fullDescription || ''),
        description: c.description !== undefined ? c.description : (c.rawDescription !== undefined ? c.rawDescription : (existingCard?.description || '')),
        intro: c.intro !== undefined ? c.intro : (existingCard?.intro || ''),
        motto: c.motto !== undefined ? c.motto : (existingCard?.motto || ''),
        mode: c.mode === 'html' ? 'html' : (c.mode === 'structured' ? 'structured' : (existingCard?.mode || 'structured')),
        image: sanitizeUrl(imageUrl) || existingCard?.image || '/cell.JPG',
        contactEmail: c.contactEmail !== undefined ? String(c.contactEmail).trim() : (existingCard?.contactEmail || ''),
        contactPhone: c.contactPhone !== undefined ? String(c.contactPhone).trim() : (existingCard?.contactPhone || ''),
        websiteUrl: c.websiteUrl !== undefined ? sanitizeUrl(c.websiteUrl) : (existingCard?.websiteUrl || ''),
        links: c.links !== undefined ? normalizeLinks(c.links) : (existingCard?.links || []),
        isPublished: c.isPublished !== undefined
            ? parseBoolean(c.isPublished, true)
            : (existingCard?.isPublished !== undefined ? existingCard.isPublished : true),
        order: c.order !== undefined && c.order !== '' && !Number.isNaN(Number(c.order))
            ? Number(c.order)
            : (typeof existingCard?.order === 'number' ? existingCard.order : defaultOrder),
        vision: c.vision !== undefined ? c.vision : (existingCard?.vision || ''),
        mission: c.mission !== undefined ? c.mission : (existingCard?.mission || ''),
        objectives: c.objectives !== undefined ? c.objectives : (existingCard?.objectives || ''),
        showRoles: c.showRoles !== undefined ? parseBoolean(c.showRoles, false) : Boolean(existingCard?.showRoles),
        roles: c.roles !== undefined ? normalizeRoles(c.roles) : (existingCard?.roles || []),
        showMembers: c.showMembers !== undefined ? parseBoolean(c.showMembers, false) : Boolean(existingCard?.showMembers),
        memberFormat: c.memberFormat === 'list' ? 'list' : (c.memberFormat === 'table' ? 'table' : (existingCard?.memberFormat || 'table')),
        membersTitle: c.membersTitle !== undefined ? c.membersTitle : (existingCard?.membersTitle || ''),
        membersSubtitle: c.membersSubtitle !== undefined ? c.membersSubtitle : (existingCard?.membersSubtitle || ''),
        coordinator: c.coordinator !== undefined ? c.coordinator : (existingCard?.coordinator || ''),
        memberList: c.memberList !== undefined ? c.memberList : (existingCard?.memberList || ''),
        members: c.members !== undefined ? normalizeMembers(c.members) : (existingCard?.members || []),
        galleryTitle: c.galleryTitle !== undefined ? c.galleryTitle : (existingCard?.galleryTitle || ''),
        gallerySubtitle: c.gallerySubtitle !== undefined ? c.gallerySubtitle : (existingCard?.gallerySubtitle || ''),
        gallery: c.gallery !== undefined ? normalizeGallery(c.gallery) : (existingCard?.gallery || []),
        extraSections: c.extraSections !== undefined
            ? parseJsonArray(c.extraSections, [])
            : (existingCard?.extraSections || []),
    };

    if (existingCard && existingCard._id) {
        payload._id = existingCard._id;
    }

    return payload;
};

const getAllActivities = async (req, res) => {
    try {
        const activities = await ActivitiesService.getAllActivities({ includeDrafts: false });
        res.status(200).json({ success: true, data: activities, message: 'Activities fetched successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const getAllActivitiesAdmin = async (req, res) => {
    try {
        res.setHeader('Cache-Control', 'no-store');
        const activities = await ActivitiesService.getAllActivities({ includeDrafts: true });
        res.status(200).json({ success: true, data: activities, message: 'Admin activities fetched successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const getActivityById = async (req, res) => {
    try {
        const { id } = req.params;
        const previewRequested = req.query?.preview === '1' || req.query?.preview === 'true';
        const includeDrafts = previewRequested && hasValidAdminAuth(req);
        if (includeDrafts) {
            res.setHeader('Cache-Control', 'no-store');
        }
        const activity = await ActivitiesService.getActivityById(id, { includeDrafts });
        if (!activity) return res.status(404).json({ success: false, message: 'Activity not found' });
        res.status(200).json({ success: true, data: activity, message: 'Activity fetched successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const createActivity = async (req, res) => {
    try {
        const {
            category,
            categoryMode,
            intro,
            vision,
            mission,
            clubsSummary,
            objectives,
            description,
            bannerImageUrl,
            cardsData,
            cardTitles,
            cardDescriptions,
            isPublished,
            slug,
        } = req.body;

        const trimmedCategory = (category || '').trim();
        if (!trimmedCategory) {
            return res.status(400).json({ success: false, message: 'Category name is required.' });
        }

        const existingCategories = await ActivitiesService.getAllActivities({ includeDrafts: true });
        const duplicate = existingCategories.find(
            (a) => (a.category || '').trim().toLowerCase() === trimmedCategory.toLowerCase()
        );
        if (duplicate) {
            return res.status(409).json({
                success: false,
                message: `Category "${trimmedCategory}" already exists. Please edit the existing category instead of creating a duplicate.`,
            });
        }

        const currentCount = await ActivitiesService.getActivityCount();

        let bannerImage = sanitizeUrl(bannerImageUrl || '');
        const bannerFile = findUploadedFile(req, 'bannerImage');
        if (bannerFile && bannerFile.buffer) {
            const uploadResult = await uploadToCloudinary(bannerFile.buffer, 'svasc/activities/banners', 'image');
            bannerImage = uploadResult.secure_url;
        }

        const catSlug = slug ? ActivitiesService.toSlug(slug) : ActivitiesService.getCategorySlug({ category: trimmedCategory });
        let cards = [];
        if (cardsData) {
            const parsedCards = parseJsonArray(cardsData, []);
            for (let i = 0; i < parsedCards.length; i++) {
                const c = parsedCards[i];
                if (!c || !(c.title || '').trim()) continue;
                let cardImg = sanitizeUrl(c.image || '');
                const cardFile = findUploadedFile(req, `cardImage_${i}`);
                if (cardFile && cardFile.buffer) {
                    const uploadResult = await uploadToCloudinary(cardFile.buffer, 'svasc/activities/cards', 'image');
                    cardImg = uploadResult.secure_url;
                }
                const payload = buildCardPayload(c, cardImg || '/cell.JPG', null, i);
                payload.slug = ActivitiesService.ensureUniqueCardSlug(cards, payload.slug || payload.title);
                if (!payload.link) payload.link = `/activities/${catSlug}/${payload.slug}`;
                cards.push(payload);
            }
        } else if (req.files) {
            const parsedCardTitles = parseJsonArray(cardTitles, []);
            const parsedCardDescriptions = parseJsonArray(cardDescriptions, []);
            const cardFiles = Array.isArray(req.files) ? req.files.filter((f) => f.fieldname === 'cardImages') : (req.files.cardImages || []);
            for (let index = 0; index < cardFiles.length; index++) {
                const file = cardFiles[index];
                const uploadResult = await uploadToCloudinary(file.buffer, 'svasc/activities/cards', 'image');
                const title = (parsedCardTitles[index] || '').trim();
                const uniqueSlug = ActivitiesService.ensureUniqueCardSlug(cards, title || `card-${index + 1}`);
                cards.push({
                    title,
                    slug: uniqueSlug,
                    link: `/activities/${catSlug}/${uniqueSlug}`,
                    description: parsedCardDescriptions[index] || '',
                    image: uploadResult.secure_url,
                    isPublished: true,
                    order: index,
                });
            }
        }

        const activity = await ActivitiesService.createActivity({
            category: trimmedCategory,
            slug: catSlug,
            isPublished: parseBoolean(isPublished, true),
            categoryMode: categoryMode === 'html' ? 'html' : 'structured',
            intro: intro || '',
            vision: vision || '',
            mission: mission || '',
            clubsSummary: clubsSummary || '',
            objectives: objectives || '',
            description: description || '',
            bannerImage: bannerImage || '/cell.JPG',
            cards,
            order: currentCount,
        });

        res.status(201).json({ success: true, data: activity, message: 'Activity created successfully' });
    } catch (error) {
        console.error('Error creating activity:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

const matchExistingCard = (oldCards = [], incoming = {}, fallbackIndex = -1) => {
    if (incoming._id) {
        const byId = oldCards.find((oc) => oc._id && String(oc._id) === String(incoming._id));
        if (byId) return byId;
    }
    if (incoming.slug) {
        const bySlug = oldCards.find((oc) => ActivitiesService.getCardSlug(oc) === ActivitiesService.toSlug(incoming.slug));
        if (bySlug) return bySlug;
    }
    if (incoming.title) {
        const titleLower = String(incoming.title).trim().toLowerCase();
        const byTitle = oldCards.find((oc) => (oc.title || '').trim().toLowerCase() === titleLower);
        if (byTitle) return byTitle;
    }
    if (fallbackIndex >= 0 && oldCards[fallbackIndex]) return oldCards[fallbackIndex];
    return null;
};

const updateActivity = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            category,
            categoryMode,
            intro,
            vision,
            mission,
            clubsSummary,
            objectives,
            description,
            bannerImageUrl,
            cardsData,
            cardTitles,
            cardDescriptions,
            isPublished,
            slug,
        } = req.body;

        const oldActivity = await ActivitiesService.getActivityById(id, { includeDrafts: true });
        if (!oldActivity) return res.status(404).json({ success: false, message: 'Activity not found' });

        const updateData = {};
        if (category !== undefined) updateData.category = String(category).trim();
        if (slug !== undefined) updateData.slug = ActivitiesService.toSlug(slug);
        if (isPublished !== undefined) updateData.isPublished = parseBoolean(isPublished, true);
        if (categoryMode !== undefined) updateData.categoryMode = categoryMode === 'html' ? 'html' : 'structured';
        if (intro !== undefined) updateData.intro = intro;
        if (vision !== undefined) updateData.vision = vision;
        if (mission !== undefined) updateData.mission = mission;
        if (clubsSummary !== undefined) updateData.clubsSummary = clubsSummary;
        if (objectives !== undefined) updateData.objectives = objectives;
        if (description !== undefined) updateData.description = description;

        const bannerFile = findUploadedFile(req, 'bannerImage');
        if (bannerFile && bannerFile.buffer) {
            const uploadResult = await uploadToCloudinary(bannerFile.buffer, 'svasc/activities/banners', 'image');
            updateData.bannerImage = uploadResult.secure_url;
        } else if (bannerImageUrl) {
            updateData.bannerImage = sanitizeUrl(bannerImageUrl);
        }

        const catSlug = updateData.slug || ActivitiesService.getCategorySlug({ category: updateData.category || oldActivity.category, slug: oldActivity.slug });

        if (cardsData !== undefined) {
            const parsedCards = parseJsonArray(cardsData, []);
            const updatedCards = [];
            for (let i = 0; i < parsedCards.length; i++) {
                const c = parsedCards[i];
                if (!c || !(c.title || '').trim()) continue;
                const existingCard = matchExistingCard(oldActivity.cards || [], c, i);
                let cardImg = sanitizeUrl(c.image || '');
                const cardFile = findUploadedFile(req, `cardImage_${i}`);
                if (cardFile && cardFile.buffer) {
                    const uploadResult = await uploadToCloudinary(cardFile.buffer, 'svasc/activities/cards', 'image');
                    cardImg = uploadResult.secure_url;
                } else if (!cardImg) {
                    cardImg = existingCard?.image || '/cell.JPG';
                }

                const payload = buildCardPayload(c, cardImg, existingCard, i);
                payload.slug = ActivitiesService.ensureUniqueCardSlug(updatedCards, payload.slug || payload.title);
                if (!payload.link) payload.link = `/activities/${catSlug}/${payload.slug}`;
                updatedCards.push(payload);
            }
            updateData.cards = updatedCards;
        } else if (req.files) {
            const parsedCardTitles = parseJsonArray(cardTitles, []);
            const parsedCardDescriptions = parseJsonArray(cardDescriptions, []);
            const cardFiles = Array.isArray(req.files) ? req.files.filter((f) => f.fieldname === 'cardImages') : (req.files.cardImages || []);
            if (cardFiles.length > 0) {
                const uploadedCards = [];
                for (let index = 0; index < cardFiles.length; index++) {
                    const file = cardFiles[index];
                    const uploadResult = await uploadToCloudinary(file.buffer, 'svasc/activities/cards', 'image');
                    const title = (parsedCardTitles[index] || '').trim();
                    const uniqueSlug = ActivitiesService.ensureUniqueCardSlug(uploadedCards, title || `card-${index + 1}`);
                    uploadedCards.push({
                        title,
                        slug: uniqueSlug,
                        link: `/activities/${catSlug}/${uniqueSlug}`,
                        description: parsedCardDescriptions[index] || '',
                        image: uploadResult.secure_url,
                        isPublished: true,
                        order: index,
                    });
                }
                updateData.cards = uploadedCards;
            }
        }

        const updatedActivity = await ActivitiesService.updateActivity(oldActivity._id, updateData);
        res.status(200).json({ success: true, data: updatedActivity, message: 'Activity updated successfully' });
    } catch (error) {
        console.error('Error updating activity:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

const deleteActivity = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedActivity = await ActivitiesService.deleteActivity(id);
        if (!deletedActivity) return res.status(404).json({ success: false, message: 'Activity not found' });
        res.status(200).json({ success: true, message: 'Activity deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ── Card-level CRUD endpoints ───────────────────────────────────────────────

const createCard = async (req, res) => {
    try {
        const { categoryId } = req.params;
        const body = req.body || {};
        const title = (body.title || '').trim();
        if (!title) {
            return res.status(400).json({ success: false, message: 'Card title is required.' });
        }

        let imageUrl = sanitizeUrl(body.image || body.imageUrl || '');
        const imageFile = findUploadedFile(req, 'image') || findUploadedFile(req, 'cardImage');
        if (imageFile && imageFile.buffer) {
            const uploadResult = await uploadToCloudinary(imageFile.buffer, 'svasc/activities/cards', 'image');
            imageUrl = uploadResult.secure_url;
        }

        const payload = buildCardPayload(
            {
                ...body,
                title,
                isPublished: parseBoolean(body.isPublished, false),
            },
            imageUrl || '/cell.JPG',
            null,
            body.order !== undefined ? Number(body.order) : undefined
        );

        const result = await ActivitiesService.addCardToCategory(categoryId, payload);
        if (result.error === 'CATEGORY_NOT_FOUND') {
            return res.status(404).json({ success: false, message: 'Parent category not found.' });
        }
        if (result.error === 'DUPLICATE_CARD_TITLE' || result.error === 'DUPLICATE_CARD_SLUG') {
            return res.status(409).json({ success: false, message: result.message });
        }

        return res.status(201).json({
            success: true,
            data: result.card,
            category: result.category,
            message: result.card.isPublished ? 'Card created and published successfully.' : 'Card saved as draft successfully.',
        });
    } catch (error) {
        console.error('Error creating activity card:', error);
        return res.status(500).json({ success: false, message: error.message });
    }
};

const updateCard = async (req, res) => {
    try {
        const { categoryId, cardIdOrSlug } = req.params;
        const body = req.body || {};

        let uploadedImageUrl = null;
        const imageFile = findUploadedFile(req, 'image') || findUploadedFile(req, 'cardImage');
        if (imageFile && imageFile.buffer) {
            const uploadResult = await uploadToCloudinary(imageFile.buffer, 'svasc/activities/cards', 'image');
            uploadedImageUrl = uploadResult.secure_url;
        }

        const result = await ActivitiesService.updateCardInCategory(categoryId, cardIdOrSlug, (existingCard) => {
            const incomingImage = uploadedImageUrl || sanitizeUrl(body.image || body.imageUrl || '') || existingCard.image || '/cell.JPG';
            return buildCardPayload(body, incomingImage, existingCard);
        });

        if (result.error === 'CATEGORY_NOT_FOUND') {
            return res.status(404).json({ success: false, message: 'Parent category not found.' });
        }
        if (result.error === 'CARD_NOT_FOUND') {
            return res.status(404).json({ success: false, message: 'Card not found in this category.' });
        }
        if (result.error === 'TITLE_REQUIRED') {
            return res.status(400).json({ success: false, message: 'Card title is required.' });
        }
        if (result.error === 'DUPLICATE_CARD_TITLE' || result.error === 'DUPLICATE_CARD_SLUG') {
            return res.status(409).json({ success: false, message: result.message });
        }

        return res.status(200).json({
            success: true,
            data: result.card,
            category: result.category,
            message: 'Card updated successfully.',
        });
    } catch (error) {
        console.error('Error updating activity card:', error);
        return res.status(500).json({ success: false, message: error.message });
    }
};

const setCardPublishStatus = async (req, res) => {
    try {
        const { categoryId, cardIdOrSlug } = req.params;
        const isPublished = parseBoolean(req.body?.isPublished, undefined);
        if (typeof isPublished !== 'boolean') {
            return res.status(400).json({ success: false, message: 'isPublished boolean is required.' });
        }

        const result = await ActivitiesService.setCardPublishStatus(categoryId, cardIdOrSlug, isPublished);
        if (result.error === 'CATEGORY_NOT_FOUND') {
            return res.status(404).json({ success: false, message: 'Parent category not found.' });
        }
        if (result.error === 'CARD_NOT_FOUND') {
            return res.status(404).json({ success: false, message: 'Card not found.' });
        }

        return res.status(200).json({
            success: true,
            data: result.card,
            category: result.category,
            message: isPublished ? 'Card published successfully.' : 'Card unpublished (moved to draft).',
        });
    } catch (error) {
        console.error('Error updating card publish status:', error);
        return res.status(500).json({ success: false, message: error.message });
    }
};

const reorderCards = async (req, res) => {
    try {
        const { categoryId } = req.params;
        const orderedIds = parseJsonArray(req.body?.orderedIds, []);
        if (!orderedIds.length) {
            return res.status(400).json({ success: false, message: 'orderedIds array is required.' });
        }

        const result = await ActivitiesService.reorderCardsInCategory(categoryId, orderedIds);
        if (result.error === 'CATEGORY_NOT_FOUND') {
            return res.status(404).json({ success: false, message: 'Parent category not found.' });
        }

        return res.status(200).json({
            success: true,
            data: result.category,
            message: 'Cards reordered successfully.',
        });
    } catch (error) {
        console.error('Error reordering cards:', error);
        return res.status(500).json({ success: false, message: error.message });
    }
};

const deleteCard = async (req, res) => {
    try {
        const { categoryId, cardIdOrSlug } = req.params;
        const result = await ActivitiesService.deleteCardFromCategory(categoryId, cardIdOrSlug);
        if (result.error === 'CATEGORY_NOT_FOUND') {
            return res.status(404).json({ success: false, message: 'Parent category not found.' });
        }
        if (result.error === 'CARD_NOT_FOUND') {
            return res.status(404).json({ success: false, message: 'Card not found.' });
        }

        return res.status(200).json({
            success: true,
            data: result.removedCard,
            category: result.category,
            message: 'Card deleted successfully.',
        });
    } catch (error) {
        console.error('Error deleting activity card:', error);
        return res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
    getAllActivities,
    getAllActivitiesAdmin,
    getActivityById,
    createActivity,
    updateActivity,
    deleteActivity,
    createCard,
    updateCard,
    setCardPublishStatus,
    reorderCards,
    deleteCard,
};
