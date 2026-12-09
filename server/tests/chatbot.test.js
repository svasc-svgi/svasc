const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');

const { validateIndianMobile, stripSvgMentions } = require('../utils/svascSanitizer');
const { verifyAdminPassword, issueAdminToken, verifyAdminToken } = require('../utils/adminAuth');
const { buildKnowledgeChunks } = require('../services/knowledge/crawler.service');
const { reindexKnowledgeBase, retrieveRelevantChunks, _resetMemoryCache } = require('../services/knowledge/rag.service');
const { detectLanguage, buildContextPrompt, composeGroundedFallbackReply } = require('../services/ai/prompt.service');
const { generateGroundedReply, getAiStatus, _resetProviderState } = require('../services/ai/provider.service');
const ChatbotService = require('../services/chatbot.service');
const AdmissionService = require('../services/admission.service');
const routes = require('../routes');

// ---------------------------------------------------------------------------
// 1. Mobile Validation & Sanitization
// ---------------------------------------------------------------------------
test('Indian mobile validation enforces 10 digits starting 6-9', () => {
    assert.equal(validateIndianMobile('9876543210').valid, true);
    assert.equal(validateIndianMobile('+91 91508 68666').digits, '9150868666');
    assert.equal(validateIndianMobile('+919865066242').masked, '+91 ******6242');

    assert.equal(validateIndianMobile('1234567890').valid, false);
    assert.equal(validateIndianMobile('98765').valid, false);
    assert.equal(validateIndianMobile('abcdefghij').valid, false);
});

test('Sanitizer removes SVGI mentions completely', () => {
    const cleaned = stripSvgMentions('Chief Executive Officer of SVGI and Secretary, SVGI.');
    assert.equal(/svgi/i.test(cleaned), false);
    assert.match(cleaned, /SVASC/);
});

// ---------------------------------------------------------------------------
// 2. RAG Knowledge Extraction & Multilingual Retrieval
// ---------------------------------------------------------------------------
test('Knowledge crawler extracts verified SVASC data with zero SVGI references', async () => {
    const { totalSources, chunks } = await buildKnowledgeChunks();
    assert.ok(totalSources >= 15, `Expected >= 15 verified sources, got ${totalSources}`);
    assert.ok(chunks.length >= 30, `Expected >= 30 chunks, got ${chunks.length}`);

    const svgiChunks = chunks.filter((c) => /svgi/i.test(`${c.pageTitle} ${c.content}`));
    assert.equal(svgiChunks.length, 0, 'SVGI must not appear in indexed SVASC knowledge base');

    // Verify factual SVASC figures are indexed cleanly
    const allText = chunks.map((c) => c.content).join(' ');
    assert.match(allText, /9150868666/);
    assert.match(allText, /principal@svasc\.org/);
    assert.match(allText, /6,644 volumes/);
    assert.match(allText, /Thiruchengode/);
});

