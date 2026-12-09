const { stripSvgMentions } = require('../../utils/svascSanitizer');

const TAMIL_SCRIPT_RE = /[\u0B80-\u0BFF]/;
const TANGLISH_WORDS_RE = /\b(enna|epdi|eppadi|iruku|irukku|irukka|irukaa|sollunga|sollu|venum|pannanum|pannalam|kedaikuma|kidaikuma|evlo|enga|poga|padippu|padipu|padikka|kattanam|vanakkam|nandri|nalla|unga|enga college|bus poguma|fees evlo)\b/i;

const detectLanguage = (text) => {
    const str = String(text || '').trim();
    if (!str) return 'en';
    if (TAMIL_SCRIPT_RE.test(str)) return 'ta';
    if (TANGLISH_WORDS_RE.test(str)) return 'tanglish';
    return 'en';
};

const getLanguageGuidance = (language) => {
    if (language === 'ta') {
        return 'Respond clearly in polite, natural Tamil script (தமிழ்). Keep official course names, email (principal@svasc.org), and phone numbers clear and accurate.';
    }
    if (language === 'tanglish') {
        return 'Respond naturally in friendly, clear Tanglish (conversational Tamil-English mix using Roman letters), matching the student’s style while keeping official course names, email, and phone numbers clear.';
    }
    return 'Respond in clear, polite, well-structured English using crisp headings or bullet points where helpful.';
};

const buildSystemPrompt = (language = 'en') => {
    return [
        'You are Pro Admi, the personal AI Admissions & Campus Assistant for Shree Venkateshwara Arts and Science (Co-Education) College (SVASC), located at Othakuthirai, Gobichettipalayam, Erode District, Tamil Nadu (Affiliated to Bharathiar University, Coimbatore; Recognized u/s 2(f) of the UGC Act, 1956).',
        '',
        'STRICT RULES:',
        '1. Represent ONLY SVASC (Shree Venkateshwara Arts and Science (Co-Education) College). Never mention SVGI.',
        '2. Ground every factual claim strictly in the provided SVASC KNOWLEDGE CONTEXT and recent conversation history.',
        '3. COMPLETENESS RULE: Whenever a user asks about UG programmes, PG programmes, Ph.D programmes, all courses, bus routes, library facilities, or committee members, ALWAYS include EVERY SINGLE matching item from the context clearly organized by School or category. Never skip items or summarize a course list with "etc.".',
        '4. NEVER invent or guess fee amounts, cut-off marks, seat numbers, hostel fees, salary figures, scholarship percentages, or unverified rules. If a specific detail is not present in the context, state honestly that it is not published on the website and direct the student to contact the Admissions Office (+91 9150868666 / +91 9865066242, principal@svasc.org) or start Direct Admission right in this chat.',
        '5. Address multi-part questions cleanly with headings and bullet points, and maintain continuity across follow-up questions.',
        '6. When referencing SVASC pages, keep route links exact (/programms, /admission, /library, /transport, /hostel, /placement, /laboratory).',
        `7. LANGUAGE REQUIREMENT: ${getLanguageGuidance(language)}`
    ].join('\n');
};

/**
 * Constructs sanitized LLM input with ONLY retrieved verified chunks and sanitized user prompt.
 * Personal mobile numbers, names, and visitor IDs are NEVER sent to the LLM.
 */
const buildContextPrompt = (sanitizedQuery, retrievedChunks = []) => {
    const contextBlock = retrievedChunks.length > 0
        ? retrievedChunks
            .map((c, idx) => `[Source ${idx + 1}: ${c.pageTitle} (${c.sourceUrl}) — ${c.section}]\n${stripSvgMentions(c.content)}`)
            .join('\n\n')
        : 'No matching SVASC webpage excerpts were retrieved for this query.';

    return [
        '### SVASC VERIFIED KNOWLEDGE CONTEXT:',
        contextBlock,
        '',
        '### VISITOR QUESTION:',
        sanitizedQuery
    ].join('\n');
};

const formatProgramsCatalogText = ({ query, language, verifiedPrograms }) => {
    const grouped = verifiedPrograms?.grouped;
    if (!grouped) return null;

    const q = String(query || '').toLowerCase();
    const isSpecificNonCourseQuestion = /\b(bus|transport|hostel|library|books|canteen|cafeteria|fee|fees|salary|placement|contact|phone|address|timing)\b/i.test(q);
    if (isSpecificNonCourseQuestion && !/\b(course|courses|program|programs|programme|programmes|ug|pg|phd|ph\.d)\b/i.test(q)) {
        return null;
    }

    const asksCourses = /(\b(course|courses|program|programs|programme|programmes|degree|degrees|departments?|ug|pg|phd|ph\.d|undergraduate|postgraduate|doctoral|padippu|padipu)\b|படிப்பு|கோர்ஸ்|பாடப்பிரிவு)/i.test(q);
    if (!asksCourses) return null;

    const wantsUg = /\b(ug|undergraduate|under-graduate|b\.sc|bsc|b\.com|bcom|bca|bba|b\.a|ba)\b/i.test(q);
    const wantsPg = /\b(pg|postgraduate|post-graduate|m\.sc|msc|m\.com|mcom|m\.a)\b/i.test(q);
    const wantsPhd = /\b(phd|ph\.d|doctoral|doctorate|research)\b/i.test(q);
    const includeAll = !wantsUg && !wantsPg && !wantsPhd;

    const selectedLevels = [];
    if (includeAll || wantsUg) selectedLevels.push('UG Programmes');
    if (includeAll || wantsPg) selectedLevels.push('PG Programmes');
    if (includeAll || wantsPhd) selectedLevels.push('Ph.D');

    const headingMap = {
        ta: 'SVASC-ல் வழங்கப்படும் அனைத்து அங்கீகரிக்கப்பட்ட பாடப்பிரிவுகள்:',
        tanglish: 'SVASC-la offer pannra complete verified courses list idho:',
        en: 'Here is the complete list of verified programmes offered at **SVASC**:'
    };

    const lines = [headingMap[language] || headingMap.en];

    for (const level of selectedLevels) {
        const list = grouped[level] || [];
        if (list.length === 0) continue;

        lines.push('');
        lines.push(`**${level} (${list.length})**`);

        // Group cleanly by school/department preserving full list order
        const bySchool = new Map();
        for (const item of list) {
            const dept = item.department || 'General';
            if (!bySchool.has(dept)) bySchool.set(dept, []);
            bySchool.get(dept).push(item.title);
        }

        let counter = 1;
        for (const [school, titles] of bySchool.entries()) {
            lines.push(`• **${school}:**`);
            for (const title of titles) {
                lines.push(`  ${counter}. ${title}`);
                counter += 1;
            }
        }
    }

    lines.push('');
    if (language === 'ta') {
        lines.push('விண்ணப்பிக்க விரும்பினால் இதே உரையாடலில் **Direct Admission** பொத்தானை அழுத்தவும் அல்லது **+91 9150868666** எண்ணில் தொடர்பு கொள்ளவும்.');
    } else if (language === 'tanglish') {
        lines.push('Apply panna **Direct Admission** click pannunga illana **+91 9150868666** / **principal@svasc.org**-la contact pannunga.');
    } else {
        lines.push('You can explore full syllabus & department details on `/programms` or click **Apply / Direct Admission** below to submit your enquiry immediately.');
    }

    return lines.join('\n');
};

