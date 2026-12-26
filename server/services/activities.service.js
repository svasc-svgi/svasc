const Activities = require('../models/activities.model');
const fs = require('fs');
const path = require('path');

const aliasMap = {
    'iqac': 'internal quality assurance cell',
    'nss': 'national service scheme',
    'yrc': 'youth red cross',
    'iiedc': 'institution innovation',
    'edc': 'institution innovation',
    'innovation': 'institution innovation',
    'innovation-entrepreneurship': 'institution innovation',
    'swayam': 'swayam',
    'nptel': 'swayam',
    'swayam-nptel': 'swayam',
    'jci': 'junior jci',
    'junior-jci-wing': 'junior jci',
    'rnd': 'research and development',
    'r-and-d': 'research and development',
    'research-development-cell': 'research and development',
    'wec': 'women empowerment',
    'women': 'women empowerment',
    'ragging': 'anti ragging',
    'anti-ragging': 'anti ragging',
    'anti-ragging-cell': 'anti ragging',
    'grievance': 'internal grievances',
    'grievances': 'internal grievances',
    'grievance-redressal-committee': 'internal grievances',
    'internal-grievance': 'internal grievances',
    'internal-grievances-committee': 'internal grievances',
    'media': 'social media',
    'media-cell': 'social media',
    'placement': 'placement',
    'placement-training-cell': 'placement',
    'physical-education': 'physical education',
    'sports': 'physical education',
    'voter': 'voter literacy',
    'voter-literacy-club': 'voter literacy',
    'rotaract': 'rotaract',
    'rotaract-club': 'rotaract',
    'fine-arts': 'fine arts',
    'fine-arts-club': 'fine arts',
    'eco': 'eco club',
    'eco-club': 'eco club',
    'anti-drug': 'anti drug',
    'anti-drug-club': 'anti drug',
    'red-ribbon': 'red ribbon',
    'red-ribbon-club': 'red ribbon',
    'literary': 'literary',
    'literary-club': 'literary',
    'exam': 'exam cell',
    'exam-cell': 'exam cell'
};

const toSlug = (s) => (s || '').toString().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const toCleanWords = (s) => (s || '').toString().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const isObjectId = (val) => typeof val === 'string' && /^[0-9a-fA-F]{24}$/.test(val.trim());

const getCategorySlug = (cat) => {
    if (!cat) return '';
    if (cat.slug && cat.slug.trim()) return toSlug(cat.slug);
    const catLower = (cat.category || '').toLowerCase();
    if (catLower.includes('college club')) return 'college-club';
    if (catLower.includes('cell')) return 'svasc-cells';
    if (catLower.includes('committee')) return 'committee';
    if (catLower.includes('professional') || catLower.includes('wing')) return 'professional-wings';
    return toSlug(cat.category);
};

const getCardSlug = (card) => {
    if (!card) return '';
    if (card.slug && card.slug.trim()) return toSlug(card.slug);
    if (card.link && card.link.trim()) {
        const lastSeg = card.link.split('/').filter(Boolean).pop();
        if (lastSeg) return toSlug(lastSeg);
    }
    return toSlug(card.title);
};

const sortCards = (cards = []) => {
    return [...cards].sort((a, b) => {
        const oa = typeof a.order === 'number' ? a.order : Number.MAX_SAFE_INTEGER;
        const ob = typeof b.order === 'number' ? b.order : Number.MAX_SAFE_INTEGER;
        if (oa !== ob) return oa - ob;
        return 0;
    });
};

const decorateCard = (card, cat) => {
    const plain = card && typeof card.toObject === 'function' ? card.toObject() : { ...card };
    const cardSlug = getCardSlug(plain);
    const catSlug = getCategorySlug(cat);
    return {
        ...plain,
        slug: cardSlug,
        link: (plain.link && plain.link.trim())
            ? (plain.link.startsWith('/') || plain.link.startsWith('http') ? plain.link.trim() : `/${plain.link.trim()}`)
            : (catSlug && cardSlug ? `/activities/${catSlug}/${cardSlug}` : `/${cardSlug}`),
        isPublished: plain.isPublished !== false,
    };
};

