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
  Loader2,
} from 'lucide-react';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';
import {
  submitMaruthamRegistration,
  createMaruthamPaymentOrder,
  verifyMaruthamPayment,
  recordMaruthamPaymentFailure,
  getMaruthamPaymentStatus,
  initiateIobPayPayment,
  verifyIobPayPayment,
} from '../../services/maruthamService';
import MaruthamSuccessScreen from './MaruthamSuccessScreen';

const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EVENTS = MARUTHAM_CONFIG.maxEventsPerParticipant || 3;
const MAX_EVENTS_MSG =
  MARUTHAM_CONFIG.maxEventsErrorMessage ||
  'Maximum 3 events allowed per student. Please deselect an event before selecting another.';

const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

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

const loadRazorpaySdk = () =>
  new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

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
  const topRef = useRef(null);

  const [form, setForm] = useState(createInitialForm);
  const [errors, setErrors] = useState({});
  const [limitError, setLimitError] = useState('');
  const [globalError, setGlobalError] = useState('');
  const [busyStage, setBusyStage] = useState(''); // '' | 'saving' | 'checkout' | 'verifying'

  // Backend registration & payment order states
  const [savedRegistration, setSavedRegistration] = useState(null);
  const [verifiedRegistration, setVerifiedRegistration] = useState(null);
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [statusBusy, setStatusBusy] = useState(false);
  const [payNotice, setPayNotice] = useState('');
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

  const activeQrRef =
    verifiedRegistration?.eventId ||
    savedRegistration?.eventId ||
    savedRegistration?.registrationId ||
    '';

  useEffect(() => {
    if (!activeQrRef) {
      setQrUrl('');
      return;
    }
    QRCode.toDataURL(activeQrRef, {
      width: 200,
      margin: 1,
      color: { dark: '#0B1C2D', light: '#FFFFFF' },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, [activeQrRef]);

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
    if (!eventId || savedRegistration || verifiedRegistration) return;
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

  const openRazorpayCheckout = async (regObj, orderObj) => {
    setBusyStage('checkout');
    const sdkReady = await loadRazorpaySdk();
    if (!sdkReady || !window.Razorpay) {
      setBusyStage('');
      setGlobalError(
        'Could not load the Razorpay checkout SDK. Please check your internet connection and click REGISTER NOW to retry.'
      );
      return;
    }

    const mobileDigits = form.mobile.replace(/\D/g, '');
    const options = {
      key: orderObj.keyId,
      amount: orderObj.amountPaise || Math.round(Number(orderObj.amount || fee) * 100),
      currency: orderObj.currency || 'INR',
      name: 'MARUTHAM – Intelligent Farming',
      description: `Registration Fee (₹${orderObj.amount || fee})`,
      order_id: orderObj.orderId,
      prefill: {
        name: form.contactName.trim(),
        email: form.email.trim().toLowerCase(),
        contact: mobileDigits,
      },
      notes: {
        registrationId: regObj.registrationId,
      },
      theme: {
        color: '#0B1C2D',
      },
      modal: {
        ondismiss: () => {
          setBusyStage('');
          setPayNotice(
            'Payment was cancelled before completion. Your registration is not confirmed yet — click REGISTER NOW to retry payment.'
          );
          setSavedRegistration((prev) =>
            prev
              ? { ...prev, paymentStatus: 'CANCELLED', registrationStatus: 'CANCELLED' }
              : prev
          );
          recordMaruthamPaymentFailure({
            registrationId: regObj.registrationId,
            orderId: orderObj.orderId,
            status: 'CANCELLED',
            reason: 'Participant closed payment checkout window.',
          }).catch(() => {});
        },
      },
      handler: async (response) => {
        setGlobalError('');
        setPayNotice('');
        setBusyStage('verifying');
        try {
          const verifyRes = await verifyMaruthamPayment({
            registrationId: regObj.registrationId,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          const verified = verifyRes?.data?.registration;
          const eventId = verifyRes?.data?.eventId || verified?.eventId;
          if (
            verifyRes?.success &&
            verified &&
            verified.registrationStatus === 'CONFIRMED' &&
            verified.paymentStatus === 'SUCCESS' &&
            eventId
          ) {
            try {
              sessionStorage.setItem(`mv_contact_${eventId}`, mobileDigits);
            } catch {}
            setVerifiedRegistration({ ...verified, eventId });
            setSavedRegistration({ ...verified, eventId });
            scrollToTop();
          } else {
            throw new Error(
              verifyRes?.message || 'Payment verification did not confirm registration.'
            );
          }
        } catch (err) {
          setGlobalError(
            err?.response?.data?.message ||
              err?.message ||
              'Payment could not be verified by the server. Do not pay again if money was debited; use Check Payment Status.'
          );
          scrollToTop();
        } finally {
          setBusyStage('');
        }
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', (failureResp) => {
      const desc =
        failureResp?.error?.description || 'Payment failed at gateway. Please try again.';
      setBusyStage('');
      setGlobalError(`Payment failed: ${desc}`);
      setPayNotice('Your registration is not confirmed. Click REGISTER NOW to retry payment.');
      setSavedRegistration((prev) =>
        prev ? { ...prev, paymentStatus: 'FAILED', registrationStatus: 'FAILED' } : prev
      );
      recordMaruthamPaymentFailure({
        registrationId: regObj.registrationId,
        orderId: orderObj.orderId,
        status: 'FAILED',
        reason: desc,
      }).catch(() => {});
      scrollToTop();
    });

    rzp.open();
  };

  // Single-button workflow: validate -> create/reuse registration + ₹250 order -> Razorpay checkout -> server verify -> success screen
  const handleRegisterNow = async (e) => {
    e.preventDefault();
    if (busyStage) return;
    setGlobalError('');
    setLimitError('');
    setPayNotice('');

    if (!savedRegistration && !validateAll()) {
      setGlobalError('Please fill in all required fields and fix any highlighted errors.');
      scrollToTop();
      return;
    }

    try {
      setBusyStage('saving');
      let currentReg = savedRegistration;
      if (!currentReg) {
        currentReg = await persistRegistration();
      }

      // Always create or retrieve authoritative server order
      const orderRes = await createMaruthamPaymentOrder(
        currentReg.registrationId,
        generateIdempotencyKey()
      );
      const order = orderRes?.data?.order || currentReg.paymentOrder;
      if (order) setPaymentOrder(order);

      // Legacy Razorpay path (strictly if server explicitly runs provider=razorpay with keys)
      if (order?.checkoutEnabled && order?.gateway === 'razorpay' && order?.keyId) {
        await openRazorpayCheckout(currentReg, order);
        return;
      }

      // Primary Indian Overseas Bank (IOBPAY) path — fails closed honestly until spec & creds ready
      const isIobOrder =
        order?.provider === 'iobpay' || String(order?.gateway || '').startsWith('iobpay');
      if (isIobOrder) {
        try {
          const initRes = await initiateIobPayPayment(
            currentReg.registrationId,
            generateIdempotencyKey()
          );
          const handoff = initRes?.data?.handoff;
          if (handoff?.redirectUrl && String(handoff.redirectUrl).startsWith('https://')) {
            window.location.assign(handoff.redirectUrl);
            return;
          }
          if (
            handoff?.formPost?.action &&
            String(handoff.formPost.action).startsWith('https://') &&
            handoff.formPost.fields &&
            typeof handoff.formPost.fields === 'object'
          ) {
            const formEl = document.createElement('form');
            formEl.method = 'POST';
            formEl.action = handoff.formPost.action;
            Object.entries(handoff.formPost.fields).forEach(([k, v]) => {
              const input = document.createElement('input');
              input.type = 'hidden';
              input.name = k;
              input.value = String(v ?? '');
              formEl.appendChild(input);
            });
            document.body.appendChild(formEl);
            formEl.submit();
            return;
          }
          setBusyStage('');
          setPayNotice(
            `Registration saved as PENDING PAYMENT (${currentReg.registrationId}). Bank handoff did not return a valid HTTPS redirect.`
          );
          return;
        } catch (initErr) {
          setBusyStage('');
          const backendMsg = initErr?.response?.data?.message;
          setPayNotice(
            `Registration saved as PENDING PAYMENT (${currentReg.registrationId}). ${
              backendMsg ||
              'Indian Overseas Bank (IOBPAY) checkout is awaiting the official bank API specification kit and server-side credentials.'
            }`
          );
          return;
        }
      }

      // Fail closed honestly when gateway credentials are not yet configured on server
      setBusyStage('');
      setPayNotice(
        `Registration saved as PENDING PAYMENT (${currentReg.registrationId}). Online payment checkout will activate once bank API specification and server credentials are configured.`
      );
    } catch (err) {
      setBusyStage('');
      const apiErrs = err?.response?.data?.errors;
      if (apiErrs && typeof apiErrs === 'object') setErrors(apiErrs);
      setGlobalError(
        err?.response?.data?.message ||
          err?.message ||
          'Could not initiate registration checkout. Please try again.'
      );
      scrollToTop();
    }
  };

  const handleCheckStatus = async () => {
    if (!savedRegistration?.registrationId || statusBusy) return;
    setStatusBusy(true);
    setPayNotice('');
    setGlobalError('');
    try {
      const isIob =
        paymentOrder?.provider === 'iobpay' ||
        String(paymentOrder?.gateway || '').startsWith('iobpay');
      const ref = paymentOrder?.orderId || savedRegistration.registrationId;
      const res = isIob
        ? await verifyIobPayPayment({
            orderId: paymentOrder?.orderId || '',
            registrationId: savedRegistration.registrationId,
          })
        : await getMaruthamPaymentStatus(ref);
      const d = res?.data;
      if (d) {
        if (d.registrationStatus === 'CONFIRMED' && d.paymentStatus === 'SUCCESS' && d.eventId) {
          const confirmedObj = {
            ...savedRegistration,
            eventId: d.eventId,
            paymentStatus: d.paymentStatus,
            registrationStatus: d.registrationStatus,
            amount: d.amount || fee,
            paymentOrderId: d.orderId || paymentOrder?.orderId,
            contactName: form.contactName.trim() || savedRegistration.contactName,
          };
          setVerifiedRegistration(confirmedObj);
          setSavedRegistration(confirmedObj);
          scrollToTop();
          return;
        }
        setSavedRegistration((prev) => ({
          ...prev,
          eventId: d.eventId || prev.eventId,
          paymentStatus: d.paymentStatus,
          registrationStatus: d.registrationStatus,
        }));
        setPayNotice(
          res?.message ||
            `Verified backend status: ${d.paymentStatus} (${d.registrationStatus}).`
        );
      }
    } catch (err) {
      setPayNotice(`Status check error: ${err?.response?.data?.message || err.message}`);
    } finally {
      setStatusBusy(false);
    }
  };

  const handleReset = () => {
    setVerifiedRegistration(null);
    setSavedRegistration(null);
    setPaymentOrder(null);
    setPayNotice('');
    setErrors({});
    setLimitError('');
    setGlobalError('');
    setBusyStage('');
    setForm(createInitialForm());
    regIdemKeyRef.current = generateIdempotencyKey();
    scrollToTop();
  };

  // Show Google Pay–style animated success screen STRICTLY after verified backend confirmation
  if (verifiedRegistration && verifiedRegistration.eventId) {
    return (
      <div ref={topRef} className="mv-single-card mv-single-card--success">
        <MaruthamSuccessScreen
          registration={verifiedRegistration}
          qrUrl={qrUrl}
          showActions
          onNewRegistration={handleReset}
        />
      </div>
    );
  }

  const selectedObjects = form.selectedEventIds
    .map((id) => eventsById.get(id))
    .filter(Boolean);
  const atLimit = form.selectedEventIds.length >= MAX_EVENTS;
  const isBusy = Boolean(busyStage);
  const buttonLabel =
    busyStage === 'saving'
      ? 'Initiating Secure Checkout...'
      : busyStage === 'checkout'
        ? 'Waiting for Payment...'
        : busyStage === 'verifying'
          ? 'Verifying Payment...'
          : 'REGISTER NOW';

  const renderEventColumn = (title, placeholderLabel, list) => (
    <div className="mv-single-evcol">
      <label className="mv-single-evcol__title">{title}</label>

      <select
        className="mv-single-evcol__select"
        aria-label={title}
        value=""
        disabled={Boolean(savedRegistration) || isBusy}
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
              aria-disabled={locked || Boolean(savedRegistration) || isBusy}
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
                disabled={Boolean(savedRegistration) || isBusy}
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
                disabled={Boolean(savedRegistration) || isBusy}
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
                disabled={Boolean(savedRegistration) || isBusy}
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
                disabled={Boolean(savedRegistration) || isBusy}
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
                disabled={Boolean(savedRegistration) || isBusy}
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
                disabled={Boolean(savedRegistration) || isBusy}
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
                disabled={Boolean(savedRegistration) || isBusy}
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
                disabled={Boolean(savedRegistration) || isBusy}
                value={form.state}
                onChange={(e) => updateField('state', e.target.value)}
                placeholder="Enter state"
              />
              {errors.state && <span className="mv-field__err">{errors.state}</span>}
            </div>

            <div className="mv-field">
              <label htmlFor="mv-college-id">College ID / Register Number *</label>
              <input
                id="mv-college-id"
                type="text"
                disabled={Boolean(savedRegistration) || isBusy}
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
                disabled={Boolean(savedRegistration) || isBusy}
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
                disabled={Boolean(savedRegistration) || isBusy}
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
                disabled={Boolean(savedRegistration) || isBusy}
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
                  {!savedRegistration && !isBusy && (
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
                  disabled={Boolean(savedRegistration) || isBusy}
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

        {/* 4. REGISTRATION SUMMARY & CHECKOUT (SINGLE REGISTER NOW BUTTON) */}
        <section className="mv-single-sec mv-single-sec--last" aria-labelledby="mv-sec-summary">
          <h2 id="mv-sec-summary" className="mv-single-sec__heading">
            <CreditCard size={18} aria-hidden="true" />
            REGISTRATION SUMMARY &amp; CHECKOUT
          </h2>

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

          <div className="mv-single-amount-box">
            <div>
              <small className="mv-single-amount-box__label">Registration Fee (Secure Online Payment)</small>
              <div className="mv-single-amount-box__row">
                <strong className="mv-single-amount-box__price">₹{fee}</strong>
                <span className="mv-single-amount-box__tag">Default Fee: ₹{fee}</span>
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
                  disabled={isBusy}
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

          {/* Pending / Retry Status Box — NEVER fakes payment success */}
          {savedRegistration && (
            <div className="mv-single-status-box">
              <div className="mv-single-status-box__top">
                <div>
                  <span
                    className={`mv-status-pill ${
                      ['FAILED', 'CANCELLED'].includes(savedRegistration.paymentStatus)
                        ? 'mv-status-pill--failed'
                        : 'mv-status-pill--pending'
                    }`}
                  >
                    <Clock size={14} aria-hidden="true" />
                    {savedRegistration.registrationStatus} · {savedRegistration.paymentStatus}
                  </span>
                  <h3>
                    Reference: <span style={{ fontFamily: 'monospace' }}>{savedRegistration.registrationId}</span>
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: 13.5, color: '#475569' }}>
                    Your unique confirmed Registration ID (e.g. MAR-2026-000001) is generated strictly after verified server-side payment confirmation.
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

              {paymentOrder &&
                String(paymentOrder.gatewayMode || '').startsWith('iobpay_pending') && (
                  <div className="mv-info-banner" role="note" style={{ marginTop: 12, marginBottom: 10 }}>
                    <Info size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>
                      <strong>IOBPAY Gateway Pending Activation:</strong> Configured for MID{' '}
                      <code>{paymentOrder.merchantId || '14229'}</code> (
                      <code>{paymentOrder.merchantName || 'SVSERO'}</code>, official{' '}
                      <code>.bank.in</code> endpoints). Awaiting official bank API specification kit and server-side credentials. No simulated payment is permitted.
                    </span>
                  </div>
                )}

              {paymentOrder && paymentOrder.gatewayMode === 'pending_credentials' && (
                <div className="mv-info-banner" role="note" style={{ marginTop: 12, marginBottom: 10 }}>
                  <Info size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    <strong>Gateway Credentials Pending:</strong> Configure server-side payment gateway credentials to activate online checkout. No simulated payment is permitted.
                  </span>
                </div>
              )}

              {payNotice && (
                <p style={{ margin: '8px 0 0', fontSize: 13.5, fontWeight: 600, color: '#003366' }}>
                  {payNotice}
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

          {/* SINGLE PRIMARY BUTTON: REGISTER NOW */}
          <div className="mv-single-actions">
            <button
              type="submit"
              className="mv-btn mv-btn--primary mv-single-actions__sole"
              disabled={isBusy}
            >
              {isBusy ? (
                <Loader2 size={18} className="mv-spin" aria-hidden="true" />
              ) : (
                <ShieldCheck size={18} aria-hidden="true" />
              )}
              {buttonLabel}
              {!isBusy && <ArrowRight size={17} aria-hidden="true" />}
            </button>
          </div>

          {savedRegistration && (
            <div className="mv-single-secondary-actions">
              <button
                type="button"
                className="mv-btn mv-btn--outline-navy"
                disabled={statusBusy || isBusy}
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
                disabled={isBusy}
                onClick={handleReset}
              >
                Start Over
              </button>
            </div>
          )}
        </section>
      </form>
    </div>
  );
};

export default MaruthamRegistrationForm;
