const env = require('../config/env');
const EVENTS = require('../data/maruthamEvents.json');
const { withTransaction, getSnapshot } = require('../models/registrationStore');
const { nextRegistrationId } = require('../services/eventId.service');
const { appendTransactionLog } = require('../services/transactionLog.service');

const EVENTS_BY_ID = new Map(EVENTS.map((e) => [e.id, e]));
const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_FOOD = ['VEG', 'NON-VEG'];
const MAX_EVENT_MSG =
  'You can register for a maximum of 3 events only. Please remove one selected event to choose another.';

const getPublicConfig = (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      festName: 'Marutham – Vibrance 27',
      organizer: 'Shree Venkateshwara Arts and Science (Co-Education) College, Othakuthirai, Gobi – 638455',
      eventDate: '29 January 2027',
      reportingTime: '9:00 AM',
      feePerParticipant: env.feePerParticipant,
      bankServiceCharge: env.bankServiceCharge,
      currency: env.currency,
      maxEventsPerStudent: env.maxEventsPerStudent,
      foodOptions: VALID_FOOD,
      paymentMode: env.payment.mode,
      events: EVENTS,
    },
  });
};

const createOrUpdateRegistration = async (req, res, next) => {
  try {
    const body = req.body || {};
    const idempotencyKey = String(req.headers['x-idempotency-key'] || body.idempotencyKey || '').trim();

    const fullName = String(body.fullName || '').trim();
    const collegeName = String(body.collegeName || '').trim();
    const department = String(body.department || '').trim();
    const yearOfStudy = String(body.yearOfStudy || '').trim();
    const collegeIdNumber = String(body.collegeIdNumber || '').trim();
    const mobile = String(body.mobile || '').replace(/\D/g, '');
    const email = String(body.email || '').trim().toLowerCase();
    const foodPreference = String(body.foodPreference || '').trim().toUpperCase();
    const teamDetails = body.teamDetails && typeof body.teamDetails === 'object' ? body.teamDetails : {};
    const rawEventIds = Array.isArray(body.selectedEventIds) ? body.selectedEventIds : [];
    const acceptedRules = body.acceptedRules === true;

    const errors = {};
    if (!fullName) errors.fullName = 'Student full name is required.';
    if (!collegeName) errors.collegeName = 'College name is required.';
    if (!department) errors.department = 'Department is required.';
    if (!yearOfStudy) errors.yearOfStudy = 'Year of study is required.';
    if (!collegeIdNumber) errors.collegeIdNumber = 'College ID / Register number is required.';
    if (!INDIAN_MOBILE_RE.test(mobile)) {
      errors.mobile = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
    if (!VALID_FOOD.includes(foodPreference)) {
      errors.foodPreference = 'Please select your food preference (VEG or NON-VEG).';
    }
    if (!acceptedRules) {
      errors.acceptedRules = 'You must agree to the General Rules to proceed.';
    }

    // Strict event selection validation (unique IDs, valid catalog IDs, max 3 events)
    const cleanedIds = rawEventIds.map((id) => String(id || '').trim()).filter(Boolean);
    const uniqueIds = [...new Set(cleanedIds)];

    if (uniqueIds.length === 0) {
      errors.selectedEventIds = 'Select at least 1 event (maximum 3 events).';
    } else if (cleanedIds.length !== uniqueIds.length) {
      errors.selectedEventIds = 'Duplicate events are not allowed in a single registration.';
    } else if (uniqueIds.length > env.maxEventsPerStudent) {
      errors.selectedEventIds = MAX_EVENT_MSG;
    } else {
      const invalidIds = uniqueIds.filter((id) => !EVENTS_BY_ID.has(id));
      if (invalidIds.length > 0) {
        errors.selectedEventIds = `Unknown event ID(s): ${invalidIds.join(', ')}`;
      }
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: errors.selectedEventIds || 'Please fix the highlighted validation errors.',
        errors,
      });
    }

    const selectedEvents = uniqueIds.map((id) => {
      const ev = EVENTS_BY_ID.get(id);
      return {
        eventId: ev.id,
        eventName: ev.name,
        category: ev.category,
        teamSizeLabel: ev.teamSizeLabel,
        duration: ev.duration,
      };
    });

    // Authoritative server-side amount calculation (never trust frontend amount)
    const amount = env.feePerParticipant;
    const serviceCharge = env.bankServiceCharge;
    const totalPayable = amount + serviceCharge;

    const outcome = await withTransaction(async (state) => {
      // Idempotency replay returns the existing registration cleanly
      if (idempotencyKey) {
        const replay = state.registrations.find((r) => r.idempotencyKey === idempotencyKey);
        if (replay) {
          return { status: 200, replay: true, registration: replay };
        }
      }

      // Cross-request enforcement: prevent same student bypassing 3-event cap or duplicating events
      const studentRegs = state.registrations.filter(
        (r) =>
          r.registrationStatus !== 'CANCELLED' &&
          (r.email === email ||
            r.mobile === mobile ||
            (r.collegeIdNumber &&
              r.collegeIdNumber.toLowerCase() === collegeIdNumber.toLowerCase() &&
              r.collegeName.toLowerCase() === collegeName.toLowerCase()))
      );

      const alreadyRegisteredEventIds = new Set();
      for (const r of studentRegs) {
        for (const ev of r.selectedEvents || []) {
          alreadyRegisteredEventIds.add(ev.eventId);
        }
      }

      const overlapping = uniqueIds.filter((id) => alreadyRegisteredEventIds.has(id));
      if (overlapping.length > 0) {
        const existingRef = studentRegs[0]?.registrationId || '';
        appendTransactionLog(state, {
          registrationId: existingRef,
          action: 'DUPLICATE_EVENT_BLOCKED',
          actor: email,
          message: `Duplicate registration attempt blocked for event(s): ${overlapping.join(', ')}`,
          meta: { mobile, email, overlapping },
        });
        return {
          status: 409,
          error: `You already have a registration (${existingRef}) covering: ${overlapping
            .map((id) => EVENTS_BY_ID.get(id)?.name || id)
            .join(', ')}.`,
        };
      }

      const combinedUnique = new Set([...alreadyRegisteredEventIds, ...uniqueIds]);
      if (combinedUnique.size > env.maxEventsPerStudent) {
        appendTransactionLog(state, {
          registrationId: studentRegs[0]?.registrationId || '',
          action: 'MAX_EVENTS_EXCEEDED_BLOCKED',
          actor: email,
          message: `Blocked attempt to exceed ${env.maxEventsPerStudent} events (combined=${combinedUnique.size}).`,
          meta: { mobile, email, existing: [...alreadyRegisteredEventIds], attempted: uniqueIds },
        });
        return {
          status: 400,
          error: MAX_EVENT_MSG,
        };
      }

      const registrationId = nextRegistrationId(state);
      const now = new Date().toISOString();

      const registration = {
        registrationId,
        // NOTE: eventId is intentionally NOT assigned until verified payment SUCCESS
        eventId: null,
        idempotencyKey: idempotencyKey || '',
        fullName,
        collegeName,
        department,
        yearOfStudy,
        collegeIdNumber,
        mobile,
        email,
        foodPreference,
        selectedEvents,
        eventCount: selectedEvents.length,
        teamDetails,
        acceptedRules: true,
        amount,
        serviceCharge,
        totalPayable,
        currency: env.currency,
        registrationStatus: 'PENDING_PAYMENT',
        paymentStatus: 'NOT_INITIATED',
        orderId: '',
        transactionId: '',
        gatewayReferenceId: '',
        confirmedAt: null,
        createdAt: now,
        updatedAt: now,
      };

      state.registrations.unshift(registration);
      appendTransactionLog(state, {
        registrationId,
        action: 'REGISTRATION_CREATED',
        previousStatus: '',
        newStatus: 'NOT_INITIATED',
        actor: email,
        message: `Pending registration created (${selectedEvents.length} event(s), Food: ${foodPreference}, Amount: ${env.currency} ${totalPayable}).`,
      });

      return { status: 201, replay: false, registration };
    });

    if (outcome.error) {
      return res.status(outcome.status).json({ success: false, message: outcome.error });
    }

    return res.status(outcome.status).json({
      success: true,
      idempotentReplay: outcome.replay,
      message: outcome.replay
        ? 'Existing pending registration returned.'
        : 'Registration details saved. Click Pay Now to create the bank payment order.',
      data: outcome.registration,
    });
  } catch (err) {
    return next(err);
  }
};

