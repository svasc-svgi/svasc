const MaruthamRegistration = require('../../models/marutham/registration.model');
const MaruthamParticipant = require('../../models/marutham/participant.model');
const MaruthamEventEntry = require('../../models/marutham/event-entry.model');
const MaruthamPayment = require('../../models/marutham/payment.model');
const MaruthamAuditLog = require('../../models/marutham/audit-log.model');
const EVENTS_DATA = require('../../data/maruthamEvents.json');
const {
    getNextRegistrationId,
    getNextEventId,
    logMaruthamAudit,
    getCelebritySettings,
    updateCelebritySettings,
} = require('../../services/marutham/settings.service');
const {
    getActiveProvider,
    createPaymentOrder,
    isGatewayConfigured,
    verifyRazorpayPaymentSignature,
    verifyWebhookSignature,
    verifyServerToServerPayment,
    getGatewayConfig,
    getPublicIobPaySummary,
} = require('../../services/marutham/payment.service');
const {
    getIobPayConfig,
    getIobPayReadiness,
    initiateIobPayTransaction,
    verifyIobPayTransactionStatus,
    verifyIobPayCallbackSignature,
    redactSensitiveData,
    recordIobPayAudit,
} = require('../../services/marutham/iobpay');
const {
    sendRegistrationConfirmationEmail,
    sendRegistrationConfirmationSms,
} = require('../../services/marutham/notification.service');

const FEE_PER_PARTICIPANT = 250;
const MAX_EVENTS_PER_PARTICIPANT = 3;
const MAX_EVENTS_ERROR_MSG =
    'Maximum 3 events allowed per student. Please deselect an event before selecting another.';
const VALID_FOOD_PREFERENCES = ['VEG', 'NON-VEG'];
const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REG_ID_RE = /^MV27-\d{4,}$/;
const EVENT_ID_RE = /^[A-Z]+-\d{4}-\d{4,}$/;

const EVENTS_BY_ID = new Map(EVENTS_DATA.map((e) => [e.id, e]));

const VALID_PAYMENT_STATUSES = [
    'NOT_INITIATED',
    'PENDING',
    'SUCCESS',
    'FAILED',
    'CANCELLED',
    'REFUNDED',
];

const normalizePaymentStatus = (raw) => {
    const up = String(raw || '').trim().toUpperCase();
    if (up === 'PAID' || up === 'SUCCESS' || up === 'CAPTURED') return 'SUCCESS';
    if (up === 'PENDING' || up === 'CREATED') return 'PENDING';
    if (up === 'NOT_INITIATED') return 'NOT_INITIATED';
    if (up === 'FAILED') return 'FAILED';
    if (up === 'CANCELLED' || up === 'CANCELED') return 'CANCELLED';
    if (up === 'REFUNDED') return 'REFUNDED';
    return '';
};

const normalizeRegStatus = (raw) => {
    const up = String(raw || '').trim().toUpperCase();
    if (['PENDING_PAYMENT', 'CONFIRMED', 'FAILED', 'CANCELLED'].includes(up)) return up;
    return '';
};

const maskMobile = (mobile = '') => {
    const s = String(mobile);
    if (s.length < 4) return '******';
    return `${'*'.repeat(Math.max(4, s.length - 4))}${s.slice(-4)}`;
};

const maskEmail = (email = '') => {
    const s = String(email);
    const [local, domain] = s.split('@');
    if (!domain) return '***';
    return `${local ? local[0] : '*'}***@${domain}`;
};

const maskName = (name = '') => {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'Participant';
    return parts.map((part) => `${part[0]}${'*'.repeat(Math.max(2, Math.min(4, part.length - 1)))}`).join(' ');
};

const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const escapeCsv = (val) => {
    const s = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
};

const escapeXml = (val) =>
    String(val === null || val === undefined ? '' : val)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

const sanitizeSheetName = (name) =>
    String(name || 'Sheet')
        .replace(/[:\\/?*[\]]/g, '')
        .trim()
        .slice(0, 31) || 'Sheet';

const buildWorksheetXml = (sheetName, headers, rows) => {
    const headerRow = `<Row ss:StyleID="hdr">${headers
        .map((h) => `<Cell><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`)
        .join('')}</Row>`;
    const bodyRows = rows
        .map(
            (r) =>
                `<Row>${r
                    .map((cell) => {
                        const isNum = typeof cell === 'number' && Number.isFinite(cell);
                        return `<Cell><Data ss:Type="${isNum ? 'Number' : 'String'}">${escapeXml(cell)}</Data></Cell>`;
                    })
                    .join('')}</Row>`
        )
        .join('');
    return `<Worksheet ss:Name="${escapeXml(sanitizeSheetName(sheetName))}"><Table>${headerRow}${bodyRows}</Table></Worksheet>`;
};

const findRegistrationByAnyId = async (rawId) => {
    const id = String(rawId || '').trim().toUpperCase();
    if (!id) return null;
    if (!REG_ID_RE.test(id) && !EVENT_ID_RE.test(id)) return { invalid: true, id };
    const doc = await MaruthamRegistration.findOne({
        $or: [{ registrationId: id }, { eventId: id }],
    }).lean();
    return doc;
};

const checkOwnership = (registration, rawContact) => {
    const contact = String(rawContact || '').trim();
    if (!contact) return { provided: false, matched: false };
    const cleanEmail = contact.toLowerCase();
    const cleanDigits = contact.replace(/\D/g, '');
    const emailMatch = Boolean(registration.email && cleanEmail === registration.email.toLowerCase());
    const mobileMatch = Boolean(
        cleanDigits.length === 10 &&
            registration.mobile &&
            cleanDigits === String(registration.mobile).replace(/\D/g, '')
    );
    return { provided: true, matched: emailMatch || mobileMatch };
};

const buildRedactedPayload = (registration) => ({
    verified: false,
    registration: {
        registrationId: registration.registrationId,
        eventId: registration.eventId || null,
        contactName: maskName(registration.contactName),
        mobile: maskMobile(registration.mobile),
        email: maskEmail(registration.email),
        collegeName: registration.collegeName,
        department: registration.department,
        yearOfStudy: registration.yearOfStudy || '',
        city: registration.city || '',
        state: registration.state || '',
        foodPreference: registration.foodPreference || '',
        selectedEvents: registration.selectedEvents || [],
        totalParticipants: registration.totalParticipants,
        feePerParticipant: registration.feePerParticipant,
        amount: registration.amount,
        registrationStatus: registration.registrationStatus || 'PENDING_PAYMENT',
        paymentStatus: normalizePaymentStatus(registration.paymentStatus) || 'PENDING',
        paymentGatewayMode: registration.paymentGatewayMode || 'pending_credentials',
        confirmedAt: registration.confirmedAt || null,
        createdAt: registration.createdAt,
    },
    participants: [],
    eventEntries: [],
    payments: [],
});

