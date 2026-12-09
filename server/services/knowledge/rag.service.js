const mongoose = require('mongoose');
const CollegeKnowledgeBase = require('../../models/chatbot/knowledgeChunk.model');
const KnowledgeIndexMeta = require('../../models/chatbot/knowledgeMeta.model');
const { buildKnowledgeChunks } = require('./crawler.service');

const EMBEDDING_MODEL = process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001';
const EMBEDDING_DIMS = Number(process.env.GEMINI_EMBEDDING_DIMS || 768);

// In-memory index cache for instant local/fallback retrieval and unit testing
let memoryChunks = [];
let memoryMeta = {
    lastIndexedAt: null,
    totalChunks: 0,
    totalSources: 0,
    embeddedChunks: 0,
    embeddingModel: EMBEDDING_MODEL,
    indexDurationMs: 0,
    lastError: ''
};

// Multilingual Tamil + Tanglish + English domain normalization table
const QUERY_EXPANSIONS = [
    {
        pattern: /(\b(bus|transport|route|routes|travel)\b|பஸ்|பேருந்து|வழித்தடம்)/i,
        terms: 'free bus transport routes tiruppur annur avinashi sathy bannari erode chennimalai arachalur bhavani komarapalayam edappadi thiruchengode anthiyur'
    },
    {
        pattern: /(\b(library|books|book|volumes|journals|reading|nuulagam|noolagam|pusthagam|librar\w*)\b|நூலகம்|புத்தகம்|லைப்ரரி)/i,
        terms: 'library portal 2019 4000 sq ft 80 seating 6644 volumes 2272 titles working hours'
    },
    {
        pattern: /(\b(hostel|stay|accommodation|room|mess)\b|விடுதி|ஹாஸ்டல்|தங்குமிடம்)/i,
        terms: 'hostel on campus 24/7 monitoring study hours 7 pm 8 pm safety warden'
    },
    {
        pattern: /(\b(course|courses|program|programs|programme|programmes|degree|ug|pg|phd|department|padippu|padipu|padikka)\b|படிப்பு|கோர்ஸ்|பாடப்பிரிவு)/i,
        terms: 'ug pg phd programmes courses departments bsc bca bcom bba ba msc ma mcom research school'
    },
    {
        pattern: /(\b(admission|admissions|admit|apply|applying|join|joining|enroll|enrol|register|seat|seats|fees|fee|scholarship|eligib\w*|entrance|cutoff|procedure|process|kattanam|evlo)\b|சேர்க்கை|அட்மிஷன்|விண்ணப்ப|சேர|கட்டணம்)/i,
        terms: 'direct admission 2026-27 open apply eligibility qualification scholarship othakuthirai gobichettipalayam bharathiar university helpline +91 9150868666 principal@svasc.org'
    },
    {
        pattern: /(\b(placement|job|jobs|recruit\w*|salary|package|career|velai)\b|வேலைவாய்ப்பு|பிளேஸ்மென்ட்|கம்பெனி)/i,
        terms: 'training placement cell recruiters tcs cognizant mrf nokia tata electronics foxconn motherson kgisl'
    },
    {
        pattern: /(\b(lab|labs|laboratory|computer|sewing|microbiology)\b|ஆய்வகம்|லேப்)/i,
        terms: 'laboratory computer lab intel core i3 8gb ram sewing laboratory microbiology lab'
    },
    {
        pattern: /(\b(cafeteria|canteen|food|lunch|breakfast)\b|உணவகம்|கேன்டீன்)/i,
        terms: 'cafeteria canteen 8:00 am 6:00 pm breakfast lunch vegetarian non-vegetarian snacks'
    },
    {
        pattern: /(\b(lms|camu|attendance|portal|app)\b|வருகைப்பதிவு)/i,
        terms: 'learning management system camu software real time parent attendance updates'
    },
    {
        pattern: /(\b(smart|smartclass|classroom|digital|projector)\b|ஸ்மார்ட்)/i,
        terms: 'smart wall classrooms interactive digital boards audio-visual systems'
    },
    {
        pattern: /(\b(contact|phone|mobile|call|email|mail|address|where|location|enga|mukavari)\b|தொடர்பு|முகவரி|எங்கே|போன்)/i,
        terms: 'contact phone +91 9150868666 +91 9865066242 principal@svasc.org address othakuthirai gobichettipalayam erode 638455'
    },
    {
        pattern: /(\b(principal|chairman|secretary|ceo|leadership|founder|head)\b|முதல்வர்|தலைவர்|செயலாளர்)/i,
        terms: 'chairman venkatachalam secretary karupanan ceo gowtham principal ramkumar message'
    },
    {
        pattern: /(\b(iqac|naac|committee|grievance|nss|ncc|yrc|club|clubs|sports)\b|விளையாட்டு|கிளப்)/i,
        terms: 'iqac naac committee reconstituted 2026 nss ncc clubs sports physical education'
    }
];