const maskMobile = (m = '') => (m.length >= 4 ? `******${m.slice(-4)}` : '******');
const maskEmail = (e = '') => {
  const [l, d] = String(e).split('@');
  return d ? `${l?.[0] || '*'}***@${d}` : '***';
};

const getRegistrationByRef = (req, res) => {
  const ref = String(req.params.ref || '').trim().toUpperCase();
  const contact = String(req.query.contact || '').trim();
  const state = getSnapshot();
  const reg = state.registrations.find(
    (r) => r.registrationId === ref || (r.eventId && r.eventId === ref)
  );
  if (!reg) {
    return res.status(404).json({ success: false, message: 'Registration not found.' });
  }

  const emailMatch = contact && contact.toLowerCase() === reg.email;
  const mobileMatch = contact && contact.replace(/\D/g, '') === reg.mobile;
  const verified = Boolean(emailMatch || mobileMatch);

  if (contact && !verified) {
    return res.status(403).json({
      success: false,
      message: 'Mobile number or email does not match this registration.',
    });
  }

  const safeReg = verified
    ? reg
    : {
        ...reg,
        mobile: maskMobile(reg.mobile),
        email: maskEmail(reg.email),
        collegeIdNumber: '****',
      };

  const orders = state.orders
    .filter((o) => o.registrationId === reg.registrationId)
    .map(({ pendingBankRequirements, ...rest }) => rest);

  return res.status(200).json({
    success: true,
    data: { verified, registration: safeReg, orders },
  });
};

module.exports = {
  getPublicConfig,
  createOrUpdateRegistration,
  getRegistrationByRef,
};