// PUBLIC: Events JSON + public config
const getEvents = async (req, res) => {
    try {
        const celebrity = await getCelebritySettings();
        const safeCelebrity = celebrity.isRevealed
            ? celebrity
            : {
                  ...celebrity,
                  celebrityName: '',
                  celebrityTitle: '',
                  celebrityImage: '',
                  revealAnnouncement: '',
              };
        res.status(200).json({
            success: true,
            data: {
                events: EVENTS_DATA,
                feePerParticipant: FEE_PER_PARTICIPANT,
                maxEventsPerParticipant: MAX_EVENTS_PER_PARTICIPANT,
                paymentProvider: getActiveProvider(),
                paymentGatewayMode: getGatewayConfig().mode,
                celebrity: safeCelebrity,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// PUBLIC: Celebrity reveal settings (never leaks hidden identity before reveal)
const getCelebrity = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const celebrity = await getCelebritySettings();
        const safeCelebrity = celebrity.isRevealed
            ? celebrity
            : {
                  ...celebrity,
                  celebrityName: '',
                  celebrityTitle: '',
                  celebrityImage: '',
                  revealAnnouncement: '',
              };
        res.status(200).json({ success: true, data: safeCelebrity });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// PUBLIC: Create registration (strict server-side validation, idempotent, NEVER marks paid!)
const createRegistration = async (req, res) => {
    try {
        const {
            contactName,
            mobile,
            email,
            collegeName,
            department,
            yearOfStudy,
            city,
            state,
            collegeIdNumber,
            gender,
            foodPreference,
            teamName,
            facultyInCharge,
            selectedEventIds,
            participants,
            eventEntries,
            acceptedRules,
            idempotencyKey: bodyIdemKey,
        } = req.body || {};

        const rawIdemKey = String(req.headers['x-idempotency-key'] || bodyIdemKey || '').trim();
        const idempotencyKey = rawIdemKey && rawIdemKey.length <= 128 ? rawIdemKey : undefined;

        // Idempotency return for retried POST requests
        if (idempotencyKey) {
            const existingByKey = await MaruthamRegistration.findOne({ idempotencyKey }).lean();
            if (existingByKey) {
                return res.status(200).json({
                    success: true,
                    idempotentReplay: true,
                    message:
                        existingByKey.registrationStatus === 'CONFIRMED'
                            ? 'Registration already confirmed.'
                            : 'Registration already saved as PENDING PAYMENT. Online payment gateway activation is awaiting bank merchant credentials.',
                    data: {
                        registrationId: existingByKey.registrationId,
                        eventId: existingByKey.eventId || null,
                        registrationStatus: existingByKey.registrationStatus || 'PENDING_PAYMENT',
                        paymentStatus: normalizePaymentStatus(existingByKey.paymentStatus) || 'PENDING',
                        foodPreference: existingByKey.foodPreference || '',
                        paymentOrderId: existingByKey.paymentOrderId || '',
                        totalParticipants: existingByKey.totalParticipants,
                        feePerParticipant: existingByKey.feePerParticipant,
                        amount: existingByKey.amount,
                        receiptUrl: `/marutham/receipt/${existingByKey.registrationId}`,
                    },
                });
            }
        }

        const errors = {};
        const cleanContact = String(contactName || '').trim();
        const cleanMobile = String(mobile || '').replace(/\D/g, '');
        const cleanEmail = String(email || '').trim().toLowerCase();
        const cleanCollege = String(collegeName || '').trim();
        const cleanDept = String(department || '').trim();
        const cleanYear = String(yearOfStudy || '').trim();
        const cleanCity = String(city || '').trim();
        const cleanState = String(state || '').trim();
        const cleanCollegeId = String(collegeIdNumber || '').trim();
        const cleanGender = String(gender || '').trim();
        const cleanFood = String(foodPreference || '').trim().toUpperCase();
        const cleanTeamName = String(teamName || '').trim();
        const cleanFaculty = String(facultyInCharge || '').trim();

        const isSingleStudentMode =
            Array.isArray(selectedEventIds) &&
            !(Array.isArray(eventEntries) && eventEntries.length > 0 && Array.isArray(participants) && participants.length > 0);

        if (!cleanContact) errors.contactName = 'Student full name is required.';
        if (!INDIAN_MOBILE_RE.test(cleanMobile)) {
            errors.mobile = 'Enter a valid 10-digit Indian mobile number.';
        }
        if (!EMAIL_RE.test(cleanEmail)) errors.email = 'Enter a valid email address.';
        if (!cleanCollege) errors.collegeName = 'College name is required.';
        if (!cleanDept) errors.department = 'Department is required.';
        if (!cleanYear) errors.yearOfStudy = 'Select your year of study.';
        if (acceptedRules !== true) {
            errors.acceptedRules = 'You must read and agree to the General Rules.';
        }

        if (isSingleStudentMode) {
            if (!cleanCity) errors.city = 'City is required.';
            if (!cleanState) errors.state = 'State is required.';
            if (!cleanCollegeId) errors.collegeIdNumber = 'College ID / Register number is required.';
            if (!VALID_FOOD_PREFERENCES.includes(cleanFood)) {
                errors.foodPreference = 'Please select your food preference (VEG or NON-VEG).';
            }
            const rawIds = selectedEventIds.map((id) => String(id || '').trim()).filter(Boolean);
            const uniqueIds = [...new Set(rawIds)];
            if (uniqueIds.length === 0) {
                errors.selectedEvents = 'Select at least 1 event (maximum 3 events).';
            } else if (rawIds.length !== uniqueIds.length) {
                errors.selectedEvents = 'Duplicate event selection is not allowed.';
            } else if (uniqueIds.length > MAX_EVENTS_PER_PARTICIPANT) {
                errors.selectedEvents = MAX_EVENTS_ERROR_MSG;
            } else {
                const unknownIds = uniqueIds.filter((id) => !EVENTS_BY_ID.has(id));
                if (unknownIds.length > 0) {
                    errors.selectedEvents = `Unknown competition ID(s): ${unknownIds.join(', ')}`;
                }
            }
        } else {
            if (cleanFood && !VALID_FOOD_PREFERENCES.includes(cleanFood)) {
                errors.foodPreference = 'Food preference must be VEG or NON-VEG.';
            }
            if (!Array.isArray(eventEntries) || eventEntries.length === 0) {
                errors.eventEntries = 'Select at least one competition.';
            } else if (eventEntries.length > MAX_EVENTS_PER_PARTICIPANT) {
                errors.eventEntries = MAX_EVENTS_ERROR_MSG;
            }
            if (!Array.isArray(participants) || participants.length === 0) {
                errors.participants = 'Add at least one participant.';
            }
        }

        if (Object.keys(errors).length > 0) {
            return res.status(400).json({
                success: false,
                message:
                    errors.selectedEvents ||
                    errors.eventEntries ||
                    errors.foodPreference ||
                    'Please fix the highlighted fields.',
                errors,
            });
        }

        // Normalize & validate unique participants and event entries
        const normalizedParticipants = [];
        const validatedEntries = [];

        if (isSingleStudentMode) {
            const uniqueEventIds = [...new Set(selectedEventIds.map((id) => String(id || '').trim()).filter(Boolean))];
            const eventNames = uniqueEventIds.map((id) => EVENTS_BY_ID.get(id).name);

            const studentParticipant = {
                key: cleanCollegeId,
                fullName: cleanContact,
                gender: cleanGender,
                mobile: cleanMobile,
                collegeIdNumber: cleanCollegeId,
                eventIds: uniqueEventIds,
                eventNames,
            };
            normalizedParticipants.push(studentParticipant);

            for (const evId of uniqueEventIds) {
                const ev = EVENTS_BY_ID.get(evId);
                validatedEntries.push({
                    eventId: ev.id,
                    eventName: ev.name,
                    category: ev.category,
                    teamName: cleanTeamName,
                    members: [
                        {
                            fullName: cleanContact,
                            gender: cleanGender,
                            mobile: cleanMobile,
                            collegeIdNumber: cleanCollegeId,
                            role: '',
                        },
                    ],
                    extraFields: cleanTeamName ? { teamName: cleanTeamName } : {},
                });
            }
        } else {
            const seenCollegeIds = new Set();
            const participantByKey = new Map();

            for (let i = 0; i < participants.length; i++) {
                const p = participants[i] || {};
                const pName = String(p.fullName || '').trim();
                const pGender = String(p.gender || '').trim();
                const pMobile = String(p.mobile || '').replace(/\D/g, '');
                const pCollegeId = String(p.collegeIdNumber || '').trim();
                const pKey = String(p.key || pCollegeId || `${pName}-${pMobile}`).trim();

                if (!pName) {
                    return res.status(400).json({
                        success: false,
                        message: `Participant ${i + 1}: full name is required.`,
                    });
                }
                if (!INDIAN_MOBILE_RE.test(pMobile)) {
                    return res.status(400).json({
                        success: false,
                        message: `Participant ${pName}: valid 10-digit Indian mobile number is required.`,
                    });
                }
                if (!pCollegeId) {
                    return res.status(400).json({
                        success: false,
                        message: `Participant ${pName}: college ID number is required.`,
                    });
                }
                const idNorm = pCollegeId.toLowerCase();
                if (seenCollegeIds.has(idNorm)) {
                    return res.status(400).json({
                        success: false,
                        message: `Duplicate college ID "${pCollegeId}" inside the participants list.`,
                    });
                }
                seenCollegeIds.add(idNorm);

                const norm = {
                    key: pKey,
                    fullName: pName,
                    gender: pGender,
                    mobile: pMobile,
                    collegeIdNumber: pCollegeId,
                    eventIds: [],
                    eventNames: [],
                };
                normalizedParticipants.push(norm);
                participantByKey.set(pKey, norm);
            }

            // Validate each selected event entry (team sizes, roles, extra fields, max 3 events per person)
            const seenEventIds = new Set();

            for (const entry of eventEntries) {
                const ev = EVENTS_BY_ID.get(entry.eventId);
                if (!ev) {
                    return res.status(400).json({
                        success: false,
                        message: `Unknown competition ID: ${entry.eventId}`,
                    });
                }
                if (seenEventIds.has(ev.id)) {
                    return res.status(400).json({
                        success: false,
                        message: `Competition "${ev.name}" was selected more than once.`,
                    });
                }
                seenEventIds.add(ev.id);

                const members = Array.isArray(entry.members) ? entry.members : [];
                if (members.length < ev.minMembers) {
                    return res.status(400).json({
                        success: false,
                        message: `${ev.name} requires at least ${ev.minMembers} member${ev.minMembers > 1 ? 's' : ''}.`,
                    });
                }
                if (ev.teamType !== 'tbc' && members.length > ev.maxMembers) {
                    return res.status(400).json({
                        success: false,
                        message: `${ev.name} allows at most ${ev.maxMembers} member${ev.maxMembers > 1 ? 's' : ''}.`,
                    });
                }

                const mappedMembers = [];
                const seenInEvent = new Set();
                for (const m of members) {
                    const mKey = String(m.participantKey || m.key || '').trim();
                    const foundP = participantByKey.get(mKey);
                    if (!foundP) {
                        return res.status(400).json({
                            success: false,
                            message: `${ev.name} references a participant missing from the participants list.`,
                        });
                    }
                    if (seenInEvent.has(foundP.key)) {
                        return res.status(400).json({
                            success: false,
                            message: `${foundP.fullName} cannot be added twice to ${ev.name}.`,
                        });
                    }
                    seenInEvent.add(foundP.key);

                    if (!foundP.eventIds.includes(ev.id)) {
                        foundP.eventIds.push(ev.id);
                        foundP.eventNames.push(ev.name);
                    }
                    if (foundP.eventIds.length > MAX_EVENTS_PER_PARTICIPANT) {
                        return res.status(400).json({
                            success: false,
                            message: MAX_EVENTS_ERROR_MSG,
                        });
                    }

                    mappedMembers.push({
                        fullName: foundP.fullName,
                        gender: foundP.gender,
                        mobile: foundP.mobile,
                        collegeIdNumber: foundP.collegeIdNumber,
                        role: String(m.role || '').trim(),
                    });
                }

                if (Array.isArray(ev.roles) && ev.roles.length > 0) {
                    for (const requiredRole of ev.roles) {
                        const hasRole = mappedMembers.some(
                            (mm) => mm.role.toLowerCase() === requiredRole.toLowerCase()
                        );
                        if (!hasRole) {
                            return res.status(400).json({
                                success: false,
                                message: `${ev.name} requires assigning both roles: ${ev.roles.join(' and ')}.`,
                            });
                        }
                    }
                }

                const extra = entry.extraFields || {};
                const cleanedExtra = {};
                for (const f of ev.extraFields || []) {
                    const val = String(extra[f.key] ?? '').trim();
                    if (f.required && !val) {
                        return res.status(400).json({
                            success: false,
                            message: `${ev.name}: "${f.label}" is required.`,
                        });
                    }
                    if (val) cleanedExtra[f.key] = val;
                }

                validatedEntries.push({
                    eventId: ev.id,
                    eventName: ev.name,
                    category: ev.category,
                    teamName: String(extra.teamName || entry.teamName || '').trim(),
                    members: mappedMembers,
                    extraFields: cleanedExtra,
                });
            }
        }

        // Cross-request enforcement: duplicate event detection + strict max 3 events per student
        const studentMatchOr = [{ mobile: cleanMobile }, { email: cleanEmail }];
        if (cleanCollegeId) {
            studentMatchOr.push({
                collegeName: new RegExp(`^${escapeRegex(cleanCollege)}$`, 'i'),
                collegeIdNumber: new RegExp(`^${escapeRegex(cleanCollegeId)}$`, 'i'),
            });
        }
        const existingStudentRegs = await MaruthamRegistration.find({
            registrationStatus: { $ne: 'CANCELLED' },
            $or: studentMatchOr,
        }).lean();

        const requestedEventIds = validatedEntries.map((e) => e.eventId);
        const alreadyRegisteredIds = new Set();
        let existingSameContact = null;
        for (const r of existingStudentRegs) {
            for (const ev of r.selectedEvents || []) {
                alreadyRegisteredIds.add(ev.eventId);
                if (!existingSameContact && requestedEventIds.includes(ev.eventId)) {
                    existingSameContact = r;
                }
            }
        }

        if (existingSameContact) {
            const note = `Duplicate submission blocked for ${cleanEmail}/${cleanMobile}, overlapping event(s).`;
            await MaruthamRegistration.updateOne(
                { registrationId: existingSameContact.registrationId },
                {
                    $set: {
                        duplicateFlag: true,
                        duplicateNote: note,
                        lastDuplicateAttemptAt: new Date(),
                    },
                    $inc: { duplicateAttemptCount: 1 },
                }
            );
            await logMaruthamAudit({
                registrationId: existingSameContact.registrationId,
                eventId: existingSameContact.eventId || '',
                action: 'DUPLICATE_ATTEMPT',
                previousStatus: existingSameContact.paymentStatus || '',
                newStatus: existingSameContact.paymentStatus || '',
                actor: cleanEmail,
                message: note,
                meta: { attemptedEvents: requestedEventIds },
            });
            return res.status(409).json({
                success: false,
                duplicate: true,
                existingRegistrationId: existingSameContact.registrationId,
                message: `A registration with this student's contact details and overlapping event already exists (${existingSameContact.registrationId}). Contact the coordinators if you need changes.`,
            });
        }

        const combinedUniqueEvents = new Set([...alreadyRegisteredIds, ...requestedEventIds]);
        if (combinedUniqueEvents.size > MAX_EVENTS_PER_PARTICIPANT) {
            const refReg = existingStudentRegs[0];
            if (refReg) {
                await logMaruthamAudit({
                    registrationId: refReg.registrationId,
                    eventId: refReg.eventId || '',
                    action: 'MAX_EVENTS_EXCEEDED_BLOCKED',
                    actor: cleanEmail,
                    message: `Blocked attempt to exceed ${MAX_EVENTS_PER_PARTICIPANT} events across submissions (combined=${combinedUniqueEvents.size}).`,
                    meta: { existing: [...alreadyRegisteredIds], attempted: requestedEventIds },
                });
            }
            return res.status(400).json({
                success: false,
                message: MAX_EVENTS_ERROR_MSG,
            });
        }

        // Strictly recompute fee on server (never trust client-sent total)
        const totalParticipants = normalizedParticipants.length;
        const amount = totalParticipants * FEE_PER_PARTICIPANT;

        const registrationId = await getNextRegistrationId();
        const order = await createPaymentOrder({ registrationId, amount, idempotencyKey });

        const docPayload = {
            registrationId,
            // Do NOT set eventId yet — generated atomically ONLY after verified payment SUCCESS
            contactName: cleanContact,
            mobile: cleanMobile,
            email: cleanEmail,
            collegeName: cleanCollege,
            department: cleanDept,
            yearOfStudy: cleanYear,
            city: cleanCity,
            state: cleanState,
            collegeIdNumber: cleanCollegeId,
            foodPreference: cleanFood,
            facultyInCharge: cleanFaculty,
            selectedEvents: validatedEntries.map((e) => ({
                eventId: e.eventId,
                eventName: e.eventName,
                category: e.category,
            })),
            totalParticipants,
            feePerParticipant: FEE_PER_PARTICIPANT,
            amount,
            acceptedRules: true,
            registrationStatus: 'PENDING_PAYMENT',
            paymentStatus: order.status === 'PENDING' ? 'PENDING' : 'NOT_INITIATED',
            paymentOrderId: order.orderId,
            paymentGatewayMode: order.gatewayMode,
        };
        if (idempotencyKey) docPayload.idempotencyKey = idempotencyKey;

        const registration = await MaruthamRegistration.create(docPayload);

        await MaruthamParticipant.insertMany(
            normalizedParticipants.map((p) => ({
                registrationRef: registration._id,
                registrationId,
                fullName: p.fullName,
                gender: p.gender,
                mobile: p.mobile,
                collegeIdNumber: p.collegeIdNumber,
                collegeName: cleanCollege,
                eventIds: p.eventIds,
                eventNames: p.eventNames,
            }))
        );

        await MaruthamEventEntry.insertMany(
            validatedEntries.map((e) => ({
                registrationRef: registration._id,
                registrationId,
                eventId: e.eventId,
                eventName: e.eventName,
                category: e.category,
                collegeName: cleanCollege,
                teamName: e.teamName,
                members: e.members,
                extraFields: e.extraFields,
            }))
        );

        const paymentDoc = {
            registrationRef: registration._id,
            registrationId,
            orderId: order.orderId,
            amount,
            currency: order.currency,
            status: order.status,
            gateway: order.gateway,
            gatewayMode: order.gatewayMode,
            merchantId: order.merchantId || '',
            merchantName: order.merchantName || '',
            environment: order.environment || '',
            returnUrl: order.returnUrl || '',
            notes: order.notes,
        };
        if (idempotencyKey) paymentDoc.idempotencyKey = idempotencyKey;
        await MaruthamPayment.create(paymentDoc);

        await logMaruthamAudit({
            registrationId,
            orderId: order.orderId,
            action: 'REGISTRATION_CREATED',
            previousStatus: '',
            newStatus: 'PENDING_PAYMENT',
            actor: cleanEmail,
            message: `Created pending registration for ${cleanCollege} (${totalParticipants} participants, INR ${amount}).`,
        });
        await logMaruthamAudit({
            registrationId,
            orderId: order.orderId,
            action: 'PAYMENT_ORDER_CREATED',
            previousStatus: 'NOT_INITIATED',
            newStatus: order.status,
            actor: 'payment_service',
            message: `Order created in mode: ${order.gatewayMode}.`,
        });

        return res.status(201).json({
            success: true,
            message:
                'Registration saved as PENDING PAYMENT. Online payment gateway activation is awaiting bank merchant credentials.',
            data: {
                registrationId,
                eventId: null,
                registrationStatus: 'PENDING_PAYMENT',
                paymentStatus: docPayload.paymentStatus,
                foodPreference: cleanFood,
                totalParticipants,
                feePerParticipant: FEE_PER_PARTICIPANT,
                amount,
                paymentOrder: order,
                receiptUrl: `/marutham/receipt/${registrationId}`,
            },
        });
    } catch (error) {
        if (error && error.code === 11000) {
            return res.status(409).json({
                success: false,
                duplicate: true,
                message: 'Duplicate request detected. Please check your existing registration status.',
            });
        }
        return res.status(500).json({ success: false, message: error.message });
    }
};

// Shared atomic confirmation helper: assigns ONE permanent Event ID strictly once (race/duplicate safe)
const ensureConfirmedWithEventId = async ({
    registrationId,
    orderId,
    transactionId = '',
    gatewayReferenceId = '',
    actor = 'payment_webhook',
    verificationLabel = 'HMAC-SHA256 webhook',
}) => {
    const currentReg = await MaruthamRegistration.findOne({ registrationId }).lean();
    if (!currentReg) return { notFound: true };
    if (currentReg.eventId && currentReg.registrationStatus === 'CONFIRMED') {
        return { registration: currentReg, eventId: currentReg.eventId, newlyAssigned: false };
    }

    if (!currentReg.eventId) {
        const candidateEventId = await getNextEventId();
        const atomicRes = await MaruthamRegistration.findOneAndUpdate(
            { registrationId, eventId: { $exists: false } },
            {
                $set: {
                    eventId: candidateEventId,
                    registrationStatus: 'CONFIRMED',
                    paymentStatus: 'SUCCESS',
                    paymentOrderId: orderId || currentReg.paymentOrderId || '',
                    transactionId: transactionId || currentReg.transactionId || '',
                    gatewayReferenceId: gatewayReferenceId || currentReg.gatewayReferenceId || '',
                    confirmedAt: new Date(),
                },
            },
            { new: true }
        );
        if (atomicRes) {
            await logMaruthamAudit({
                registrationId,
                eventId: atomicRes.eventId,
                orderId,
                action: 'EVENT_ID_GENERATED',
                previousStatus: '',
                newStatus: atomicRes.eventId,
                actor: 'backend_counter',
                message: `Generated permanent unique Event ID ${atomicRes.eventId}.`,
            });
            await logMaruthamAudit({
                registrationId,
                eventId: atomicRes.eventId,
                orderId,
                action: 'PAYMENT_VERIFIED_SUCCESS',
                previousStatus: normalizePaymentStatus(currentReg.paymentStatus) || 'PENDING',
                newStatus: 'SUCCESS',
                actor,
                message: `Payment verified via ${verificationLabel}; registration CONFIRMED.`,
                meta: { transactionId },
            });
            sendRegistrationConfirmationEmail({
                registration: atomicRes,
                receiptUrl: `/marutham/receipt/${atomicRes.eventId || atomicRes.registrationId}`,
            }).catch(() => {});
            sendRegistrationConfirmationSms({ registration: atomicRes }).catch(() => {});
            return { registration: atomicRes, eventId: atomicRes.eventId, newlyAssigned: true };
        }
    }

    const existingFinal = await MaruthamRegistration.findOneAndUpdate(
        { registrationId },
        {
            $set: {
                registrationStatus: 'CONFIRMED',
                paymentStatus: 'SUCCESS',
                paymentOrderId: orderId || currentReg.paymentOrderId || '',
                transactionId: transactionId || currentReg.transactionId || '',
                gatewayReferenceId: gatewayReferenceId || currentReg.gatewayReferenceId || '',
                confirmedAt: currentReg.confirmedAt || new Date(),
            },
        },
        { new: true }
    );
    return {
        registration: existingFinal,
        eventId: existingFinal?.eventId || null,
        newlyAssigned: false,
    };
};

// PUBLIC: Create or reuse PENDING payment order (never trusts browser amount)
const createPaymentOrderEndpoint = async (req, res) => {
    try {
        const registrationId = String(req.body?.registrationId || '').trim().toUpperCase();
        const idempotencyKey = String(
            req.headers['x-idempotency-key'] || req.body?.idempotencyKey || ''
        ).trim();

        if (!registrationId) {
            return res.status(400).json({ success: false, message: 'registrationId is required.' });
        }

        const reg = await MaruthamRegistration.findOne({ registrationId }).lean();
        if (!reg) {
            return res.status(404).json({ success: false, message: 'Registration not found.' });
        }

        if (reg.registrationStatus === 'CONFIRMED' || normalizePaymentStatus(reg.paymentStatus) === 'SUCCESS') {
            return res.status(409).json({
                success: false,
                message: `Registration ${registrationId} is already paid and confirmed (Event ID: ${reg.eventId || 'Issued'}).`,
            });
        }

        const activeProvider = getActiveProvider();
        const cfg = getGatewayConfig();
        const razorpayReady = activeProvider === 'razorpay' && isGatewayConfigured();
        const existingPending = await MaruthamPayment.findOne({
            registrationId,
            status: 'PENDING',
        })
            .sort({ createdAt: -1 })
            .lean();

        // Reuse existing PENDING order if it matches the active provider (avoid duplicate orders)
        const existingMatchesProvider =
            existingPending &&
            (activeProvider === 'iobpay'
                ? String(existingPending.gateway || '').startsWith('iobpay')
                : !razorpayReady || existingPending.gateway === 'razorpay');

        if (existingMatchesProvider) {
            const enrichedOrder = {
                ...existingPending,
                provider: activeProvider,
                amountPaise: Math.round(Number(existingPending.amount) * 100),
                keyId: razorpayReady ? cfg.keyId : null,
                checkoutEnabled: Boolean(razorpayReady && existingPending.gateway === 'razorpay'),
                ...(activeProvider === 'iobpay'
                    ? {
                          merchantId: existingPending.merchantId || cfg.merchantId,
                          merchantName: existingPending.merchantName || cfg.merchantName,
                          environment: existingPending.environment || cfg.environment,
                          readinessCode: getIobPayReadiness().code,
                      }
                    : {}),
            };
            return res.status(200).json({
                success: true,
                idempotentReplay: true,
                message: enrichedOrder.checkoutEnabled
                    ? 'Existing Razorpay payment order returned.'
                    : activeProvider === 'iobpay'
                        ? getIobPayReadiness().message
                        : 'Payment order is ready in PENDING state. Payment gateway credentials are not yet configured on the server.',
                data: {
                    order: enrichedOrder,
                    registrationId: reg.registrationId,
                    registrationStatus: reg.registrationStatus || 'PENDING_PAYMENT',
                    paymentStatus: normalizePaymentStatus(reg.paymentStatus) || 'PENDING',
                },
            });
        }

        // Create a fresh order (supports retry after FAILED/CANCELLED or provider upgrade)
        const retryIdemKey =
            idempotencyKey && !(await MaruthamPayment.exists({ idempotencyKey }))
                ? idempotencyKey
                : undefined;
        const order = await createPaymentOrder({
            registrationId,
            amount: reg.amount,
            idempotencyKey: retryIdemKey,
        });

        await MaruthamPayment.create({
            registrationRef: reg._id,
            registrationId,
            orderId: order.orderId,
            ...(retryIdemKey ? { idempotencyKey: retryIdemKey } : {}),
            amount: order.amount,
            currency: order.currency,
            status: order.status,
            gateway: order.gateway,
            gatewayMode: order.gatewayMode,
            merchantId: order.merchantId || '',
            merchantName: order.merchantName || '',
            environment: order.environment || '',
            returnUrl: order.returnUrl || '',
            notes: order.notes,
        });

        await MaruthamRegistration.updateOne(
            { registrationId },
            {
                $set: {
                    registrationStatus: 'PENDING_PAYMENT',
                    paymentStatus: 'PENDING',
                    paymentOrderId: order.orderId,
                    paymentGatewayMode: order.gatewayMode,
                },
            }
        );

        await logMaruthamAudit({
            registrationId,
            orderId: order.orderId,
            action: 'PAYMENT_ORDER_CREATED',
            previousStatus: normalizePaymentStatus(reg.paymentStatus) || 'NOT_INITIATED',
            newStatus: 'PENDING',
            actor: 'register_now',
            message: `Payment order created in mode: ${order.gatewayMode} (INR ${order.amount}).`,
        });

        return res.status(201).json({
            success: true,
            idempotentReplay: false,
            message: order.checkoutEnabled
                ? 'Razorpay payment order created.'
                : order.notes || 'Payment gateway credentials are not yet configured on the server.',
            data: {
                order,
                registrationId,
                registrationStatus: 'PENDING_PAYMENT',
                paymentStatus: 'PENDING',
            },
        });
    } catch (error) {
        return res.status(error.status || 500).json({ success: false, message: error.message });
    }
};

// PUBLIC: Server-side Razorpay checkout verification (HMAC-SHA256 + Razorpay API check)
const verifyPaymentEndpoint = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        if (!isGatewayConfigured()) {
            return res.status(503).json({
                success: false,
                message:
                    'Payment gateway is not configured on the server. Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET.',
            });
        }

        const orderId = String(req.body?.razorpay_order_id || req.body?.orderId || '').trim();
        const paymentId = String(req.body?.razorpay_payment_id || req.body?.paymentId || '').trim();
        const signature = String(req.body?.razorpay_signature || req.body?.signature || '').trim();
        const requestedRegId = String(req.body?.registrationId || '').trim().toUpperCase();

        if (!orderId || !paymentId || !signature) {
            return res.status(400).json({
                success: false,
                message: 'Missing payment verification fields (orderId, paymentId, signature).',
            });
        }

        const existingPayment = await MaruthamPayment.findOne({ orderId }).lean();
        if (!existingPayment) {
            return res.status(404).json({ success: false, message: 'Payment order not found.' });
        }
        if (requestedRegId && existingPayment.registrationId !== requestedRegId) {
            return res.status(403).json({
                success: false,
                message: 'Payment order does not belong to this registration.',
            });
        }

        // Prevent transaction ID reuse across separate orders
        const otherTxn = await MaruthamPayment.findOne({
            transactionId: paymentId,
            orderId: { $ne: orderId },
        }).lean();
        if (otherTxn) {
            return res.status(409).json({
                success: false,
                message: 'Payment reference is already associated with another order.',
            });
        }

        // Step 1: Verify cryptographic HMAC-SHA256 checkout signature
        const sigCheck = verifyRazorpayPaymentSignature({ orderId, paymentId, signature });
        if (!sigCheck.valid) {
            await logMaruthamAudit({
                registrationId: existingPayment.registrationId,
                orderId,
                action: 'PAYMENT_SIGNATURE_FAILED',
                previousStatus: existingPayment.status,
                newStatus: existingPayment.status,
                actor: 'payment_verify',
                message: sigCheck.reason,
                meta: { paymentId },
            });
            return res.status(401).json({ success: false, message: sigCheck.reason });
        }

        // Idempotent replay when already confirmed
        if (existingPayment.status === 'SUCCESS') {
            const ensured = await ensureConfirmedWithEventId({
                registrationId: existingPayment.registrationId,
                orderId,
                transactionId: paymentId,
                gatewayReferenceId: existingPayment.gatewayReferenceId || '',
                actor: 'payment_verify',
                verificationLabel: 'idempotent verify replay',
            });
            return res.status(200).json({
                success: true,
                idempotent: true,
                message: 'Payment already verified and registration confirmed.',
                data: {
                    registration: ensured.registration,
                    eventId: ensured.eventId,
                },
            });
        }

        // Step 2: Independent server-to-server lookup at Razorpay API
        const s2s = await verifyServerToServerPayment({
            orderId,
            paymentId,
            expectedAmount: existingPayment.amount,
        });
        if (!s2s.verified) {
            if (s2s.status === 'FAILED') {
                await MaruthamPayment.updateOne(
                    { orderId },
                    {
                        $set: {
                            status: 'FAILED',
                            transactionId: paymentId,
                            notes: s2s.reason,
                        },
                    }
                );
                await MaruthamRegistration.updateOne(
                    { registrationId: existingPayment.registrationId, registrationStatus: { $ne: 'CONFIRMED' } },
                    { $set: { registrationStatus: 'FAILED', paymentStatus: 'FAILED' } }
                );
            }
            await logMaruthamAudit({
                registrationId: existingPayment.registrationId,
                orderId,
                action: 'PAYMENT_S2S_VERIFICATION_FAILED',
                previousStatus: existingPayment.status,
                newStatus: s2s.status || existingPayment.status,
                actor: 'payment_verify',
                message: s2s.reason,
                meta: { paymentId },
            });
            return res.status(400).json({
                success: false,
                message: s2s.reason || 'Payment could not be verified with the gateway.',
            });
        }

        // Both signature and server-to-server API verification passed
        await MaruthamPayment.findOneAndUpdate(
            { orderId },
            {
                $set: {
                    status: 'SUCCESS',
                    transactionId: s2s.transactionId || paymentId,
                    gatewayReferenceId: s2s.gatewayReferenceId || '',
                    verificationMethod: 'razorpay_signature_and_api',
                    verifiedAt: new Date(),
                    notes: `Verified via HMAC-SHA256 signature and Razorpay API (${s2s.method || 'online'}).`,
                },
            },
            { new: true }
        );

        const ensured = await ensureConfirmedWithEventId({
            registrationId: existingPayment.registrationId,
            orderId,
            transactionId: s2s.transactionId || paymentId,
            gatewayReferenceId: s2s.gatewayReferenceId || '',
            actor: 'payment_verify',
            verificationLabel: 'Razorpay HMAC signature & API verification',
        });

        if (ensured.notFound) {
            return res.status(404).json({ success: false, message: 'Registration not found.' });
        }

        return res.status(200).json({
            success: true,
            idempotent: !ensured.newlyAssigned,
            message: 'Payment verified and registration confirmed.',
            data: {
                registration: ensured.registration,
                eventId: ensured.eventId,
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// PUBLIC: Record client-reported checkout failure or dismissal (NEVER marks paid/confirmed)
const recordPaymentFailureEndpoint = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const registrationId = String(req.body?.registrationId || '').trim().toUpperCase();
        const orderId = String(req.body?.orderId || '').trim();
        const rawStatus = String(req.body?.status || 'FAILED').trim().toUpperCase();
        const reason = String(req.body?.reason || '').trim().slice(0, 260);
        const nextStatus = rawStatus === 'CANCELLED' ? 'CANCELLED' : 'FAILED';

        if (!orderId && !registrationId) {
            return res.status(400).json({ success: false, message: 'orderId or registrationId is required.' });
        }

        const payment = orderId
            ? await MaruthamPayment.findOne({ orderId }).lean()
            : await MaruthamPayment.findOne({ registrationId }).sort({ createdAt: -1 }).lean();

        if (!payment) {
            return res.status(404).json({ success: false, message: 'Payment record not found.' });
        }
        if (payment.status === 'SUCCESS') {
            return res.status(200).json({
                success: true,
                ignored: true,
                message: 'Verified SUCCESS payment cannot be marked failed or cancelled.',
            });
        }

        await MaruthamPayment.updateOne(
            { _id: payment._id, status: { $in: ['NOT_INITIATED', 'PENDING'] } },
            {
                $set: {
                    status: nextStatus,
                    notes: reason || `Checkout ${nextStatus.toLowerCase()} by user or gateway.`,
                },
            }
        );

        await MaruthamRegistration.updateOne(
            {
                registrationId: payment.registrationId,
                registrationStatus: { $ne: 'CONFIRMED' },
                paymentStatus: { $ne: 'SUCCESS' },
            },
            {
                $set: {
                    registrationStatus: nextStatus === 'CANCELLED' ? 'CANCELLED' : 'FAILED',
                    paymentStatus: nextStatus,
                },
            }
        );

        await logMaruthamAudit({
            registrationId: payment.registrationId,
            orderId: payment.orderId,
            action: `PAYMENT_CHECKOUT_${nextStatus}`,
            previousStatus: payment.status,
            newStatus: nextStatus,
            actor: 'checkout_client',
            message: reason || `Checkout reported ${nextStatus}.`,
        });

        return res.status(200).json({
            success: true,
            data: {
                registrationId: payment.registrationId,
                orderId: payment.orderId,
                paymentStatus: nextStatus,
                registrationStatus: nextStatus === 'CANCELLED' ? 'CANCELLED' : 'FAILED',
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// PUBLIC: Authoritative server payment status check
const getPaymentStatusEndpoint = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const ref = String(req.params.id || '').trim().toUpperCase();
        const payment = await MaruthamPayment.findOne({ orderId: ref }).select('-webhookPayload').lean();
        if (payment) {
            const reg = await MaruthamRegistration.findOne({ registrationId: payment.registrationId }).lean();
            return res.status(200).json({
                success: true,
                data: {
                    provider: String(payment.gateway || '').startsWith('iobpay') ? 'iobpay' : getActiveProvider(),
                    orderId: payment.orderId,
                    registrationId: payment.registrationId,
                    eventId: reg?.eventId || null,
                    amount: payment.amount,
                    currency: payment.currency || 'INR',
                    merchantId: payment.merchantId || '',
                    merchantName: payment.merchantName || '',
                    bankTransactionRef: payment.bankTransactionRef || payment.transactionId || '',
                    paymentMode: payment.paymentMode || '',
                    lastStatusCheckAt: payment.lastStatusCheckAt || null,
                    statusCheckCount: payment.statusCheckCount || 0,
                    paymentStatus: normalizePaymentStatus(payment.status) || 'PENDING',
                    registrationStatus: reg?.registrationStatus || 'PENDING_PAYMENT',
                    gatewayMode: payment.gatewayMode || 'iobpay_pending_spec_and_credentials',
                    verified: Boolean(payment.webhookVerified || normalizePaymentStatus(payment.status) === 'SUCCESS'),
                },
            });
        }
        const reg = await findRegistrationByAnyId(ref);
        if (!reg || reg.invalid) {
            return res.status(404).json({ success: false, message: 'Payment order or registration not found.' });
        }
        return res.status(200).json({
            success: true,
            data: {
                provider: getActiveProvider(),
                orderId: reg.paymentOrderId || '',
                registrationId: reg.registrationId,
                eventId: reg.eventId || null,
                amount: reg.amount,
                currency: 'INR',
                bankTransactionRef: reg.transactionId || '',
                paymentStatus: normalizePaymentStatus(reg.paymentStatus) || 'PENDING',
                registrationStatus: reg.registrationStatus || 'PENDING_PAYMENT',
                gatewayMode: reg.paymentGatewayMode || 'iobpay_pending_spec_and_credentials',
                verified: normalizePaymentStatus(reg.paymentStatus) === 'SUCCESS',
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// PUBLIC: Server-side webhook verification endpoint (supports Razorpay rawBody + generic HMAC payloads)
const handlePaymentWebhook = async (req, res) => {
    try {
        const sig = req.headers['x-razorpay-signature'] || req.headers['x-gateway-signature'] || '';
        const rawPayload = req.rawBody || req.body;
        const check = verifyWebhookSignature(rawPayload, sig);
        if (!check.valid) {
            return res.status(401).json({ success: false, message: check.reason });
        }

        // Normalize both Razorpay webhook shape (`event` + `payload.payment.entity`) and generic shape
        const body = req.body || {};
        let orderId = '';
        let amountInr;
        let transactionId = '';
        let gatewayReferenceId = '';
        let status = '';

        if (body.event && body.payload?.payment?.entity) {
            const entity = body.payload.payment.entity;
            orderId = String(entity.order_id || '').trim();
            amountInr = entity.amount !== undefined ? Number(entity.amount) / 100 : undefined;
            transactionId = String(entity.id || '').trim();
            gatewayReferenceId = String(
                entity.acquirer_data?.bank_transaction_id || entity.acquirer_data?.rrn || ''
            ).trim();
            if (body.event === 'payment.captured' || body.event === 'order.paid') status = 'SUCCESS';
            else if (body.event === 'payment.failed') status = 'FAILED';
            else if (body.event === 'refund.processed') status = 'REFUNDED';
            else return res.status(200).json({ success: true, ignored: true, message: `Event ${body.event} acknowledged.` });
        } else {
            orderId = String(body.orderId || '').trim();
            amountInr = body.amount !== undefined ? Number(body.amount) : undefined;
            transactionId = body.transactionId ? String(body.transactionId).trim() : '';
            gatewayReferenceId = body.gatewayReferenceId ? String(body.gatewayReferenceId).trim() : '';
            status = normalizePaymentStatus(body.status);
        }

        if (!orderId || !['SUCCESS', 'FAILED', 'CANCELLED', 'REFUNDED'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid webhook payload.' });
        }

        const existingPayment = await MaruthamPayment.findOne({ orderId }).lean();
        if (!existingPayment) {
            return res.status(404).json({ success: false, message: 'Payment order not found.' });
        }
        if (amountInr !== undefined && Math.round(amountInr * 100) !== Math.round(Number(existingPayment.amount) * 100)) {
            return res.status(400).json({
                success: false,
                message: 'Webhook amount does not match server order amount.',
            });
        }

        const cleanTxnId = transactionId;

        // Check transactionId collision across different orders
        if (cleanTxnId) {
            const otherTxn = await MaruthamPayment.findOne({
                transactionId: cleanTxnId,
                orderId: { $ne: orderId },
            }).lean();
            if (otherTxn) {
                return res.status(409).json({
                    success: false,
                    message: 'Transaction reference already bound to another payment order.',
                });
            }
        }

        // Idempotency: if already verified as SUCCESS, ensure Event ID exists and return without double-processing
        if (existingPayment.status === 'SUCCESS' && status === 'SUCCESS') {
            const ensured = await ensureConfirmedWithEventId({
                registrationId: existingPayment.registrationId,
                orderId,
                transactionId: cleanTxnId,
                gatewayReferenceId,
                actor: 'payment_webhook',
                verificationLabel: 'idempotent webhook replay',
            });
            await MaruthamPayment.updateOne(
                { orderId },
                { $set: { webhookVerified: true, webhookPayload: body } }
            );
            await logMaruthamAudit({
                registrationId: existingPayment.registrationId,
                eventId: ensured.eventId || '',
                orderId,
                action: 'DUPLICATE_WEBHOOK_IGNORED',
                previousStatus: 'SUCCESS',
                newStatus: 'SUCCESS',
                actor: 'payment_webhook',
                message: 'Duplicate SUCCESS callback ignored (idempotent).',
                meta: { transactionId: cleanTxnId },
            });
            return res.status(200).json({
                success: true,
                idempotent: true,
                eventId: ensured.eventId || null,
                message: 'Webhook already processed.',
            });
        }

        // Never downgrade a verified SUCCESS payment to FAILED/CANCELLED
        if (existingPayment.status === 'SUCCESS' && (status === 'FAILED' || status === 'CANCELLED')) {
            return res.status(200).json({
                success: true,
                ignored: true,
                message: 'Verified SUCCESS payment cannot be reverted to FAILED/CANCELLED.',
            });
        }

        const paymentUpdate = {
            status,
            gatewayReferenceId: gatewayReferenceId || existingPayment.gatewayReferenceId || '',
            webhookVerified: true,
            verificationMethod: 'hmac_webhook',
            verifiedAt: new Date(),
            webhookPayload: body,
        };
        if (cleanTxnId) paymentUpdate.transactionId = cleanTxnId;

        const payment = await MaruthamPayment.findOneAndUpdate(
            { orderId },
            { $set: paymentUpdate },
            { new: true }
        );

        let updatedRegistration;
        if (status === 'SUCCESS') {
            const ensured = await ensureConfirmedWithEventId({
                registrationId: payment.registrationId,
                orderId,
                transactionId: cleanTxnId,
                gatewayReferenceId,
                actor: 'payment_webhook',
                verificationLabel: 'HMAC-SHA256 webhook',
            });
            if (ensured.notFound) {
                return res.status(404).json({ success: false, message: 'Registration not found.' });
            }

            return res.status(200).json({
                success: true,
                eventId: ensured.eventId || null,
                idempotent: !ensured.newlyAssigned,
                message: 'Payment verified and registration confirmed.',
            });
        }

        // FAILED / CANCELLED / REFUNDED
        const nextRegStatus = status === 'FAILED' ? 'FAILED' : 'CANCELLED';
        updatedRegistration = await MaruthamRegistration.findOneAndUpdate(
            { registrationId: payment.registrationId },
            {
                $set: {
                    registrationStatus: nextRegStatus,
                    paymentStatus: status,
                    transactionId: cleanTxnId || '',
                    gatewayReferenceId: gatewayReferenceId || '',
                },
            },
            { new: true }
        );

        await logMaruthamAudit({
            registrationId: payment.registrationId,
            eventId: updatedRegistration?.eventId || '',
            orderId,
            action: `PAYMENT_${status}`,
            previousStatus: existingPayment.status,
            newStatus: status,
            actor: 'payment_webhook',
            message: `Payment status updated to ${status} via verified webhook.`,
            meta: { transactionId: cleanTxnId },
        });

        return res.status(200).json({ success: true, message: `Webhook processed (${status}).` });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// PUBLIC: Receipt lookup by Registration ID (MV27-XXXX) or Event ID (MAR-2026-XXXXXX)
// Full private details require ownership check via registered mobile or email.
const getReceipt = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const registration = await findRegistrationByAnyId(req.params.id);
        if (registration?.invalid) {
            return res.status(400).json({
                success: false,
                message: 'Invalid Registration ID or Event ID format.',
            });
        }
        if (!registration) {
            return res.status(404).json({ success: false, message: 'Registration not found.' });
        }

        const rawContact = req.query.contact || req.headers['x-registration-contact'] || '';
        const ownership = checkOwnership(registration, rawContact);

        if (ownership.provided && !ownership.matched) {
            return res.status(403).json({
                success: false,
                message: 'The mobile number or email does not match this registration.',
            });
        }

        if (!ownership.matched) {
            return res.status(200).json({
                success: true,
                data: buildRedactedPayload(registration),
            });
        }

        const [participants, eventEntries, payments] = await Promise.all([
            MaruthamParticipant.find({ registrationId: registration.registrationId }).lean(),
            MaruthamEventEntry.find({ registrationId: registration.registrationId }).lean(),
            MaruthamPayment.find({ registrationId: registration.registrationId })
                .sort({ createdAt: -1 })
                .select('-webhookPayload')
                .lean(),
        ]);

        return res.status(200).json({
            success: true,
            data: {
                verified: true,
                registration: {
                    ...registration,
                    registrationStatus: registration.registrationStatus || 'PENDING_PAYMENT',
                    paymentStatus: normalizePaymentStatus(registration.paymentStatus) || 'PENDING',
                },
                participants,
                eventEntries,
                payments,
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// PUBLIC: Explicit student lookup requiring ID + matching Mobile or Email
const lookupRegistration = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const { referenceId, contact } = req.body || {};
        if (!referenceId || !contact) {
            return res.status(400).json({
                success: false,
                message: 'Enter both your Registration/Event ID and registered mobile number or email.',
            });
        }

        const registration = await findRegistrationByAnyId(referenceId);
        if (registration?.invalid) {
            return res.status(400).json({
                success: false,
                message: 'Invalid Registration ID or Event ID format.',
            });
        }
        if (!registration) {
            return res.status(404).json({ success: false, message: 'Registration not found.' });
        }

        const ownership = checkOwnership(registration, contact);
        if (!ownership.matched) {
            return res.status(403).json({
                success: false,
                message: 'The mobile number or email does not match this registration.',
            });
        }

        const [participants, eventEntries, payments] = await Promise.all([
            MaruthamParticipant.find({ registrationId: registration.registrationId }).lean(),
            MaruthamEventEntry.find({ registrationId: registration.registrationId }).lean(),
            MaruthamPayment.find({ registrationId: registration.registrationId })
                .sort({ createdAt: -1 })
                .select('-webhookPayload')
                .lean(),
        ]);

        return res.status(200).json({
            success: true,
            data: {
                verified: true,
                registration: {
                    ...registration,
                    registrationStatus: registration.registrationStatus || 'PENDING_PAYMENT',
                    paymentStatus: normalizePaymentStatus(registration.paymentStatus) || 'PENDING',
                },
                participants,
                eventEntries,
                payments,
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// ADMIN: Dashboard summary stats
const getAdminStats = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const [
            totalRegistrations,
            confirmedRegistrations,
            paidRegistrations,
            pendingPayments,
            failedPayments,
            cancelledRegistrations,
            refundedPayments,
            duplicateAttempts,
            totalParticipants,
            vegCount,
            nonVegCount,
            eventAgg,
            collegeAgg,
        ] = await Promise.all([
            MaruthamRegistration.countDocuments(),
            MaruthamRegistration.countDocuments({ registrationStatus: 'CONFIRMED' }),
            MaruthamRegistration.countDocuments({ paymentStatus: { $in: ['SUCCESS', 'paid'] } }),
            MaruthamRegistration.countDocuments({ paymentStatus: { $in: ['PENDING', 'NOT_INITIATED', 'pending'] } }),
            MaruthamRegistration.countDocuments({ paymentStatus: { $in: ['FAILED', 'failed'] } }),
            MaruthamRegistration.countDocuments({ paymentStatus: { $in: ['CANCELLED', 'cancelled'] } }),
            MaruthamRegistration.countDocuments({ paymentStatus: 'REFUNDED' }),
            MaruthamRegistration.countDocuments({ duplicateFlag: true }),
            MaruthamParticipant.countDocuments(),
            MaruthamRegistration.countDocuments({ foodPreference: 'VEG' }),
            MaruthamRegistration.countDocuments({ foodPreference: 'NON-VEG' }),
            MaruthamEventEntry.aggregate([
                {
                    $group: {
                        _id: '$eventId',
                        eventName: { $first: '$eventName' },
                        category: { $first: '$category' },
                        entries: { $sum: 1 },
                        members: { $sum: { $size: { $ifNull: ['$members', []] } } },
                    },
                },
            ]),
            MaruthamRegistration.aggregate([
                {
                    $group: {
                        _id: '$collegeName',
                        registrations: { $sum: 1 },
                        confirmed: {
                            $sum: { $cond: [{ $eq: ['$registrationStatus', 'CONFIRMED'] }, 1, 0] },
                        },
                        participants: { $sum: '$totalParticipants' },
                    },
                },
                { $sort: { registrations: -1, _id: 1 } },
                { $limit: 50 },
            ]),
        ]);

        const countMap = new Map(eventAgg.map((e) => [e._id, e]));
        const eventCounts = EVENTS_DATA.map((ev) => ({
            eventId: ev.id,
            eventName: ev.name,
            category: ev.category,
            entries: countMap.get(ev.id)?.entries || 0,
            members: countMap.get(ev.id)?.members || 0,
        }));

        const collegeCounts = collegeAgg.map((c) => ({
            collegeName: c._id,
            registrations: c.registrations,
            confirmed: c.confirmed,
            participants: c.participants,
        }));

        return res.status(200).json({
            success: true,
            data: {
                totalRegistrations,
                confirmedRegistrations,
                successfulRegistrations: paidRegistrations,
                paidRegistrations,
                pendingPayments,
                failedPayments,
                cancelledRegistrations,
                cancelledPayments: cancelledRegistrations,
                refundedPayments,
                duplicateAttempts,
                totalParticipants,
                vegCount,
                nonVegCount,
                eventCounts,
                collegeCounts,
                paymentProvider: getActiveProvider(),
                paymentGatewayMode: getGatewayConfig().mode,
                iobpayConfig: getPublicIobPaySummary(),
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// ADMIN: Paginated & filtered registrations list
const listAdminRegistrations = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const {
            search = '',
            eventId = '',
            college = '',
            foodPreference = '',
            paymentStatus = '',
            registrationStatus = '',
            duplicateOnly = '',
            dateFrom = '',
            dateTo = '',
            page = 1,
            limit = 20,
        } = req.query;

        const filter = {};
        if (foodPreference && foodPreference !== 'all') {
            const upFood = String(foodPreference).trim().toUpperCase();
            if (VALID_FOOD_PREFERENCES.includes(upFood)) filter.foodPreference = upFood;
        }
        if (paymentStatus && paymentStatus !== 'all') {
            const normPay = normalizePaymentStatus(paymentStatus);
            if (normPay && VALID_PAYMENT_STATUSES.includes(normPay)) {
                filter.paymentStatus = normPay;
            }
        }
        if (registrationStatus && registrationStatus !== 'all') {
            const normReg = normalizeRegStatus(registrationStatus);
            if (normReg) filter.registrationStatus = normReg;
        }
        if (duplicateOnly === 'true' || duplicateOnly === '1') {
            filter.duplicateFlag = true;
        }
        if (eventId && eventId !== 'all') filter['selectedEvents.eventId'] = eventId;
        if (college && college.trim()) {
            filter.collegeName = new RegExp(escapeRegex(college.trim()), 'i');
        }
        if (search && search.trim()) {
            const rx = new RegExp(escapeRegex(search.trim()), 'i');
            filter.$or = [
                { eventId: rx },
                { registrationId: rx },
                { contactName: rx },
                { collegeName: rx },
                { mobile: rx },
                { email: rx },
                { department: rx },
                { yearOfStudy: rx },
            ];
        }
        if (dateFrom || dateTo) {
            filter.createdAt = {};
            if (dateFrom) filter.createdAt.$gte = new Date(`${dateFrom}T00:00:00.000Z`);
            if (dateTo) filter.createdAt.$lte = new Date(`${dateTo}T23:59:59.999Z`);
        }

        const safePage = Math.max(1, parseInt(page, 10) || 1);
        const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (safePage - 1) * safeLimit;

        const [items, total] = await Promise.all([
            MaruthamRegistration.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(safeLimit)
                .lean(),
            MaruthamRegistration.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            data: items,
            pagination: {
                page: safePage,
                limit: safeLimit,
                total,
                totalPages: Math.max(1, Math.ceil(total / safeLimit)),
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// ADMIN: Full single registration details + payment history + audit logs
const getAdminRegistrationDetail = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const id = String(req.params.id || '').trim().toUpperCase();
        const registration = await MaruthamRegistration.findOne({
            $or: [{ registrationId: id }, { eventId: id }],
        }).lean();
        if (!registration) {
            return res.status(404).json({ success: false, message: 'Registration not found.' });
        }
        const [participants, eventEntries, payments, auditLogs] = await Promise.all([
            MaruthamParticipant.find({ registrationId: registration.registrationId }).lean(),
            MaruthamEventEntry.find({ registrationId: registration.registrationId }).lean(),
            MaruthamPayment.find({ registrationId: registration.registrationId })
                .sort({ createdAt: -1 })
                .select('-webhookPayload')
                .lean(),
            MaruthamAuditLog.find({ registrationId: registration.registrationId })
                .sort({ createdAt: -1 })
                .lean(),
        ]);
        const safeAuditLogs = auditLogs.map((log) => ({
            ...log,
            meta: log.meta ? redactSensitiveData(log.meta) : null,
        }));
        return res.status(200).json({
            success: true,
            data: { registration, participants, eventEntries, payments, auditLogs: safeAuditLogs },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// ADMIN: Export CSV (UTF-8 BOM) or Excel SpreadsheetML (.xls) for all events or a single event
const exportAdminRegistrations = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const format = String(req.query.format || 'csv').toLowerCase();
        const eventId = String(req.query.eventId || 'all').trim();
        const foodPreference = String(req.query.foodPreference || 'all').trim();
        const paymentStatus = String(req.query.paymentStatus || 'all').trim();
        const registrationStatus = String(req.query.registrationStatus || 'all').trim();

        const regFilter = {};
        if (foodPreference && foodPreference !== 'all') {
            const upFood = foodPreference.toUpperCase();
            if (VALID_FOOD_PREFERENCES.includes(upFood)) regFilter.foodPreference = upFood;
        }
        if (paymentStatus && paymentStatus !== 'all') {
            const normPay = normalizePaymentStatus(paymentStatus);
            if (normPay) regFilter.paymentStatus = normPay;
        }
        if (registrationStatus && registrationStatus !== 'all') {
            const normReg = normalizeRegStatus(registrationStatus);
            if (normReg) regFilter.registrationStatus = normReg;
        }
        if (eventId && eventId !== 'all') regFilter['selectedEvents.eventId'] = eventId;

        const [registrations, entries] = await Promise.all([
            MaruthamRegistration.find(regFilter).sort({ createdAt: -1 }).lean(),
            MaruthamEventEntry.find(eventId && eventId !== 'all' ? { eventId } : {})
                .sort({ eventName: 1, createdAt: -1 })
                .lean(),
        ]);

        const regMap = new Map(registrations.map((r) => [r.registrationId, r]));
        const filteredEntries = entries.filter((e) => regMap.has(e.registrationId));

        if (format === 'xls' || format === 'xlsx' || format === 'excel') {
            const regHeaders = [
                'Event ID',
                'Registration ID',
                'Student / Contact Name',
                'College',
                'Department',
                'Year of Study',
                'City',
                'State',
                'College ID',
                'Mobile',
                'Email',
                'Food Preference',
                'Selected Events',
                'Participants',
                'Amount (INR)',
                'Payment Status',
                'Confirmation Status',
                'Transaction Ref',
                'Confirmed At',
                'Registered At',
                'Duplicate Attempts',
            ];
            const regRows = registrations.map((r) => [
                r.eventId || 'Pending Payment',
                r.registrationId,
                r.contactName,
                r.collegeName,
                r.department,
                r.yearOfStudy || '',
                r.city || '',
                r.state || '',
                r.collegeIdNumber || '',
                r.mobile,
                r.email,
                r.foodPreference || '',
                (r.selectedEvents || []).map((e) => e.eventName).join(', '),
                r.totalParticipants,
                r.amount,
                normalizePaymentStatus(r.paymentStatus) || 'PENDING',
                r.registrationStatus || 'PENDING_PAYMENT',
                r.transactionId || r.paymentOrderId || '',
                r.confirmedAt ? new Date(r.confirmedAt).toISOString() : '',
                r.createdAt ? new Date(r.createdAt).toISOString() : '',
                r.duplicateAttemptCount || 0,
            ]);

            const sheets = [buildWorksheetXml('All Registrations', regHeaders, regRows)];

            const entryHeaders = [
                'Event ID',
                'Registration ID',
                'Event',
                'Category',
                'College',
                'Team Name',
                'Member Name',
                'Role',
                'Gender',
                'Mobile',
                'College ID',
                'Extra Details',
                'Payment Status',
                'Confirmation Status',
            ];

            const targetEvents =
                eventId && eventId !== 'all'
                    ? EVENTS_DATA.filter((e) => e.id === eventId)
                    : EVENTS_DATA;

            for (const ev of targetEvents) {
                const evRows = [];
                for (const entry of filteredEntries.filter((e) => e.eventId === ev.id)) {
                    const reg = regMap.get(entry.registrationId);
                    const extraStr = Object.entries(entry.extraFields || {})
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(' | ');
                    for (const m of entry.members || []) {
                        evRows.push([
                            reg?.eventId || 'Pending Payment',
                            entry.registrationId,
                            entry.eventName,
                            entry.category,
                            entry.collegeName,
                            entry.teamName || '',
                            m.fullName,
                            m.role || '',
                            m.gender || '',
                            m.mobile || '',
                            m.collegeIdNumber || '',
                            extraStr,
                            normalizePaymentStatus(reg?.paymentStatus) || 'PENDING',
                            reg?.registrationStatus || 'PENDING_PAYMENT',
                        ]);
                    }
                }
                if (evRows.length > 0 || (eventId && eventId !== 'all')) {
                    sheets.push(buildWorksheetXml(ev.name, entryHeaders, evRows));
                }
            }

            const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="hdr"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#0B1C2D" ss:Pattern="Solid"/></Style>
 </Styles>
 ${sheets.join('\n')}
</Workbook>`;

            const filename =
                eventId && eventId !== 'all'
                    ? `marutham-${eventId}.xls`
                    : 'marutham-all-registrations.xls';
            res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            return res.status(200).send(workbook);
        }

        // Default CSV (UTF-8 BOM so Microsoft Excel opens cleanly)
        let headers;
        let rows;
        if (eventId && eventId !== 'all') {
            headers = [
                'Event ID',
                'Registration ID',
                'Event',
                'College',
                'Team Name',
                'Member Name',
                'Role',
                'Gender',
                'Mobile',
                'College ID',
                'Extra Details',
                'Payment Status',
                'Confirmation Status',
                'Transaction Ref',
            ];
            rows = [];
            for (const entry of filteredEntries) {
                const reg = regMap.get(entry.registrationId);
                const extraStr = Object.entries(entry.extraFields || {})
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(' | ');
                for (const m of entry.members || []) {
                    rows.push([
                        reg?.eventId || 'Pending Payment',
                        entry.registrationId,
                        entry.eventName,
                        entry.collegeName,
                        entry.teamName || '',
                        m.fullName,
                        m.role || '',
                        m.gender || '',
                        m.mobile || '',
                        m.collegeIdNumber || '',
                        extraStr,
                        normalizePaymentStatus(reg?.paymentStatus) || 'PENDING',
                        reg?.registrationStatus || 'PENDING_PAYMENT',
                        reg?.transactionId || reg?.paymentOrderId || '',
                    ]);
                }
            }
        } else {
            headers = [
                'Event ID',
                'Registration ID',
                'Student / Contact Name',
                'College',
                'Department',
                'Year of Study',
                'City',
                'State',
                'College ID',
                'Mobile',
                'Email',
                'Food Preference',
                'Selected Events',
                'Participants',
                'Amount (INR)',
                'Payment Status',
                'Confirmation Status',
                'Transaction Ref',
                'Confirmed At',
                'Registered At',
                'Duplicate Attempts',
            ];
            rows = registrations.map((r) => [
                r.eventId || 'Pending Payment',
                r.registrationId,
                r.contactName,
                r.collegeName,
                r.department,
                r.yearOfStudy || '',
                r.city || '',
                r.state || '',
                r.collegeIdNumber || '',
                r.mobile,
                r.email,
                r.foodPreference || '',
                (r.selectedEvents || []).map((e) => e.eventName).join(' | '),
                r.totalParticipants,
                r.amount,
                normalizePaymentStatus(r.paymentStatus) || 'PENDING',
                r.registrationStatus || 'PENDING_PAYMENT',
                r.transactionId || r.paymentOrderId || '',
                r.confirmedAt ? new Date(r.confirmedAt).toISOString() : '',
                r.createdAt ? new Date(r.createdAt).toISOString() : '',
                r.duplicateAttemptCount || 0,
            ]);
        }

        const csv =
            '\uFEFF' +
            [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join(
                '\r\n'
            );
        const filename =
            eventId && eventId !== 'all'
                ? `marutham-${eventId}.csv`
                : 'marutham-all-registrations.csv';
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        return res.status(200).send(csv);
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// ADMIN: Update Mystery Celebrity Reveal settings
const updateAdminCelebrity = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const updated = await updateCelebritySettings(req.body || {});
        await logMaruthamAudit({
            action: 'CELEBRITY_UPDATED',
            actor: req.user?.email || 'admin',
            message: updated.isRevealed ? 'Celebrity reveal set LIVE.' : 'Celebrity mystery settings updated.',
        });
        return res.status(200).json({
            success: true,
            data: updated,
            message: updated.isRevealed
                ? 'Celebrity reveal is now LIVE.'
                : 'Celebrity mystery reveal settings updated (identity remains hidden).',
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const getAdminCelebrity = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const celebrity = await getCelebritySettings();
        return res.status(200).json({ success: true, data: celebrity });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// Shared helper: executes IOBPAY server-to-server status verification & updates records safely
const runIobPayVerificationForPayment = async ({
    payment,
    actor = 'status_check',
    source = 'api_verify',
}) => {
    const reg = await MaruthamRegistration.findOne({ registrationId: payment.registrationId }).lean();
    if (!reg) {
        return { notFound: true, status: 'PENDING', verified: false, message: 'Registration not found.' };
    }

    // Idempotent shortcut if already confirmed & paid
    if (payment.status === 'SUCCESS' && reg.registrationStatus === 'CONFIRMED' && reg.eventId) {
        return {
            verified: true,
            idempotent: true,
            status: 'SUCCESS',
            eventId: reg.eventId,
            registration: reg,
            message: 'Payment already verified and registration confirmed.',
        };
    }

    const result = await verifyIobPayTransactionStatus({
        orderId: payment.orderId,
        registrationId: payment.registrationId,
        expectedAmount: payment.amount,
        bankTransactionRef: payment.bankTransactionRef || payment.transactionId || '',
        actor,
    });

    const historyEntry = {
        checkedAt: new Date(),
        source,
        status: result.status || 'PENDING',
        code: result.code || '',
        reason: String(result.reason || '').slice(0, 260),
        bankRef: result.bankTransactionRef || '',
    };

    if (result.verified && result.status === 'SUCCESS') {
        const cleanTxnId = result.transactionId || result.bankTransactionRef || '';
        // Prevent duplicate bank ref reuse across separate orders
        const collision = cleanTxnId
            ? await MaruthamPayment.findOne({
                  transactionId: cleanTxnId,
                  orderId: { $ne: payment.orderId },
              }).lean()
            : null;
        if (collision) {
            await recordIobPayAudit({
                registrationId: payment.registrationId,
                orderId: payment.orderId,
                action: 'IOBPAY_DUPLICATE_BANK_REF_BLOCKED',
                actor,
                message: 'Bank transaction reference is already assigned to another payment order.',
                meta: { bankRef: cleanTxnId },
            });
            return {
                verified: false,
                status: 'PENDING',
                code: 'IOBPAY_DUPLICATE_BANK_REF',
                conflict: true,
                message: 'Bank transaction reference is already associated with another order.',
            };
        }

        await MaruthamPayment.findOneAndUpdate(
            { orderId: payment.orderId },
            {
                $set: {
                    status: 'SUCCESS',
                    transactionId: cleanTxnId,
                    bankTransactionRef: cleanTxnId,
                    gatewayReferenceId: result.gatewayReferenceId || cleanTxnId,
                    paymentMode: result.paymentMode || '',
                    webhookVerified: true,
                    verificationMethod: 'iobpay_server_status_enquiry',
                    verifiedAt: new Date(),
                    lastStatusCheckAt: new Date(),
                    failureReason: '',
                    webhookPayload: result.rawRedacted ? redactSensitiveData(result.rawRedacted) : null,
                    notes: 'Verified via IOBPAY server-to-server status enquiry.',
                },
                $inc: { statusCheckCount: 1 },
                $push: { statusCheckHistory: { $each: [historyEntry], $slice: -20 } },
            }
        );

        const ensured = await ensureConfirmedWithEventId({
            registrationId: payment.registrationId,
            orderId: payment.orderId,
            transactionId: cleanTxnId,
            gatewayReferenceId: result.gatewayReferenceId || cleanTxnId,
            actor,
            verificationLabel: 'IOBPAY server-to-server status enquiry',
        });

        return {
            verified: true,
            idempotent: !ensured.newlyAssigned,
            status: 'SUCCESS',
            eventId: ensured.eventId,
            bankTransactionRef: cleanTxnId,
            paymentMode: result.paymentMode || '',
            registration: ensured.registration,
            message: 'Payment verified with IOBPAY and registration confirmed.',
        };
    }

    // Verified negative status — never downgrade already-SUCCESS payments
    if (
        result.verified &&
        ['FAILED', 'CANCELLED', 'REFUNDED'].includes(result.status) &&
        payment.status !== 'SUCCESS'
    ) {
        const nextRegStatus = result.status === 'FAILED' ? 'FAILED' : 'CANCELLED';
        await MaruthamPayment.findOneAndUpdate(
            { orderId: payment.orderId, status: { $ne: 'SUCCESS' } },
            {
                $set: {
                    status: result.status,
                    bankTransactionRef: result.bankTransactionRef || payment.bankTransactionRef || '',
                    paymentMode: result.paymentMode || payment.paymentMode || '',
                    failureReason: String(result.reason || '').slice(0, 260),
                    lastStatusCheckAt: new Date(),
                    webhookPayload: result.rawRedacted ? redactSensitiveData(result.rawRedacted) : null,
                },
                $inc: { statusCheckCount: 1 },
                $push: { statusCheckHistory: { $each: [historyEntry], $slice: -20 } },
            }
        );
        await MaruthamRegistration.updateOne(
            { registrationId: payment.registrationId, registrationStatus: { $ne: 'CONFIRMED' } },
            {
                $set: {
                    registrationStatus: nextRegStatus,
                    paymentStatus: result.status,
                    transactionId: result.bankTransactionRef || reg.transactionId || '',
                },
            }
        );
        await recordIobPayAudit({
            registrationId: payment.registrationId,
            orderId: payment.orderId,
            action: `IOBPAY_STATUS_${result.status}`,
            previousStatus: payment.status,
            newStatus: result.status,
            actor,
            message: result.reason,
        });
        return {
            verified: true,
            status: result.status,
            registrationStatus: nextRegStatus,
            bankTransactionRef: result.bankTransactionRef || '',
            message: result.reason,
        };
    }

    // Ambiguous / timeout / spec pending -> strictly preserve PENDING status!
    await MaruthamPayment.updateOne(
        { orderId: payment.orderId },
        {
            $set: { lastStatusCheckAt: new Date() },
            $inc: { statusCheckCount: 1 },
            $push: { statusCheckHistory: { $each: [historyEntry], $slice: -20 } },
        }
    );

    return {
        verified: false,
        status: payment.status === 'SUCCESS' ? 'SUCCESS' : 'PENDING',
        registrationStatus: reg.registrationStatus || 'PENDING_PAYMENT',
        code: result.code || 'IOBPAY_STATUS_PENDING',
        message: result.reason || 'Payment status is still PENDING verification.',
    };
};

// PUBLIC: Initiate Indian Overseas Bank (IOBPAY) payment handoff (fail-closed until spec & creds ready)
const initiateIobPayEndpoint = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const registrationId = String(req.body?.registrationId || '').trim().toUpperCase();
        const idempotencyKey = String(
            req.headers['x-idempotency-key'] || req.body?.idempotencyKey || ''
        ).trim();

        if (!registrationId) {
            return res.status(400).json({ success: false, message: 'registrationId is required.' });
        }

        const reg = await MaruthamRegistration.findOne({ registrationId }).lean();
        if (!reg) {
            return res.status(404).json({ success: false, message: 'Registration not found.' });
        }

        if (reg.registrationStatus === 'CONFIRMED' || normalizePaymentStatus(reg.paymentStatus) === 'SUCCESS') {
            return res.status(409).json({
                success: false,
                message: `Registration ${registrationId} is already paid and confirmed (Event ID: ${reg.eventId || 'Issued'}).`,
            });
        }

        // Reuse active PENDING IOBPAY order to prevent duplicate payment orders
        let paymentDoc = await MaruthamPayment.findOne({
            registrationId,
            status: 'PENDING',
            gateway: /^iobpay/i,
        })
            .sort({ createdAt: -1 })
            .lean();

        const iobCfg = getIobPayConfig();
        const readiness = getIobPayReadiness(iobCfg);

        if (!paymentDoc) {
            const retryIdemKey =
                idempotencyKey && !(await MaruthamPayment.exists({ idempotencyKey }))
                    ? idempotencyKey
                    : undefined;
            const order = await createPaymentOrder({
                registrationId,
                amount: reg.amount,
                idempotencyKey: retryIdemKey,
            });
            const created = await MaruthamPayment.create({
                registrationRef: reg._id,
                registrationId,
                orderId: order.orderId,
                ...(retryIdemKey ? { idempotencyKey: retryIdemKey } : {}),
                amount: reg.amount,
                currency: iobCfg.currency,
                status: 'PENDING',
                gateway: readiness.ready ? 'iobpay' : readiness.mode,
                gatewayMode: readiness.mode,
                merchantId: iobCfg.merchantId,
                merchantName: iobCfg.merchantName,
                environment: iobCfg.env,
                returnUrl: iobCfg.returnUrl || '',
                notes: readiness.message,
            });
            paymentDoc = created.toObject ? created.toObject() : created;

            await MaruthamRegistration.updateOne(
                { registrationId },
                {
                    $set: {
                        registrationStatus: 'PENDING_PAYMENT',
                        paymentStatus: 'PENDING',
                        paymentOrderId: paymentDoc.orderId,
                        paymentGatewayMode: readiness.mode,
                    },
                }
            );
        }

        const handoff = await initiateIobPayTransaction({
            registration: reg,
            orderId: paymentDoc.orderId,
            idempotencyKey,
            actor: 'iobpay_initiate',
        });

        return res.status(200).json({
            success: true,
            data: {
                provider: 'iobpay',
                orderId: paymentDoc.orderId,
                registrationId,
                merchantId: iobCfg.merchantId,
                merchantName: iobCfg.merchantName,
                amount: reg.amount,
                currency: iobCfg.currency,
                handoff,
            },
        });
    } catch (error) {
        const statusCode = error?.status || 500;
        return res.status(statusCode).json({
            success: false,
            code: error?.code || 'IOBPAY_INIT_FAILED',
            message: error?.message || 'Unable to initiate IOBPAY transaction.',
            ...(error?.readiness
                ? {
                      gatewaySummary: {
                          provider: 'iobpay',
                          mode: error.readiness.mode,
                          ready: error.readiness.ready,
                          code: error.readiness.code,
                          missingEnvVars: error.readiness.missingEnvVars,
                      },
                  }
                : {}),
        });
    }
};

// PUBLIC: Explicit IOBPAY server-to-server status verification endpoint
const verifyIobPayEndpoint = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const orderId = String(req.body?.orderId || '').trim();
        const registrationId = String(req.body?.registrationId || '').trim().toUpperCase();

        if (!orderId && !registrationId) {
            return res.status(400).json({
                success: false,
                message: 'orderId or registrationId is required.',
            });
        }

        const payment = orderId
            ? await MaruthamPayment.findOne({ orderId }).lean()
            : await MaruthamPayment.findOne({ registrationId }).sort({ createdAt: -1 }).lean();

        if (!payment) {
            return res.status(404).json({ success: false, message: 'Payment record not found.' });
        }

        const outcome = await runIobPayVerificationForPayment({
            payment,
            actor: 'iobpay_verify_endpoint',
            source: 'public_verify',
        });

        if (outcome.conflict) {
            return res.status(409).json({
                success: false,
                code: outcome.code,
                message: outcome.message,
            });
        }

        return res.status(200).json({
            success: outcome.verified,
            idempotent: Boolean(outcome.idempotent),
            message: outcome.message,
            data: {
                orderId: payment.orderId,
                registrationId: payment.registrationId,
                eventId: outcome.eventId || null,
                paymentStatus: outcome.status || 'PENDING',
                registrationStatus:
                    outcome.status === 'SUCCESS'
                        ? 'CONFIRMED'
                        : outcome.registrationStatus || 'PENDING_PAYMENT',
                bankTransactionRef: outcome.bankTransactionRef || '',
                paymentMode: outcome.paymentMode || '',
                code: outcome.code || '',
                verified: Boolean(outcome.verified),
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// PUBLIC: IOBPAY server-to-server callback endpoint (rejects unverified payloads!)
const handleIobPayCallback = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const sigCheck = verifyIobPayCallbackSignature({
            rawBody: req.rawBody || '',
            headers: req.headers || {},
            parsedBody: req.body || {},
        });

        if (!sigCheck.valid) {
            await recordIobPayAudit({
                action: 'IOBPAY_CALLBACK_REJECTED',
                actor: 'iobpay_callback',
                message: sigCheck.reason,
                meta: {
                    code: sigCheck.code,
                    receivedKeys: Object.keys(req.body || {}),
                },
            });
            const status = sigCheck.code === 'IOBPAY_SPEC_REQUIRED' ||
                sigCheck.code === 'IOBPAY_SPEC_AND_CREDENTIALS_PENDING' ||
                sigCheck.code === 'IOBPAY_CREDENTIALS_MISSING'
                ? 503
                : 401;
            return res.status(status).json({
                success: false,
                code: sigCheck.code,
                message: sigCheck.reason,
            });
        }

        const orderId = String(sigCheck.orderId || '').trim();
        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: 'Verified callback did not contain a valid orderId.',
            });
        }

        const payment = await MaruthamPayment.findOne({ orderId }).lean();
        if (!payment) {
            return res.status(404).json({ success: false, message: 'Payment order not found.' });
        }

        await MaruthamPayment.updateOne(
            { orderId },
            {
                $set: {
                    callbackReceivedAt: new Date(),
                    webhookPayload: redactSensitiveData(req.body || {}),
                },
            }
        );

        // Always confirm independently via server-to-server status enquiry
        const outcome = await runIobPayVerificationForPayment({
            payment,
            actor: 'iobpay_callback',
            source: 'bank_callback',
        });

        return res.status(outcome.conflict ? 409 : 200).json({
            success: outcome.verified || outcome.status === 'PENDING',
            eventId: outcome.eventId || null,
            status: outcome.status,
            message: outcome.message,
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// PUBLIC: Browser return endpoint (NEVER trusts query params; redirects cleanly to receipt page)
const handleIobPayReturn = async (req, res) => {
    const iobCfg = getIobPayConfig();
    const base = iobCfg.clientReceiptBaseUrl || 'https://svasc.ac.in';
    try {
        // Only read an order reference hint to locate our stored record; NEVER trust any status/paid/amount param!
        const candidateOrder = String(req.query?.orderId || req.query?.ref || '').trim();
        let targetRegistrationId = '';

        if (candidateOrder) {
            const payment = await MaruthamPayment.findOne({ orderId: candidateOrder }).lean();
            if (payment) {
                targetRegistrationId = payment.registrationId;
                // Trigger non-destructive server-side status check (keeps PENDING if unverified)
                await runIobPayVerificationForPayment({
                    payment,
                    actor: 'iobpay_return',
                    source: 'browser_return',
                }).catch(() => {});
            } else if (REG_ID_RE.test(candidateOrder.toUpperCase())) {
                targetRegistrationId = candidateOrder.toUpperCase();
            }
        }

        if (targetRegistrationId && REG_ID_RE.test(targetRegistrationId)) {
            return res.redirect(
                302,
                `${base}/marutham/receipt/${encodeURIComponent(targetRegistrationId)}`
            );
        }
        return res.redirect(302, `${base}/marutham/register`);
    } catch {
        return res.redirect(302, `${base}/marutham/register`);
    }
};

// ADMIN: Non-secret IOBPAY gateway configuration & readiness status
const getAdminPaymentConfig = async (req, res) => {
    res.set('Cache-Control', 'no-store');
    return res.status(200).json({
        success: true,
        data: {
            activeProvider: getActiveProvider(),
            activeMode: getGatewayConfig().mode,
            iobpay: getPublicIobPaySummary(),
        },
    });
};

// ADMIN: Trigger auditable server-side status recheck (NO blind manual "Mark as Paid"!)
const recheckAdminPaymentStatus = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const orderId = String(req.params.orderId || '').trim();
        if (!orderId) {
            return res.status(400).json({ success: false, message: 'orderId is required.' });
        }

        const payment = await MaruthamPayment.findOne({ orderId }).lean();
        if (!payment) {
            return res.status(404).json({ success: false, message: 'Payment order not found.' });
        }

        const adminActor = req.admin?.email || req.admin?.sub || req.user?.email || 'admin';
        await recordIobPayAudit({
            registrationId: payment.registrationId,
            orderId: payment.orderId,
            action: 'ADMIN_PAYMENT_RECHECK_REQUESTED',
            previousStatus: payment.status,
            newStatus: payment.status,
            actor: adminActor,
            message: `Admin requested server-side status recheck for order ${payment.orderId}.`,
        });

        const outcome = await runIobPayVerificationForPayment({
            payment,
            actor: adminActor,
            source: 'admin_recheck',
        });

        return res.status(outcome.conflict ? 409 : 200).json({
            success: true,
            message: outcome.message,
            data: {
                orderId: payment.orderId,
                registrationId: payment.registrationId,
                verified: Boolean(outcome.verified),
                paymentStatus: outcome.status || payment.status,
                registrationStatus: outcome.registrationStatus || '',
                eventId: outcome.eventId || null,
                code: outcome.code || '',
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
    getEvents,
    getCelebrity,
    createRegistration,
    createPaymentOrderEndpoint,
    verifyPaymentEndpoint,
    recordPaymentFailureEndpoint,
    getPaymentStatusEndpoint,
    handlePaymentWebhook,
    initiateIobPayEndpoint,
    verifyIobPayEndpoint,
    handleIobPayCallback,
    handleIobPayReturn,
    getReceipt,
    lookupRegistration,
    getAdminStats,
    getAdminPaymentConfig,
    recheckAdminPaymentStatus,
    listAdminRegistrations,
    getAdminRegistrationDetail,
    exportAdminRegistrations,
    getAdminCelebrity,
    updateAdminCelebrity,
};
