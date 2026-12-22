import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { MARUTHAM_CONFIG } from '../config/maruthamConfig';
import defaultEvents from '../data/maruthamEvents.json';
import { apiGet, apiPost } from '../services/apiClient';
import {
  createBankPaymentOrder,
  fetchPaymentStatus,
  launchBankCheckout,
} from '../payment/paymentService';
import { validateRegistrationForm } from '../validation/registrationValidation';
import EventSelector from '../components/EventSelector';
import FoodPreference from '../components/FoodPreference';
import RegistrationSummary from '../components/RegistrationSummary';
import PaymentStatusView from '../components/PaymentStatusView';

const makeIdemKey = () =>
  `mv27-pkg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const initialForm = {
  fullName: '',
  collegeName: '',
  department: '',
  yearOfStudy: '',
  collegeIdNumber: '',
  mobile: '',
  email: '',
  foodPreference: '',
  selectedEventIds: [],
  teamName: '',
  acceptedRules: false,
};

const RegistrationPage = () => {
  const [events, setEvents] = useState(defaultEvents);
  const [fee, setFee] = useState(MARUTHAM_CONFIG.feePerParticipant);
  const [serviceCharge, setServiceCharge] = useState(MARUTHAM_CONFIG.bankServiceCharge);
  const [maxEvents, setMaxEvents] = useState(MARUTHAM_CONFIG.maxEventsPerStudent);
  const [backendStatus, setBackendStatus] = useState('checking');

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [limitError, setLimitError] = useState('');
  const [globalError, setGlobalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Post-Register-Now state (shows Pay Now & backend order payload)
  const [savedRegistration, setSavedRegistration] = useState(null);
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [payBusy, setPayBusy] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [payMessage, setPayMessage] = useState('');

  const regIdemKey = useRef(makeIdemKey());
  const payIdemKey = useRef(makeIdemKey());

  useEffect(() => {
    let active = true;
    apiGet('/config')
      .then((res) => {
        if (!active) return;
        const d = res?.data;
        if (Array.isArray(d?.events) && d.events.length > 0) setEvents(d.events);
        if (typeof d?.feePerParticipant === 'number') setFee(d.feePerParticipant);
        if (typeof d?.bankServiceCharge === 'number') setServiceCharge(d.bankServiceCharge);
        if (typeof d?.maxEventsPerStudent === 'number') {
          setMaxEvents(Math.min(3, d.maxEventsPerStudent));
        }
        setBackendStatus('online');
      })
      .catch(() => {
        if (active) setBackendStatus('offline');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleEvent = (eventId) => {
    setLimitError('');
    setErrors((prev) => {
      const next = { ...prev };
      delete next.selectedEventIds;
      return next;
    });

    if (form.selectedEventIds.includes(eventId)) {
      setForm((prev) => ({
        ...prev,
        selectedEventIds: prev.selectedEventIds.filter((id) => id !== eventId),
      }));
      return;
    }

    if (form.selectedEventIds.length >= maxEvents) {
      setLimitError(MARUTHAM_CONFIG.maxEventsErrorMessage);
      return;
    }

    setForm((prev) => ({
      ...prev,
      selectedEventIds: [...prev.selectedEventIds, eventId],
    }));
  };

  const handleRegisterNow = async (e) => {
    e.preventDefault();
    setGlobalError('');
    setLimitError('');
    const validation = validateRegistrationForm(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      window.scrollTo({ top: 180, behavior: 'smooth' });
      return;
    }
    setErrors({});

    try {
      setSubmitting(true);
      const res = await apiPost(
        '/registrations',
        {
          fullName: form.fullName.trim(),
          collegeName: form.collegeName.trim(),
          department: form.department.trim(),
          yearOfStudy: form.yearOfStudy,
          collegeIdNumber: form.collegeIdNumber.trim(),
          mobile: form.mobile.replace(/\D/g, ''),
          email: form.email.trim().toLowerCase(),
          foodPreference: form.foodPreference,
          selectedEventIds: form.selectedEventIds,
          teamDetails: form.teamName.trim() ? { teamName: form.teamName.trim() } : {},
          acceptedRules: true,
          idempotencyKey: regIdemKey.current,
        },
        { 'X-Idempotency-Key': regIdemKey.current }
      );
      setSavedRegistration(res.data);
      setPayMessage(res.message || '');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err?.data?.errors) setErrors(err.data.errors);
      setGlobalError(
        err?.message ||
          'Could not reach the backend server. Start backend via RUN.bat or npm start.'
      );
      window.scrollTo({ top: 120, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayNow = async () => {
    if (!savedRegistration?.registrationId || payBusy) return;
    setPayMessage('');
    try {
      setPayBusy(true);
      const res = await createBankPaymentOrder({
        registrationId: savedRegistration.registrationId,
        idempotencyKey: payIdemKey.current,
      });
      const order = res?.data?.order;
      if (order) setPaymentOrder(order);
      if (res?.data?.paymentStatus) {
        setSavedRegistration((prev) => ({
          ...prev,
          paymentStatus: res.data.paymentStatus,
          registrationStatus: res.data.registrationStatus || prev.registrationStatus,
          orderId: order?.orderId || prev.orderId,
        }));
      }
      const launch = launchBankCheckout(order);
      if (!launch.launched) {
        setPayMessage(launch.reason);
      }
    } catch (err) {
      setPayMessage(`Error: ${err.message}`);
    } finally {
      setPayBusy(false);
    }
  };

  const handleRefreshStatus = async () => {
    if (!savedRegistration?.registrationId) return;
    try {
      setStatusBusy(true);
      const ref = paymentOrder?.orderId || savedRegistration.registrationId;
      const res = await fetchPaymentStatus(ref);
      const d = res?.data;
      if (d) {
        setSavedRegistration((prev) => ({
          ...prev,
          eventId: d.eventId || prev.eventId,
          paymentStatus: d.paymentStatus,
          registrationStatus: d.registrationStatus,
          transactionId: d.transactionId || prev.transactionId,
        }));
        setPayMessage(`Authoritative backend status: ${d.paymentStatus} (${d.registrationStatus}).`);
      }
    } catch (err) {
      setPayMessage(`Status check error: ${err.message}`);
    } finally {
      setStatusBusy(false);
    }
  };

  const handleReset = () => {
    setSavedRegistration(null);
    setPaymentOrder(null);
    setPayMessage('');
    setForm(initialForm);
    setErrors({});
    setLimitError('');
    setGlobalError('');
    regIdemKey.current = makeIdemKey();
    payIdemKey.current = makeIdemKey();
  };

  return (
    <main className="ms-main">
      {/* Hero Banner */}
      <section className="ms-hero">
        <div className="ms-container ms-hero__grid">
          <div>
            <span className="ms-badge">{MARUTHAM_CONFIG.label}</span>
            <h1>{MARUTHAM_CONFIG.festHeadline}</h1>
            <p className="ms-hero__sub">
              Standalone Inter-College Registration Form · Bank Payment Gateway Integration Package
            </p>
            <p className="ms-hero__meta">
              Event Date: <strong>{MARUTHAM_CONFIG.dateDisplay}</strong> · Reporting:{' '}
              <strong>{MARUTHAM_CONFIG.reportingTime}</strong> · Max Events:{' '}
              <strong>{maxEvents} per student</strong>
            </p>
            <span className={`ms-api-dot ${backendStatus === 'online' ? 'is-online' : 'is-offline'}`}>
              Backend API: {backendStatus === 'online' ? 'Connected' : backendStatus === 'checking' ? 'Checking...' : 'Offline (start backend on port 5050)'}
            </span>
          </div>
          <div className="ms-hero__poster">
            <img src="/marutham/poster.jpg" alt="Marutham official poster" />
          </div>
        </div>
      </section>

      <div className="ms-container" style={{ maxWidth: 980, marginTop: -28, position: 'relative', zIndex: 2 }}>
        {savedRegistration ? (
          <PaymentStatusView
            registration={savedRegistration}
            paymentOrder={paymentOrder}
            onPayNow={handlePayNow}
            onRefreshStatus={handleRefreshStatus}
            onBackToForm={handleReset}
            payBusy={payBusy}
            statusBusy={statusBusy}
            payMessage={payMessage}
          />
        ) : (
          <form className="ms-card" onSubmit={handleRegisterNow} noValidate>
            {globalError && (
              <div className="ms-alert ms-alert--error" role="alert" style={{ marginBottom: 20 }}>
                <AlertCircle size={18} aria-hidden="true" />
                <span>{globalError}</span>
              </div>
            )}

            {/* 1. Student Details */}
            <div className="ms-section-block">
              <div className="ms-block-head">
                <div>
                  <h3>1. Student Details</h3>
                  <p>Primary participant details used for verification and payment receipts.</p>
                </div>
              </div>
              <div className="ms-form-grid">
                <div className="ms-field">
                  <label htmlFor="ms-full-name">Student Full Name *</label>
                  <input
                    id="ms-full-name"
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Enter full name"
                  />
                  {errors.fullName && <span className="ms-field__err">{errors.fullName}</span>}
                </div>

                <div className="ms-field">
                  <label htmlFor="ms-college-id">College ID / Register Number *</label>
                  <input
                    id="ms-college-id"
                    type="text"
                    value={form.collegeIdNumber}
                    onChange={(e) => setForm({ ...form, collegeIdNumber: e.target.value })}
                    placeholder="e.g., 25CS042"
                  />
                  {errors.collegeIdNumber && <span className="ms-field__err">{errors.collegeIdNumber}</span>}
                </div>

                <div className="ms-field">
                  <label htmlFor="ms-mobile">Mobile Number (10 digits) *</label>
                  <input
                    id="ms-mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '') })}
                    placeholder="9876543210"
                  />
                  {errors.mobile && <span className="ms-field__err">{errors.mobile}</span>}
                </div>

                <div className="ms-field">
                  <label htmlFor="ms-email">Email Address *</label>
                  <input
                    id="ms-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="student@college.edu"
                  />
                  {errors.email && <span className="ms-field__err">{errors.email}</span>}
                </div>
              </div>
            </div>

            {/* 2. College Information */}
            <div className="ms-section-block">
              <div className="ms-block-head">
                <div>
                  <h3>2. College Information</h3>
                  <p>Institution and academic program details.</p>
                </div>
              </div>
              <div className="ms-form-grid">
                <div className="ms-field ms-field--full">
                  <label htmlFor="ms-college-name">College Name *</label>
                  <input
                    id="ms-college-name"
                    type="text"
                    value={form.collegeName}
                    onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
                    placeholder="Full name of your college / university"
                  />
                  {errors.collegeName && <span className="ms-field__err">{errors.collegeName}</span>}
                </div>

                <div className="ms-field">
                  <label htmlFor="ms-department">Department *</label>
                  <input
                    id="ms-department"
                    type="text"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="e.g., B.Sc Computer Science"
                  />
                  {errors.department && <span className="ms-field__err">{errors.department}</span>}
                </div>

                <div className="ms-field">
                  <label htmlFor="ms-year">Year of Study *</label>
                  <select
                    id="ms-year"
                    value={form.yearOfStudy}
                    onChange={(e) => setForm({ ...form, yearOfStudy: e.target.value })}
                  >
                    <option value="">Select year of study</option>
                    {MARUTHAM_CONFIG.yearsOfStudy.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                  {errors.yearOfStudy && <span className="ms-field__err">{errors.yearOfStudy}</span>}
                </div>

                <div className="ms-field ms-field--full">
                  <label htmlFor="ms-team">Team Name (Optional — for group events)</label>
                  <input
                    id="ms-team"
                    type="text"
                    value={form.teamName}
                    onChange={(e) => setForm({ ...form, teamName: e.target.value })}
                    placeholder="Enter team name if registering for a group/pair event"
                  />
                </div>
              </div>
            </div>

            {/* 3. Event Selection (STRICT max 3) */}
            <EventSelector
              events={events}
              selectedEventIds={form.selectedEventIds}
              onToggleEvent={handleToggleEvent}
              limitError={limitError}
              fieldError={errors.selectedEventIds}
              maxEvents={maxEvents}
            />

            {/* 4. Food Preference (VEG / NON-VEG) */}
            <FoodPreference
              value={form.foodPreference}
              onChange={(val) => {
                setForm((prev) => ({ ...prev, foodPreference: val }));
                setErrors((prev) => {
                  const next = { ...prev };
                  delete next.foodPreference;
                  return next;
                });
              }}
              error={errors.foodPreference}
            />

            {/* 5. Registration Summary */}
            <RegistrationSummary
              form={form}
              events={events}
              fee={fee}
              serviceCharge={serviceCharge}
            />

            <label className="ms-rules-check">
              <input
                type="checkbox"
                checked={form.acceptedRules}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, acceptedRules: e.target.checked }));
                  if (e.target.checked) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.acceptedRules;
                      return next;
                    });
                  }
                }}
              />
              <span>
                I confirm that all details are accurate, I selected a maximum of {maxEvents} events, and I agree to the <strong>Marutham – Vibrance 27</strong> General Rules.
              </span>
            </label>
            {errors.acceptedRules && (
              <span className="ms-field__err" style={{ display: 'block', marginBottom: 12 }}>
                {errors.acceptedRules}
              </span>
            )}

            {/* Action Bar: REGISTER NOW */}
            <div className="ms-submit-bar">
              <div>
                <small>Payable After Verification</small>
                <strong>
                  {MARUTHAM_CONFIG.currencySymbol}{fee + serviceCharge} ({MARUTHAM_CONFIG.currencyCode})
                </strong>
              </div>
              <button type="submit" className="ms-btn ms-btn--gold" disabled={submitting}>
                <ShieldCheck size={18} aria-hidden="true" />
                {submitting ? 'Saving Details...' : 'Register Now'}
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
};

export default RegistrationPage;
