const crypto = require('crypto');
const mongoose = require('mongoose');
const ChatSession = require('../models/chatbot/chatSession.model');
const VisitorInteraction = require('../models/chatbot/visitorInteraction.model');
const ProgramService = require('./programs.service');
const AdmissionService = require('./admission.service');
const { retrieveRelevantChunks } = require('./knowledge/rag.service');
const { detectLanguage, isAdmissionQuery } = require('./ai/prompt.service');
const { generateGroundedReply } = require('./ai/provider.service');
const {
    sanitizePlainText,
    stripSvgMentions,
    validateIndianMobile
} = require('../utils/svascSanitizer');

const MAX_HISTORY_LENGTH = 30;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

// In-memory session fallback when MongoDB is disconnected (e.g. unit testing offline)
const memorySessions = new Map();

const isDbConnected = () => mongoose.connection.readyState === 1;

const toPublicSessionProjection = (session) => ({
    sessionId: session.sessionId,
    visitorId: session.visitorId,
    mobileGateStatus: session.mobileGateStatus || 'pending',
    mobileMasked: session.mobileMasked || null,
    consentGiven: Boolean(session.consentGiven),
    preferredLanguage: session.preferredLanguage || 'en',
    conversationHistory: Array.isArray(session.conversationHistory) ? session.conversationHistory : []
});

const getSessionDoc = async (sessionId) => {
    if (!sessionId) return null;
    if (isDbConnected()) {
        return await ChatSession.findOne({ sessionId }).lean();
    }
    return memorySessions.get(sessionId) || null;
};

const saveSessionDoc = async (sessionObj) => {
    const trimmedHistory = (sessionObj.conversationHistory || []).slice(-MAX_HISTORY_LENGTH);
    const updated = {
        ...sessionObj,
        conversationHistory: trimmedHistory,
        lastActiveAt: new Date(),
        expiresAt: new Date(Date.now() + THIRTY_DAYS_MS)
    };

    if (isDbConnected()) {
        await ChatSession.findOneAndUpdate(
            { sessionId: updated.sessionId },
            { $set: updated },
            { upsert: true, new: true }
        );
    } else {
        if (memorySessions.size > 5000) {
            const first = memorySessions.keys().next().value;
            if (first) memorySessions.delete(first);
        }
        memorySessions.set(updated.sessionId, updated);
    }
    return updated;
};

const recordInteraction = async ({
    sessionId,
    visitorId,
    eventType,
    language = 'en',
    providerUsed = '',
    cacheHit = false,
    latencyMs = 0
}) => {
    if (!isDbConnected()) return;
    try {
        await VisitorInteraction.create({
            sessionId,
            visitorId,
            eventType,
            language,
            providerUsed,
            cacheHit,
            latencyMs
        });
    } catch {
        // Telemetry failure must never interrupt visitor chat
    }
};

const initOrResumeSession = async ({ sessionId, visitorId } = {}) => {
    const cleanSessionId = sanitizePlainText(sessionId || '', 80);
    const cleanVisitorId = sanitizePlainText(visitorId || '', 80) || `vis_${crypto.randomUUID()}`;

    if (cleanSessionId) {
        const existing = await getSessionDoc(cleanSessionId);
        if (existing) {
            return toPublicSessionProjection(existing);
        }
    }

    const newSession = {
        sessionId: `sess_${crypto.randomUUID()}`,
        visitorId: cleanVisitorId,
        mobileGateStatus: 'pending',
        mobileNumber: null,
        mobileMasked: null,
        countryCode: '+91',
        consentGiven: false,
        consentTimestamp: null,
        preferredLanguage: 'en',
        conversationHistory: [],
        lastActiveAt: new Date(),
        expiresAt: new Date(Date.now() + THIRTY_DAYS_MS)
    };

    const saved = await saveSessionDoc(newSession);
    recordInteraction({
        sessionId: saved.sessionId,
        visitorId: saved.visitorId,
        eventType: 'session_start'
    });

    return toPublicSessionProjection(saved);
};

const verifyMobileGate = async ({ sessionId, visitorId, mobile, consent }) => {
    if (consent !== true) {
        const err = new Error('Consent is required to store your mobile number for admission assistance.');
        err.statusCode = 400;
        throw err;
    }

    const validation = validateIndianMobile(mobile);
    if (!validation.valid) {
        const err = new Error(validation.error);
        err.statusCode = 400;
        throw err;
    }

    let session = sessionId ? await getSessionDoc(sanitizePlainText(sessionId, 80)) : null;
    if (!session) {
        session = {
            sessionId: sanitizePlainText(sessionId, 80) || `sess_${crypto.randomUUID()}`,
            visitorId: sanitizePlainText(visitorId, 80) || `vis_${crypto.randomUUID()}`,
            conversationHistory: [],
            preferredLanguage: 'en'
        };
    }

    const updated = await saveSessionDoc({
        ...session,
        mobileGateStatus: 'verified',
        mobileNumber: validation.digits,
        mobileMasked: validation.masked,
        countryCode: validation.countryCode,
        consentGiven: true,
        consentTimestamp: new Date()
    });

    recordInteraction({
        sessionId: updated.sessionId,
        visitorId: updated.visitorId,
        eventType: 'mobile_verified'
    });

    return toPublicSessionProjection(updated);
};

