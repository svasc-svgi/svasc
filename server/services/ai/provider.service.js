const crypto = require('crypto');
const mongoose = require('mongoose');
const KnowledgeIndexMeta = require('../../models/chatbot/knowledgeMeta.model');
const { stripSvgMentions } = require('../../utils/svascSanitizer');
const {
    buildSystemPrompt,
    buildContextPrompt,
    composeGroundedFallbackReply
} = require('./prompt.service');

const CACHE_TTL_MS = Number(process.env.CHATBOT_CACHE_TTL_MS || 15 * 60 * 1000);
const CACHE_MAX_ENTRIES = 400;

const responseCache = new Map();

const runtimeConfig = {
    primaryProvider: (process.env.AI_PRIMARY_PROVIDER || 'gemini').toLowerCase(),
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    backupProvider: (process.env.AI_BACKUP_PROVIDER || 'groq').toLowerCase(),
    groqModel: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    requestTimeoutMs: Number(process.env.AI_REQUEST_TIMEOUT_MS || 12000)
};

const metrics = {
    totalQueries: 0,
    cacheHits: 0,
    geminiSuccess: 0,
    geminiErrors: 0,
    groqSuccess: 0,
    groqErrors: 0,
    fallbackExtractive: 0,
    lastErrorMessage: '',
    lastErrorAt: null,
    providerCooldownUntil: {
        gemini: 0,
        groq: 0
    }
};

let configHydratedFromDb = false;

const hydrateAiConfigFromDb = async () => {
    if (configHydratedFromDb || mongoose.connection.readyState !== 1) return;
    try {
        const meta = await KnowledgeIndexMeta.findOne({ key: 'svasc_knowledge_meta' }).lean();
        if (meta?.aiConfig) {
            if (meta.aiConfig.primaryProvider) runtimeConfig.primaryProvider = meta.aiConfig.primaryProvider;
            if (meta.aiConfig.geminiModel) runtimeConfig.geminiModel = meta.aiConfig.geminiModel;
            if (meta.aiConfig.backupProvider) runtimeConfig.backupProvider = meta.aiConfig.backupProvider;
            if (meta.aiConfig.groqModel) runtimeConfig.groqModel = meta.aiConfig.groqModel;
        }
        configHydratedFromDb = true;
    } catch {
        // Keep env defaults
    }
};

const persistMetricCounters = async () => {
    if (mongoose.connection.readyState !== 1) return;
    try {
        await KnowledgeIndexMeta.findOneAndUpdate(
            { key: 'svasc_knowledge_meta' },
            {
                $set: {
                    'usageStats.totalQueries': metrics.totalQueries,
                    'usageStats.cacheHits': metrics.cacheHits,
                    'usageStats.geminiSuccess': metrics.geminiSuccess,
                    'usageStats.geminiErrors': metrics.geminiErrors,
                    'usageStats.groqSuccess': metrics.groqSuccess,
                    'usageStats.groqErrors': metrics.groqErrors,
                    'usageStats.fallbackExtractive': metrics.fallbackExtractive,
                    'usageStats.lastErrorMessage': metrics.lastErrorMessage,
                    'usageStats.lastErrorAt': metrics.lastErrorAt
                },
                $setOnInsert: { key: 'svasc_knowledge_meta' }
            },
            { upsert: true }
        );
    } catch {
        // Non-blocking metrics persistence
    }
};

const makeCacheKey = ({ query, language, chunkIds }) => {
    const normalized = String(query || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const hash = crypto
        .createHash('sha256')
        .update(`${language}|${normalized}|${chunkIds.join(',')}`)
        .digest('hex');
    return hash;
};

const getCachedResponse = (key) => {
    const entry = responseCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
        responseCache.delete(key);
        return null;
    }
    return entry.value;
};

const setCachedResponse = (key, value) => {
    if (responseCache.size >= CACHE_MAX_ENTRIES) {
        const oldestKey = responseCache.keys().next().value;
        if (oldestKey !== undefined) responseCache.delete(oldestKey);
    }
    responseCache.set(key, {
        value,
        expiresAt: Date.now() + CACHE_TTL_MS
    });
};

