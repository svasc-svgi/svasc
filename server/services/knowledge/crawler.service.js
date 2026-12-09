const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const { stripSvgMentions } = require('../../utils/svascSanitizer');
const { DEFAULT_PROGRAMS_SEED } = require('../programs.service');
const { DEFAULT_VISION_MISSION } = require('../about/vision-mission.service');
const {
    IQAC_COMMITTEE_TITLE,
    IQAC_RECONSTITUTION_NOTE,
    IQAC_MEMBERS
} = require('../../data/iqacCommittee');

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const CLIENT_SRC = path.join(REPO_ROOT, 'client', 'src');

const hashContent = (text) => crypto.createHash('sha256').update(text).digest('hex');

const decodeEntities = (str) => {
    return String(str || '')
        .replace(/&amp;/g, '&')
        .replace(/&nbsp;/g, ' ')
        .replace(/&ndash;|&#8211;/g, '–')
        .replace(/&mdash;|&#8212;/g, '—')
        .replace(/&rsquo;|&lsquo;/g, "'")
        .replace(/&rdquo;|&ldquo;/g, '"')
        .replace(/\\u2013/g, '–')
        .replace(/\\u2014/g, '—')
        .replace(/\\u2018|\\u2019/g, "'")
        .replace(/\\n/g, ' ');
};

/**
 * Extracts clean, human-readable text segments from React/JS source files
 * without executing client-side bundles or exposing asset/CSS code.
 */
const extractReadableTextFromSource = (sourceText) => {
    let text = String(sourceText || '');
    // Drop imports and CSS module references
    text = text
        .replace(/import\s+[\s\S]*?from\s+['"][^'"]+['"];?/g, ' ')
        .replace(/import\s+['"][^'"]+['"];?/g, ' ')
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/^\s*\/\/.*$/gm, ' ');

    // Remove inline SVG paths/elements & style/class/handler attributes
    text = text
        .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
        .replace(/style=\{\{[\s\S]*?\}\}/g, ' ')
        .replace(/className=\{[^}]+\}/g, ' ')
        .replace(/className=["'][^"']*["']/g, ' ')
        // Unwrap inline JSX formatting tags so paragraphs with <span>/<b>/<br> stay intact
        .replace(/<\/?(?:span|b|strong|em|i|small|u|br|sup|sub)\b[^>]*>/gi, ' ');

    // Pull string literals > 18 chars inside data/object properties and JSX visible text
    const segments = [];
    const seen = new Set();
    const pushSegment = (raw) => {
        const cleaned = stripSvgMentions(
            decodeEntities(raw)
                .replace(/<[^>]+>/g, ' ')
                .replace(/\{[^}]{1,80}\}/g, ' ')
                .replace(/\s+/g, ' ')
                .trim()
        );
        if (cleaned.length < 18) return;
        // Skip code-like expressions
        if (/^(const |let |var |return |export |function |async |await |axios\.|import )/.test(cleaned)) return;
        if (/^https?:\/\/(images\.unsplash|script\.google)/.test(cleaned)) return;
        if (/\.(jpg|jpeg|png|svg|mp4|css)$/i.test(cleaned)) return;
        if (seen.has(cleaned)) return;
        seen.add(cleaned);
        segments.push(cleaned);
    };

    // Match JSX text nodes > ... <
    const jsxMatches = text.matchAll(/>([^<>{}][^<>{}]{14,600})</g);
    for (const m of jsxMatches) {
        pushSegment(m[1]);
    }

    // Match quoted descriptive strings
    const strMatches = text.matchAll(/(["'])((?:\\.|(?!\1).){22,1200})\1/g);
    for (const m of strMatches) {
        const candidate = m[2];
        if (!/[a-zA-Z]{3}/.test(candidate)) continue;
        if (/^(\/assets\/|\/library_images\/|\/comapanies\/|#|linear-gradient|inset\(|rgba\(|rgb\(|M\d+|@media|max-w-|grid-cols|flex )/.test(candidate)) continue;
        if (/^[\w-]+$/.test(candidate)) continue; // single slug
        pushSegment(candidate);
    }

    return segments.join(' ');
};

/**
 * Splits long text into clean semantic chunks on sentence/paragraph boundaries.
 */
const chunkText = (text, { maxChars = 750, overlapSentences = 1 } = {}) => {
    const clean = stripSvgMentions(String(text || '').replace(/\s+/g, ' ').trim());
    if (!clean) return [];
    if (clean.length <= maxChars) return [clean];

    const sentences = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
    const chunks = [];
    let current = [];
    let currentLen = 0;

    for (const sentence of sentences) {
        if (sentence.length > maxChars) {
            if (current.length > 0) {
                chunks.push(current.join(' ').trim());
                current = [];
                currentLen = 0;
            }
            for (let i = 0; i < sentence.length; i += maxChars) {
                chunks.push(sentence.slice(i, i + maxChars).trim());
            }
            continue;
        }

        if (currentLen + sentence.length + 1 > maxChars && current.length > 0) {
            chunks.push(current.join(' ').trim());
            const carried = overlapSentences > 0 ? current.slice(-overlapSentences) : [];
            current = [...carried, sentence];
            currentLen = current.join(' ').length;
        } else {
            current.push(sentence);
            currentLen += sentence.length + 1;
        }
    }

    if (current.length > 0) {
        chunks.push(current.join(' ').trim());
    }

    return chunks;
};

const STATIC_PAGE_SPECS = [
    { file: 'components/Home/CollegeAboutSection.jsx', pageTitle: 'About SVASC Home Overview', sourceUrl: '/', section: 'About' },
    { file: 'pages/AboutSVASC.jsx', pageTitle: 'About SVASC', sourceUrl: '/about', section: 'About' },
    { file: 'pages/WhySvasc.jsx', pageTitle: 'Why Choose SVASC', sourceUrl: '/why-svasc', section: 'About' },
    { file: 'pages/Vision.jsx', pageTitle: 'Vision and Mission', sourceUrl: '/vision-mission', section: 'About' },
    { file: 'pages/Timeline.jsx', pageTitle: 'Historical Milestones', sourceUrl: '/milestones', section: 'Milestones' },
    { file: 'components/Leadership/ChairmanMessage.jsx', pageTitle: 'Chairman Message', sourceUrl: '/chairman', section: 'Leadership' },
    { file: 'components/Leadership/SecretaryMessage.jsx', pageTitle: 'Secretary Message', sourceUrl: '/secretary', section: 'Leadership' },
    { file: 'components/Leadership/CEOMessage.jsx', pageTitle: 'CEO Message', sourceUrl: '/ceo', section: 'Leadership' },
    { file: 'components/Leadership/PrincipalMessage.jsx', pageTitle: 'Principal Message', sourceUrl: '/principal', section: 'Leadership' },
    { file: 'components/Facilities/LibraryPortal.jsx', pageTitle: 'SVASC Library Portal', sourceUrl: '/library', section: 'Facilities' },
    { file: 'components/Facilities/Transport.jsx', pageTitle: 'Free Bus Transport', sourceUrl: '/transport', section: 'Facilities' },
    { file: 'components/Facilities/Hostel.jsx', pageTitle: 'On-Campus Hostel', sourceUrl: '/hostel', section: 'Facilities' },
    { file: 'components/Facilities/Laboratory.jsx', pageTitle: 'Laboratories', sourceUrl: '/laboratory', section: 'Facilities' },
    { file: 'components/Facilities/SmartClass.jsx', pageTitle: 'Smart Wall Classrooms', sourceUrl: '/smart-class', section: 'Facilities' },
    { file: 'components/Facilities/Cafeteria.jsx', pageTitle: 'SVASC Cafeteria', sourceUrl: '/cafeteria', section: 'Facilities' },
    { file: 'components/Facilities/LMS.jsx', pageTitle: 'Learning Management System (CAMU)', sourceUrl: '/lms', section: 'Facilities' },
    { file: 'pages/Placement.jsx', pageTitle: 'Training & Placement Cell', sourceUrl: '/placement', section: 'Placements' },
    { file: 'pages/Statistics.jsx', pageTitle: 'Placement Statistics', sourceUrl: '/statistics', section: 'Placements' },
    { file: 'pages/Exam.jsx', pageTitle: 'Examinations Portal', sourceUrl: '/exam', section: 'Academics' },
    { file: 'pages/Sports.jsx', pageTitle: 'Department of Physical Education & Sports', sourceUrl: '/sports', section: 'Campus Life' },
    { file: 'pages/CampusLife.jsx', pageTitle: 'Campus Life at SVASC', sourceUrl: '/campus-life', section: 'Campus Life' },
    { file: 'pages/Alumni.jsx', pageTitle: 'SVASC Alumni Network', sourceUrl: '/alumni', section: 'Alumni' },
    { file: 'pages/Admission.jsx', pageTitle: 'Admissions 2026–27 at SVASC', sourceUrl: '/admission', section: 'Admissions' }
];

const parseProgramDetailsFile = () => {
    const filePath = path.join(CLIENT_SRC, 'data', 'programDetailsData.js');
    if (!fs.existsSync(filePath)) return [];

    const raw = fs.readFileSync(filePath, 'utf8');
    const docs = [];
    // Parse entries keyed by slug
    const entryRegex = /"([a-z0-9-]+)":\s*\{\s*title:\s*"([^"]+)"([\s\S]*?)(?=\n\s*"[a-z0-9-]+":\s*\{|\n\};)/g;
    let match;
    while ((match = entryRegex.exec(raw)) !== null) {
        const [, slug, title, body] = match;
        const readable = extractReadableTextFromSource(body);
        if (readable) {
            docs.push({
                pageTitle: `${title} - Department & Program Details`,
                sourceUrl: `/program/${slug}`,
                section: 'Programmes',
                sourceType: 'file',
                text: `${title}: ${readable}`
            });
        }
    }
    return docs;
};

const parseSiteTsActivities = () => {
    const filePath = path.join(CLIENT_SRC, 'data', 'site.ts');
    if (!fs.existsSync(filePath)) return [];

    const raw = fs.readFileSync(filePath, 'utf8');
    const docs = [];
    const blockRegex = /slug:\s*"([^"]+)",\s*nav:\s*"([^"]+)",\s*title:\s*"([^"]+)"([\s\S]*?)(?=\n\s*\{\s*slug:|^\];)/gm;
    let match;
    while ((match = blockRegex.exec(raw)) !== null) {
        const [, slug, nav, title, body] = match;
        const cleanSlug = slug.startsWith('/') ? slug : `/${slug}`;
        const readable = extractReadableTextFromSource(body);
        if (readable) {
            docs.push({
                pageTitle: `${title} (${nav})`,
                sourceUrl: cleanSlug,
                section: 'Clubs & Committees',
                sourceType: 'file',
                text: `${title} (${nav}): ${readable}`
            });
        }
    }
    return docs;
};

const parseFacultySummary = () => {
    const filePath = path.join(CLIENT_SRC, 'data', 'facultyProfiles.js');
    if (!fs.existsSync(filePath)) return [];

    try {
        const raw = fs.readFileSync(filePath, 'utf8');
        const byDept = new Map();
        const objRegex = /\{\s*name:\s*["']([^"']+)["'][\s\S]*?designation:\s*["']([^"']+)["'][\s\S]*?department:\s*["']([^"']+)["']/g;
        let match;
        while ((match = objRegex.exec(raw)) !== null) {
            const [, name, designation, dept] = match;
            const list = byDept.get(dept) || [];
            list.push(`${stripSvgMentions(name)} (${stripSvgMentions(designation)})`);
            byDept.set(dept, list);
        }

        const docs = [];
        for (const [dept, members] of byDept.entries()) {
            docs.push({
                pageTitle: `Faculty Directory - ${dept}`,
                sourceUrl: '/programms',
                section: 'Faculty',
                sourceType: 'file',
                text: `Department of ${dept} faculty members (${members.length} faculty): ${members.join('; ')}.`
            });
        }
        return docs;
    } catch {
        return [];
    }
};

const buildProgramCatalogDocuments = (livePrograms = []) => {
    const mergedMap = new Map();
    const addProg = (p) => {
        if (!p?.title || !p?.programType) return;
        const cleanTitle = stripSvgMentions(p.title)
            .replace(/\b(B\.Sc|M\.Sc|Ph\.D)\.(?=[A-Za-z])/gi, '$1 ')
            .replace(/\b(B\.Sc|M\.Sc|Ph\.D)\./gi, '$1')
            .trim();
        const key = `${p.programType}::${cleanTitle.toLowerCase()}`;
        if (!mergedMap.has(key)) {
            mergedMap.set(key, {
                programType: p.programType,
                title: cleanTitle,
                school: stripSvgMentions(p.school || 'General')
            });
        }
    };

    for (const seed of DEFAULT_PROGRAMS_SEED) addProg(seed);
    for (const live of livePrograms) addProg(live);

    const byLevel = {
        'UG Programmes': new Map(),
        'PG Programmes': new Map(),
        'Ph.D': new Map()
    };

    for (const item of mergedMap.values()) {
        if (!byLevel[item.programType]) continue;
        if (!byLevel[item.programType].has(item.school)) {
            byLevel[item.programType].set(item.school, []);
        }
        byLevel[item.programType].get(item.school).push(item.title);
    }

    const formatLevelText = (label, schoolMap) => {
        let total = 0;
        const schoolParts = [];
        for (const [school, titles] of schoolMap.entries()) {
            total += titles.length;
            schoolParts.push(`${school}: ${titles.join(', ')}`);
        }
        return `${label} (${total} Programmes) offered at SVASC by School: ${schoolParts.join(' | ')}.`;
    };

    const ugCount = [...byLevel['UG Programmes'].values()].reduce((acc, a) => acc + a.length, 0);
    const pgCount = [...byLevel['PG Programmes'].values()].reduce((acc, a) => acc + a.length, 0);
    const phdCount = [...byLevel['Ph.D'].values()].reduce((acc, a) => acc + a.length, 0);

    return [
        {
            pageTitle: 'SVASC UG Programmes Offered',
            sourceUrl: '/programms?type=ug',
            section: 'Programmes',
            sourceType: 'database',
            noSplit: true,
            text: formatLevelText('Undergraduate (UG) Programmes', byLevel['UG Programmes'])
        },
        {
            pageTitle: 'SVASC PG Programmes Offered',
            sourceUrl: '/programms?type=pg',
            section: 'Programmes',
            sourceType: 'database',
            noSplit: true,
            text: formatLevelText('Postgraduate (PG) Programmes', byLevel['PG Programmes'])
        },
        {
            pageTitle: 'SVASC Research (Ph.D) Programmes Offered',
            sourceUrl: '/programms?type=phd',
            section: 'Programmes',
            sourceType: 'database',
            noSplit: true,
            text: formatLevelText('Doctoral (Ph.D) Research Programmes', byLevel['Ph.D'])
        },
        {
            pageTitle: 'SVASC Complete Programmes Overview (UG, PG & Ph.D)',
            sourceUrl: '/programms',
            section: 'Programmes',
            sourceType: 'database',
            noSplit: true,
            text: `Shree Venkateshwara Arts and Science (Co-Education) College (SVASC) offers ${ugCount} UG Programmes, ${pgCount} PG Programmes, and ${phdCount} Ph.D Research Programmes affiliated to Bharathiar University. ${formatLevelText('UG Programmes', byLevel['UG Programmes'])} ${formatLevelText('PG Programmes', byLevel['PG Programmes'])} ${formatLevelText('Ph.D Programmes', byLevel['Ph.D'])}`
        }
    ];
};

const getVerifiedInstitutionalDocuments = (livePrograms = []) => {
    const docs = [
        {
            pageTitle: 'SVASC Official Contact & Location',
            sourceUrl: '/admission',
            section: 'Contact & Admissions',
            sourceType: 'page',
            noSplit: true,
            text: [
                'College Name: Shree Venkateshwara Arts and Science (Co-Education) College (SVASC).',
                'Location / Address: Erode – Gobi Main Road, Othakuthirai, K.Mettupalayam (Post) – 638 455, Gobichettipalayam, Erode District, Tamil Nadu.',
                'Affiliation & Recognition: Affiliated to Bharathiar University, Coimbatore; Recognized u/s 2(f) of the UGC Act, 1956.',
                'Official Contact Phone / Mobile Numbers: +91 9150868666 and +91 9865066242.',
                'Official Email: principal@svasc.org.',
                'Admissions 2026–27: Direct Admission is open for Undergraduate (UG), Postgraduate (PG), and Research (Ph.D) programmes. Free bus transport is available for students along 13 major routes.'
            ].join(' ')
        },
        {
            pageTitle: 'SVASC Direct Admission 2026–27 Process & Official Data',
            sourceUrl: '/admission',
            section: 'Admissions',
            sourceType: 'page',
            noSplit: true,
            text: 'SVASC Admissions 2026–27: Shree Venkateshwara Arts and Science (Co-Education) College (SVASC), Othakuthirai, Gobichettipalayam, Erode (Affiliated to Bharathiar University, UGC 2(f) recognized) offers Direct Admission Open for all UG, PG, and Ph.D programmes. Highlights include Direct Admission Open, 159 Rank Holders, 100% Placement support, Scholarship Available, and Free Bus Transport across 13 routes. Students can apply directly via the Pro Admi chat Direct Admission enquiry flow (receiving an instant SVASC-XXXXXX Reference ID), through the online Admissions Portal (/admission), or by contacting the Admissions Office at +91 9150868666, +91 9865066242, or principal@svasc.org.'
        },
        {
            pageTitle: 'SVASC Library Portal Key Facts & Timings',
            sourceUrl: '/library',
            section: 'Facilities',
            sourceType: 'page',
            noSplit: true,
            text: 'SVASC Library Portal (established 2019) spans 4,000 sq. ft. with seating for 80 students, maintaining 6,644 volumes across 2,272 titles covering science, arts, commerce, management, and allied disciplines. Equipped with 15+ digital library systems, Campusilib automation, OPAC search, barcode circulation, and DELNET e-books/e-journals. Timings: Monday to Friday 9:10 AM to 4:30 PM; open on college working Saturdays; closed Sundays and holidays.'
        },
        {
            pageTitle: 'SVASC Vision and Mission',
            sourceUrl: '/vision-mission',
            section: 'About',
            sourceType: 'database',
            noSplit: true,
            text: `Vision (${DEFAULT_VISION_MISSION.visionTitle}): ${DEFAULT_VISION_MISSION.vision} Mission: ${DEFAULT_VISION_MISSION.mission}`
        },
        {
            pageTitle: IQAC_COMMITTEE_TITLE,
            sourceUrl: '/iqac',
            section: 'Governance & IQAC',
            sourceType: 'database',
            noSplit: true,
            text: `${IQAC_COMMITTEE_TITLE}. ${IQAC_RECONSTITUTION_NOTE} Members: ${IQAC_MEMBERS.map((m) => `${m.sno}. ${stripSvgMentions(m.name)} — ${stripSvgMentions(m.designation)} (${stripSvgMentions(m.category)})`).join('; ')}.`
        },
        {
            pageTitle: 'SVASC Bus Transport Routes (13 Routes)',
            sourceUrl: '/transport',
            section: 'Facilities',
            sourceType: 'page',
            noSplit: true,
            text: 'SVASC offers free bus transport facilities covering major routes, nearby towns, and surrounding rural areas to ensure safe and punctual daily commuting. All 13 official SVASC free bus routes are: 1. Tiruppur, 2. Annur, 3. Avinashi, 4. Sathy, 5. Bannari, 6. Erode, 7. Chennimalai, 8. Arachalur, 9. Bhavani, 10. Komarapalayam, 11. Edappadi, 12. Thiruchengode, 13. Anthiyur.'
        },
        ...buildProgramCatalogDocuments(livePrograms)
    ];

    return docs;
};

/**
 * Dynamically extracts live CMS / DB documents when Mongoose is connected.
 */
const extractLiveDatabaseDocuments = async () => {
    if (mongoose.connection.readyState !== 1) return [];

    const docs = [];
    const tryLoad = async (modelPath, mapper) => {
        try {
            const Model = require(modelPath);
            const rows = await Model.find().lean();
            if (Array.isArray(rows) && rows.length > 0) {
                docs.push(...mapper(rows));
            }
        } catch {
            // Skip unavailable optional collections cleanly
        }
    };

    await tryLoad('../../models/programs.model', (rows) => rows.map((p) => ({
        pageTitle: `${p.title} (${p.programType})`,
        sourceUrl: p.slug ? `/program/${p.slug}` : '/programms',
        section: 'Programmes',
        sourceType: 'database',
        text: [
            `${p.title} — ${p.programType}, ${p.school || ''}.`,
            p.about || '',
            p.vision ? `Vision: ${p.vision}` : '',
            Array.isArray(p.objectives) && p.objectives.length ? `Objectives: ${p.objectives.join(' ')}` : '',
            Array.isArray(p.facilities) && p.facilities.length ? `Facilities: ${p.facilities.join(', ')}` : ''
        ].filter(Boolean).join(' ')
    })));

    await tryLoad('../../models/activities.model', (rows) => rows.map((a) => ({
        pageTitle: a.title || a.nav || 'SVASC Activity',
        sourceUrl: a.slug ? (a.slug.startsWith('/') ? a.slug : `/${a.slug}`) : '/activities',
        section: 'Clubs & Committees',
        sourceType: 'database',
        text: [a.title, a.hero, a.intro, a.motto ? `Motto: ${a.motto}` : ''].filter(Boolean).join(' ')
    })));

    await tryLoad('../../models/home/svasc-events.model', (rows) => [{
        pageTitle: 'SVASC Campus Events',
        sourceUrl: '/events',
        section: 'Events',
        sourceType: 'database',
        text: rows.map((e) => `${e.title || ''} (${e.date || ''}): ${e.description || ''}`).join(' | ')
    }]);

    await tryLoad('../../models/blogs.model', (rows) => rows.map((b) => ({
        pageTitle: b.title || b.category || 'SVASC Blog',
        sourceUrl: '/blogs',
        section: 'Blogs',
        sourceType: 'database',
        text: [b.title, b.category, b.description || b.excerpt || ''].filter(Boolean).join(' ')
    })));

    await tryLoad('../../models/about/vision-mission.model', (rows) => rows.map((vm) => ({
        pageTitle: 'SVASC Vision and Mission',
        sourceUrl: '/vision-mission',
        section: 'About',
        sourceType: 'database',
        text: `Vision (${vm.visionTitle || 'Our Aspiration'}): ${vm.vision || ''} Mission: ${vm.mission || ''}`
    })));

    return docs;
};

/**
 * Optional SSRF-safe live URL crawler limited strictly to SITE_BASE_URL origin.
 */
const crawlConfiguredSiteUrls = async () => {
    const baseUrl = (process.env.SITE_BASE_URL || '').trim().replace(/\/+$/, '');
    if (process.env.CHATBOT_ENABLE_URL_CRAWL !== 'true' || !baseUrl) {
        return [];
    }

    let parsedBase;
    try {
        parsedBase = new URL(baseUrl);
    } catch {
        return [];
    }

    const routes = [
        '/', '/about', '/why-svasc', '/vision-mission', '/milestones',
        '/programms', '/library', '/transport', '/hostel', '/laboratory',
        '/smart-class', '/cafeteria', '/lms', '/placement', '/admission'
    ];

    const docs = [];
    for (const route of routes) {
        try {
            const target = new URL(route, parsedBase);
            if (target.origin !== parsedBase.origin) continue;
            const res = await fetch(target.toString(), { signal: AbortSignal.timeout(5000) });
            if (!res.ok) continue;
            const html = await res.text();
            const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
            const stripped = html
                .replace(/<script[\s\S]*?<\/script>/gi, ' ')
                .replace(/<style[\s\S]*?<\/style>/gi, ' ')
                .replace(/<[^>]+>/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
            if (stripped.length > 120) {
                docs.push({
                    pageTitle: stripSvgMentions(titleMatch ? titleMatch[1].trim() : `SVASC ${route}`),
                    sourceUrl: route,
                    section: 'Website Page',
                    sourceType: 'url',
                    text: stripped
                });
            }
        } catch {
            // Skip unreachable URL gracefully
        }
    }
    return docs;
};

const extractKeywords = (title, section, text) => {
    const words = `${title} ${section} ${text}`
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3);
    const freq = new Map();
    for (const w of words) {
        freq.set(w, (freq.get(w) || 0) + 1);
    }
    return [...freq.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 15)
        .map(([w]) => w);
};

/**
 * Gathers all SVASC documents from static sources, verified institutional records,
 * live MongoDB CMS data, and optional configured site URLs, then chunks and hashes them.
 */
const buildKnowledgeChunks = async () => {
    let livePrograms = [];
    if (mongoose.connection.readyState === 1) {
        try {
            const Program = require('../../models/programs.model');
            livePrograms = await Program.find().lean();
        } catch {
            livePrograms = [];
        }
    }

    const rawDocs = [...getVerifiedInstitutionalDocuments(livePrograms)];

    // Static page JSX extractors
    for (const spec of STATIC_PAGE_SPECS) {
        const fullPath = path.join(CLIENT_SRC, spec.file);
        if (!fs.existsSync(fullPath)) continue;
        try {
            const content = fs.readFileSync(fullPath, 'utf8');
            const extracted = extractReadableTextFromSource(content);
            if (extracted.length > 40) {
                rawDocs.push({
                    pageTitle: spec.pageTitle,
                    sourceUrl: spec.sourceUrl,
                    section: spec.section,
                    sourceType: 'page',
                    text: extracted
                });
            }
        } catch {
            // Ignore unreadable file
        }
    }

    rawDocs.push(...parseProgramDetailsFile());
    rawDocs.push(...parseSiteTsActivities());
    rawDocs.push(...parseFacultySummary());
    rawDocs.push(...(await extractLiveDatabaseDocuments()));
    rawDocs.push(...(await crawlConfiguredSiteUrls()));

    const chunks = [];
    const seenHashes = new Set();

    for (const doc of rawDocs) {
        const docChunks = doc.noSplit
            ? [stripSvgMentions(String(doc.text || '').replace(/\s+/g, ' ').trim())].filter(Boolean)
            : chunkText(doc.text, { maxChars: 900, overlapSentences: 1 });
        docChunks.forEach((chunkBody, idx) => {
            const normalized = stripSvgMentions(chunkBody);
            if (normalized.length < 30) return;

            const contentHash = hashContent(`${doc.sourceUrl}|${doc.pageTitle}|${normalized}`);
            if (seenHashes.has(contentHash)) return;
            seenHashes.add(contentHash);

            const chunkId = `${doc.sourceUrl.replace(/[^a-z0-9]/gi, '_')}_${contentHash.slice(0, 10)}_${idx}`;
            chunks.push({
                chunkId,
                contentHash,
                pageTitle: stripSvgMentions(doc.pageTitle),
                sourceUrl: doc.sourceUrl,
                section: doc.section,
                content: normalized,
                keywords: extractKeywords(doc.pageTitle, doc.section, normalized),
                sourceType: doc.sourceType || 'page'
            });
        });
    }

    return {
        totalSources: rawDocs.length,
        chunks
    };
};

module.exports = {
    extractReadableTextFromSource,
    chunkText,
    buildKnowledgeChunks
};