test('Multilingual RAG retrieves relevant chunks across English, Tamil, and Tanglish', async () => {
    _resetMemoryCache();
    await reindexKnowledgeBase();

    const enBus = await retrieveRelevantChunks('What bus routes are available at SVASC?');
    assert.ok(enBus.length > 0);
    assert.equal(enBus[0].sourceUrl, '/transport');
    assert.match(enBus[0].content, /Tiruppur/i);

    const taLib = await retrieveRelevantChunks('கல்லூரி நூலகம் பற்றி சொல்லுங்கள்');
    assert.ok(taLib.length > 0);
    assert.equal(taLib[0].sourceUrl, '/library');

    const tanglishPlacements = await retrieveRelevantChunks('SVASC placement recruiters enna company varanga?');
    assert.ok(tanglishPlacements.length > 0);
    assert.ok(
        tanglishPlacements.some((c) => c.sourceUrl === '/placement' || c.sourceUrl === '/why-svasc'),
        'Tanglish placement query should match placement/recruiters sources'
    );

    // Asking about UG courses MUST return the complete un-split catalog containing all 17 UG programmes
    const ugChunks = await retrieveRelevantChunks('what are UG courses available');
    assert.ok(ugChunks.length > 0);
    assert.equal(ugChunks[0].pageTitle, 'SVASC UG Programmes Offered');
    assert.match(ugChunks[0].content, /B\.Sc Computer Science/);
    assert.match(ugChunks[0].content, /B\.Sc Cyber Security/);
    assert.match(ugChunks[0].content, /B\.Com \(PA\) - Professional Accounting/);
    assert.match(ugChunks[0].content, /Bachelor of Business Administration \(BBA\)/);
    assert.match(ugChunks[0].content, /B\.Sc Microbiology/);
    assert.match(ugChunks[0].content, /B\.A\. English/);
    assert.match(ugChunks[0].content, /B\.Sc Costume Design & Fashion/);
    assert.match(ugChunks[0].content, /Department of Physical Education/);

    // Complete verified fallback / structured response for UG query lists every single UG course cleanly
    const { flat } = await ChatbotService.getVerifiedPrograms();
    const ugOnly = flat.filter((p) => p.programType === 'UG Programmes');
    const sessReply = await ChatbotService.handleChatMessage({
        sessionId: 'ug_completeness_test',
        visitorId: 'vis_ug_check',
        message: 'what are UG courses avalable'
    });
    for (const prog of ugOnly) {
        assert.ok(
            sessReply.reply.text.includes(prog.title),
            `Expected complete UG reply to contain "${prog.title}"`
        );
    }

    // Any phrasing about admission returns verified Direct Admission college data + CTA flag
    const admissionQueries = [
        'how can i get admission in SVASC?',
        'is there entrance exam or direct admission?',
        'college join panna enna pannanum?',
        'கல்லூரியில் சேர்க்கை எப்படி?'
    ];
    for (let i = 0; i < admissionQueries.length; i++) {
        const res = await ChatbotService.handleChatMessage({
            sessionId: `admission_test_${i}`,
            visitorId: `vis_adm_${i}`,
            message: admissionQueries[i]
        });
        assert.equal(res.reply.suggestDirectAdmission, true, `Expected suggestDirectAdmission for: ${admissionQueries[i]}`);
        assert.match(res.reply.text, /Direct Admission/i);
        assert.match(res.reply.text, /9150868666/);
        assert.ok(res.reply.citations.some((c) => c.url === '/admission'));
    }
});

// ---------------------------------------------------------------------------
// 3. Language Detection, Privacy & Hallucination Guardrails
// ---------------------------------------------------------------------------
test('Language detector distinguishes English, Tamil script, and Tanglish', () => {
    assert.equal(detectLanguage('What are the UG courses?'), 'en');
    assert.equal(detectLanguage('சேர்க்கை விவரங்கள் என்ன?'), 'ta');
    assert.equal(detectLanguage('SVASC hostel fees evlo sollunga?'), 'tanglish');
});

test('Grounded fallback never invents fees when unpublished and gives official contact', () => {
    const promptPayload = buildContextPrompt('What is the exact annual hostel fee?', []);
    assert.doesNotMatch(promptPayload, /9876543210/);

    const reply = composeGroundedFallbackReply({
        query: 'What is the exact annual hostel fee?',
        chunks: [],
        language: 'en'
    });
    assert.match(reply, /\+91 9150868666/);
    assert.match(reply, /principal@svasc\.org/);
    assert.doesNotMatch(reply, /₹\s*\d+/);
});