const callGeminiProvider = async ({ systemPrompt, history = [], userTurnContent, model, timeoutMs }) => {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
        const err = new Error('GEMINI_API_KEY is not configured');
        err.code = 'MISSING_KEY';
        throw err;
    }

    const contents = [];
    for (const msg of history.slice(-6)) {
        if (!msg?.text) continue;
        contents.push({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: String(msg.text).slice(0, 1200) }]
        });
    }
    contents.push({
        role: 'user',
        parts: [{ text: userTurnContent }]
    });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const res = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
            system_instruction: {
                parts: [{ text: systemPrompt }]
            },
            contents,
            generationConfig: {
                temperature: 0.2,
                maxOutputTokens: 1200
            }
        }),
        signal: AbortSignal.timeout(timeoutMs)
    });

    if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        const err = new Error(`Gemini API ${res.status}: ${errBody.slice(0, 200)}`);
        err.status = res.status;
        throw err;
    }

    const data = await res.json();
    const candidateText = data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim();

    if (!candidateText) {
        throw new Error('Gemini returned empty response');
    }

    return stripSvgMentions(candidateText);
};

const callGroqProvider = async ({ systemPrompt, history = [], userTurnContent, model, timeoutMs }) => {
    const apiKey = (process.env.GROQ_API_KEY || '').trim();
    if (!apiKey) {
        const err = new Error('GROQ_API_KEY is not configured');
        err.code = 'MISSING_KEY';
        throw err;
    }

    const messages = [{ role: 'system', content: systemPrompt }];
    for (const msg of history.slice(-6)) {
        if (!msg?.text) continue;
        messages.push({
            role: msg.role === 'assistant' ? 'assistant' : 'user',
            content: String(msg.text).slice(0, 1200)
        });
    }
    messages.push({ role: 'user', content: userTurnContent });

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model,
            messages,
            temperature: 0.2,
            max_tokens: 1200
        }),
        signal: AbortSignal.timeout(timeoutMs)
    });

    if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        const err = new Error(`Groq API ${res.status}: ${errBody.slice(0, 200)}`);
        err.status = res.status;
        throw err;
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content?.trim();
    if (!content) {
        throw new Error('Groq returned empty response');
    }

    return stripSvgMentions(content);
};

const buildProviderOrder = () => {
    const list = [runtimeConfig.primaryProvider, runtimeConfig.backupProvider]
        .filter((p) => p === 'gemini' || p === 'groq');
    return Array.from(new Set(list));
};

/**
 * Generates a grounded SVASC response with primary -> backup failover and caching.
 * Supports dependency-injected provider overrides for deterministic unit testing.
 */
const generateGroundedReply = async ({
    query,
    language = 'en',
    chunks = [],
    history = [],
    verifiedPrograms = null,
    skipCache = false,
    providerOverrides = null
}) => {
    await hydrateAiConfigFromDb();
    metrics.totalQueries += 1;

    const chunkIds = chunks.map((c) => c.chunkId || c.sourceUrl);
    // Cache only single-turn/fresh factual lookups cleanly (when history is empty or first question)
    const canCache = !skipCache && history.length <= 2;
    const cacheKey = canCache ? makeCacheKey({ query, language, chunkIds }) : null;

    if (cacheKey) {
        const cached = getCachedResponse(cacheKey);
        if (cached) {
            metrics.cacheHits += 1;
            persistMetricCounters();
            return {
                ...cached,
                cached: true
            };
        }
    }

    const systemPrompt = buildSystemPrompt(language);
    const userTurnContent = buildContextPrompt(query, chunks);

    const invokeProvider = {
        gemini: providerOverrides?.gemini || ((args) => callGeminiProvider({ ...args, model: runtimeConfig.geminiModel })),
        groq: providerOverrides?.groq || ((args) => callGroqProvider({ ...args, model: runtimeConfig.groqModel }))
    };

    const order = buildProviderOrder();
    const now = Date.now();
    const errors = [];

    for (const providerName of order) {
        if (metrics.providerCooldownUntil[providerName] > now && !providerOverrides) {
            continue;
        }

        const fn = invokeProvider[providerName];
        if (!fn) continue;

        try {
            const replyText = await fn({
                systemPrompt,
                history,
                userTurnContent,
                timeoutMs: runtimeConfig.requestTimeoutMs
            });

            if (providerName === 'gemini') metrics.geminiSuccess += 1;
            if (providerName === 'groq') metrics.groqSuccess += 1;

            const result = {
                text: stripSvgMentions(replyText),
                provider: providerName,
                model: providerName === 'gemini' ? runtimeConfig.geminiModel : runtimeConfig.groqModel,
                cached: false,
                fallbackUsed: providerName !== runtimeConfig.primaryProvider
            };

            if (cacheKey) {
                setCachedResponse(cacheKey, result);
            }
            persistMetricCounters();
            return result;
        } catch (err) {
            if (providerName === 'gemini') metrics.geminiErrors += 1;
            if (providerName === 'groq') metrics.groqErrors += 1;

            // Back off momentarily on HTTP 429 rate-limit responses (no paid tier escalation)
            if (err.status === 429) {
                metrics.providerCooldownUntil[providerName] = Date.now() + 60 * 1000;
            }
            metrics.lastErrorMessage = err.message;
            metrics.lastErrorAt = new Date();
            errors.push(`${providerName}: ${err.message}`);
        }
    }

    // Both remote AI providers failed or are unconfigured -> return verified grounded excerpt fallback
    metrics.fallbackExtractive += 1;
    persistMetricCounters();

    const fallbackText = composeGroundedFallbackReply({ query, chunks, language, verifiedPrograms });
    return {
        text: stripSvgMentions(fallbackText),
        provider: 'svasc-verified-kb',
        model: 'grounded-extractive',
        cached: false,
        fallbackUsed: true,
        providerErrors: errors
    };
};