const skipMobileGate = async ({ sessionId, visitorId }) => {
    let session = sessionId ? await getSessionDoc(sanitizePlainText(sessionId, 80)) : null;
    if (!session) {
        session = {
            sessionId: sanitizePlainText(sessionId, 80) || `sess_${crypto.randomUUID()}`,
            visitorId: sanitizePlainText(visitorId, 80) || `vis_${crypto.randomUUID()}`,
            conversationHistory: [],
            preferredLanguage: 'en'
        };
    }

    const updated = await saveSessionDoc({
        ...session,
        mobileGateStatus: 'skipped',
        mobileNumber: null,
        mobileMasked: null,
        consentGiven: false
    });

    recordInteraction({
        sessionId: updated.sessionId,
        visitorId: updated.visitorId,
        eventType: 'mobile_skipped'
    });

    return toPublicSessionProjection(updated);
};

const QUICK_ACTION_PROMPTS = {
    courses: 'What UG, PG, and Ph.D courses and departments are offered at SVASC?',
    library_facilities: 'Tell me about SVASC Library Portal, free bus transport routes, hostel, cafeteria, laboratories, and smart classrooms.'
};

const isShortFollowUp = (text) => {
    const words = String(text || '').trim().split(/\s+/);
    if (words.length <= 6) return true;
    return /\b(that|this|it|those|these|there|about|eligibility|timing|hours|routes|more|details|athellam|adhuku|epdi)\b/i.test(text);
};

const handleChatMessage = async ({
    sessionId,
    visitorId,
    message,
    quickAction,
    providerOverrides = null
}) => {
    const startedAt = Date.now();
    const cleanMsg = sanitizePlainText(
        quickAction && QUICK_ACTION_PROMPTS[quickAction]
            ? QUICK_ACTION_PROMPTS[quickAction]
            : message,
        1000
    );

    if (!cleanMsg || cleanMsg.length < 2) {
        const err = new Error('Please enter a question to ask the SVASC Assistant.');
        err.statusCode = 400;
        throw err;
    }

    let session = sessionId ? await getSessionDoc(sanitizePlainText(sessionId, 80)) : null;
    if (!session) {
        session = await initOrResumeSession({ sessionId, visitorId });
        session = await getSessionDoc(session.sessionId) || session;
    }

    const language = detectLanguage(cleanMsg);

    // Enrich retrieval query using last user turn for context-aware follow-up resolution
    let retrievalQuery = cleanMsg;
    const prevUserTurns = (session.conversationHistory || []).filter((m) => m.role === 'user');
    if (prevUserTurns.length > 0 && isShortFollowUp(cleanMsg)) {
        const lastTopic = prevUserTurns[prevUserTurns.length - 1].text;
        retrievalQuery = `${lastTopic} ${cleanMsg}`;
    }

    const admissionIntent = isAdmissionQuery(cleanMsg);
    const retrievalTopK = /\b(course|courses|program|programs|programme|programmes|ug|pg|phd|ph\.d)\b/i.test(cleanMsg) ? 10 : 8;
    const chunks = await retrieveRelevantChunks(retrievalQuery, { topK: retrievalTopK });
    const verifiedPrograms = await getVerifiedPrograms();

    // Build deduplicated citation pills from top retrieved chunks
    const citationMap = new Map();
    if (admissionIntent) {
        citationMap.set('/admission', {
            title: 'SVASC Direct Admission 2026–27',
            url: '/admission'
        });
    }
    for (const c of chunks.slice(0, 4)) {
        if (!citationMap.has(c.sourceUrl)) {
            citationMap.set(c.sourceUrl, {
                title: stripSvgMentions(c.pageTitle),
                url: c.sourceUrl
            });
        }
    }
    const citations = Array.from(citationMap.values());

    // Sanitized history passed to LLM (never contains phone numbers or visitor identity)
    const cleanHistory = (session.conversationHistory || []).map((m) => ({
        role: m.role,
        text: m.text
    }));

    const aiReply = await generateGroundedReply({
        query: cleanMsg,
        language,
        chunks,
        history: cleanHistory,
        verifiedPrograms,
        providerOverrides
    });

    const now = new Date();
    const userEntry = {
        role: 'user',
        text: cleanMsg,
        citations: [],
        language,
        createdAt: now
    };
    const assistantEntry = {
        role: 'assistant',
        text: stripSvgMentions(aiReply.text),
        citations,
        language,
        provider: aiReply.provider,
        cached: Boolean(aiReply.cached),
        suggestDirectAdmission: admissionIntent,
        createdAt: new Date()
    };

    const updated = await saveSessionDoc({
        ...session,
        preferredLanguage: language,
        conversationHistory: [...(session.conversationHistory || []), userEntry, assistantEntry]
    });

    const latencyMs = Date.now() - startedAt;
    recordInteraction({
        sessionId: updated.sessionId,
        visitorId: updated.visitorId,
        eventType: quickAction ? 'quick_action' : 'chat_message',
        language,
        providerUsed: aiReply.provider,
        cacheHit: Boolean(aiReply.cached),
        latencyMs
    });

    return {
        sessionId: updated.sessionId,
        language,
        reply: assistantEntry,
        provider: aiReply.provider,
        cached: Boolean(aiReply.cached),
        fallbackUsed: Boolean(aiReply.fallbackUsed)
    };
};