// ---------------------------------------------------------------------------
// 4. AI Provider Failover (Primary -> Backup -> Grounded Fallback) & Caching
// ---------------------------------------------------------------------------
test('AI provider falls back automatically from primary rate-limit to backup and caches replies', async () => {
    _resetProviderState();
    let geminiCalls = 0;
    let groqCalls = 0;

    const overrides = {
        gemini: async () => {
            geminiCalls += 1;
            const err = new Error('Gemini 429 rate limited');
            err.status = 429;
            throw err;
        },
        groq: async () => {
            groqCalls += 1;
            return 'SVASC offers free bus transport across 13 routes including Erode, Tiruppur, and Sathy.';
        }
    };

    const chunks = [{
        chunkId: 'bus_1',
        pageTitle: 'SVASC Bus Transport Routes',
        sourceUrl: '/transport',
        section: 'Facilities',
        content: 'SVASC offers free bus transport including Erode, Tiruppur, and Sathy.'
    }];

    const first = await generateGroundedReply({
        query: 'Tell me about SVASC bus transport',
        language: 'en',
        chunks,
        history: [],
        providerOverrides: overrides
    });

    assert.equal(first.provider, 'groq');
    assert.equal(first.fallbackUsed, true);
    assert.equal(first.cached, false);
    assert.equal(geminiCalls, 1);
    assert.equal(groqCalls, 1);

    // Repeat query must hit cache without calling providers again
    const second = await generateGroundedReply({
        query: 'Tell me about SVASC bus transport',
        language: 'en',
        chunks,
        history: [],
        providerOverrides: overrides
    });
    assert.equal(second.cached, true);
    assert.equal(geminiCalls, 1);
    assert.equal(groqCalls, 1);

    // When both primary & backup fail, return verified KB extractive fallback gracefully
    const bothFail = await generateGroundedReply({
        query: 'Where is SVASC located?',
        language: 'en',
        chunks,
        skipCache: true,
        providerOverrides: {
            gemini: async () => { throw new Error('Network timeout'); },
            groq: async () => { throw new Error('Service unavailable'); }
        }
    });
    assert.equal(bothFail.provider, 'svasc-verified-kb');
    assert.equal(bothFail.fallbackUsed, true);
    assert.match(bothFail.text, /SVASC/);

    const status = await getAiStatus();
    assert.equal(status.usageStats.groqSuccess, 1);
    assert.equal(status.usageStats.fallbackExtractive, 1);
});

// ---------------------------------------------------------------------------
// 5. Chat Session State, PII Exclusion & Follow-up Context
// ---------------------------------------------------------------------------
test('Chat session persists mobile gate, excludes PII from AI prompt, and handles follow-up context', async () => {
    ChatbotService._resetMemorySessions();
    const sess = await ChatbotService.initOrResumeSession({ visitorId: 'vis_test_1' });
    assert.equal(sess.mobileGateStatus, 'pending');

    await assert.rejects(
        () => ChatbotService.verifyMobileGate({
            sessionId: sess.sessionId,
            visitorId: sess.visitorId,
            mobile: '1234567890',
            consent: true
        }),
        /valid 10-digit/
    );

    const verified = await ChatbotService.verifyMobileGate({
        sessionId: sess.sessionId,
        visitorId: sess.visitorId,
        mobile: '+91 9876543210',
        consent: true
    });
    assert.equal(verified.mobileGateStatus, 'verified');
    assert.equal(verified.mobileMasked, '+91 ******3210');

    let capturedPromptToAi = '';
    const reply1 = await ChatbotService.handleChatMessage({
        sessionId: sess.sessionId,
        visitorId: sess.visitorId,
        message: 'Tell me about Library Portal at SVASC',
        providerOverrides: {
            gemini: async ({ userTurnContent }) => {
                capturedPromptToAi = userTurnContent;
                return 'SVASC Library Portal was established in 2019 across 4,000 sq. ft. with 6,644 volumes.';
            }
        }
    });
    assert.ok(reply1.reply.citations.some((c) => c.url === '/library'));
    // Mobile number MUST NEVER be sent to AI
    assert.equal(capturedPromptToAi.includes('9876543210'), false);

    // Follow-up turn without repeating "Library" resolves using previous user turn context
    const reply2 = await ChatbotService.handleChatMessage({
        sessionId: sess.sessionId,
        visitorId: sess.visitorId,
        message: 'What is the seating capacity?',
        providerOverrides: {
            gemini: async ({ userTurnContent, history }) => {
                assert.ok(history.length >= 2);
                assert.match(userTurnContent, /Library Portal/i);
                return 'The SVASC Library Portal has a seating capacity of 80 students.';
            }
        }
    });
    assert.match(reply2.reply.text, /80/);
});