const getAiStatus = async () => {
    await hydrateAiConfigFromDb();
    return {
        primaryProvider: runtimeConfig.primaryProvider,
        geminiModel: runtimeConfig.geminiModel,
        geminiConfigured: Boolean((process.env.GEMINI_API_KEY || '').trim()),
        backupProvider: runtimeConfig.backupProvider,
        groqModel: runtimeConfig.groqModel,
        groqConfigured: Boolean((process.env.GROQ_API_KEY || '').trim()),
        requestTimeoutMs: runtimeConfig.requestTimeoutMs,
        freeTierMode: true,
        cacheSize: responseCache.size,
        usageStats: {
            totalQueries: metrics.totalQueries,
            cacheHits: metrics.cacheHits,
            geminiSuccess: metrics.geminiSuccess,
            geminiErrors: metrics.geminiErrors,
            groqSuccess: metrics.groqSuccess,
            groqErrors: metrics.groqErrors,
            fallbackExtractive: metrics.fallbackExtractive,
            lastErrorMessage: metrics.lastErrorMessage,
            lastErrorAt: metrics.lastErrorAt
        }
    };
};

const updateAiConfig = async ({ primaryProvider, geminiModel, backupProvider, groqModel } = {}) => {
    if (primaryProvider && ['gemini', 'groq'].includes(primaryProvider)) {
        runtimeConfig.primaryProvider = primaryProvider;
    }
    if (backupProvider && ['gemini', 'groq'].includes(backupProvider)) {
        runtimeConfig.backupProvider = backupProvider;
    }
    if (geminiModel && typeof geminiModel === 'string' && geminiModel.trim()) {
        runtimeConfig.geminiModel = geminiModel.trim().slice(0, 80);
    }
    if (groqModel && typeof groqModel === 'string' && groqModel.trim()) {
        runtimeConfig.groqModel = groqModel.trim().slice(0, 80);
    }

    responseCache.clear();

    if (mongoose.connection.readyState === 1) {
        await KnowledgeIndexMeta.findOneAndUpdate(
            { key: 'svasc_knowledge_meta' },
            {
                $set: {
                    'aiConfig.primaryProvider': runtimeConfig.primaryProvider,
                    'aiConfig.geminiModel': runtimeConfig.geminiModel,
                    'aiConfig.backupProvider': runtimeConfig.backupProvider,
                    'aiConfig.groqModel': runtimeConfig.groqModel
                },
                $setOnInsert: { key: 'svasc_knowledge_meta' }
            },
            { upsert: true }
        );
    }

    return await getAiStatus();
};

const _resetProviderState = () => {
    responseCache.clear();
    metrics.totalQueries = 0;
    metrics.cacheHits = 0;
    metrics.geminiSuccess = 0;
    metrics.geminiErrors = 0;
    metrics.groqSuccess = 0;
    metrics.groqErrors = 0;
    metrics.fallbackExtractive = 0;
    metrics.lastErrorMessage = '';
    metrics.lastErrorAt = null;
    metrics.providerCooldownUntil = { gemini: 0, groq: 0 };
};

module.exports = {
    generateGroundedReply,
    getAiStatus,
    updateAiConfig,
    _resetProviderState
};