const getVerifiedPrograms = async () => {
    let programs;
    if (isDbConnected()) {
        try {
            programs = await ProgramService.getAllPrograms();
        } catch {
            programs = ProgramService.DEFAULT_PROGRAMS_SEED;
        }
    } else {
        programs = ProgramService.DEFAULT_PROGRAMS_SEED;
    }

    const grouped = {
        'UG Programmes': [],
        'PG Programmes': [],
        'Ph.D': []
    };

    for (const p of programs) {
        if (!grouped[p.programType]) continue;
        grouped[p.programType].push({
            title: stripSvgMentions(p.title),
            slug: p.slug,
            programType: p.programType,
            department: stripSvgMentions(p.school || '')
        });
    }

    return {
        grouped,
        flat: Object.values(grouped).flat()
    };
};

const submitChatAdmissionEnquiry = async ({
    sessionId,
    visitorId,
    studentName,
    mobile,
    course,
    qualification,
    academicLevel,
    department,
    city,
    email,
    consent,
    message
}) => {
    if (consent === false) {
        const err = new Error('Please confirm consent so our SVASC admissions team can contact you.');
        err.statusCode = 400;
        throw err;
    }

    const mobileValidation = validateIndianMobile(mobile);
    if (!mobileValidation.valid) {
        const err = new Error(mobileValidation.error);
        err.statusCode = 400;
        throw err;
    }

    const { flat } = await getVerifiedPrograms();
    const matchedCourse = flat.find(
        (c) => c.title.toLowerCase() === String(course || '').trim().toLowerCase()
    );

    const payload = {
        studentName,
        phone: mobileValidation.digits,
        email: email || '',
        course: matchedCourse ? matchedCourse.title : sanitizePlainText(course, 180),
        department: department || matchedCourse?.department || '',
        qualification: qualification || academicLevel || '12th / HSC',
        academicLevel: academicLevel || qualification || '',
        city: city || '',
        message: message || 'Submitted via SVASC AI Assistant Direct Admission',
        source: 'chatbot',
        consentStatus: true,
        chatSessionId: sanitizePlainText(sessionId || '', 80)
    };

    const result = await AdmissionService.createAdmission(payload);

    // Sync mobile gate verification & chat record if session exists
    if (sessionId) {
        const existingSession = await getSessionDoc(sanitizePlainText(sessionId, 80));
        if (existingSession) {
            const confirmMsg = {
                role: 'assistant',
                text: `Your SVASC admission enquiry has been submitted successfully!\n• Reference ID: **${result.record.enquiryId}**\n• Applicant: **${result.record.studentName}**\n• Programme: **${result.record.course}**\n\nOur admissions team will reach out to you on +91 ${result.record.phone}. For urgent assistance, call **+91 9150868666** or email **principal@svasc.org**.`,
                citations: [{ title: 'SVASC Admissions Portal', url: '/admission' }],
                language: existingSession.preferredLanguage || 'en',
                provider: 'svasc-admissions-db',
                createdAt: new Date()
            };
            await saveSessionDoc({
                ...existingSession,
                mobileGateStatus: 'verified',
                mobileNumber: mobileValidation.digits,
                mobileMasked: mobileValidation.masked,
                consentGiven: true,
                consentTimestamp: existingSession.consentTimestamp || new Date(),
                conversationHistory: [...(existingSession.conversationHistory || []), confirmMsg]
            });
        }
    }

    recordInteraction({
        sessionId: sanitizePlainText(sessionId || 'direct', 80),
        visitorId: sanitizePlainText(visitorId || 'visitor', 80),
        eventType: 'enquiry_submitted'
    });

    return {
        enquiryId: result.record.enquiryId,
        studentName: result.record.studentName,
        course: result.record.course,
        department: result.record.department,
        qualification: result.record.qualification,
        mobileMasked: mobileValidation.masked,
        status: result.record.status,
        duplicatePrevented: result.duplicatePrevented,
        createdAt: result.record.createdAt
    };
};

const _resetMemorySessions = () => {
    memorySessions.clear();
};

module.exports = {
    initOrResumeSession,
    verifyMobileGate,
    skipMobileGate,
    handleChatMessage,
    getVerifiedPrograms,
    submitChatAdmissionEnquiry,
    _resetMemorySessions
};
