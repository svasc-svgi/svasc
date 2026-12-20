const MaruthamRegistration = require('../../models/marutham/registration.model');
const MaruthamParticipant = require('../../models/marutham/participant.model');
const MaruthamEventEntry = require('../../models/marutham/event-entry.model');
const MaruthamPayment = require('../../models/marutham/payment.model');
const EVENTS_DATA = require('../../data/maruthamEvents.json');
const {
    getNextRegistrationId,
    getCelebritySettings,
    updateCelebritySettings,
} = require('../../services/marutham/settings.service');
const {
    createPaymentOrder,
    verifyWebhookSignature,
    getGatewayConfig,
} = require('../../services/marutham/payment.service');
const {
    sendRegistrationConfirmationEmail,
    sendRegistrationConfirmationSms,
} = require('../../services/marutham/notification.service');

const FEE_PER_PARTICIPANT = 250;
const MAX_EVENTS_PER_PARTICIPANT = 3;
const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EVENTS_BY_ID = new Map(EVENTS_DATA.map((e) => [e.id, e]));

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
                paymentGatewayMode: getGatewayConfig().mode,
                celebrity: safeCelebrity,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// PUBLIC: Celebrity reveal settings (never leaks hidden identity before reveal!)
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

// PUBLIC: Create registration (strict server-side validation, NEVER marks paid!)
const createRegistration = async (req, res) => {
    try {
        const {
            contactName,
            mobile,
            email,
            collegeName,
            department,
            facultyInCharge,
            participants,
            eventEntries,
            acceptedRules,
        } = req.body || {};

        const errors = {};
        const cleanContact = String(contactName || '').trim();
        const cleanMobile = String(mobile || '').replace(/\D/g, '');
        const cleanEmail = String(email || '').trim().toLowerCase();
        const cleanCollege = String(collegeName || '').trim();
        const cleanDept = String(department || '').trim();
        const cleanFaculty = String(facultyInCharge || '').trim();

        if (!cleanContact) errors.contactName = 'Contact person name is required.';
        if (!INDIAN_MOBILE_RE.test(cleanMobile)) {
            errors.mobile = 'Enter a valid 10-digit Indian mobile number.';
        }
        if (!EMAIL_RE.test(cleanEmail)) errors.email = 'Enter a valid email address.';
        if (!cleanCollege) errors.collegeName = 'College name is required.';
        if (!cleanDept) errors.department = 'Department is required.';
        if (acceptedRules !== true) {
            errors.acceptedRules = 'You must read and agree to the General Rules.';
        }

        if (!Array.isArray(eventEntries) || eventEntries.length === 0) {
            errors.eventEntries = 'Select at least one competition.';
        }
        if (!Array.isArray(participants) || participants.length === 0) {
            errors.participants = 'Add at least one participant.';
        }

        if (Object.keys(errors).length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Please fix the highlighted fields.',
                errors,
            });
        }

        // Normalize & validate unique participants
        const normalizedParticipants = [];
        const seenCollegeIds = new Set();
        const participantByKey = new Map();

        for (let i = 0; i < participants.length; i++) {
            const p = participants[i] || {};
            const pName = String(p.fullName || '').trim();
            const pGender = String(p.gender || '').trim();
            const pMobile = String(p.mobile || '').replace(/\D/g, '');
            const pCollegeId = String(p.collegeIdNumber || '').trim();
            const pKey = String(p.key || pCollegeId || `${pName}-${pMobile}`).trim();

            if (!pName) return res.status(400).json({ success: false, message: `Participant ${i + 1}: full name is required.` });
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
        const validatedEntries = [];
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
                        message: `You can register for a maximum of three events. (${foundP.fullName} exceeded 3 events.)`,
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

            // Validate required roles for Designer/Model events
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

            // Validate required extra fields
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

        // Duplicate detection (same mobile + college submitting overlapping events)
        const existingSameContact = await MaruthamRegistration.findOne({
            mobile: cleanMobile,
            collegeName: new RegExp(`^${cleanCollege.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
            'selectedEvents.eventId': { $in: validatedEntries.map((e) => e.eventId) },
        }).lean();

        let duplicateFlag = false;
        let duplicateNote = '';
        if (existingSameContact) {
            duplicateFlag = true;
            duplicateNote = `Matches existing registration ${existingSameContact.registrationId} (mobile ${cleanMobile}, college ${cleanCollege}).`;
            return res.status(409).json({
                success: false,
                duplicate: true,
                existingRegistrationId: existingSameContact.registrationId,
                message: `A registration with this mobile number and overlapping event already exists (${existingSameContact.registrationId}). Contact the coordinators if you need changes.`,
            });
        }

        // Strictly recompute fee on server (never trust client-sent total!)
        const totalParticipants = normalizedParticipants.length;
        const amount = totalParticipants * FEE_PER_PARTICIPANT;

        const registrationId = await getNextRegistrationId();
        const order = await createPaymentOrder({ registrationId, amount });

        const registration = await MaruthamRegistration.create({
            registrationId,
            contactName: cleanContact,
            mobile: cleanMobile,
            email: cleanEmail,
            collegeName: cleanCollege,
            department: cleanDept,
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
            paymentStatus: 'pending',
            paymentOrderId: order.orderId,
            paymentGatewayMode: order.gatewayMode,
            duplicateFlag,
            duplicateNote,
        });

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

        await MaruthamPayment.create({
            registrationRef: registration._id,
            registrationId,
            orderId: order.orderId,
            amount,
            currency: order.currency,
            status: 'pending',
            gateway: order.gateway,
            gatewayMode: order.gatewayMode,
            notes: order.notes,
        });

        // Hook placeholders (do not claim SMS/email was delivered)
        sendRegistrationConfirmationEmail({ registration, receiptUrl: `/marutham/receipt/${registrationId}` }).catch(() => {});
        sendRegistrationConfirmationSms({ registration }).catch(() => {});

        return res.status(201).json({
            success: true,
            message:
                'Registration saved as PENDING PAYMENT. Online payment gateway activation is awaiting bank merchant credentials.',
            data: {
                registrationId,
                paymentStatus: 'pending',
                totalParticipants,
                feePerParticipant: FEE_PER_PARTICIPANT,
                amount,
                paymentOrder: order,
                receiptUrl: `/marutham/receipt/${registrationId}`,
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// PUBLIC: Server-side webhook verification endpoint (ready for bank gateway credentials)
const handlePaymentWebhook = async (req, res) => {
    try {
        const sig = req.headers['x-gateway-signature'] || req.headers['x-razorpay-signature'] || '';
        const check = verifyWebhookSignature(req.body, sig);
        if (!check.valid) {
            return res.status(401).json({ success: false, message: check.reason });
        }

        const { orderId, transactionId, gatewayReferenceId, status } = req.body || {};
        if (!orderId || !['paid', 'failed', 'cancelled'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid webhook payload.' });
        }

        const payment = await MaruthamPayment.findOneAndUpdate(
            { orderId },
            {
                $set: {
                    status,
                    transactionId: transactionId || '',
                    gatewayReferenceId: gatewayReferenceId || '',
                    webhookVerified: true,
                    webhookPayload: req.body,
                },
            },
            { new: true }
        );
        if (!payment) {
            return res.status(404).json({ success: false, message: 'Payment order not found.' });
        }

        const registration = await MaruthamRegistration.findOneAndUpdate(
            { registrationId: payment.registrationId },
            {
                $set: {
                    paymentStatus: status,
                    transactionId: transactionId || '',
                    gatewayReferenceId: gatewayReferenceId || '',
                },
            },
            { new: true }
        );

        if (status === 'paid' && registration) {
            sendRegistrationConfirmationEmail({
                registration,
                receiptUrl: `/marutham/receipt/${registration.registrationId}`,
            }).catch(() => {});
            sendRegistrationConfirmationSms({ registration }).catch(() => {});
        }

        return res.status(200).json({ success: true, message: 'Webhook processed.' });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// PUBLIC: Receipt lookup by Registration ID (e.g. MV27-0001)
const getReceipt = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const id = String(req.params.id || '').trim().toUpperCase();
        if (!/^MV27-\d{4,}$/.test(id)) {
            return res.status(400).json({ success: false, message: 'Invalid registration ID format.' });
        }

        const registration = await MaruthamRegistration.findOne({ registrationId: id }).lean();
        if (!registration) {
            return res.status(404).json({ success: false, message: 'Registration not found.' });
        }

        const [participants, eventEntries, payments] = await Promise.all([
            MaruthamParticipant.find({ registrationId: id }).lean(),
            MaruthamEventEntry.find({ registrationId: id }).lean(),
            MaruthamPayment.find({ registrationId: id }).sort({ createdAt: -1 }).lean(),
        ]);

        return res.status(200).json({
            success: true,
            data: { registration, participants, eventEntries, payments },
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
            paidRegistrations,
            pendingPayments,
            failedPayments,
            cancelledPayments,
            duplicateAttempts,
            totalParticipants,
            eventAgg,
        ] = await Promise.all([
            MaruthamRegistration.countDocuments(),
            MaruthamRegistration.countDocuments({ paymentStatus: 'paid' }),
            MaruthamRegistration.countDocuments({ paymentStatus: 'pending' }),
            MaruthamRegistration.countDocuments({ paymentStatus: 'failed' }),
            MaruthamRegistration.countDocuments({ paymentStatus: 'cancelled' }),
            MaruthamRegistration.countDocuments({ duplicateFlag: true }),
            MaruthamParticipant.countDocuments(),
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
        ]);

        const countMap = new Map(eventAgg.map((e) => [e._id, e]));
        const eventCounts = EVENTS_DATA.map((ev) => ({
            eventId: ev.id,
            eventName: ev.name,
            category: ev.category,
            entries: countMap.get(ev.id)?.entries || 0,
            members: countMap.get(ev.id)?.members || 0,
        }));

        return res.status(200).json({
            success: true,
            data: {
                totalRegistrations,
                successfulRegistrations: paidRegistrations,
                paidRegistrations,
                pendingPayments,
                failedPayments,
                cancelledPayments,
                duplicateAttempts,
                totalParticipants,
                eventCounts,
                paymentGatewayMode: getGatewayConfig().mode,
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
            paymentStatus = '',
            dateFrom = '',
            dateTo = '',
            page = 1,
            limit = 20,
        } = req.query;

        const filter = {};
        if (paymentStatus && paymentStatus !== 'all') filter.paymentStatus = paymentStatus;
        if (eventId && eventId !== 'all') filter['selectedEvents.eventId'] = eventId;
        if (college && college.trim()) {
            filter.collegeName = new RegExp(college.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        }
        if (search && search.trim()) {
            const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            filter.$or = [
                { registrationId: rx },
                { contactName: rx },
                { collegeName: rx },
                { mobile: rx },
                { email: rx },
                { department: rx },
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

// ADMIN: Full single registration details
const getAdminRegistrationDetail = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const id = String(req.params.id || '').trim().toUpperCase();
        const registration = await MaruthamRegistration.findOne({ registrationId: id }).lean();
        if (!registration) {
            return res.status(404).json({ success: false, message: 'Registration not found.' });
        }
        const [participants, eventEntries, payments] = await Promise.all([
            MaruthamParticipant.find({ registrationId: id }).lean(),
            MaruthamEventEntry.find({ registrationId: id }).lean(),
            MaruthamPayment.find({ registrationId: id }).sort({ createdAt: -1 }).lean(),
        ]);
        return res.status(200).json({
            success: true,
            data: { registration, participants, eventEntries, payments },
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
        const paymentStatus = String(req.query.paymentStatus || 'all').trim();

        const regFilter = {};
        if (paymentStatus && paymentStatus !== 'all') regFilter.paymentStatus = paymentStatus;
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
                'Registration ID',
                'Contact Name',
                'College',
                'Department',
                'Mobile',
                'Email',
                'Events',
                'Participants',
                'Amount (INR)',
                'Payment Status',
                'Transaction Ref',
                'Registered At',
            ];
            const regRows = registrations.map((r) => [
                r.registrationId,
                r.contactName,
                r.collegeName,
                r.department,
                r.mobile,
                r.email,
                (r.selectedEvents || []).map((e) => e.eventName).join(', '),
                r.totalParticipants,
                r.amount,
                r.paymentStatus,
                r.transactionId || r.paymentOrderId || '',
                r.createdAt ? new Date(r.createdAt).toISOString() : '',
            ]);

            const sheets = [buildWorksheetXml('All Registrations', regHeaders, regRows)];

            const entryHeaders = [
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
                            reg?.paymentStatus || 'pending',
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
  <Style ss:ID="hdr"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#14110F" ss:Pattern="Solid"/></Style>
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
                        reg?.paymentStatus || 'pending',
                        reg?.transactionId || reg?.paymentOrderId || '',
                    ]);
                }
            }
        } else {
            headers = [
                'Registration ID',
                'Contact Name',
                'College',
                'Department',
                'Mobile',
                'Email',
                'Selected Events',
                'Participants',
                'Amount (INR)',
                'Payment Status',
                'Transaction Ref',
                'Registered At',
            ];
            rows = registrations.map((r) => [
                r.registrationId,
                r.contactName,
                r.collegeName,
                r.department,
                r.mobile,
                r.email,
                (r.selectedEvents || []).map((e) => e.eventName).join(' | '),
                r.totalParticipants,
                r.amount,
                r.paymentStatus,
                r.transactionId || r.paymentOrderId || '',
                r.createdAt ? new Date(r.createdAt).toISOString() : '',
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

module.exports = {
    getEvents,
    getCelebrity,
    createRegistration,
    handlePaymentWebhook,
    getReceipt,
    getAdminStats,
    listAdminRegistrations,
    getAdminRegistrationDetail,
    exportAdminRegistrations,
    getAdminCelebrity,
    updateAdminCelebrity,
};
