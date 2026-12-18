const Staff = require('../models/staff.model');
const Department = require('../models/department.model');
const Program = require('../models/programs.model');
const Testimonial = require('../models/testimonial.model');
const PageHero = require('../models/page-hero.model');
const Activities = require('../models/activities.model');
const SvascEvents = require('../models/home/svasc-events.model');
const EventsGrid = require('../models/events/grid.model');
const EventsMarquee = require('../models/events/marquee.model');
const HomeBlog = require('../models/home/blog.model');
const Blog = require('../models/blogs.model');
const LatestBlog = require('../models/latest-blog.model');
const TeacherAward = require('../models/about/teacher-award.model');
const VisionMission = require('../models/about/vision-mission.model');
const { DEFAULT_VISION_MISSION } = require('../services/about/vision-mission.service');
const { syncContentVersion } = require('../services/site-stats.service');
const {
    IQAC_COMMITTEE_TITLE,
    IQAC_RECONSTITUTION_NOTE,
    IQAC_MEMBERS,
    IQAC_DEFAULT_CARD,
} = require('../data/iqacCommittee');
const {
    OFFICIAL_COLLEGE_VISION_MISSION,
    OFFICIAL_PAGE_VISION_MISSION,
    OFFICIAL_DEPARTMENT_VISION_MISSION,
} = require('../data/visionMissionData');
const AboutSettings = require('../models/about/about-settings.model');
const {
    CLUB_CONTENT_SYNC_KEY,
    MEDIA_CELL_UPDATE,
    IIEDC_UPDATE,
    FINE_ARTS_UPDATE,
    IQAC_ROLES_AND_MISSION_UPDATE,
    ECO_CLUB_UPDATE,
} = require('../data/clubContentUpdates');
const { DEFAULT_BLOGS } = require('../services/blogs.data');
const { parseDateParts } = require('./dateUtils');

const VM_SYNC_KEY = 'vision-mission-sync-2026-12-11';
const BLOG_DATA_FIX_SYNC_KEY = 'blog-data-consistency-fix-2026-12-18';

