import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { Check, Plus, Trash2, AlertCircle, ShieldCheck, ArrowLeft, ArrowRight, Printer } from 'lucide-react';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';
import { submitMaruthamRegistration } from '../../services/maruthamService';

const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const createBlankParticipant = (idx) => ({
  key: `p-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
  fullName: '',
  gender: 'Female',
  mobile: '',
  collegeIdNumber: '',
  eventIds: [],
});

const MaruthamRegistrationForm = ({
  events,
  preselectedEventId,
  onClearPreselect,
  onStepChange,
  onTotalChange,
  onSuccessState,
}) => {
  const fee = MARUTHAM_CONFIG.feePerParticipant;
  const maxEvents = MARUTHAM_CONFIG.maxEventsPerParticipant;

  const [step, setStep] = useState(1);
  const [contact, setContact] = useState({
    contactName: '',
    mobile: '',
    email: '',
    collegeName: '',
    department: '',
    facultyInCharge: '',
  });
  const [selectedEventIds, setSelectedEventIds] = useState([]);
  // { [eventId]: { extraFields: {}, members: [{ participantKey, role }] } }
  const [eventConfigs, setEventConfigs] = useState({});
  const [participants, setParticipants] = useState([createBlankParticipant(1)]);
  const [acceptedRules, setAcceptedRules] = useState(false);

  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const eventsById = useMemo(
    () => new Map(events.map((e) => [e.id, e])),
    [events]
  );

  const groupedCategories = useMemo(() => {
    const groups = [];
    const seen = new Map();
    for (const ev of events) {
      if (!seen.has(ev.category)) {
        const g = { category: ev.category, items: [] };
        seen.set(ev.category, g);
        groups.push(g);
      }
      seen.get(ev.category).items.push(ev);
    }
    return groups;
  }, [events]);

  const totalAmount = participants.length * fee;

  useEffect(() => {
    onStepChange?.(step);
  }, [step, onStepChange]);

  useEffect(() => {
    onTotalChange?.(totalAmount);
  }, [totalAmount, onTotalChange]);

  useEffect(() => {
    if (!preselectedEventId || !eventsById.has(preselectedEventId)) return;
    setSelectedEventIds((prev) =>
      prev.includes(preselectedEventId) ? prev : [...prev, preselectedEventId]
    );
    setEventConfigs((prev) => {
      if (prev[preselectedEventId]) return prev;
      const ev = eventsById.get(preselectedEventId);
      const initExtra = {};
      (ev.extraFields || []).forEach((f) => {
        initExtra[f.key] = f.options ? f.options[0] : '';
      });
      return { ...prev, [preselectedEventId]: { extraFields: initExtra, members: [] } };
    });
    setGlobalError('');
    onClearPreselect?.();
  }, [preselectedEventId, eventsById, onClearPreselect]);

  // Compute how many selected events each participant belongs to
  const participantEventMap = useMemo(() => {
    const map = new Map();
    for (const p of participants) {
      map.set(p.key, []);
    }
    for (const evId of selectedEventIds) {
      const cfg = eventConfigs[evId];
      for (const m of cfg?.members || []) {
        if (m.participantKey && map.has(m.participantKey)) {
          map.get(m.participantKey).push(evId);
        }
      }
    }
    return map;
  }, [participants, selectedEventIds, eventConfigs]);

  const toggleEventSelection = (eventId) => {
    const isSelected = selectedEventIds.includes(eventId);
    if (isSelected) {
      setSelectedEventIds((prev) => prev.filter((id) => id !== eventId));
      setGlobalError('');
      return;
    }
    const ev = eventsById.get(eventId);
    setSelectedEventIds((prev) => [...prev, eventId]);
    setEventConfigs((prev) => {
      if (prev[eventId]) return prev;
      const initExtra = {};
      (ev?.extraFields || []).forEach((f) => {
        initExtra[f.key] = f.options ? f.options[0] : '';
      });
      return { ...prev, [eventId]: { extraFields: initExtra, members: [] } };
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next.selectedEvents;
      return next;
    });
  };

  const updateExtraField = (eventId, fieldKey, value) => {
    setEventConfigs((prev) => ({
      ...prev,
      [eventId]: {
        ...(prev[eventId] || { members: [], extraFields: {} }),
        extraFields: {
          ...(prev[eventId]?.extraFields || {}),
          [fieldKey]: value,
        },
      },
    }));
  };

  const toggleMemberInEvent = (eventId, participantKey) => {
    const ev = eventsById.get(eventId);
    if (!ev) return;
    const cfg = eventConfigs[eventId] || { extraFields: {}, members: [] };
    const exists = cfg.members.some((m) => m.participantKey === participantKey);

    if (exists) {
      setEventConfigs((prev) => ({
        ...prev,
        [eventId]: {
          ...cfg,
          members: cfg.members.filter((m) => m.participantKey !== participantKey),
        },
      }));
      setErrors((prev) => {
        const next = { ...prev };
        delete next[`event-${eventId}`];
        return next;
      });
      return;
    }

    // Check max 3 events per unique participant
    const currentEvents = participantEventMap.get(participantKey) || [];
    if (currentEvents.length >= maxEvents) {
      setErrors((prev) => ({
        ...prev,
        [`event-${eventId}`]: 'You can register for a maximum of three events.',
      }));
      return;
    }

    // Check event maxMembers (unless tbc)
    if (ev.teamType !== 'tbc' && cfg.members.length >= ev.maxMembers) {
      setErrors((prev) => ({
        ...prev,
        [`event-${eventId}`]: `${ev.name} allows at most ${ev.maxMembers} member${ev.maxMembers > 1 ? 's' : ''}.`,
      }));
      return;
    }

    const assignedRole =
      Array.isArray(ev.roles) && ev.roles.length > 0
        ? ev.roles[cfg.members.length % ev.roles.length]
        : '';

    setEventConfigs((prev) => ({
      ...prev,
      [eventId]: {
        ...cfg,
        members: [...cfg.members, { participantKey, role: assignedRole }],
      },
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`event-${eventId}`];
      return next;
    });
  };

  const updateMemberRole = (eventId, participantKey, role) => {
    const cfg = eventConfigs[eventId];
    if (!cfg) return;
    setEventConfigs((prev) => ({
      ...prev,
      [eventId]: {
        ...cfg,
        members: cfg.members.map((m) =>
          m.participantKey === participantKey ? { ...m, role } : m
        ),
      },
    }));
  };

  const addParticipant = () => {
    setParticipants((prev) => [...prev, createBlankParticipant(prev.length + 1)]);
  };

  const removeParticipant = (key) => {
    if (participants.length <= 1) return;
    setParticipants((prev) => prev.filter((p) => p.key !== key));
    // Remove from any event member lists cleanly
    setEventConfigs((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((evId) => {
        next[evId] = {
          ...next[evId],
          members: (next[evId].members || []).filter((m) => m.participantKey !== key),
        };
      });
      return next;
    });
  };

  const updateParticipant = (key, field, value) => {
    setParticipants((prev) =>
      prev.map((p) => (p.key === key ? { ...p, [field]: value } : p))
    );
  };

  const validateStep1 = () => {
    const e = {};
    if (!contact.contactName.trim()) e.contactName = 'Contact person name is required.';
    const cleanMob = contact.mobile.replace(/\D/g, '');
    if (!INDIAN_MOBILE_RE.test(cleanMob)) {
      e.mobile = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (!EMAIL_RE.test(contact.email.trim())) {
      e.email = 'Enter a valid email address.';
    }
    if (!contact.collegeName.trim()) e.collegeName = 'College name is required.';
    if (!contact.department.trim()) e.department = 'Department is required.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep2 = () => {
    const e = {};
    if (selectedEventIds.length === 0) {
      e.selectedEvents = 'Please select at least one event to continue.';
      setErrors(e);
      return false;
    }
    for (const evId of selectedEventIds) {
      const ev = eventsById.get(evId);
      const cfg = eventConfigs[evId] || { extraFields: {}, members: [] };
      for (const f of ev.extraFields || []) {
        if (f.required && !String(cfg.extraFields?.[f.key] || '').trim()) {
          e[`event-${evId}`] = `${ev.name}: please fill "${f.label}".`;
          break;
        }
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep3 = () => {
    const e = {};
    const seenIds = new Set();

    participants.forEach((p, idx) => {
      if (!p.fullName.trim()) e[`p-${p.key}-name`] = `Participant ${idx + 1}: full name is required.`;
      if (!INDIAN_MOBILE_RE.test(p.mobile.replace(/\D/g, ''))) {
        e[`p-${p.key}-mobile`] = 'Enter a valid 10-digit Indian mobile number.';
      }
      if (!p.collegeIdNumber.trim()) {
        e[`p-${p.key}-cid`] = 'College ID number is required.';
      } else {
        const idNorm = p.collegeIdNumber.trim().toLowerCase();
        if (seenIds.has(idNorm)) {
          e[`p-${p.key}-cid`] = 'Duplicate college ID number in this list.';
        }
        seenIds.add(idNorm);
      }
    });

    // Check every selected event has its exact required member count & roles
    for (const evId of selectedEventIds) {
      const ev = eventsById.get(evId);
      const members = eventConfigs[evId]?.members || [];
      if (members.length < ev.minMembers) {
        e[`team-${evId}`] = `${ev.name} requires at least ${ev.minMembers} member${ev.minMembers > 1 ? 's' : ''}. Assign participants below.`;
      } else if (ev.teamType !== 'tbc' && members.length > ev.maxMembers) {
        e[`team-${evId}`] = `${ev.name} allows at most ${ev.maxMembers} member${ev.maxMembers > 1 ? 's' : ''}.`;
      } else if (Array.isArray(ev.roles) && ev.roles.length > 0) {
        for (const reqRole of ev.roles) {
          if (!members.some((m) => (m.role || '').toLowerCase() === reqRole.toLowerCase())) {
            e[`team-${evId}`] = `${ev.name}: please assign both ${ev.roles.join(' and ')} roles.`;
            break;
          }
        }
      }
    }

    // Ensure every participant stays <= 3 events
    for (const p of participants) {
      const evs = participantEventMap.get(p.key) || [];
      if (evs.length > maxEvents) {
        e[`p-${p.key}-events`] = 'You can register for a maximum of three events.';
      }
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    setGlobalError('');
    if (step === 1 && validateStep1()) setStep(2);
    else if (step === 2 && validateStep2()) setStep(3);
    else if (step === 3 && validateStep3()) setStep(4);
  };

  const handleSubmit = async () => {
    setGlobalError('');
    if (!acceptedRules) {
      setErrors({ acceptedRules: 'Please tick the box to agree to the General Rules.' });
      return;
    }
    if (!validateStep1() || !validateStep2() || !validateStep3()) {
      setGlobalError('Please review all steps and complete required fields before submitting.');
      return;
    }

    const payload = {
      contactName: contact.contactName.trim(),
      mobile: contact.mobile.replace(/\D/g, ''),
      email: contact.email.trim(),
      collegeName: contact.collegeName.trim(),
      department: contact.department.trim(),
      facultyInCharge: contact.facultyInCharge.trim(),
      acceptedRules: true,
      participants: participants.map((p) => ({
        key: p.key,
        fullName: p.fullName.trim(),
        gender: p.gender,
        mobile: p.mobile.replace(/\D/g, ''),
        collegeIdNumber: p.collegeIdNumber.trim(),
      })),
      eventEntries: selectedEventIds.map((evId) => {
        const cfg = eventConfigs[evId] || { extraFields: {}, members: [] };
        return {
          eventId: evId,
          teamName: cfg.extraFields?.teamName || '',
          extraFields: cfg.extraFields || {},
          members: cfg.members.map((m) => ({
            participantKey: m.participantKey,
            role: m.role || '',
          })),
        };
      }),
    };

    try {
      setSubmitting(true);
      const res = await submitMaruthamRegistration(payload);
      if (res?.success && res?.data?.registrationId) {
        const data = res.data;
        setConfirmation(data);
        onSuccessState?.(true);
        try {
          const qr = await QRCode.toDataURL(data.registrationId, {
            width: 220,
            margin: 1,
            color: { dark: '#14110F', light: '#FAF6EC' },
          });
          setQrDataUrl(qr);
        } catch {}
      } else {
        setGlobalError(res?.message || 'Unable to submit registration.');
      }
    } catch (err) {
      setGlobalError(err.message || 'Server error while saving your registration. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="mv-confirm-card">
        <div className="mv-confirm-card__status">
          <span className="mv-status-pill mv-status-pill--pending">
            PENDING PAYMENT — GATEWAY ACTIVATION AWAITING BANK CREDENTIALS
          </span>
        </div>
        <h3 className="mv-confirm-card__title">Registration Saved — Pending Payment</h3>
        <p className="mv-confirm-card__sub">
          Once bank payment gateway verification is completed, your registration will be confirmed for 29 January 2027.
          Do not treat a pending entry as paid until payment verification completes.
        </p>

        <div className="mv-confirm-card__grid">
          <div className="mv-confirm-card__info">
            <p><strong>Registration ID:</strong> <span className="mv-gold-mono">{confirmation.registrationId}</span></p>
            <p><strong>Payment Order ID:</strong> {confirmation.paymentOrder?.orderId || '—'}</p>
            <p><strong>Participants:</strong> {confirmation.totalParticipants}</p>
            <p><strong>Total Fee:</strong> {MARUTHAM_CONFIG.currencySymbol}{confirmation.amount}</p>
            <p><strong>Payment Status:</strong> Pending Verification</p>
            <p className="mv-confirm-card__reminder">
              Reminder: bring the college ID card and report to the Registration Counter before 9:00 AM on 29 January 2027.
            </p>
          </div>
          {qrDataUrl && (
            <div className="mv-confirm-card__qr">
              <img src={qrDataUrl} alt={`QR code for registration ${confirmation.registrationId}`} />
              <span>{confirmation.registrationId}</span>
            </div>
          )}
        </div>

        <div className="mv-confirm-card__actions">
          <Link to={confirmation.receiptUrl} className="mv-btn mv-btn--primary">
            <Printer size={18} aria-hidden="true" /> View / Download Receipt
          </Link>
          <button
            type="button"
            className="mv-btn mv-btn--outline-dark"
            onClick={() => {
              setConfirmation(null);
              setStep(1);
              setSelectedEventIds([]);
              setEventConfigs({});
              setParticipants([createBlankParticipant(1)]);
              setAcceptedRules(false);
              onSuccessState?.(false);
            }}
          >
            Start Another Registration
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mv-form-card">
      {/* Step indicator */}
      <ol className="mv-steps" aria-label="Registration steps">
        {[
          { num: 1, label: 'College' },
          { num: 2, label: 'Events' },
          { num: 3, label: 'Participants' },
          { num: 4, label: 'Review & Pay' },
        ].map((s) => (
          <li
            key={s.num}
            className={`mv-steps__item ${step === s.num ? 'is-active' : ''} ${step > s.num ? 'is-done' : ''}`}
          >
            <span className="mv-steps__num" aria-hidden="true">
              {step > s.num ? <Check size={14} /> : s.num}
            </span>
            <span className="mv-steps__label">{s.label}</span>
          </li>
        ))}
      </ol>

      {globalError && (
        <div className="mv-inline-alert" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{globalError}</span>
        </div>
      )}

      {/* STEP 1: College & Contact */}
      {step === 1 && (
        <div className="mv-step-panel">
          <h3 className="mv-step-title">Step 1: College and contact details</h3>
          <div className="mv-grid-2">
            <div className="mv-field">
              <label htmlFor="mv-contactName">Contact person name *</label>
              <input
                id="mv-contactName"
                type="text"
                value={contact.contactName}
                onChange={(e) => setContact({ ...contact, contactName: e.target.value })}
                aria-invalid={Boolean(errors.contactName)}
                placeholder="Full name"
              />
              {errors.contactName && <span className="mv-err">{errors.contactName}</span>}
            </div>

            <div className="mv-field">
              <label htmlFor="mv-mobile">Mobile number (10 digits) *</label>
              <input
                id="mv-mobile"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={contact.mobile}
                onChange={(e) => setContact({ ...contact, mobile: e.target.value.replace(/\D/g, '') })}
                aria-invalid={Boolean(errors.mobile)}
                placeholder="10-digit Indian mobile number"
              />
              {errors.mobile && <span className="mv-err">{errors.mobile}</span>}
            </div>

            <div className="mv-field">
              <label htmlFor="mv-email">Email address *</label>
              <input
                id="mv-email"
                type="email"
                value={contact.email}
                onChange={(e) => setContact({ ...contact, email: e.target.value })}
                aria-invalid={Boolean(errors.email)}
                placeholder="Receipt is sent here"
              />
              {errors.email && <span className="mv-err">{errors.email}</span>}
            </div>

            <div className="mv-field">
              <label htmlFor="mv-collegeName">College name *</label>
              <input
                id="mv-collegeName"
                type="text"
                value={contact.collegeName}
                onChange={(e) => setContact({ ...contact, collegeName: e.target.value })}
                aria-invalid={Boolean(errors.collegeName)}
                placeholder="Official college name"
              />
              {errors.collegeName && <span className="mv-err">{errors.collegeName}</span>}
            </div>

            <div className="mv-field">
              <label htmlFor="mv-department">Department *</label>
              <input
                id="mv-department"
                type="text"
                value={contact.department}
                onChange={(e) => setContact({ ...contact, department: e.target.value })}
                aria-invalid={Boolean(errors.department)}
                placeholder="Department name"
              />
              {errors.department && <span className="mv-err">{errors.department}</span>}
            </div>

            <div className="mv-field">
              <label htmlFor="mv-faculty">Faculty / staff in charge (name and mobile)</label>
              <input
                id="mv-faculty"
                type="text"
                value={contact.facultyInCharge}
                onChange={(e) => setContact({ ...contact, facultyInCharge: e.target.value })}
                placeholder="Optional"
              />
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Choose events & extra fields */}
      {step === 2 && (
        <div className="mv-step-panel">
          <h3 className="mv-step-title">Step 2: Choose events</h3>
          <p className="mv-step-sub">
            Tick the competitions your college is entering. Each participant may join up to {maxEvents} events.
          </p>
          {errors.selectedEvents && (
            <div className="mv-inline-alert" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{errors.selectedEvents}</span>
            </div>
          )}

          {groupedCategories.map((group) => (
            <div key={group.category} className="mv-ev-group">
              <h4 className="mv-ev-group__title">{group.category}</h4>
              <div className="mv-ev-checklist">
                {group.items.map((ev) => {
                  const checked = selectedEventIds.includes(ev.id);
                  const cfg = eventConfigs[ev.id] || { extraFields: {}, members: [] };
                  return (
                    <div key={ev.id} className={`mv-ev-option ${checked ? 'is-checked' : ''}`}>
                      <label className="mv-ev-option__label">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleEventSelection(ev.id)}
                        />
                        <span className="mv-ev-option__text">
                          <strong>{ev.name}</strong>
                          <small>{ev.teamSizeLabel} · {ev.duration}</small>
                        </span>
                      </label>

                      {checked && (ev.extraFields?.length > 0 || ev.needsConfirm) && (
                        <div className="mv-ev-panel">
                          {ev.confirmNote && (
                            <p className="mv-confirm-note mv-confirm-note--light">{ev.confirmNote}</p>
                          )}
                          <div className="mv-grid-2">
                            {(ev.extraFields || []).map((f) => (
                              <div key={f.key} className="mv-field">
                                <label htmlFor={`mv-${ev.id}-${f.key}`}>
                                  {f.label} {f.required ? '*' : ''}
                                </label>
                                {f.type === 'select' ? (
                                  <select
                                    id={`mv-${ev.id}-${f.key}`}
                                    value={cfg.extraFields?.[f.key] ?? f.options?.[0] ?? ''}
                                    onChange={(e) => updateExtraField(ev.id, f.key, e.target.value)}
                                  >
                                    {(f.options || []).map((opt) => (
                                      <option key={opt} value={opt}>{opt}</option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    id={`mv-${ev.id}-${f.key}`}
                                    type={f.type === 'url' ? 'url' : 'text'}
                                    placeholder={f.placeholder || ''}
                                    value={cfg.extraFields?.[f.key] || ''}
                                    onChange={(e) => updateExtraField(ev.id, f.key, e.target.value)}
                                  />
                                )}
                              </div>
                            ))}
                          </div>
                          {errors[`event-${ev.id}`] && (
                            <span className="mv-err">{errors[`event-${ev.id}`]}</span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* STEP 3: Participants & Team Assignments */}
      {step === 3 && (
        <div className="mv-step-panel">
          <div className="mv-step-header-row">
            <div>
              <h3 className="mv-step-title">Step 3: Participants & event teams</h3>
              <p className="mv-step-sub">
                Add every unique participant once ({MARUTHAM_CONFIG.currencySymbol}{fee} per person). Assign them to up to {maxEvents} events below.
              </p>
            </div>
            <button type="button" className="mv-btn mv-btn--outline-dark" onClick={addParticipant}>
              <Plus size={16} aria-hidden="true" /> Add Participant
            </button>
          </div>

          <div className="mv-participants-list">
            {participants.map((p, idx) => {
              const count = (participantEventMap.get(p.key) || []).length;
              return (
                <div key={p.key} className="mv-participant-card">
                  <div className="mv-participant-card__head">
                    <strong>Participant {idx + 1}</strong>
                    <span className={`mv-count-badge ${count >= maxEvents ? 'is-max' : ''}`}>
                      {count} / {maxEvents} events
                    </span>
                    {participants.length > 1 && (
                      <button
                        type="button"
                        className="mv-icon-btn"
                        onClick={() => removeParticipant(p.key)}
                        aria-label={`Remove Participant ${idx + 1}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                  <div className="mv-grid-2">
                    <div className="mv-field">
                      <label htmlFor={`p-name-${p.key}`}>Full name *</label>
                      <input
                        id={`p-name-${p.key}`}
                        type="text"
                        value={p.fullName}
                        onChange={(e) => updateParticipant(p.key, 'fullName', e.target.value)}
                        placeholder="Student full name"
                      />
                      {errors[`p-${p.key}-name`] && <span className="mv-err">{errors[`p-${p.key}-name`]}</span>}
                    </div>
                    <div className="mv-field">
                      <label htmlFor={`p-gender-${p.key}`}>Gender</label>
                      <select
                        id={`p-gender-${p.key}`}
                        value={p.gender}
                        onChange={(e) => updateParticipant(p.key, 'gender', e.target.value)}
                      >
                        <option value="Female">Female</option>
                        <option value="Male">Male</option>
                        <option value="Other">Other</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                    </div>
                    <div className="mv-field">
                      <label htmlFor={`p-mob-${p.key}`}>Mobile number *</label>
                      <input
                        id={`p-mob-${p.key}`}
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={p.mobile}
                        onChange={(e) => updateParticipant(p.key, 'mobile', e.target.value.replace(/\D/g, ''))}
                        placeholder="10 digits"
                      />
                      {errors[`p-${p.key}-mobile`] && <span className="mv-err">{errors[`p-${p.key}-mobile`]}</span>}
                    </div>
                    <div className="mv-field">
                      <label htmlFor={`p-cid-${p.key}`}>College ID number *</label>
                      <input
                        id={`p-cid-${p.key}`}
                        type="text"
                        value={p.collegeIdNumber}
                        onChange={(e) => updateParticipant(p.key, 'collegeIdNumber', e.target.value)}
                        placeholder="Student ID / Roll No"
                      />
                      {errors[`p-${p.key}-cid`] && <span className="mv-err">{errors[`p-${p.key}-cid`]}</span>}
                    </div>
                  </div>
                  {errors[`p-${p.key}-events`] && <span className="mv-err">{errors[`p-${p.key}-events`]}</span>}
                </div>
              );
            })}
          </div>

          <h4 className="mv-ev-group__title" style={{ marginTop: 28 }}>
            Assign participants to selected events
          </h4>
          <div className="mv-team-assign-list">
            {selectedEventIds.map((evId) => {
              const ev = eventsById.get(evId);
              if (!ev) return null;
              const members = eventConfigs[evId]?.members || [];
              return (
                <div key={evId} className="mv-team-panel">
                  <div className="mv-team-panel__head">
                    <div>
                      <strong>{ev.name}</strong>
                      <small>{ev.teamSizeLabel}</small>
                    </div>
                    <span className="mv-count-badge">
                      {members.length} selected{ev.teamType !== 'tbc' ? ` (${ev.minMembers === ev.maxMembers ? ev.minMembers : `${ev.minMembers}–${ev.maxMembers}`})` : ' [TBC]'}
                    </span>
                  </div>

                  <div className="mv-assign-chips">
                    {participants.map((p, idx) => {
                      const labelName = p.fullName.trim() || `Participant ${idx + 1}`;
                      const memberEntry = members.find((m) => m.participantKey === p.key);
                      const isIn = Boolean(memberEntry);
                      return (
                        <div key={p.key} className={`mv-assign-item ${isIn ? 'is-in' : ''}`}>
                          <label className="mv-assign-item__check">
                            <input
                              type="checkbox"
                              checked={isIn}
                              onChange={() => toggleMemberInEvent(evId, p.key)}
                            />
                            <span>{labelName}</span>
                          </label>
                          {isIn && Array.isArray(ev.roles) && ev.roles.length > 0 && (
                            <select
                              aria-label={`Role for ${labelName} in ${ev.name}`}
                              value={memberEntry.role || ev.roles[0]}
                              onChange={(e) => updateMemberRole(evId, p.key, e.target.value)}
                              className="mv-role-select"
                            >
                              {ev.roles.map((r) => (
                                <option key={r} value={r}>{r}</option>
                              ))}
                            </select>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {(errors[`event-${evId}`] || errors[`team-${evId}`]) && (
                    <span className="mv-err">{errors[`event-${evId}`] || errors[`team-${evId}`]}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 4: Review & Pay */}
      {step === 4 && (
        <div className="mv-step-panel">
          <h3 className="mv-step-title">Step 4: Review and pay</h3>

          <div className="mv-review-card">
            <div className="mv-review-block">
              <h4>College & Contact</h4>
              <p><strong>{contact.collegeName}</strong> — {contact.department}</p>
              <p>{contact.contactName} · {contact.mobile} · {contact.email}</p>
              {contact.facultyInCharge && <p>Faculty in charge: {contact.facultyInCharge}</p>}
            </div>

            <div className="mv-review-block">
              <h4>Selected Events ({selectedEventIds.length})</h4>
              <ul>
                {selectedEventIds.map((evId) => {
                  const ev = eventsById.get(evId);
                  const cfg = eventConfigs[evId] || { members: [], extraFields: {} };
                  const names = (cfg.members || [])
                    .map((m) => {
                      const p = participants.find((x) => x.key === m.participantKey);
                      return `${p?.fullName || 'Participant'}${m.role ? ` (${m.role})` : ''}`;
                    })
                    .join(', ');
                  return (
                    <li key={evId}>
                      <strong>{ev?.name}</strong>
                      {cfg.extraFields?.teamName ? ` — Team: ${cfg.extraFields.teamName}` : ''}
                      <div className="mv-review-members">{names || 'No members assigned'}</div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="mv-review-block">
              <h4>Participants ({participants.length})</h4>
              <ul>
                {participants.map((p) => (
                  <li key={p.key}>
                    {p.fullName} ({p.collegeIdNumber}) · {p.mobile}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mv-review-total">
              <span>Total Payable ({participants.length} × {MARUTHAM_CONFIG.currencySymbol}{fee})</span>
              <strong>{MARUTHAM_CONFIG.currencySymbol}{totalAmount}</strong>
            </div>
          </div>

          <div className="mv-gateway-notice">
            <ShieldCheck size={18} aria-hidden="true" />
            <div>
              <strong>Payment Gateway Status:</strong> Online payment gateway activation is pending bank merchant credentials.
              Submitting now creates a <em>pending</em> registration order with a unique ID (`MV27-XXXX`). Your registration will
              be confirmed only after verified payment confirmation.
            </div>
          </div>

          <label className="mv-agree-check">
            <input
              type="checkbox"
              checked={acceptedRules}
              onChange={(e) => {
                setAcceptedRules(e.target.checked);
                setErrors((prev) => {
                  const next = { ...prev };
                  delete next.acceptedRules;
                  return next;
                });
              }}
            />
            <span>I have read and agree to the General Rules.</span>
          </label>
          {errors.acceptedRules && <span className="mv-err">{errors.acceptedRules}</span>}
        </div>
      )}

      {/* Sticky Total Bar & Navigation */}
      <div className="mv-form-sticky-bar">
        <div className="mv-form-sticky-bar__total">
          <span>{participants.length} participant{participants.length === 1 ? '' : 's'} × {MARUTHAM_CONFIG.currencySymbol}{fee}</span>
          <strong>{MARUTHAM_CONFIG.currencySymbol}{totalAmount}</strong>
        </div>

        <div className="mv-form-sticky-bar__btns">
          {step > 1 && (
            <button
              type="button"
              className="mv-btn mv-btn--outline-dark"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ArrowLeft size={16} aria-hidden="true" /> Back
            </button>
          )}
          {step < 4 ? (
            <button type="button" className="mv-btn mv-btn--primary" onClick={handleNext}>
              Continue <ArrowRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              className="mv-btn mv-btn--primary"
              disabled={submitting}
              onClick={handleSubmit}
            >
              {submitting ? 'Submitting...' : `Pay ${MARUTHAM_CONFIG.currencySymbol} ${totalAmount}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default MaruthamRegistrationForm;