const formatCategoryOutput = (cat, { includeDrafts = false } = {}) => {
    const plain = cat && typeof cat.toObject === 'function' ? cat.toObject() : { ...cat };
    const catSlug = getCategorySlug(plain);
    const rawCards = Array.isArray(plain.cards) ? plain.cards : [];
    const filteredCards = includeDrafts
        ? rawCards
        : rawCards.filter((c) => c && c.isPublished !== false);
    return {
        ...plain,
        slug: catSlug,
        isPublished: plain.isPublished !== false,
        cards: sortCards(filteredCards).map((c) => decorateCard(c, plain)),
    };
};

const deleteLocalUploadIfLocal = (imageUrl) => {
    if (!imageUrl || typeof imageUrl !== 'string') return;
    if (/^https?:\/\//i.test(imageUrl)) return;
    const normalized = imageUrl.replace(/\\/g, '/');
    if (!normalized.startsWith('/uploads/') && !normalized.startsWith('uploads/')) return;
    const filename = path.basename(normalized);
    if (!filename || filename === '.' || filename === '..') return;
    const fullPath = path.join(__dirname, '..', 'uploads', filename);
    if (fs.existsSync(fullPath)) {
        try {
            fs.unlinkSync(fullPath);
        } catch (err) {
            console.warn('Could not remove local upload:', fullPath, err.message);
        }
    }
};

const getAllActivities = async ({ includeDrafts = false } = {}) => {
    const docs = await Activities.find().sort({ order: 1, createdAt: -1 }).lean();
    const visibleDocs = includeDrafts
        ? docs
        : docs.filter((cat) => cat && cat.isPublished !== false);
    return visibleDocs.map((cat) => formatCategoryOutput(cat, { includeDrafts }));
};

const cardMatchesIdentifier = (card, identifier) => {
    if (!card || !identifier) return false;
    const rawId = String(identifier).trim();
    if (card._id && String(card._id) === rawId) return true;
    const normInput = toSlug(rawId);
    const cardSlug = getCardSlug(card);
    const titleSlug = toSlug(card.title);
    const linkLastSeg = card.link ? toSlug(card.link.split('/').filter(Boolean).pop()) : '';
    const linkFullSlug = toSlug(card.link);
    return (
        (normInput && cardSlug === normInput) ||
        (normInput && titleSlug === normInput) ||
        (normInput && linkLastSeg === normInput) ||
        (normInput && linkFullSlug === normInput)
    );
};

const getActivityById = async (idOrSlug, { includeDrafts = false } = {}) => {
    if (!idOrSlug) return null;
    const raw = String(idOrSlug).trim();

    if (isObjectId(raw)) {
        const byId = await Activities.findById(raw).lean();
        if (byId) {
            if (!includeDrafts && byId.isPublished === false) return null;
            return formatCategoryOutput(byId, { includeDrafts });
        }

        // Also allow direct lookup by card _id
        const parentOfCard = await Activities.findOne({ 'cards._id': raw }).lean();
        if (parentOfCard) {
            if (!includeDrafts && parentOfCard.isPublished === false) return null;
            const foundCard = (parentOfCard.cards || []).find((c) => String(c._id) === raw);
            if (!foundCard) return null;
            if (!includeDrafts && foundCard.isPublished === false) return null;
            const formatted = formatCategoryOutput(parentOfCard, { includeDrafts });
            formatted.matchedCard = decorateCard(foundCard, parentOfCard);
            return formatted;
        }
    }

    const allActivities = await Activities.find().sort({ order: 1, createdAt: -1 }).lean();
    if (!allActivities || allActivities.length === 0) return null;

    const candidateCats = includeDrafts
        ? allActivities
        : allActivities.filter((cat) => cat && cat.isPublished !== false);

    const normInput = toSlug(raw);
    const cleanInput = toCleanWords(raw);
    const aliasTarget = aliasMap[normInput] || aliasMap[cleanInput];

    // 1a. Exact card match (id / slug / title slug / link last segment)
    for (const cat of candidateCats) {
        const cardPool = includeDrafts
            ? (cat.cards || [])
            : (cat.cards || []).filter((c) => c && c.isPublished !== false);
        const exactCard = cardPool.find((c) => cardMatchesIdentifier(c, raw));
        if (exactCard) {
            const formatted = formatCategoryOutput(cat, { includeDrafts });
            formatted.matchedCard = decorateCard(exactCard, cat);
            return formatted;
        }
    }

    // 1b. Alias / fuzzy card match
    for (const cat of candidateCats) {
        const cardPool = includeDrafts
            ? (cat.cards || [])
            : (cat.cards || []).filter((c) => c && c.isPublished !== false);
        const fuzzyCard = cardPool.find((c) => {
            const cardClean = toCleanWords(c.title);
            return (
                (aliasTarget && cardClean.includes(aliasTarget)) ||
                (cleanInput.length > 3 && cardClean.includes(cleanInput)) ||
                (cardClean.length > 3 && cleanInput.includes(cardClean))
            );
        });
        if (fuzzyCard) {
            const formatted = formatCategoryOutput(cat, { includeDrafts });
            formatted.matchedCard = decorateCard(fuzzyCard, cat);
            return formatted;
        }
    }

    // 2. Category match
    const catMatch = candidateCats.find((item) => {
        const catSlug = getCategorySlug(item);
        const rawCatSlug = toSlug(item.category);
        const catClean = toCleanWords(item.category);
        return (
            catSlug === normInput ||
            rawCatSlug === normInput ||
            catClean === cleanInput ||
            (cleanInput.length > 2 && catClean.includes(cleanInput)) ||
            (normInput.length > 2 && rawCatSlug.includes(normInput))
        );
    });

    if (catMatch) {
        return formatCategoryOutput(catMatch, { includeDrafts });
    }

    return null;
};

const getRawCategoryByIdOrSlug = async (idOrSlug) => {
    if (!idOrSlug) return null;
    const raw = String(idOrSlug).trim();
    if (isObjectId(raw)) {
        const byId = await Activities.findById(raw);
        if (byId) return byId;
    }
    const normInput = toSlug(raw);
    const docs = await Activities.find().sort({ order: 1, createdAt: -1 });
    return docs.find((cat) => (
        getCategorySlug(cat) === normInput ||
        toSlug(cat.category) === normInput
    )) || null;
};

const getActivityCount = async () => {
    return await Activities.countDocuments();
};

const createActivity = async (data) => {
    const slug = data.slug ? toSlug(data.slug) : getCategorySlug({ category: data.category });
    const activity = new Activities({
        ...data,
        slug,
        isPublished: data.isPublished !== false,
    });
    const saved = await activity.save();
    return formatCategoryOutput(saved, { includeDrafts: true });
};

const updateActivity = async (id, data) => {
    const doc = await Activities.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    return doc ? formatCategoryOutput(doc, { includeDrafts: true }) : null;
};

const deleteActivity = async (id) => {
    const activity = await Activities.findById(id);
    if (activity) {
        deleteLocalUploadIfLocal(activity.bannerImage);
        if (activity.cards && activity.cards.length > 0) {
            activity.cards.forEach((card) => deleteLocalUploadIfLocal(card.image));
        }
    }
    return await Activities.findByIdAndDelete(id);
};

const ensureUniqueCardSlug = (cards, desiredSlug, excludeCardId = null) => {
    const base = toSlug(desiredSlug) || `card-${Date.now()}`;
    const used = new Set(
        (cards || [])
            .filter((c) => !excludeCardId || String(c._id) !== String(excludeCardId))
            .map((c) => getCardSlug(c))
            .filter(Boolean)
    );
    if (!used.has(base)) return base;
    let counter = 2;
    while (used.has(`${base}-${counter}`)) counter += 1;
    return `${base}-${counter}`;
};

const addCardToCategory = async (categoryIdOrSlug, cardPayload) => {
    const cat = await getRawCategoryByIdOrSlug(categoryIdOrSlug);
    if (!cat) return { error: 'CATEGORY_NOT_FOUND' };

    const titleTrim = (cardPayload.title || '').trim();
    const desiredSlug = toSlug(cardPayload.slug || titleTrim);

    // Prevent duplicate title or explicit slug within the same category
    const duplicateTitle = (cat.cards || []).find(
        (c) => (c.title || '').trim().toLowerCase() === titleTrim.toLowerCase()
    );
    if (duplicateTitle) {
        return { error: 'DUPLICATE_CARD_TITLE', message: `A card titled "${titleTrim}" already exists in "${cat.category}".` };
    }
    if (cardPayload.slug) {
        const duplicateSlug = (cat.cards || []).find((c) => getCardSlug(c) === desiredSlug);
        if (duplicateSlug) {
            return { error: 'DUPLICATE_CARD_SLUG', message: `A card with slug "${desiredSlug}" already exists in "${cat.category}".` };
        }
    }

    const uniqueSlug = ensureUniqueCardSlug(cat.cards, desiredSlug || titleTrim);
    const catSlug = getCategorySlug(cat);
    const explicitLink = (cardPayload.link || '').trim();
    const finalLink = explicitLink
        ? (explicitLink.startsWith('/') || explicitLink.startsWith('http') ? explicitLink : `/${explicitLink}`)
        : `/activities/${catSlug}/${uniqueSlug}`;

    const nextOrder = typeof cardPayload.order === 'number' && !Number.isNaN(cardPayload.order)
        ? cardPayload.order
        : (cat.cards || []).length;

    cat.cards.push({
        ...cardPayload,
        title: titleTrim,
        slug: uniqueSlug,
        link: finalLink,
        order: nextOrder,
        isPublished: cardPayload.isPublished === true,
    });

    await cat.save();
    const createdCard = cat.cards[cat.cards.length - 1];
    return {
        category: formatCategoryOutput(cat, { includeDrafts: true }),
        card: decorateCard(createdCard, cat),
    };
};

const updateCardInCategory = async (categoryIdOrSlug, cardIdOrSlug, buildPayloadFn) => {
    const cat = await getRawCategoryByIdOrSlug(categoryIdOrSlug);
    if (!cat) return { error: 'CATEGORY_NOT_FOUND' };

    const cardIndex = (cat.cards || []).findIndex((c) => cardMatchesIdentifier(c, cardIdOrSlug));
    if (cardIndex === -1) return { error: 'CARD_NOT_FOUND' };

    const existingCard = cat.cards[cardIndex];
    const nextPayload = await buildPayloadFn(existingCard);

    const titleTrim = (nextPayload.title || '').trim();
    if (!titleTrim) return { error: 'TITLE_REQUIRED' };

    const dupTitle = (cat.cards || []).find(
        (c, idx) => idx !== cardIndex && (c.title || '').trim().toLowerCase() === titleTrim.toLowerCase()
    );
    if (dupTitle) {
        return { error: 'DUPLICATE_CARD_TITLE', message: `Another card titled "${titleTrim}" already exists in "${cat.category}".` };
    }

    const desiredSlug = toSlug(nextPayload.slug || getCardSlug(existingCard) || titleTrim);
    const dupSlug = (cat.cards || []).find(
        (c, idx) => idx !== cardIndex && getCardSlug(c) === desiredSlug
    );
    if (dupSlug) {
        return { error: 'DUPLICATE_CARD_SLUG', message: `Another card with slug "${desiredSlug}" already exists in "${cat.category}".` };
    }

    const catSlug = getCategorySlug(cat);
    const explicitLink = (nextPayload.link || '').trim();
    const finalLink = explicitLink
        ? (explicitLink.startsWith('/') || explicitLink.startsWith('http') ? explicitLink : `/${explicitLink}`)
        : `/activities/${catSlug}/${desiredSlug}`;

    const nextUpdate = {
        ...nextPayload,
        title: titleTrim,
        slug: desiredSlug,
        link: finalLink,
    };
    delete nextUpdate._id;
    if (typeof existingCard.set === 'function') {
        existingCard.set(nextUpdate);
    } else {
        Object.assign(existingCard, nextUpdate);
    }

    cat.markModified('cards');
    await cat.save();

    return {
        category: formatCategoryOutput(cat, { includeDrafts: true }),
        card: decorateCard(existingCard, cat),
    };
};

const setCardPublishStatus = async (categoryIdOrSlug, cardIdOrSlug, isPublished) => {
    const cat = await getRawCategoryByIdOrSlug(categoryIdOrSlug);
    if (!cat) return { error: 'CATEGORY_NOT_FOUND' };

    const card = (cat.cards || []).find((c) => cardMatchesIdentifier(c, cardIdOrSlug));
    if (!card) return { error: 'CARD_NOT_FOUND' };

    card.isPublished = Boolean(isPublished);
    cat.markModified('cards');
    await cat.save();

    return {
        category: formatCategoryOutput(cat, { includeDrafts: true }),
        card: decorateCard(card, cat),
    };
};

const reorderCardsInCategory = async (categoryIdOrSlug, orderedIds = []) => {
    const cat = await getRawCategoryByIdOrSlug(categoryIdOrSlug);
    if (!cat) return { error: 'CATEGORY_NOT_FOUND' };

    const remaining = [...(cat.cards || [])];
    const reordered = [];

    for (const idOrSlug of orderedIds) {
        const idx = remaining.findIndex((c) => cardMatchesIdentifier(c, idOrSlug));
        if (idx !== -1) {
            reordered.push(remaining.splice(idx, 1)[0]);
        }
    }
    reordered.push(...remaining);

    reordered.forEach((card, idx) => {
        card.order = idx;
    });

    cat.cards = reordered;
    cat.markModified('cards');
    await cat.save();

    return { category: formatCategoryOutput(cat, { includeDrafts: true }) };
};

const deleteCardFromCategory = async (categoryIdOrSlug, cardIdOrSlug) => {
    const cat = await getRawCategoryByIdOrSlug(categoryIdOrSlug);
    if (!cat) return { error: 'CATEGORY_NOT_FOUND' };

    const cardIndex = (cat.cards || []).findIndex((c) => cardMatchesIdentifier(c, cardIdOrSlug));
    if (cardIndex === -1) return { error: 'CARD_NOT_FOUND' };

    const [removedCard] = cat.cards.splice(cardIndex, 1);
    deleteLocalUploadIfLocal(removedCard.image);
    (cat.cards || []).forEach((c, idx) => { c.order = idx; });

    cat.markModified('cards');
    await cat.save();

    return {
        category: formatCategoryOutput(cat, { includeDrafts: true }),
        removedCard: decorateCard(removedCard, cat),
    };
};

module.exports = {
    toSlug,
    getCategorySlug,
    getCardSlug,
    getAllActivities,
    getActivityById,
    getRawCategoryByIdOrSlug,
    getActivityCount,
    createActivity,
    updateActivity,
    deleteActivity,
    addCardToCategory,
    updateCardInCategory,
    setCardPublishStatus,
    reorderCardsInCategory,
    deleteCardFromCategory,
    ensureUniqueCardSlug,
    cardMatchesIdentifier,
};