const STOP_WORDS = new Set([
    'a', 'an', 'the', 'is', 'are', 'am', 'was', 'were', 'be', 'been', 'being',
    'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'about', 'into',
    'and', 'or', 'but', 'if', 'this', 'that', 'these', 'those', 'what', 'which',
    'who', 'whom', 'where', 'when', 'why', 'how', 'do', 'does', 'did', 'can',
    'could', 'should', 'would', 'will', 'tell', 'me', 'give', 'please', 'have',
    'has', 'had', 'svasc', 'college', 'there', 'any', 'your', 'our', 'their',
    'enna', 'iruku', 'irukku', 'irukka', 'irukaa', 'sollunga', 'sollu', 'pannanum',
    'epdi', 'eppadi', 'venum', 'unga', 'ethana', 'la', 'ku', 'da', 'nu', 'ah'
]);

const expandAndTokenizeQuery = (queryText) => {
    let expanded = String(queryText || '').trim();
    for (const rule of QUERY_EXPANSIONS) {
        if (rule.pattern.test(expanded)) {
            expanded += ` ${rule.terms}`;
        }
    }

    const tokens = expanded
        .toLowerCase()
        .replace(/[^\p{L}\p{N}+]/gu, ' ')
        .split(/\s+/)
        .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

    return {
        expandedText: expanded,
        tokens: Array.from(new Set(tokens))
    };
};

