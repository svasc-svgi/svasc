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
    return 'Respond in clear, polite, well-structured English using concise sentences and bullet points where helpful.';
};

const buildSystemPrompt = (language = 'en') => {
    return [
        'You are the official AI Admissions & Campus Assistant for Shree Venkateshwara Arts and Science (Co-Education) College (SVASC), located at Othakuthirai, Gobichettipalayam, Erode District, Tamil Nadu (Affiliated to Bharathiar University, Coimbatore; Recognized u/s 2(f) of the UGC Act, 1956).',
        '',
        'STRICT RULES:',
        '1. Represent ONLY SVASC (Shree Venkateshwara Arts and Science (Co-Education) College). Never mention SVGI.',
        '2. Ground every factual claim strictly in the provided SVASC KNOWLEDGE CONTEXT and recent conversation history.',
        '3. NEVER invent or guess fee amounts, cut-off marks, seat numbers, hostel fees, salary figures, scholarship percentages, or unverified rules. If a specific detail is not present in the context, state honestly that it is not published on the website and direct the student to contact the Admissions Office (+91 9150868666 / +91 9865066242, principal@svasc.org) or start the Direct Admission enquiry right in this chat.',
        '4. Address multiple questions in a single prompt cleanly with clear headings or bullet points.',
        '5. Respect conversation continuity so follow-up questions ("What about eligibility?", "What routes are covered?", "அதற்கான தகுதி என்ன?") resolve smoothly.',
        '6. When referencing SVASC pages, keep route links exact (for example /programms, /admission, /library, /transport, /hostel, /placement, /laboratory).',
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

/**
 * Grounded non-generative fallback reply compiled purely from verified retrieved chunks.
 * Guarantees zero hallucination when external LLM keys are unconfigured or rate-limited.
 */
const composeGroundedFallbackReply = ({ query, chunks = [], language = 'en' }) => {
    if (!chunks || chunks.length === 0) {
        if (language === 'ta') {
            return [
                'மன்னிக்கவும், நீங்கள் கேட்ட குறிப்பிட்ட தகவல் தற்போது இணையதளத்தில் வெளியிடப்பட்ட தரவில் கிடைக்கவில்லை.',
                '',
                'நேரடி உதவிக்கு SVASC சேர்க்கை அலுவலகத்தைத் தொடர்பு கொள்ளவும்:',
                '• தொலைபேசி: +91 9150868666, +91 9865066242',
                '• மின்னஞ்சல்: principal@svasc.org',
                '• அல்லது இதே உரையாடலில் **"Direct Admission"** என்பதைத் தேர்ந்தெடுத்து விண்ணப்பிக்கலாம்.'
            ].join('\n');
        }
        if (language === 'tanglish') {
            return [
                'Sorry, neenga ketta specific details currently SVASC website published data-la kidaikala.',
                '',
                'Accurate details therinjuka SVASC Admission Office-ah contact pannunga:',
                '• Phone: +91 9150868666, +91 9865066242',
                '• Email: principal@svasc.org',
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
        ta: 'SVASC இணையதளத்தின் சரிபார்க்கப்பட்ட தகவல்கள்:',
        tanglish: 'SVASC website verified details idho:',
        en: 'Here is the verified information from SVASC records:'
    };

    // Deduplicate excerpts cleanly and present readable bullet points
    const selected = chunks.slice(0, 3);
    const lines = [introMap[language] || introMap.en, ''];

    selected.forEach((chunk) => {
        const cleanBody = stripSvgMentions(chunk.content).slice(0, 380).trim();
        const suffix = chunk.content.length > 380 ? '...' : '';
        lines.push(`• **${chunk.pageTitle}** (${chunk.sourceUrl}): ${cleanBody}${suffix}`);
    });

    if (/\b(fee|fees|cost|kattanam|evlo|scholarship|cutoff|seat)\b/i.test(query || '')) {
        lines.push('');
        if (language === 'ta') {
            lines.push('குறிப்பு: கட்டணம் மற்றும் உதவித்தொகை விவரங்களுக்கு +91 9150868666 / principal@svasc.org வழியாகத் தொடர்பு கொள்ளவும்.');
        } else if (language === 'tanglish') {
            lines.push('Note: Exact fee / scholarship details-ku +91 9150868666 illana principal@svasc.org-la contact pannunga.');
        } else {
            lines.push('Note: For current fee structure or scholarship eligibility, please contact **+91 9150868666** or **principal@svasc.org**, or submit a **Direct Admission** enquiry.');
        }
    }

    return lines.join('\n');
};

module.exports = {
    detectLanguage,
    buildSystemPrompt,
    buildContextPrompt,
    composeGroundedFallbackReply
};