const resolvePageVisionMissionKey = (card) => {
    const rawLink = (card?.link || '').toLowerCase().trim().replace(/^\//, '').replace(/\/+$/, '');
    if (rawLink === 'placement-and-training-cell') return '/placement-training-cell';
    if (rawLink === 'anti-ragging-cell-committee') return '/anti-ragging-cell';
    if (rawLink && OFFICIAL_PAGE_VISION_MISSION[`/${rawLink}`]) return `/${rawLink}`;

    const t = (card?.title || '').toLowerCase();
    if (/anti[\s-]*drug/i.test(t)) return '/anti-drug-club';
    if (/placement/i.test(t)) return '/placement-training-cell';
    if (/consumer\s+protection/i.test(t)) return '/consumer-protection-club';
    if (/anti[\s-]*ragging|discipline/i.test(t)) return '/anti-ragging-cell';
    if (/eco\s+club/i.test(t)) return '/eco-club';
    if (/fine\s+arts/i.test(t)) return '/fine-arts-club';
    if (/institution\s+innovation|iiedc/i.test(t)) return '/innovation-entrepreneurship';
    if (/internal\s+grievances/i.test(t)) return '/internal-grievances-committee';
    if (/iqac|internal\s+quality\s+assurance/i.test(t)) return '/iqac';
    if (/junior\s+jci/i.test(t)) return '/junior-jci-wing';
    if (/swayam|nptel/i.test(t)) return '/swayam-nptel';
    if (/national\s+service\s+scheme|\bnss\b/i.test(t)) return '/nss';
    if (/research\s+(&|and)\s+development/i.test(t)) return '/research-development-cell';
    if (/rotaract/i.test(t)) return '/rotaract-club';
    if (/red\s+ribbon/i.test(t)) return '/red-ribbon-club';
    if (/voter\s+literacy/i.test(t)) return '/voter-literacy-club';
    if (/women\s+empowerment/i.test(t)) return '/women-empowerment-cell';
    if (/youth\s+red\s+cross/i.test(t)) return '/youth-red-cross';
    return null;
};

const PROGRAM_SLUG_ALIASES = {
    'bsc-computer-ai-ds': 'bsccomputer-ai-ds',
    'bsc-artificial-intelligence-and-data-science': 'bsccomputer-ai-ds',
    'bsc-information-technology': 'bscinformation-technology',
    'bsc-cyber-security': 'bsccyber-security',
    'bachelor-of-business-administration-bba': 'management',
    'managementbba': 'management',
    'bba': 'management',
    'm-com': 'mcom',
};

const stripDegreeDots = (str) => {
    if (typeof str !== 'string') return str;
    return str
        .replace(/\b(B\.Sc|M\.Sc|Ph\.D)\.(?=[A-Za-z])/gi, '$1 ')
        .replace(/\b(B\.Sc|M\.Sc|Ph\.D)\./gi, '$1');
};

const stripCommaBeforeAnd = (str) => {
    if (typeof str !== 'string') return str;
    return str.replace(/,\s+and\b/gi, ' and');
};

const sanitizeText = (str) => stripCommaBeforeAnd(stripDegreeDots(str));

/**
 * Idempotent startup sanitization pass to update any legacy MongoDB documents
 * containing dotted degree titles (B.Sc., M.Sc., Ph.D.) or Oxford commas (", and").
 */
const runStartupSanitization = async () => {
    try {
        // 1. Normalize Staff departments & qualifications
        const staffList = await Staff.find({
            $or: [
                { department: /\b(B\.Sc|M\.Sc|Ph\.D)\./i },
                { departments: /\b(B\.Sc|M\.Sc|Ph\.D)\./i },
                { qualification: /\b(B\.Sc|M\.Sc|Ph\.D)\./i },
                { 'education.ug': /\b(B\.Sc|M\.Sc|Ph\.D)\./i },
                { 'education.pg': /\b(B\.Sc|M\.Sc|Ph\.D)\./i },
                { 'education.mphil': /\b(B\.Sc|M\.Sc|Ph\.D)\./i },
                { 'education.phd': /\b(B\.Sc|M\.Sc|Ph\.D)\./i }
            ]
        }).lean();

        for (const s of staffList) {
            const setFields = {};
            if (s.department) {
                const next = stripDegreeDots(s.department);
                if (next !== s.department) setFields.department = next;
            }
            if (Array.isArray(s.departments)) {
                const nextArr = Array.from(new Set(s.departments.map(stripDegreeDots).filter(Boolean)));
                if (JSON.stringify(nextArr) !== JSON.stringify(s.departments)) {
                    setFields.departments = nextArr;
                }
            }
            if (s.qualification) {
                const next = stripDegreeDots(s.qualification);
                if (next !== s.qualification) setFields.qualification = next;
            }
            if (s.education) {
                for (const k of ['ug', 'pg', 'mphil', 'phd']) {
                    if (s.education[k]) {
                        const next = stripDegreeDots(s.education[k]);
                        if (next !== s.education[k]) setFields[`education.${k}`] = next;
                    }
                }
            }
            if (Object.keys(setFields).length > 0) {
                await Staff.updateOne({ _id: s._id }, { $set: setFields });
            }
        }

        // 2. Normalize Department names
        const depts = await Department.find({ name: /\b(B\.Sc|M\.Sc|Ph\.D)\./i }).lean();
        for (const d of depts) {
            const next = stripDegreeDots(d.name);
            if (next !== d.name) {
                const exists = await Department.findOne({ name: next, _id: { $ne: d._id } }).lean();
                if (exists) {
                    await Department.deleteOne({ _id: d._id });
                } else {
                    await Department.updateOne({ _id: d._id }, { $set: { name: next } });
                }
            }
        }

        // 3. Normalize Programs (dots, commas, and M.Sc Microbiology School -> School of Science)
        const programs = await Program.find().lean();
        for (const p of programs) {
            const setFields = {};
            for (const field of ['title', 'about']) {
                if (p[field]) {
                    const next = sanitizeText(p[field]);
                    if (next !== p[field]) setFields[field] = next;
                }
            }
            if (p.programType === 'PG Programmes' && (p.slug === 'msc-microbiology' || /microbiology/i.test(p.title || '')) && p.school !== 'School of Science') {
                setFields.school = 'School of Science';
                setFields.schoolAcronym = 'SOS';
            }
            if (p.programType === 'Ph.D' && (/research\s*(&|and)?\s*development/i.test(p.school || '') || /school of management/i.test(p.school || ''))) {
                const tLow = (p.title || '').toLowerCase();
                if (tLow.includes('tamil') || tLow.includes('english')) {
                    setFields.school = 'Research in Arts';
                    setFields.schoolAcronym = 'RIA';
                } else if (tLow.includes('commerce')) {
                    setFields.school = 'Research in Commerce';
                    setFields.schoolAcronym = 'RIC';
                } else if (tLow.includes('microbiology') || tLow.includes('science')) {
                    setFields.school = 'Research in Science';
                    setFields.schoolAcronym = 'RIS';
                } else if (tLow.includes('management')) {
                    setFields.school = 'Research in Management';
                    setFields.schoolAcronym = 'RIM';
                }
            }
            if (Array.isArray(p.faqs)) {
                let faqsChanged = false;
                const nextFaqs = p.faqs.map(faq => {
                    const q = sanitizeText(faq.question);
                    const a = sanitizeText(faq.answer);
                    if (q !== faq.question || a !== faq.answer) faqsChanged = true;
                    return { ...faq, question: q, answer: a };
                });
                if (faqsChanged) setFields.faqs = nextFaqs;
            }
            if (Object.keys(setFields).length > 0) {
                await Program.updateOne({ _id: p._id }, { $set: setFields });
            }
        }

        // 4. Normalize Testimonials
        const testimonials = await Testimonial.find().lean();
        for (const t of testimonials) {
            const setFields = {};
            for (const field of ['name', 'department', 'text']) {
                if (t[field]) {
                    const next = sanitizeText(t[field]);
                    if (next !== t[field]) setFields[field] = next;
                }
            }
            if (Object.keys(setFields).length > 0) {
                await Testimonial.updateOne({ _id: t._id }, { $set: setFields });
            }
        }

        // 5. Normalize PageHeroes (including awards)
        const heroes = await PageHero.find({ description: /,\s+and\b/i }).lean();
        for (const h of heroes) {
            const next = stripCommaBeforeAnd(h.description);
            if (next !== h.description) {
                await PageHero.updateOne({ _id: h._id }, { $set: { description: next } });
            }
        }

        // 6. Normalize Activities & Card Intros (including Internal Grievances Committee)
        const activities = await Activities.find().lean();
        for (const act of activities) {
            const setFields = {};
            for (const field of ['intro', 'objectives']) {
                if (act[field]) {
                    const next = stripCommaBeforeAnd(act[field]);
                    if (next !== act[field]) setFields[field] = next;
                }
            }
            if (Array.isArray(act.cards)) {
                let cardsChanged = false;
                const nextCards = act.cards.map(card => {
                    const updated = { ...card };
                    for (const field of ['intro', 'objectives']) {
                        if (updated[field]) {
                            const next = stripCommaBeforeAnd(updated[field]);
                            if (next !== updated[field]) {
                                updated[field] = next;
                                cardsChanged = true;
                            }
                        }
                    }
                    return updated;
                });
                if (cardsChanged) setFields.cards = nextCards;
            }
            if (Object.keys(setFields).length > 0) {
                await Activities.updateOne({ _id: act._id }, { $set: setFields });
            }
        }

        // 7. Normalize Events & Blogs
        const eventModels = [SvascEvents, EventsGrid, EventsMarquee];
        for (const Model of eventModels) {
            const docs = await Model.find().lean();
            for (const doc of docs) {
                const setFields = {};
                for (const field of ['title', 'subtitle', 'description', 'desc']) {
                    if (doc[field]) {
                        const next = stripCommaBeforeAnd(doc[field]);
                        if (next !== doc[field]) setFields[field] = next;
                    }
                }
                if (Object.keys(setFields).length > 0) {
                    await Model.updateOne({ _id: doc._id }, { $set: setFields });
                }
            }
        }

        const blogModels = [HomeBlog, Blog, LatestBlog];
        for (const Model of blogModels) {
            const docs = await Model.find().lean();
            for (const doc of docs) {
                const setFields = {};
                for (const field of ['title', 'description', 'copy', 'excerpt']) {
                    if (doc[field]) {
                        const next = stripCommaBeforeAnd(doc[field]);
                        if (next !== doc[field]) setFields[field] = next;
                    }
                }
                if (Object.keys(setFields).length > 0) {
                    await Model.updateOne({ _id: doc._id }, { $set: setFields });
                }
            }
        }

        // 8. Remove retired faculty award years (2010, 2017, 2018)
        await TeacherAward.deleteMany({ year: { $in: [2010, 2017, 2018] } });

        // 9. Sync reconstituted IQAC committee members & note (04.06.2026)
        let iqacCardFound = false;
        const allActivitiesForIqac = await Activities.find().lean();
        for (const act of allActivitiesForIqac) {
            if (!Array.isArray(act.cards)) continue;
            let changed = false;
            const nextCards = act.cards.map((card) => {
                const titleStr = card.title || '';
                const linkStr = card.link || '';
                const isIqacCard = /iqac|internal quality assurance/i.test(titleStr) || /iqac/i.test(linkStr);
                if (!isIqacCard) return card;

                iqacCardFound = true;
                const existingMembers = Array.isArray(card.members) ? card.members : [];
                const hasLegacyCriteria = existingMembers.some((m) => /^Criteria\s+[IVX]+\s+Manager$/i.test((m.designation || '').trim()));
                const lacksCategory = existingMembers.length === 0 || !existingMembers.some((m) => m.category && m.category.trim().length > 0);
                const lacksReconstNote = (card.membersSubtitle || '').indexOf('04.06.2026') === -1;

                if (hasLegacyCriteria || lacksCategory || lacksReconstNote || !card.showMembers) {
                    changed = true;
                    return {
                        ...card,
                        showMembers: true,
                        memberFormat: 'table',
                        membersTitle: IQAC_COMMITTEE_TITLE,
                        membersSubtitle: IQAC_RECONSTITUTION_NOTE,
                        coordinator: 'Dr. S. Manju',
                        members: IQAC_MEMBERS,
                    };
                }
                return card;
            });

            if (changed) {
                await Activities.updateOne({ _id: act._id }, { $set: { cards: nextCards } });
            }
        }

        if (!iqacCardFound) {
            const committeeDoc = await Activities.findOne({ category: /committee/i }).lean();
            if (committeeDoc) {
                await Activities.updateOne(
                    { _id: committeeDoc._id },
                    { $push: { cards: IQAC_DEFAULT_CARD } }
                );
            } else {
                await Activities.create({
                    category: 'College Committee',
                    categoryMode: 'structured',
                    bannerImage: '/cell.JPG',
                    intro: 'Institutional governance bodies ensuring academic quality, campus safety and transparent stakeholder support.',
                    cards: [IQAC_DEFAULT_CARD],
                    order: allActivitiesForIqac.length,
                });
            }
        }

        // 10. One-time idempotent sync for official College, Club/Cell, and Department Vision & Mission
        const vmAlreadySynced = await VisionMission.findOne({ key: VM_SYNC_KEY }).lean();
        if (!vmAlreadySynced) {
            await VisionMission.findOneAndUpdate(
                { key: 'vision-mission' },
                { $set: OFFICIAL_COLLEGE_VISION_MISSION, $setOnInsert: { key: 'vision-mission' } },
                { upsert: true }
            );

            const allActsForVm = await Activities.find().lean();
            for (const act of allActsForVm) {
                if (!Array.isArray(act.cards)) continue;
                let changed = false;
                const nextCards = act.cards.map((card) => {
                    const matchedKey = resolvePageVisionMissionKey(card);
                    const official = matchedKey ? OFFICIAL_PAGE_VISION_MISSION[matchedKey] : null;
                    if (!official) return card;
                    const nextVision = official.vision;
                    const nextMission = Array.isArray(official.mission)
                        ? official.mission.join('\n')
                        : String(official.mission || '');
                    if (card.vision !== nextVision || card.mission !== nextMission) {
                        changed = true;
                        return { ...card, vision: nextVision, mission: nextMission };
                    }
                    return card;
                });
                if (changed) {
                    await Activities.updateOne({ _id: act._id }, { $set: { cards: nextCards } });
                }
            }

            const allProgsForVm = await Program.find().lean();
            for (const prog of allProgsForVm) {
                const rawSlug = (prog.slug || '').toLowerCase().trim();
                const mappedSlug = PROGRAM_SLUG_ALIASES[rawSlug] || rawSlug;
                const officialDept = OFFICIAL_DEPARTMENT_VISION_MISSION[mappedSlug];
                if (!officialDept) continue;
                await Program.updateOne(
                    { _id: prog._id },
                    { $set: { vision: officialDept.vision, mission: officialDept.mission } }
                );
            }

            await VisionMission.findOneAndUpdate(
                { key: VM_SYNC_KEY },
                {
                    $setOnInsert: {
                        key: VM_SYNC_KEY,
                        visionTitle: 'sync',
                        vision: 'synced',
                        mission: 'synced',
                    },
                },
                { upsert: true }
            );
        } else {
            await VisionMission.findOneAndUpdate(
                { key: 'vision-mission' },
                { $setOnInsert: { key: 'vision-mission', ...DEFAULT_VISION_MISSION } },
                { upsert: true }
            );
        }

        // 11. Ensure Teacher Awards visibility defaults to HIDDEN (never overwrites admin preference)
        await AboutSettings.findOneAndUpdate(
            { key: 'teacher-awards-visibility' },
            { $setOnInsert: { key: 'teacher-awards-visibility', isVisible: false } },
            { upsert: true }
        );

        // 12. Remove duplicate "College Club" activity records & duplicate cards (keep first rich entry)
        const allActsDedup = await Activities.find().sort({ order: 1, createdAt: 1 }).lean();
        const seenCollegeClubs = [];
        for (const act of allActsDedup) {
            if ((act.category || '').trim().toLowerCase() === 'college club') {
                seenCollegeClubs.push(act);
            }
        }
        if (seenCollegeClubs.length > 1) {
            // Keep the first College Club document (preferring the one with the richest card list if tied)
            seenCollegeClubs.sort((a, b) => {
                const aCount = Array.isArray(a.cards) ? a.cards.length : 0;
                const bCount = Array.isArray(b.cards) ? b.cards.length : 0;
                if (aCount > 1 && bCount <= 1) return -1;
                if (bCount > 1 && aCount <= 1) return 1;
                return String(a._id).localeCompare(String(b._id));
            });
            const duplicateIds = seenCollegeClubs.slice(1).map((d) => d._id);
            await Activities.deleteMany({ _id: { $in: duplicateIds } });
        }

        // 13. Deduplicate duplicate cards within College Club (e.g. blank "Sample" Eco Club) and apply official club content updates
        const clubSyncAlreadyDone = await VisionMission.findOne({ key: CLUB_CONTENT_SYNC_KEY }).lean();
        if (!clubSyncAlreadyDone) {
            const currentActivities = await Activities.find().sort({ order: 1, createdAt: 1 }).lean();
            for (const act of currentActivities) {
                if (!Array.isArray(act.cards)) continue;
                let changed = false;

                // Deduplicate cards inside each category by normalized title (preserving the first richer entry)
                const dedupedCards = [];
                const seenCardTitles = new Set();
                for (const card of act.cards) {
                    const normTitle = (card.title || '').trim().toLowerCase();
                    if (normTitle && seenCardTitles.has(normTitle)) {
                        changed = true;
                        continue;
                    }
                    if (normTitle) seenCardTitles.add(normTitle);

                    let nextCard = { ...card };
                    const isMediaCell = /media\s*cell|social\s*media/i.test(normTitle);
                    const isIiedc = /institution\s*innovation|iiedc|ii\s*&\s*edc/i.test(normTitle);
                    const isFineArts = /fine\s*arts/i.test(normTitle);
                    const isIqac = /internal\s*quality\s*assurance|\biqac\b/i.test(normTitle);
                    const isEcoClub = /^eco\s*club$/i.test(normTitle);

                    if (isMediaCell) {
                        nextCard = { ...nextCard, ...MEDIA_CELL_UPDATE };
                        changed = true;
                    } else if (isIiedc) {
                        nextCard = { ...nextCard, ...IIEDC_UPDATE };
                        changed = true;
                    } else if (isFineArts) {
                        nextCard = { ...nextCard, ...FINE_ARTS_UPDATE };
                        changed = true;
                    } else if (isIqac) {
                        // Preserve existing 17 reconstituted IQAC members (04.06.2026); update roles & mission
                        nextCard = { ...nextCard, ...IQAC_ROLES_AND_MISSION_UPDATE };
                        changed = true;
                    } else if (isEcoClub) {
                        nextCard = { ...nextCard, ...ECO_CLUB_UPDATE };
                        changed = true;
                    }

                    dedupedCards.push(nextCard);
                }

                if (changed) {
                    await Activities.updateOne({ _id: act._id }, { $set: { cards: dedupedCards } });
                }
            }

            await VisionMission.findOneAndUpdate(
                { key: CLUB_CONTENT_SYNC_KEY },
                {
                    $setOnInsert: {
                        key: CLUB_CONTENT_SYNC_KEY,
                        visionTitle: 'sync',
                        vision: 'synced',
                        mission: 'synced',
                    },
                },
                { upsert: true }
            );
        }

        // 14. One-time idempotent cleanup for Blogs collection collision residue
        //     - Removes legacy polluted `day`/`month` fields stamped from bulk-import `createdAt` (10 Nov)
        //     - Restores truncated (<=185 char, no </p>) descriptions ONLY when prefix matches canonical DEFAULT_BLOGS verbatim
        const blogFixAlreadyDone = await VisionMission.findOne({ key: BLOG_DATA_FIX_SYNC_KEY }).lean();
        if (!blogFixAlreadyDone) {
            const defaultByTitle = new Map(
                DEFAULT_BLOGS.map((d) => [String(d.title || '').trim().toLowerCase(), d])
            );
            const allMainBlogs = await Blog.find().lean();
            for (const b of allMainBlogs) {
                const unsetFields = {};
                const setFields = {};

                if (b.date && parseDateParts(b.date)) {
                    if (b.day !== undefined) unsetFields.day = '';
                    if (b.month !== undefined) unsetFields.month = '';
                }

                const liveDesc = typeof b.description === 'string' ? b.description.trim() : '';
                const looksTruncated = liveDesc.length > 0 && liveDesc.length <= 185 && !liveDesc.includes('</p>');
                if (looksTruncated) {
                    const def = defaultByTitle.get(String(b.title || '').trim().toLowerCase());
                    if (def && def.description) {
                        const defPlain = def.description.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
                        const livePlain = liveDesc.replace(/\s+/g, ' ').trim();
                        if (defPlain.length > livePlain.length && defPlain.startsWith(livePlain.slice(0, 60))) {
                            setFields.description = def.description;
                            if (b.readTime === '1 min read' && def.readTime && def.readTime !== '1 min read') {
                                setFields.readTime = def.readTime;
                            }
                        }
                    }
                }

                const updateOps = {};
                if (Object.keys(setFields).length > 0) updateOps.$set = setFields;
                if (Object.keys(unsetFields).length > 0) updateOps.$unset = unsetFields;
                if (Object.keys(updateOps).length > 0) {
                    await Blog.updateOne({ _id: b._id }, updateOps);
                }
            }

            await VisionMission.findOneAndUpdate(
                { key: BLOG_DATA_FIX_SYNC_KEY },
                {
                    $setOnInsert: {
                        key: BLOG_DATA_FIX_SYNC_KEY,
                        visionTitle: 'sync',
                        vision: 'synced',
                        mission: 'synced',
                    },
                },
                { upsert: true }
            );
        }

        // 15. Sync content release timestamp when a new release is deployed
        await syncContentVersion();
    } catch (err) {
        console.warn('Startup text sanitization warning:', err.message);
    }
};

module.exports = {
    stripDegreeDots,
    stripCommaBeforeAnd,
    sanitizeText,
    runStartupSanitization
};