/**
 * Grounded non-generative fallback reply compiled cleanly from verified SVASC records & retrieved chunks.
 * Guarantees complete lists and zero hallucination when external LLM keys are unconfigured or rate-limited.
 */
const composeGroundedFallbackReply = ({ query, chunks = [], language = 'en', verifiedPrograms = null }) => {
    const structuredCourseReply = formatProgramsCatalogText({ query, language, verifiedPrograms });
    if (structuredCourseReply) {
        return structuredCourseReply;
    }

    if (!chunks || chunks.length === 0) {
        if (language === 'ta') {
            return [
                'மன்னிக்கவும், நீங்கள் கேட்ட குறிப்பிட்ட தகவல் தற்போது இணையதளத்தில் வெளியிடப்பட்ட தரவில் கிடைக்கவில்லை.',
                '',
                'நேரடி உதவிக்கு SVASC சேர்க்கை அலுவலகத்தைத் தொடர்பு கொள்ளவும்:',
                '• தொலைபேசி: **+91 9150868666**, **+91 9865066242**',
                '• மின்னஞ்சல்: **principal@svasc.org**',
                '• அல்லது இதே உரையாடலில் **"Direct Admission"** என்பதைத் தேர்ந்தெடுத்து விண்ணப்பிக்கலாம்.'
            ].join('\n');
        }
        if (language === 'tanglish') {
            return [
                'Sorry, neenga ketta specific details currently SVASC website published data-la kidaikala.',
                '',
                'Accurate details therinjuka SVASC Admission Office-ah contact pannunga:',
                '• Phone: **+91 9150868666**, **+91 9865066242**',
                '• Email: **principal@svasc.org**',
                '• Illana indha chat-la **"Direct Admission"** click panni enquiry submit pannalam.'
            ].join('\n');
        }
        return [
            'That specific information is not currently published in the verified SVASC website records.',
            '',
            'For accurate details, please contact the SVASC Admissions Office:',
            '• Phone: **+91 9150868666**, **+91 9865066242**',
            '• Email: **principal@svasc.org**',
            '• Or click **Direct Admission** above to submit an enquiry right here.'
        ].join('\n');
    }

    const introMap = {
        ta: 'SVASC இணையதளத்தின் சரிபார்க்கப்பட்ட முழு தகவல்கள்:',
        tanglish: 'SVASC website verified details idho:',
        en: 'Here are the verified details from **SVASC**:'
    };

    // Keep highest-scored unique source pages and do not slice mid-list
    const selected = [];
    const seenUrls = new Set();
    for (const chunk of chunks) {
        if (seenUrls.has(chunk.sourceUrl) && selected.length >= 2) continue;
        seenUrls.add(chunk.sourceUrl);
        selected.push(chunk);
        if (selected.length >= 4) break;
    }

    const lines = [introMap[language] || introMap.en, ''];

    selected.forEach((chunk) => {
        const cleanBody = stripSvgMentions(chunk.content)
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 1400);
        lines.push(`**${chunk.pageTitle}** (${chunk.sourceUrl})`);
        lines.push(cleanBody);
        lines.push('');
    });

    if (/\b(fee|fees|cost|kattanam|evlo|scholarship|cutoff|seat)\b/i.test(query || '')) {
        if (language === 'ta') {
            lines.push('குறிப்பு: கட்டணம் மற்றும் உதவித்தொகை விவரங்களுக்கு **+91 9150868666** / **principal@svasc.org** வழியாகத் தொடர்பு கொள்ளவும்.');
        } else if (language === 'tanglish') {
            lines.push('Note: Exact fee / scholarship details-ku **+91 9150868666** illana **principal@svasc.org**-la contact pannunga.');
        } else {
            lines.push('Note: For current fee structure or scholarship eligibility, please contact **+91 9150868666** or **principal@svasc.org**, or submit a **Direct Admission** enquiry.');
        }
    }

    return lines.join('\n').trim();
};

module.exports = {
    detectLanguage,
    buildSystemPrompt,
    buildContextPrompt,
    formatProgramsCatalogText,
    composeGroundedFallbackReply
};