const fetchGeminiEmbedding = async (text, taskType = 'RETRIEVAL_DOCUMENT') => {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) return null;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(EMBEDDING_MODEL)}:embedContent`;
    const body = {
        content: {
            parts: [{ text: String(text || '').slice(0, 6000) }]
        },
        taskType,
        outputDimensionality: EMBEDDING_DIMS
    };

    const res = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000)
    });

    if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`Gemini embedContent ${res.status}: ${errText.slice(0, 200)}`);
    }

    const json = await res.json();
    const values = json?.embedding?.values;
    return Array.isArray(values) ? values : null;
};

const cosineSimilarity = (vecA, vecB) => {
    if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecA.length !== vecB.length) {
        return 0;
    }
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
        dot += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }
    const denom = Math.sqrt(normA) * Math.sqrt(normB);
    return denom > 0 ? dot / denom : 0;
};

/**
 * Re-indexes all verified SVASC sources incrementally into memory and MongoDB.
 */
const reindexKnowledgeBase = async ({ force = false } = {}) => {
    const startedAt = Date.now();
    const { totalSources, chunks } = await buildKnowledgeChunks();
    const dbReady = mongoose.connection.readyState === 1;

    let existingByHash = new Map();
    if (dbReady) {
        const existingDocs = await CollegeKnowledgeBase.find({}, {
            contentHash: 1,
            embedding: 1,
            embeddingModel: 1
        }).lean();
        existingByHash = new Map(existingDocs.map((d) => [d.contentHash, d]));
    } else if (memoryChunks.length > 0) {
        existingByHash = new Map(memoryChunks.map((d) => [d.contentHash, d]));
    }

    const hasGeminiKey = Boolean((process.env.GEMINI_API_KEY || '').trim());
    let embeddedCount = 0;
    let embedError = '';
    const enrichedChunks = [];
    const now = new Date();

    for (const chunk of chunks) {
        const prev = existingByHash.get(chunk.contentHash);
        let embedding = (!force && prev?.embedding?.length) ? prev.embedding : undefined;
        let embeddingModel = prev?.embeddingModel || 'lexical-hybrid';

        if (!embedding && hasGeminiKey && !embedError) {
            try {
                const vec = await fetchGeminiEmbedding(
                    `${chunk.pageTitle} (${chunk.section})\n${chunk.content}`,
                    'RETRIEVAL_DOCUMENT'
                );
                if (vec) {
                    embedding = vec;
                    embeddingModel = EMBEDDING_MODEL;
                }
            } catch (err) {
                // Stop calling remote embed API for remaining chunks if quota/key fails cleanly
                embedError = err.message;
            }
        }

        if (embedding && embedding.length > 0) {
            embeddedCount++;
        }

        enrichedChunks.push({
            ...chunk,
            embedding,
            embeddingModel,
            lastIndexedAt: now,
            status: 'active'
        });
    }

    memoryChunks = enrichedChunks;

    if (dbReady) {
        const activeHashes = enrichedChunks.map((c) => c.contentHash);
        const bulkOps = enrichedChunks.map((c) => ({
            updateOne: {
                filter: { contentHash: c.contentHash },
                update: {
                    $set: {
                        chunkId: c.chunkId,
                        contentHash: c.contentHash,
                        pageTitle: c.pageTitle,
                        sourceUrl: c.sourceUrl,
                        section: c.section,
                        content: c.content,
                        keywords: c.keywords,
                        embedding: c.embedding,
                        embeddingModel: c.embeddingModel,
                        sourceType: c.sourceType,
                        lastIndexedAt: c.lastIndexedAt,
                        status: 'active'
                    }
                },
                upsert: true
            }
        }));

        if (bulkOps.length > 0) {
            await CollegeKnowledgeBase.bulkWrite(bulkOps, { ordered: false });
        }
        await CollegeKnowledgeBase.updateMany(
            { contentHash: { $nin: activeHashes }, status: 'active' },
            { $set: { status: 'stale' } }
        );
    }

    const durationMs = Date.now() - startedAt;
    memoryMeta = {
        lastIndexedAt: now,
        totalChunks: enrichedChunks.length,
        totalSources,
        embeddedChunks: embeddedCount,
        embeddingModel: hasGeminiKey && !embedError ? EMBEDDING_MODEL : 'lexical-hybrid',
        indexDurationMs: durationMs,
        lastError: embedError
    };

    if (dbReady) {
        await KnowledgeIndexMeta.findOneAndUpdate(
            { key: 'svasc_knowledge_meta' },
            {
                $set: {
                    lastIndexedAt: now,
                    totalChunks: enrichedChunks.length,
                    totalSources,
                    embeddedChunks: embeddedCount,
                    embeddingModel: memoryMeta.embeddingModel,
                    indexDurationMs: durationMs,
                    lastError: embedError
                },
                $setOnInsert: { key: 'svasc_knowledge_meta' }
            },
            { upsert: true }
        );
    }

    return memoryMeta;
};

/**
 * Ensures in-memory chunks are warm (loads from MongoDB first if connected, otherwise crawls sources).
 */
const ensureKnowledgeLoaded = async () => {
    if (memoryChunks.length > 0) return memoryChunks;

    if (mongoose.connection.readyState === 1) {
        const stored = await CollegeKnowledgeBase.find({ status: 'active' }).lean();
        const hasDirectAdmissionDoc = stored?.some(
            (c) => c.pageTitle === 'SVASC Direct Admission 2026–27 Process & Official Data'
        );
        if (stored && stored.length > 0 && hasDirectAdmissionDoc) {
            memoryChunks = stored;
            const meta = await KnowledgeIndexMeta.findOne({ key: 'svasc_knowledge_meta' }).lean();
            if (meta) {
                memoryMeta = {
                    lastIndexedAt: meta.lastIndexedAt,
                    totalChunks: meta.totalChunks,
                    totalSources: meta.totalSources,
                    embeddedChunks: meta.embeddedChunks,
                    embeddingModel: meta.embeddingModel,
                    indexDurationMs: meta.indexDurationMs,
                    lastError: meta.lastError
                };
            }
            return memoryChunks;
        }
    }

    await reindexKnowledgeBase({ force: false });
    return memoryChunks;
};

/**
 * Hybrid Semantic Vector + BM25 Lexical Retrieval across SVASC knowledge chunks.
 */
const retrieveRelevantChunks = async (queryText, { topK = 8 } = {}) => {
    const chunks = await ensureKnowledgeLoaded();
    if (!chunks || chunks.length === 0) return [];

    const { expandedText, tokens } = expandAndTokenizeQuery(queryText);

    // Detect explicit high-value catalog & facility intents so complete master docs always surface first
    const qLower = String(queryText || '').toLowerCase();
    const wantsAllCourses = /\b(course|courses|program|programs|programme|programmes|degree|padippu|padipu)\b|படிப்பு|கோர்ஸ்/i.test(queryText || '');
    const wantsUg = /\b(ug|undergraduate|under-graduate|b\.sc|bsc|b\.com|bcom|bca|bba|b\.a|ba)\b/i.test(queryText || '');
    const wantsPg = /\b(pg|postgraduate|post-graduate|m\.sc|msc|m\.com|mcom|m\.a)\b/i.test(queryText || '');
    const wantsPhd = /\b(phd|ph\.d|doctoral|doctorate|research)\b/i.test(queryText || '');
    const wantsGenericCourses = wantsAllCourses && !wantsUg && !wantsPg && !wantsPhd;
    const wantsAdmission = /(\b(admission|admissions|admit|apply|applying|enroll|enrol|join|joining|register|direct\s*admission|entrance|seat|seats|cutoff|procedure|process)\b|சேர்க்கை|அட்மிஷன்|விண்ணப்ப|சேர)/i.test(queryText || '');

    // Optional query vector when any stored chunks contain embeddings
    let queryEmbedding = null;
    const hasVectors = chunks.some((c) => Array.isArray(c.embedding) && c.embedding.length > 0);
    if (hasVectors && (process.env.GEMINI_API_KEY || '').trim()) {
        try {
            queryEmbedding = await fetchGeminiEmbedding(expandedText, 'RETRIEVAL_QUERY');
        } catch {
            queryEmbedding = null;
        }
    }

    // Compute inverse-document-frequency weights over active corpus
    const docFreq = new Map();
    const N = chunks.length;
    for (const token of tokens) {
        let count = 0;
        for (const chunk of chunks) {
            const hay = `${chunk.pageTitle} ${chunk.section} ${chunk.content}`.toLowerCase();
            if (hay.includes(token)) count++;
        }
        docFreq.set(token, count);
    }

    const rawLower = String(queryText || '').toLowerCase().trim();

    const scored = chunks.map((chunk) => {
        const titleLower = String(chunk.pageTitle || '').toLowerCase();
        const sectionLower = String(chunk.section || '').toLowerCase();
        const bodyLower = String(chunk.content || '').toLowerCase();
        const fullLower = `${titleLower} ${sectionLower} ${bodyLower}`;

        let lexicalScore = 0;
        for (const token of tokens) {
            const df = docFreq.get(token) || 0;
            if (df === 0) continue;
            const idf = Math.log((N - df + 0.5) / (df + 0.5) + 1);

            let tf = 0;
            if (titleLower.includes(token)) tf += 3.0;
            if (sectionLower.includes(token)) tf += 2.0;
            if (Array.isArray(chunk.keywords) && chunk.keywords.includes(token)) tf += 1.5;

            // Count occurrences in body capped at 4 for BM25 saturation
            let pos = bodyLower.indexOf(token);
            let occurrences = 0;
            while (pos !== -1 && occurrences < 4) {
                occurrences++;
                pos = bodyLower.indexOf(token, pos + token.length);
            }
            tf += occurrences * 1.1;

            if (tf > 0) {
                lexicalScore += idf * ((tf * 1.8) / (tf + 1.2));
            }
        }

        // Exact phrase bonus
        if (rawLower.length >= 6 && fullLower.includes(rawLower)) {
            lexicalScore += 4.5;
        }

        const vectorScore = (queryEmbedding && chunk.embedding?.length)
            ? cosineSimilarity(queryEmbedding, chunk.embedding) * 10
            : 0;

        let intentBoost = 0;
        if (chunk.pageTitle === 'SVASC UG Programmes Offered' && (wantsUg || wantsGenericCourses)) intentBoost += 14;
        if (chunk.pageTitle === 'SVASC PG Programmes Offered' && (wantsPg || wantsGenericCourses)) intentBoost += 12;
        if (chunk.pageTitle === 'SVASC Research (Ph.D) Programmes Offered' && (wantsPhd || wantsGenericCourses)) intentBoost += 12;
        if (chunk.pageTitle === 'SVASC Complete Programmes Overview (UG, PG & Ph.D)' && wantsAllCourses) intentBoost += 8;
        if (chunk.pageTitle === 'SVASC Bus Transport Routes (13 Routes)' && /(\b(bus|transport|route|routes)\b|பஸ்|பேருந்து)/i.test(qLower)) intentBoost += 12;
        if (chunk.pageTitle === 'SVASC Library Portal Key Facts & Timings' && /(\b(library|books|volumes|timing|nuulagam|noolagam)\b|நூலகம்|புத்தகம்)/i.test(qLower)) intentBoost += 12;
        if (chunk.pageTitle === 'SVASC Official Contact & Location' && /(\b(contact|phone|mobile|email|address|location|enga)\b|தொடர்பு|முகவரி)/i.test(qLower)) intentBoost += 12;
        if (chunk.pageTitle === 'SVASC Direct Admission 2026–27 Process & Official Data' && wantsAdmission) intentBoost += 15;

        const baseScore = vectorScore > 0
            ? (vectorScore * 0.55) + (lexicalScore * 0.45)
            : lexicalScore;
        const score = baseScore + intentBoost;

        return {
            chunkId: chunk.chunkId,
            pageTitle: chunk.pageTitle,
            sourceUrl: chunk.sourceUrl,
            section: chunk.section,
            content: chunk.content,
            score: Number(score.toFixed(4))
        };
    });

    return scored
        .filter((item) => item.score > 0.35)
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);
};

const getKnowledgeStatus = async () => {
    await ensureKnowledgeLoaded();
    if (mongoose.connection.readyState === 1) {
        const [activeCount, staleCount, meta] = await Promise.all([
            CollegeKnowledgeBase.countDocuments({ status: 'active' }),
            CollegeKnowledgeBase.countDocuments({ status: 'stale' }),
            KnowledgeIndexMeta.findOne({ key: 'svasc_knowledge_meta' }).lean()
        ]);
        return {
            ...(meta || memoryMeta),
            activeChunks: activeCount,
            staleChunks: staleCount
        };
    }
    return {
        ...memoryMeta,
        activeChunks: memoryChunks.length,
        staleChunks: 0
    };
};

const _resetMemoryCache = () => {
    memoryChunks = [];
};

module.exports = {
    reindexKnowledgeBase,
    ensureKnowledgeLoaded,
    retrieveRelevantChunks,
    getKnowledgeStatus,
    _resetMemoryCache
};
