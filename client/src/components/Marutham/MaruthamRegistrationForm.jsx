import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  User,
  Calendar,
  Utensils,
  CreditCard,
  Check,
  X,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  Clock,
  Info,
  RefreshCw,
  FileText,
} from 'lucide-react';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';
import {
  submitMaruthamRegistration,
  createMaruthamPaymentOrder,
  getMaruthamPaymentStatus,
} from '../../services/maruthamService';

const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EVENTS = MARUTHAM_CONFIG.maxEventsPerParticipant || 3;
const MAX_EVENTS_MSG =
  MARUTHAM_CONFIG.maxEventsErrorMessage ||
  'Maximum 3 events allowed per student. Please deselect an event before selecting another.';

const OFF_STAGE_ORDER = [
  'mime',
  'singing',
  'vegetable-carving',
  'mehndi',
  'photography',
  'nail-art',
  'short-film',
  'face-painting',
  'cooking-without-fire',
  'art-from-waste',
  'bridal-makeup',
  'poster-making',
];

const ON_STAGE_SET = new Set(
  MARUTHAM_CONFIG.onStageEventIds || ['group-dance', 'solo-dance', 'fashion-show']
);

const generateIdempotencyKey = () =>
  `mv27-${Date.now()}-${Math.random().toString(36).slice(2, 10)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;

const createInitialForm = () => ({
  contactName: '',
  department: '',
  yearOfStudy: '',
  mobile: '',
  email: '',
  collegeName: '',
  city: '',
  state: '',
  collegeIdNumber: '',
  gender: 'Female',
  teamName: '',
  facultyInCharge: '',
  foodPreference: '',
  selectedEventIds: [],
  acceptedRules: false,
});

const MaruthamRegistrationForm = ({ events = [], preselectedEventId = '' }) => {
  const fee = MARUTHAM_CONFIG.feePerParticipant || 250;
  const regIdemKeyRef = useRef(generateIdempotencyKey());
  const payIdemKeyRef = useRef(generateIdempotencyKey());
  const topRef = useRef(null);

  const [form, setForm] = useState(createInitialForm);
  const [errors, setErrors] = useState({});
  const [limitError, setLimitError] = useState('');
  const [globalError, setGlobalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Saved pending registration + bank payment order state
  const [savedRegistration, setSavedRegistration] = useState(null);
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [payBusy, setPayBusy] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [payBanner, setPayBanner] = useState('');
  const [qrUrl, setQrUrl] = useState('');

  const eventsById = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);

  const { onStageEvents, offStageEvents } = useMemo(() => {
    const onStage = [];
    const offStage = [];
    events.forEach((ev) => {
      if (ON_STAGE_SET.has(ev.id)) onStage.push(ev);
      else offStage.push(ev);
    });
    offStage.sort((a, b) => {
      const ia = OFF_STAGE_ORDER.indexOf(a.id);
      const ib = OFF_STAGE_ORDER.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    return { onStageEvents: onStage, offStageEvents: offStage };
  }, [events]);

  // Apply ?event=<id> preselection cleanly while respecting the strict max-3 limit
  useEffect(() => {
    if (!preselectedEventId || !eventsById.has(preselectedEventId)) return;
    setForm((prev) => {
      if (prev.selectedEventIds.includes(preselectedEventId)) return prev;
      if (prev.selectedEventIds.length >= MAX_EVENTS) return prev;
      return {
        ...prev,
        selectedEventIds: [...prev.selectedEventIds, preselectedEventId],
      };
    });
  }, [preselectedEventId, eventsById]);

  useEffect(() => {
    const ref = savedRegistration?.eventId || savedRegistration?.registrationId;
    if (!ref) {
      setQrUrl('');
      return;
    }
    QRCode.toDataURL(ref, {
      width: 180,
      margin: 1,
      color: { dark: '#0B1C2D', light: '#FFFFFF' },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, [savedRegistration?.eventId, savedRegistration?.registrationId]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const toggleEvent = (eventId) => {
    if (!eventId || savedRegistration) return;
    setLimitError('');
    setErrors((prev) => {
      if (!prev.selectedEvents) return prev;
      const next = { ...prev };
      delete next.selectedEvents;
      return next;
    });

    const isSelected = form.selectedEventIds.includes(eventId);
    if (isSelected) {
      setForm((prev) => ({
        ...prev,
        selectedEventIds: prev.selectedEventIds.filter((id) => id !== eventId),
      }));
      return;
    }

    if (form.selectedEventIds.length >= MAX_EVENTS) {
      setLimitError(MAX_EVENTS_MSG);
      return;
    }

    setForm((prev) => ({
      ...prev,
      selectedEventIds: [...prev.selectedEventIds, eventId],
    }));
  };

  const validateAll = () => {
    const next = {};
    if (!form.contactName.trim()) next.contactName = 'Enter student full name.';
    if (!form.department.trim()) next.department = 'Enter your department.';
    if (!form.yearOfStudy) next.yearOfStudy = 'Select your year of study.';
    if (!INDIAN_MOBILE_RE.test(form.mobile.replace(/\D/g, ''))) {
      next.mobile = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (!EMAIL_RE.test(form.email.trim())) next.email = 'Enter a valid email ID.';
    if (!form.collegeName.trim()) next.collegeName = 'Enter your college name.';
    if (!form.city.trim()) next.city = 'Enter your city.';
    if (!form.state.trim()) next.state = 'Enter your state.';
    if (!form.collegeIdNumber.trim()) {
      next.collegeIdNumber = 'Enter your College ID / Register Number.';
    }
    if (form.selectedEventIds.length === 0) {
      next.selectedEvents = 'Select at least 1 event (maximum 3 events).';
    } else if (form.selectedEventIds.length > MAX_EVENTS) {
      next.selectedEvents = MAX_EVENTS_MSG;
    }
    if (!['VEG', 'NON-VEG'].includes(form.foodPreference)) {
      next.foodPreference = 'Please select Veg or Non-Veg food preference.';
    }
    if (!form.acceptedRules) {
      next.acceptedRules = 'Please confirm that you agree to the General Rules.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const scrollToTop = () => {
    if (topRef.current) topRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const persistRegistration = async () => {
    const payload = {
      contactName: form.contactName.trim(),
      department: form.department.trim(),
      yearOfStudy: form.yearOfStudy,
      mobile: form.mobile.replace(/\D/g, ''),
      email: form.email.trim().toLowerCase(),
      collegeName: form.collegeName.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      collegeIdNumber: form.collegeIdNumber.trim(),
      gender: form.gender || 'Female',
      teamName: form.teamName.trim(),
      facultyInCharge: form.facultyInCharge.trim(),
      foodPreference: form.foodPreference,
      selectedEventIds: form.selectedEventIds,
      acceptedRules: true,
      idempotencyKey: regIdemKeyRef.current,
    };

    const res = await submitMaruthamRegistration(payload, regIdemKeyRef.current);
    const data = res?.data;
    if (!data?.registrationId) {
      throw new Error(res?.message || 'Unexpected response while saving registration.');
    }
    try {
      sessionStorage.setItem(`mv_contact_${data.registrationId}`, payload.mobile);
    } catch {}
    setSavedRegistration(data);
    if (data.paymentOrder) setPaymentOrder(data.paymentOrder);
    return data;
  };

  const initiatePayNow = async (regObj) => {
    const regId = regObj?.registrationId || savedRegistration?.registrationId;
    if (!regId) return;
    setPayBusy(true);
    try {
      const res = await createMaruthamPaymentOrder(regId, payIdemKeyRef.current);
      const order = res?.data?.order;
      if (order) setPaymentOrder(order);
      if (order && typeof order.checkoutUrl === 'string' && /^https:\/\//.test(order.checkoutUrl)) {
        window.location.assign(order.checkoutUrl);
        return;
      }
      setPayBanner(
        res?.message ||
          'Payment order is ready in PENDING state. Live bank checkout will launch once bank merchant credentials are configured.'
      );
    } finally {
      setPayBusy(false);
    }
  };

  // Register Now -> validates all fields + saves registration (PENDING_PAYMENT)
  const handleRegisterNow = async (e) => {
    e.preventDefault();
    setGlobalError('');
    setLimitError('');
    setPayBanner('');

    if (!validateAll()) {
      setGlobalError('Please fill in all required fields and fix any highlighted errors.');
      scrollToTop();
      return;
    }

    try {
      setSubmitting(true);
      const saved = await persistRegistration();
      setPayBanner(
        `Registration saved (${saved.registrationId}) as PENDING PAYMENT. Click "Pay Now" to initiate payment when gateway credentials are active, or open your receipt.`
      );
    } catch (err) {
      const apiErrs = err?.response?.data?.errors;
      if (apiErrs && typeof apiErrs === 'object') setErrors(apiErrs);
      setGlobalError(
        err?.response?.data?.message || err?.message || 'Could not submit registration. Please try again.'
      );
      scrollToTop();
    } finally {
      setSubmitting(false);
    }
  };

  // Pay Now -> validates & saves registration first if needed, then creates/retrieves bank order
  const handlePayNowClick = async () => {
    setGlobalError('');
    setLimitError('');
    setPayBanner('');

    try {
      let currentReg = savedRegistration;
      if (!currentReg) {
        if (!validateAll()) {
          setGlobalError('Please complete all required fields before proceeding to payment.');
          scrollToTop();
          return;
        }
        setSubmitting(true);
        currentReg = await persistRegistration();
        setSubmitting(false);
      }
      await initiatePayNow(currentReg);
    } catch (err) {
      setSubmitting(false);
      setPayBusy(false);
      const apiErrs = err?.response?.data?.errors;
      if (apiErrs && typeof apiErrs === 'object') setErrors(apiErrs);
      setGlobalError(
        err?.response?.data?.message || err?.message || 'Could not initiate payment order. Please try again.'
      );
      scrollToTop();
    }
  };

  const handleCheckStatus = async () => {
    if (!savedRegistration?.registrationId || statusBusy) return;
    setStatusBusy(true);
    setPayBanner('');
    try {
      const ref = paymentOrder?.orderId || savedRegistration.registrationId;
      const res = await getMaruthamPaymentStatus(ref);
      const d = res?.data;
      if (d) {
        setSavedRegistration((prev) => ({
          ...prev,
          eventId: d.eventId || prev.eventId,
          paymentStatus: d.paymentStatus,
          registrationStatus: d.registrationStatus,
        }));
        setPayBanner(`Backend verified status: ${d.paymentStatus} (${d.registrationStatus}).`);
      }
    } catch (err) {
      setPayBanner(`Status check error: ${err?.response?.data?.message || err.message}`);
    } finally {
      setStatusBusy(false);
    }
  };

  const handleReset = () => {
    setSavedRegistration(null);
    setPaymentOrder(null);
    setPayBanner('');
    setErrors({});
    setLimitError('');
    setGlobalError('');
    setForm(createInitialForm());
    regIdemKeyRef.current = generateIdempotencyKey();
    payIdemKeyRef.current = generateIdempotencyKey();
    scrollToTop();
  };

  const selectedObjects = form.selectedEventIds
    .map((id) => eventsById.get(id))
    .filter(Boolean);
  const atLimit = form.selectedEventIds.length >= MAX_EVENTS;
  const isConfirmedPaid = Boolean(
    savedRegistration?.registrationStatus === 'CONFIRMED' &&
      savedRegistration?.paymentStatus === 'SUCCESS' &&
      savedRegistration?.eventId
  );

  const renderEventColumn = (title, placeholderLabel, list) => (
    <div className="mv-single-evcol">
      <label className="mv-single-evcol__title">{title}</label>

      {/* Dropdown quick-selector synced cleanly with visible list below */}
      <select
        className="mv-single-evcol__select"
        aria-label={title}
        value=""
        disabled={Boolean(savedRegistration)}
        onChange={(e) => {
          if (e.target.value) toggleEvent(e.target.value);
        }}
      >
        <option value="">{placeholderLabel}</option>
        {list.map((ev) => {
          const picked = form.selectedEventIds.includes(ev.id);
          return (
            <option key={ev.id} value={ev.id}>
              {picked ? `✓ ${ev.name} (Selected)` : ev.name}
            </option>
          );
        })}
      </select>

      {/* Always-visible bordered list box matching reference image */}
      <div className="mv-single-evcol__box" role="group" aria-label={`${title} options`}>
        {list.map((ev) => {
          const picked = form.selectedEventIds.includes(ev.id);
          const locked = atLimit && !picked;
          return (
            <button
              key={ev.id}
              type="button"
              role="checkbox"
              aria-checked={picked}
              aria-disabled={locked || Boolean(savedRegistration)}
              className={`mv-single-evitem ${picked ? 'is-selected' : ''} ${
                locked ? 'is-limit-locked' : ''
              }`}
              onClick={() => toggleEvent(ev.id)}
            >
              <span className="mv-single-evitem__box" aria-hidden="true">
                {picked && <Check size={13} strokeWidth={3} />}
              </span>
              <span className="mv-single-evitem__text">
                <strong>{ev.name}</strong>
                <small>{ev.teamSizeLabel} · {ev.duration}</small>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div ref={topRef} className="mv-single-card">
      <form onSubmit={handleRegisterNow} noValidate>
        {globalError && (
          <div className="mv-inline-alert" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{globalError}</span>
          </div>
        )}

        {/* 1. STUDENT DETAILS */}
        <section className="mv-single-sec" aria-labelledby="mv-sec-student">
          <h2 id="mv-sec-student" className="mv-single-sec__heading">
            <User size={18} aria-hidden="true" />
            STUDENT DETAILS
          </h2>

          <div className="mv-form-grid">
            <div className="mv-field">
              <label htmlFor="mv-contact-name">Student Name *</label>
              <input
                id="mv-contact-name"
                type="text"
                disabled={Boolean(savedRegistration)}
                value={form.contactName}
                onChange={(e) => updateField('contactName', e.target.value)}
                placeholder="Enter student name"
              />
              {errors.contactName && <span className="mv-field__err">{errors.contactName}</span>}
            </div>

            <div className="mv-field">
              <label htmlFor="mv-department">Department *</label>
              <input
                id="mv-department"
                type="text"
                disabled={Boolean(savedRegistration)}
                value={form.department}
                onChange={(e) => updateField('department', e.target.value)}
                placeholder="Enter department"
              />
              {errors.department && <span className="mv-field__err">{errors.department}</span>}
            </div>

            <div className="mv-field">
              <label htmlFor="mv-year-study">Year *</label>
              <select
                id="mv-year-study"
                disabled={Boolean(savedRegistration)}
                value={form.yearOfStudy}
                onChange={(e) => updateField('yearOfStudy', e.target.value)}
              >
                <option value="">Select year / semester</option>
                {(MARUTHAM_CONFIG.yearsOfStudy || []).map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              {errors.yearOfStudy && <span className="mv-field__err">{errors.yearOfStudy}</span>}
            </div>

            <div className="mv-field">
              <label htmlFor="mv-mobile">Mobile Number *</label>
              <input
                id="mv-mobile"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                disabled={Boolean(savedRegistration)}
                value={form.mobile}
                onChange={(e) => updateField('mobile', e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 10-digit mobile number"
              />
              {errors.mobile && <span className="mv-field__err">{errors.mobile}</span>}
            </div>

            <div className="mv-field">
              <label htmlFor="mv-email">Email ID *</label>
              <input
                id="mv-email"
                type="email"
                disabled={Boolean(savedRegistration)}
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="Enter email ID"
              />
              {errors.email && <span className="mv-field__err">{errors.email}</span>}
            </div>

            <div className="mv-field">
              <label htmlFor="mv-college-name">College Name *</label>
              <input
                id="mv-college-name"
                type="text"
                disabled={Boolean(savedRegistration)}
                value={form.collegeName}
                onChange={(e) => updateField('collegeName', e.target.value)}
                placeholder="Enter college name"
              />
              {errors.collegeName && <span className="mv-field__err">{errors.collegeName}</span>}
            </div>

            <div className="mv-field">
              <label htmlFor="mv-city">City *</label>
              <input
                id="mv-city"
                type="text"
                disabled={Boolean(savedRegistration)}
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
                placeholder="Enter city"
              />
              {errors.city && <span className="mv-field__err">{errors.city}</span>}
            </div>

            <div className="mv-field">
              <label htmlFor="mv-state">State *</label>
              <input
                id="mv-state"
                type="text"
                disabled={Boolean(savedRegistration)}
                value={form.state}
                onChange={(e) => updateField('state', e.target.value)}
                placeholder="Enter state"
              />
              {errors.state && <span className="mv-field__err">{errors.state}</span>}
            </div>

            {/* Existing required & optional fields preserved cleanly */}
            <div className="mv-field">
              <label htmlFor="mv-college-id">College ID / Register Number *</label>
              <input
                id="mv-college-id"
                type="text"
                disabled={Boolean(savedRegistration)}
                value={form.collegeIdNumber}
                onChange={(e) => updateField('collegeIdNumber', e.target.value)}
                placeholder="Enter college ID number"
              />
              {errors.collegeIdNumber && (
                <span className="mv-field__err">{errors.collegeIdNumber}</span>
              )}
            </div>

            <div className="mv-field">
              <label htmlFor="mv-gender">Gender</label>
              <select
                id="mv-gender"
                disabled={Boolean(savedRegistration)}
                value={form.gender}
                onChange={(e) => updateField('gender', e.target.value)}
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="mv-field">
              <label htmlFor="mv-team-name">Team Name (Optional — for group events)</label>
              <input
                id="mv-team-name"
                type="text"
                disabled={Boolean(savedRegistration)}
                value={form.teamName}
                onChange={(e) => updateField('teamName', e.target.value)}
                placeholder="Enter team name if applicable"
              />
            </div>

            <div className="mv-field">
              <label htmlFor="mv-faculty">Faculty In-Charge (Optional)</label>
              <input
                id="mv-faculty"
                type="text"
                disabled={Boolean(savedRegistration)}
                value={form.facultyInCharge}
                onChange={(e) => updateField('facultyInCharge', e.target.value)}
                placeholder="Staff coordinator name (if applicable)"
              />
            </div>
          </div>
        </section>

        {/* 2. EVENT SELECTION (STRICT MAX 3 EVENTS, ON STAGE / OFF STAGE) */}
        <section className="mv-single-sec" aria-labelledby="mv-sec-events">
          <div className="mv-single-sec__headrow">
            <h2 id="mv-sec-events" className="mv-single-sec__heading" style={{ marginBottom: 0 }}>
              <Calendar size={18} aria-hidden="true" />
              EVENT SELECTION
            </h2>
            <span
              className={`mv-single-counter ${atLimit ? 'is-full' : ''}`}
              aria-live="polite"
            >
              {form.selectedEventIds.length} / {MAX_EVENTS} EVENTS SELECTED
            </span>
          </div>

          <div className="mv-single-info-strip">
            Name of the Events (Minimum 1 and Maximum {MAX_EVENTS} Events Only)
          </div>

          {selectedObjects.length > 0 && (
            <div className="mv-single-picked-row" aria-label="Selected events">
              {selectedObjects.map((ev) => (
                <span key={ev.id} className="mv-single-picked-chip">
                  {ev.name}
                  {!savedRegistration && (
                    <button
                      type="button"
                      aria-label={`Deselect ${ev.name}`}
                      onClick={() => toggleEvent(ev.id)}
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}

          {(limitError || errors.selectedEvents) && (
            <div className="mv-inline-alert" role="alert" style={{ marginTop: 10 }}>
              <AlertCircle size={18} aria-hidden="true" />
              <span>{limitError || errors.selectedEvents}</span>
            </div>
          )}

          <div className="mv-single-evgrid">
            {renderEventColumn('On Stage Event', '– Select On Stage Event –', onStageEvents)}
            {renderEventColumn('Off Stage Event', '– Select Off Stage Event –', offStageEvents)}
          </div>

          <p className="mv-single-subcount">
            Selected Events: <strong>{form.selectedEventIds.length} / {MAX_EVENTS}</strong>
          </p>
        </section>

        {/* 3. FOOD PREFERENCE */}
        <section className="mv-single-sec" aria-labelledby="mv-sec-food">
          <h2 id="mv-sec-food" className="mv-single-sec__heading">
            <Utensils size={18} aria-hidden="true" />
            FOOD PREFERENCE *
          </h2>

          <div className="mv-food-radio-row" role="radiogroup" aria-label="Food Preference">
            {(MARUTHAM_CONFIG.foodOptions || []).map((opt) => {
              const selected = form.foodPreference === opt.value;
              const isVeg = opt.value === 'VEG';
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={Boolean(savedRegistration)}
                  className={`mv-food-option ${selected ? 'is-selected' : ''}`}
                  onClick={() => updateField('foodPreference', opt.value)}
                >
                  <span className={`mv-food-circle ${isVeg ? 'is-veg' : 'is-nonveg'}`} aria-hidden="true">
                    <span />
                  </span>
                  <span className="mv-food-option__label">{opt.label}</span>
                  <small className="mv-food-option__sub">({opt.value})</small>
                </button>
              );
            })}
          </div>
          {errors.foodPreference && (
            <span className="mv-field__err" style={{ display: 'block', marginTop: 8 }}>
              {errors.foodPreference}
            </span>
          )}
        </section>

        {/* 4. REGISTRATION SUMMARY & PAYMENT */}
        <section className="mv-single-sec mv-single-sec--last" aria-labelledby="mv-sec-summary">
          <h2 id="mv-sec-summary" className="mv-single-sec__heading">
            <CreditCard size={18} aria-hidden="true" />
            REGISTRATION SUMMARY &amp; PAYMENT
          </h2>

          {/* Concise Live Summary */}
          <div className="mv-single-summary-rows">
            <div><small>Student</small><strong>{form.contactName || '—'}</strong></div>
            <div><small>College</small><strong>{form.collegeName || '—'}</strong></div>
            <div><small>Food Preference</small><strong>{form.foodPreference || 'Not selected'}</strong></div>
            <div>
              <small>Selected Events ({form.selectedEventIds.length} / {MAX_EVENTS})</small>
              <strong>
                {selectedObjects.length > 0
                  ? selectedObjects.map((e) => e.name).join(', ')
                  : 'None selected yet'}
              </strong>
            </div>
          </div>

          {/* Highlighted Amount Box matching reference screenshot */}
          <div className="mv-single-amount-box">
            <div>
              <small className="mv-single-amount-box__label">Registration Amount</small>
              <div className="mv-single-amount-box__row">
                <strong className="mv-single-amount-box__price">Rs. {fee}</strong>
                <span className="mv-single-amount-box__tag">Fixed Fee: Rs. {fee}</span>
              </div>
            </div>
            <span className="mv-single-amount-box__note">
              Includes up to {MAX_EVENTS} competitions &amp; event-day meal
            </span>
          </div>

          {!savedRegistration && (
            <>
              <label className="mv-rules-agree">
                <input
                  type="checkbox"
                  checked={form.acceptedRules}
                  onChange={(e) => {
                    updateField('acceptedRules', e.target.checked);
                  }}
                />
                <span>
                  I confirm that all details are accurate, I selected a maximum of {MAX_EVENTS} events, and I agree to the{' '}
                  <strong>{MARUTHAM_CONFIG.festName}</strong> General Rules.
                </span>
              </label>
              {errors.acceptedRules && (
                <span className="mv-field__err" style={{ display: 'block', marginBottom: 12 }}>
                  {errors.acceptedRules}
                </span>
              )}
            </>
          )}

          {/* Post-Save / Payment Status Box (Pending Bank Gateway Credentials Notice) */}
          {savedRegistration && (
            <div className="mv-single-status-box">
              <div className="mv-single-status-box__top">
                <div>
                  <span
                    className={`mv-status-pill ${
                      isConfirmedPaid ? 'mv-status-pill--paid' : 'mv-status-pill--pending'
                    }`}
                  >
                    <Clock size={14} aria-hidden="true" />
                    {savedRegistration.registrationStatus} · {savedRegistration.paymentStatus}
                  </span>
                  <h3>
                    Reference: <span style={{ fontFamily: 'monospace' }}>{savedRegistration.registrationId}</span>
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: 13.5, color: '#475569' }}>
                    {savedRegistration.eventId
                      ? `Confirmed Event ID: ${savedRegistration.eventId}`
                      : 'Permanent Event ID (e.g. MAR-2026-000001) is generated strictly after verified bank payment success.'}
                  </p>
                </div>
                {qrUrl && (
                  <div className="mv-confirm-card__qr" style={{ padding: 8 }}>
                    <img
                      src={qrUrl}
                      alt={`QR code for ${savedRegistration.registrationId}`}
                      style={{ width: 92, height: 92 }}
                    />
                    <span style={{ fontSize: 11 }}>{savedRegistration.registrationId}</span>
                  </div>
                )}
              </div>

              {!isConfirmedPaid && (
                <div className="mv-info-banner" role="note" style={{ marginTop: 12, marginBottom: 10 }}>
                  <Info size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    <strong>Bank Payment Gateway Pending:</strong> Merchant credentials and API documentation are awaiting bank confirmation. No simulated payment is enabled; registrations remain <strong>PENDING_PAYMENT</strong> until trusted backend verification.
                  </span>
                </div>
              )}

              {payBanner && (
                <p style={{ margin: '8px 0 0', fontSize: 13.5, fontWeight: 600, color: '#003366' }}>
                  {payBanner}
                </p>
              )}

              {paymentOrder && (
                <div className="mv-single-order-meta">
                  <span>Order ID: <code>{paymentOrder.orderId}</code></span>
                  <span>Mode: <code>{paymentOrder.gatewayMode}</code></span>
                  <span>Amount: <strong>₹{paymentOrder.amount}</strong></span>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons: Register Now & Pay Now */}
          <div className="mv-single-actions">
            {!savedRegistration ? (
              <>
                <button
                  type="submit"
                  className="mv-btn mv-btn--navy mv-single-actions__main"
                  disabled={submitting || payBusy}
                >
                  <ShieldCheck size={18} aria-hidden="true" />
                  {submitting ? 'Saving Registration...' : 'Register Now'}
                </button>
                <button
                  type="button"
                  className="mv-btn mv-btn--primary mv-single-actions__pay"
                  disabled={submitting || payBusy}
                  onClick={handlePayNowClick}
                >
                  <CreditCard size={18} aria-hidden="true" />
                  {payBusy ? 'Creating Order...' : `Pay Now (₹${fee})`}
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                {!isConfirmedPaid && (
                  <button
                    type="button"
                    className="mv-btn mv-btn--primary"
                    disabled={payBusy}
                    onClick={handlePayNowClick}
                  >
                    <CreditCard size={17} aria-hidden="true" />
                    {payBusy ? 'Preparing Order...' : `Pay Now (Rs. ${fee})`}
                  </button>
                )}
                <button
                  type="button"
                  className="mv-btn mv-btn--outline-navy"
                  disabled={statusBusy}
                  onClick={handleCheckStatus}
                >
                  <RefreshCw size={16} aria-hidden="true" />
                  {statusBusy ? 'Checking...' : 'Check Payment Status'}
                </button>
                <Link
                  to={`/marutham/receipt/${encodeURIComponent(savedRegistration.registrationId)}`}
                  className="mv-btn mv-btn--navy"
                >
                  <FileText size={16} aria-hidden="true" /> View Receipt
                </Link>
                <button
                  type="button"
                  className="mv-btn mv-btn--outline-navy"
                  onClick={handleReset}
                >
                  New Registration
                </button>
              </>
            )}
          </div>
        </section>
      </form>
    </div>
  );
};

export default MaruthamRegistrationForm;