// ---------------------------------------------------------------------------
// 6. Express HTTP Integration: Rate Limiting, Admin Auth, Direct Admission Failure Safety
// ---------------------------------------------------------------------------
test('HTTP API enforces admin authentication, rate limiting, and atomic enquiry DB confirmation', async () => {
    const app = express();
    app.use(express.json());
    app.use('/api', routes);

    const server = await new Promise((resolve) => {
        const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });

    try {
        const { port } = server.address();
        const base = `http://127.0.0.1:${port}/api`;

        // Unauthorized access to admin endpoints MUST return 401
        const unauthKb = await fetch(`${base}/admin/knowledge/status`);
        assert.equal(unauthKb.status, 401);

        const unauthAdm = await fetch(`${base}/admissions`);
        assert.equal(unauthAdm.status, 401);

        // Wrong password returns 401
        const badLogin = await fetch(`${base}/admin/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: 'wrong-password' })
        });
        assert.equal(badLogin.status, 401);

        // Correct password returns signed HMAC token allowing admin requests
        assert.equal(verifyAdminPassword(process.env.ADMIN_PASSWORD || 'svasc@procols'), true);
        const token = issueAdminToken({ sub: 'test-admin', role: 'admin' });
        assert.equal(verifyAdminToken(token).valid, true);

        const authKb = await fetch(`${base}/admin/knowledge/status`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        assert.equal(authKb.status, 200);
        const kbJson = await authKb.json();
        assert.equal(kbJson.success, true);
        assert.ok(kbJson.data.activeChunks >= 30);

        // Verified courses list returns real SVASC courses with zero SVGI
        const progRes = await fetch(`${base}/chat/programs`);
        assert.equal(progRes.status, 200);
        const progJson = await progRes.json();
        assert.ok(progJson.data.flat.length >= 20);
        assert.equal(JSON.stringify(progJson).toLowerCase().includes('svgi'), false);

        // Direct admission DB failure must return error & never fake confirmation
        const originalCreate = AdmissionService.createAdmission;
        AdmissionService.createAdmission = async () => {
            throw new Error('Simulated DB write failure');
        };
        try {
            const failEnq = await fetch(`${base}/admissions/enquiry`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    studentName: 'Arun Kumar',
                    mobile: '9876543210',
                    course: 'B.Sc Computer Science',
                    qualification: '12th Standard / HSC Completed',
                    consent: true
                })
            });
            assert.equal(failEnq.status, 500);
            const failJson = await failEnq.json();
            assert.equal(failJson.success, false);
            assert.equal(Boolean(failJson.data?.enquiryId), false);
        } finally {
            AdmissionService.createAdmission = originalCreate;
        }

        // Mock successful AdmissionService save -> generates SVASC-XXXXXX confirmation
        AdmissionService.createAdmission = async (data) => ({
            duplicatePrevented: false,
            record: {
                enquiryId: 'SVASC-738291',
                studentName: data.studentName,
                phone: data.phone,
                course: data.course,
                department: data.department,
                qualification: data.qualification,
                status: 'New',
                createdAt: new Date().toISOString()
            }
        });
        try {
            const okEnq = await fetch(`${base}/admissions/enquiry`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    studentName: 'Kavya S',
                    mobile: '+91 9876543210',
                    course: 'B.Sc Computer Science',
                    qualification: '12th Standard / HSC Completed',
                    consent: true
                })
            });
            assert.equal(okEnq.status, 201);
            const okJson = await okEnq.json();
            assert.equal(okJson.success, true);
            assert.equal(okJson.data.enquiryId, 'SVASC-738291');
        } finally {
            AdmissionService.createAdmission = originalCreate;
        }

        // Rate limiter enforces 429 cleanly after exceeding per-session chat message limit (25/min)
        let got429 = false;
        for (let i = 0; i < 28; i++) {
            const r = await fetch(`${base}/chat/message`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sessionId: 'rate_limit_test_sess',
                    message: 'Tell me about SVASC courses'
                })
            });
            if (r.status === 429) {
                got429 = true;
                break;
            }
        }
        assert.equal(got429, true, 'Chat endpoint must enforce rate limit with HTTP 429');
    } finally {
        await new Promise((resolve) => server.close(resolve));
    }
});
