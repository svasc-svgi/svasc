import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  Plus,
  Trash2,
  AlertCircle,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  Info,
} from 'lucide-react';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';
import { submitMaruthamRegistration } from '../../services/maruthamService';

const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const YEARS_OF_STUDY = [
  'I Year UG',
  'II Year UG',
  'III Year UG',
  'IV Year UG',
  'I Year PG',
  'II Year PG',
  'Research Scholar',
];

const createBlankParticipant = (idx) => ({
  key: `p-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
  fullName: '',
  gender: 'Female',
  mobile: '',
  collegeIdNumber: '',
});

const generateIdempotencyKey = () =>
  `mv27-${Date.now()}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 6)}`;

const MaruthamRegistrationForm = ({ events, preselectedEventId }) => {
  const navigate = useNavigate();
  const fee = MARUTHAM_CONFIG.feePerParticipant;
  const maxEvents = MARUTHAM_CONFIG.maxEventsPerParticipant;
  const idempotencyKeyRef = useRef(generateIdempotencyKey());
  const topRef = useRef(null);

  const [step, setStep] = useState(1);
  const [contact, setContact] = useState({
    contactName: '',
    collegeName: '',
    department: '',
    yearOfStudy: '',
    mobile: '',
    email: '',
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
  }, [preselectedEventId, eventsById]);

  const participantEventMap = useMemo(() => {
    const map = new Map();
    for (const p of participants) map.set(p.key, []);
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

  const totalAmount = participants.length * fee;

  const scrollToFormTop = () => {
    if (topRef.current) topRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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

  const updateParticipant = (key, field, value) => {
    setParticipants((prev) =>
      prev.map((p) => (p.key === key ? { ...p, [field]: value } : p))
    );
  };

  const addParticipant = () => {
    setParticipants((prev) => [...prev, createBlankParticipant(prev.length + 1)]);
  };

  const removeParticipant = (key) => {
    if (participants.length <= 1) return;
    setParticipants((prev) => prev.filter((p) => p.key !== key));
    setEventConfigs((prev) => {
      const next = {};
      for (const [evId, cfg] of Object.entries(prev)) {
        next[evId] = {
          ...cfg,
          members: (cfg.members || []).filter((m) => m.participantKey !== key),
        };
      }
      return next;
    });
  };

  const syncLeadAsParticipant = () => {
    setParticipants((prev) => {
      if (prev.length === 0) return prev;
      const first = prev[0];
      if (!first.fullName && contact.contactName) {
        return [
          {
            ...first,
            fullName: contact.contactName,
            mobile: contact.mobile.replace(/\D/g, ''),
          },
          ...prev.slice(1),
        ];
      }
      return prev;
    });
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

    const currentEvents = participantEventMap.get(participantKey) || [];
    if (currentEvents.length >= maxEvents) {
      setErrors((prev) => ({
        ...prev,
        [`event-${eventId}`]: 'You can register for a maximum of three events per participant.',
      }));
      return;
    }
    if (ev.teamType !== 'tbc' && cfg.members.length >= ev.maxMembers) {
      setErrors((prev) => ({
        ...prev,
        [`event-${eventId}`]: `${ev.name} allows at most ${ev.maxMembers} member${ev.maxMembers > 1 ? 's' : ''}.`,
      }));
      return;
    }

    const defaultRole = Array.isArray(ev.roles) && ev.roles.length > 0
      ? ev.roles[cfg.members.length % ev.roles.length]
      : '';

    setEventConfigs((prev) => ({
      ...prev,
      [eventId]: {
        ...cfg,
        members: [...cfg.members, { participantKey, role: defaultRole }],
      },
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`event-${eventId}`];
      return next;
    });
  };

  const updateMemberRole = (eventId, participantKey, role) => {
    setEventConfigs((prev) => {
      const cfg = prev[eventId] || { extraFields: {}, members: [] };
      return {
        ...prev,
        [eventId]: {
          ...cfg,
          members: cfg.members.map((m) =>
            m.participantKey === participantKey ? { ...m, role } : m
          ),
        },
      };
    });
  };

  const validateStep1 = () => {
    const e = {};
    if (!contact.contactName.trim()) e.contactName = 'Enter student / contact person full name.';
    if (!contact.collegeName.trim()) e.collegeName = 'Enter your college name.';
    if (!contact.department.trim()) e.department = 'Enter your department.';
    if (!contact.yearOfStudy) e.yearOfStudy = 'Select your year of study.';
    if (!INDIAN_MOBILE_RE.test(contact.mobile.replace(/\D/g, ''))) {
      e.mobile = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (!EMAIL_RE.test(contact.email.trim())) e.email = 'Enter a valid email address.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep2 = () => {
    const e = {};
    if (selectedEventIds.length === 0) {
      e.selectedEvents = 'Select at least one competition to proceed.';
    }
    for (const evId of selectedEventIds) {
      const ev = eventsById.get(evId);
      const extra = eventConfigs[evId]?.extraFields || {};
      for (const f of ev?.extraFields || []) {
        if (f.required && !String(extra[f.key] || '').trim()) {
          e[`extra-${evId}-${f.key}`] = `${f.label} is required for ${ev.name}.`;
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
      if (!p.fullName.trim()) e[`p-name-${p.key}`] = `Participant ${idx + 1}: name required.`;
      if (!INDIAN_MOBILE_RE.test(p.mobile.replace(/\D/g, ''))) {
        e[`p-mobile-${p.key}`] = 'Valid 10-digit Indian mobile required.';
      }
      if (!p.collegeIdNumber.trim()) {
        e[`p-id-${p.key}`] = 'College ID number required.';
      } else {
        const norm = p.collegeIdNumber.trim().toLowerCase();
        if (seenIds.has(norm)) {
          e[`p-id-${p.key}`] = 'Duplicate college ID in participant list.';
        }
        seenIds.add(norm);
      }
    });

    for (const evId of selectedEventIds) {
      const ev = eventsById.get(evId);
      const members = eventConfigs[evId]?.members || [];
      if (members.length < ev.minMembers) {
        e[`event-${evId}`] = `${ev.name} requires at least ${ev.minMembers} member${ev.minMembers > 1 ? 's' : ''}.`;
      } else if (ev.teamType !== 'tbc' && members.length > ev.maxMembers) {
        e[`event-${evId}`] = `${ev.name} allows at most ${ev.maxMembers} member${ev.maxMembers > 1 ? 's' : ''}.`;
      } else if (Array.isArray(ev.roles) && ev.roles.length > 0) {
        for (const reqRole of ev.roles) {
          const has = members.some((m) => String(m.role || '').toLowerCase() === reqRole.toLowerCase());
          if (!has) {
            e[`event-${evId}`] = `${ev.name} requires assigning both roles: ${ev.roles.join(' and ')}.`;
          }
        }
      }
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    setGlobalError('');
    if (step === 1 && validateStep1()) {
      syncLeadAsParticipant();
      setStep(2);
      scrollToFormTop();
    } else if (step === 2 && validateStep2()) {
      setStep(3);
      scrollToFormTop();
    } else if (step === 3 && validateStep3()) {
      setStep(4);
      scrollToFormTop();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGlobalError('');
    if (!validateStep1()) { setStep(1); return; }
    if (!validateStep2()) { setStep(2); return; }
    if (!validateStep3()) { setStep(3); return; }
    if (!acceptedRules) {
      setErrors({ acceptedRules: 'Please confirm that you have read and agree to the General Rules.' });
      return;
    }

    const payload = {
      contactName: contact.contactName.trim(),
      collegeName: contact.collegeName.trim(),
      department: contact.department.trim(),
      yearOfStudy: contact.yearOfStudy,
      mobile: contact.mobile.replace(/\D/g, ''),
      email: contact.email.trim().toLowerCase(),
      facultyInCharge: contact.facultyInCharge.trim(),
      acceptedRules: true,
      idempotencyKey: idempotencyKeyRef.current,
      participants: participants.map((p) => ({
        key: p.key,
        fullName: p.fullName.trim(),
        gender: p.gender,
        mobile: p.mobile.replace(/\D/g, ''),
        collegeIdNumber: p.collegeIdNumber.trim(),
      })),
      eventEntries: selectedEventIds.map((evId) => ({
        eventId: evId,
        teamName: eventConfigs[evId]?.extraFields?.teamName || '',
        extraFields: eventConfigs[evId]?.extraFields || {},
        members: (eventConfigs[evId]?.members || []).map((m) => ({
          participantKey: m.participantKey,
          role: m.role || '',
        })),
      })),
    };

    try {
      setSubmitting(true);
      const res = await submitMaruthamRegistration(payload, idempotencyKeyRef.current);
      const regData = res?.data;
      if (regData?.registrationId) {
        try {
          sessionStorage.setItem(`mv_contact_${regData.registrationId}`, payload.mobile);
        } catch {}
        navigate(`/marutham/receipt/${encodeURIComponent(regData.registrationId)}`, {
          replace: true,
        });
      } else {
        setGlobalError(res?.message || 'Unexpected response while saving registration.');
      }
    } catch (err) {
      const apiErrors = err?.response?.data?.errors;
      if (apiErrors && typeof apiErrors === 'object') setErrors(apiErrors);
      setGlobalError(
        err?.response?.data?.message || err?.message || 'Could not submit registration. Please try again.'
      );
      scrollToFormTop();
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = [
    { num: 1, label: 'Student & College' },
    { num: 2, label: 'Select Events' },
    { num: 3, label: 'Team & Members' },
    { num: 4, label: 'Review & Proceed' },
  ];

  return (
    <div ref={topRef}>
      {/* Stepper */}
      <div className="mv-stepper" role="tablist" aria-label="Registration steps">
        {stepLabels.map((s) => (
          <button
            key={s.num}
            type="button"
            role="tab"
            aria-selected={step === s.num}
            className={`mv-stepper__btn ${step === s.num ? 'is-active' : step > s.num ? 'is-done' : ''}`}
            onClick={() => {
              if (s.num < step) {
                setErrors({});
                setGlobalError('');
                setStep(s.num);
              }
            }}
          >
            <span>{step > s.num ? <Check size={14} aria-hidden="true" /> : s.num}</span>
            <span>{s.label}</span>
          </button>
        ))}
      </div>

      <form className="mv-form-card" onSubmit={handleSubmit} noValidate>
        {globalError && (
          <div className="mv-inline-alert" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{globalError}</span>
          </div>
        )}

        {/* STEP 1: Student & College Info */}
        {step === 1 && (
          <div className="mv-form-step">
            <h3>Step 1: Student &amp; College Details</h3>
            <p className="mv-form-step__hint">
              Enter the primary student / coordinator contact details for your college registration.
            </p>

            <div className="mv-form-grid">
              <div className="mv-field">
                <label htmlFor="mv-contact-name">Student Full Name *</label>
                <input
                  id="mv-contact-name"
                  type="text"
                  value={contact.contactName}
                  onChange={(e) => setContact({ ...contact, contactName: e.target.value })}
                  placeholder="Enter full name"
                />
                {errors.contactName && <span className="mv-field__err">{errors.contactName}</span>}
              </div>

              <div className="mv-field">
                <label htmlFor="mv-college-name">College Name *</label>
                <input
                  id="mv-college-name"
                  type="text"
                  value={contact.collegeName}
                  onChange={(e) => setContact({ ...contact, collegeName: e.target.value })}
                  placeholder="Full name of your college"
                />
                {errors.collegeName && <span className="mv-field__err">{errors.collegeName}</span>}
              </div>

              <div className="mv-field">
                <label htmlFor="mv-department">Department *</label>
                <input
                  id="mv-department"
                  type="text"
                  value={contact.department}
                  onChange={(e) => setContact({ ...contact, department: e.target.value })}
                  placeholder="e.g., B.Sc Computer Science"
                />
                {errors.department && <span className="mv-field__err">{errors.department}</span>}
              </div>

              <div className="mv-field">
                <label htmlFor="mv-year-study">Year of Study *</label>
                <select
                  id="mv-year-study"
                  value={contact.yearOfStudy}
                  onChange={(e) => setContact({ ...contact, yearOfStudy: e.target.value })}
                >
                  <option value="">Select year of study</option>
                  {YEARS_OF_STUDY.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                {errors.yearOfStudy && <span className="mv-field__err">{errors.yearOfStudy}</span>}
              </div>

              <div className="mv-field">
                <label htmlFor="mv-mobile">Mobile Number (10 digits) *</label>
                <input
                  id="mv-mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={contact.mobile}
                  onChange={(e) => setContact({ ...contact, mobile: e.target.value.replace(/\D/g, '') })}
                  placeholder="9876543210"
                />
                {errors.mobile && <span className="mv-field__err">{errors.mobile}</span>}
              </div>

              <div className="mv-field">
                <label htmlFor="mv-email">Email Address *</label>
                <input
                  id="mv-email"
                  type="email"
                  value={contact.email}
                  onChange={(e) => setContact({ ...contact, email: e.target.value })}
                  placeholder="student@college.edu"
                />
                {errors.email && <span className="mv-field__err">{errors.email}</span>}
              </div>

              <div className="mv-field mv-field--full">
                <label htmlFor="mv-faculty">Faculty In-Charge (Optional)</label>
                <input
                  id="mv-faculty"
                  type="text"
                  value={contact.facultyInCharge}
                  onChange={(e) => setContact({ ...contact, facultyInCharge: e.target.value })}
                  placeholder="Staff coordinator name from your college (if applicable)"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Choose Competitions & Extra Fields */}
        {step === 2 && (
          <div className="mv-form-step">
            <h3>Step 2: Select Competitions</h3>
            <p className="mv-form-step__hint">
              Select all competitions you or your college team wish to participate in. Each unique participant can enter up to {maxEvents} events.
            </p>
            {errors.selectedEvents && (
              <div className="mv-inline-alert" role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <span>{errors.selectedEvents}</span>
              </div>
            )}

            {groupedCategories.map((group) => (
              <div key={group.category} className="mv-cat-group">
                <h4 className="mv-cat-group__title">{group.category}</h4>
                <div className="mv-event-check-grid">
                  {group.items.map((ev) => {
                    const checked = selectedEventIds.includes(ev.id);
                    return (
                      <label
                        key={ev.id}
                        className={`mv-event-check ${checked ? 'is-selected' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleEventSelection(ev.id)}
                        />
                        <span>
                          <strong>{ev.name}</strong>
                          <small>{ev.teamSizeLabel} · {ev.duration}</small>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}

            {selectedEventIds.length > 0 && (
              <div style={{ marginTop: 24 }}>
                <h4 style={{ margin: '0 0 12px', color: '#0b1c2d', fontSize: 17 }}>
                  Event-Specific Details
                </h4>
                {selectedEventIds.map((evId) => {
                  const ev = eventsById.get(evId);
                  if (!ev || !ev.extraFields?.length) return null;
                  const extra = eventConfigs[evId]?.extraFields || {};
                  return (
                    <div key={evId} className="mv-assign-panel">
                      <div className="mv-assign-panel__head">
                        <h4>{ev.name}</h4>
                        <span style={{ fontSize: 12.5, color: '#64748b' }}>{ev.teamSizeLabel}</span>
                      </div>
                      <div className="mv-form-grid">
                        {ev.extraFields.map((f) => (
                          <div key={f.key} className="mv-field">
                            <label htmlFor={`extra-${evId}-${f.key}`}>
                              {f.label} {f.required ? '*' : ''}
                            </label>
                            {f.options ? (
                              <select
                                id={`extra-${evId}-${f.key}`}
                                value={extra[f.key] || ''}
                                onChange={(e) => updateExtraField(evId, f.key, e.target.value)}
                              >
                                {f.options.map((opt) => (
                                  <option key={opt} value={opt}>{opt}</option>
                                ))}
                              </select>
                            ) : (
                              <input
                                id={`extra-${evId}-${f.key}`}
                                type={f.type || 'text'}
                                placeholder={f.placeholder || ''}
                                value={extra[f.key] || ''}
                                onChange={(e) => updateExtraField(evId, f.key, e.target.value)}
                              />
                            )}
                            {errors[`extra-${evId}-${f.key}`] && (
                              <span className="mv-field__err">{errors[`extra-${evId}-${f.key}`]}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* STEP 3: Unique Participants & Assign to Selected Competitions */}
        {step === 3 && (
          <div className="mv-form-step">
            <h3>Step 3: Participants &amp; Team Assignment</h3>
            <p className="mv-form-step__hint">
              Add each unique participant once (fee = ₹{fee} per unique participant, up to {maxEvents} events each), then tap names below each competition to build teams.
            </p>

            {participants.map((p, idx) => {
              const evCount = (participantEventMap.get(p.key) || []).length;
              return (
                <div key={p.key} className="mv-participant-card">
                  <div className="mv-participant-card__head">
                    <h4>
                      Participant {idx + 1}{' '}
                      <small style={{ color: evCount >= maxEvents ? '#b45309' : '#64748b', fontWeight: 500 }}>
                        ({evCount}/{maxEvents} events assigned)
                      </small>
                    </h4>
                    {participants.length > 1 && (
                      <button
                        type="button"
                        className="mv-btn-icon-danger"
                        onClick={() => removeParticipant(p.key)}
                      >
                        <Trash2 size={14} aria-hidden="true" /> Remove
                      </button>
                    )}
                  </div>

                  <div className="mv-form-grid">
                    <div className="mv-field">
                      <label htmlFor={`p-name-${p.key}`}>Full Name *</label>
                      <input
                        id={`p-name-${p.key}`}
                        type="text"
                        value={p.fullName}
                        onChange={(e) => updateParticipant(p.key, 'fullName', e.target.value)}
                        placeholder="Student full name"
                      />
                      {errors[`p-name-${p.key}`] && (
                        <span className="mv-field__err">{errors[`p-name-${p.key}`]}</span>
                      )}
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
                      </select>
                    </div>

                    <div className="mv-field">
                      <label htmlFor={`p-mobile-${p.key}`}>Mobile Number *</label>
                      <input
                        id={`p-mobile-${p.key}`}
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={p.mobile}
                        onChange={(e) =>
                          updateParticipant(p.key, 'mobile', e.target.value.replace(/\D/g, ''))
                        }
                        placeholder="10-digit mobile"
                      />
                      {errors[`p-mobile-${p.key}`] && (
                        <span className="mv-field__err">{errors[`p-mobile-${p.key}`]}</span>
                      )}
                    </div>

                    <div className="mv-field">
                      <label htmlFor={`p-id-${p.key}`}>College ID / Register Number *</label>
                      <input
                        id={`p-id-${p.key}`}
                        type="text"
                        value={p.collegeIdNumber}
                        onChange={(e) => updateParticipant(p.key, 'collegeIdNumber', e.target.value)}
                        placeholder="ID card number"
                      />
                      {errors[`p-id-${p.key}`] && (
                        <span className="mv-field__err">{errors[`p-id-${p.key}`]}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              className="mv-btn mv-btn--outline-navy"
              onClick={addParticipant}
              style={{ marginBottom: 26 }}
            >
              <Plus size={16} aria-hidden="true" /> Add Another Participant
            </button>

            <h4 style={{ margin: '0 0 12px', color: '#0b1c2d', fontSize: 17 }}>
              Assign Members to Selected Competitions
            </h4>

            {selectedEventIds.map((evId) => {
              const ev = eventsById.get(evId);
              if (!ev) return null;
              const members = eventConfigs[evId]?.members || [];
              return (
                <div key={evId} className="mv-assign-panel">
                  <div className="mv-assign-panel__head">
                    <h4>{ev.name}</h4>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#003366' }}>
                      {members.length} selected · {ev.teamSizeLabel}
                    </span>
                  </div>
                  {errors[`event-${evId}`] && (
                    <div className="mv-inline-alert" role="alert" style={{ marginBottom: 10 }}>
                      <AlertCircle size={16} aria-hidden="true" />
                      <span>{errors[`event-${evId}`]}</span>
                    </div>
                  )}
                  <div className="mv-member-pills">
                    {participants.map((p, idx) => {
                      const picked = members.some((m) => m.participantKey === p.key);
                      const label = p.fullName.trim() || `Participant ${idx + 1}`;
                      return (
                        <button
                          key={p.key}
                          type="button"
                          className={`mv-member-chip ${picked ? 'is-picked' : ''}`}
                          onClick={() => toggleMemberInEvent(evId, p.key)}
                        >
                          {picked ? <Check size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {Array.isArray(ev.roles) && ev.roles.length > 0 && members.length > 0 && (
                    <div style={{ marginTop: 12 }}>
                      <small style={{ color: '#4b5563', fontWeight: 600 }}>
                        Assign roles ({ev.roles.join(' / ')}):
                      </small>
                      {members.map((m) => {
                        const found = participants.find((p) => p.key === m.participantKey);
                        return (
                          <div key={m.participantKey} className="mv-role-row">
                            <span style={{ fontWeight: 600, fontSize: 14 }}>
                              {found?.fullName || 'Participant'}
                            </span>
                            <select
                              value={m.role || ev.roles[0]}
                              onChange={(e) => updateMemberRole(evId, m.participantKey, e.target.value)}
                              style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
                            >
                              {ev.roles.map((r) => (
                                <option key={r} value={r}>{r}</option>
                              ))}
                            </select>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* STEP 4: Review & Submit (Pending Payment) */}
        {step === 4 && (
          <div className="mv-form-step">
            <h3>Step 4: Review &amp; Proceed to Payment</h3>
            <p className="mv-form-step__hint">
              Double-check all details before saving your registration.
            </p>

            <div className="mv-info-banner" role="note">
              <Info size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>Payment Gateway Notice:</strong> Bank merchant credentials are currently pending activation. Submitting now securely saves your registration as <strong>PENDING PAYMENT</strong>. Your permanent Event ID (e.g., <code>MAR-2026-000001</code>) and confirmation screen will unlock automatically only after verified payment success.
              </span>
            </div>

            <div className="mv-review-box">
              <h4>Student &amp; College Details</h4>
              <p><strong>Name:</strong> {contact.contactName}</p>
              <p><strong>College:</strong> {contact.collegeName}</p>
              <p><strong>Department &amp; Year:</strong> {contact.department} · {contact.yearOfStudy}</p>
              <p><strong>Mobile / Email:</strong> {contact.mobile} · {contact.email}</p>
              {contact.facultyInCharge && <p><strong>Faculty In-Charge:</strong> {contact.facultyInCharge}</p>}
            </div>

            <div className="mv-review-box">
              <h4>Selected Competitions ({selectedEventIds.length})</h4>
              {selectedEventIds.map((evId) => {
                const ev = eventsById.get(evId);
                const cfg = eventConfigs[evId] || { members: [], extraFields: {} };
                const memberNames = (cfg.members || [])
                  .map((m) => {
                    const p = participants.find((pt) => pt.key === m.participantKey);
                    return m.role ? `${p?.fullName} (${m.role})` : p?.fullName;
                  })
                  .filter(Boolean)
                  .join(', ');
                return (
                  <p key={evId}>
                    <strong>{ev?.name}:</strong> {memberNames}
                  </p>
                );
              })}
            </div>

            <div className="mv-review-box">
              <h4>Fee Summary</h4>
              <p>
                {participants.length} unique participant{participants.length > 1 ? 's' : ''} × ₹{fee} ={' '}
                <strong style={{ color: '#0b1c2d', fontSize: 18 }}>₹{totalAmount}</strong>
              </p>
            </div>

            <label className="mv-rules-agree">
              <input
                type="checkbox"
                checked={acceptedRules}
                onChange={(e) => {
                  setAcceptedRules(e.target.checked);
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
                I confirm that all student and college details are accurate and that all participants have read and agree to the <strong>Marutham – Vibrance 27</strong> General Rules.
              </span>
            </label>
            {errors.acceptedRules && <span className="mv-field__err">{errors.acceptedRules}</span>}
          </div>
        )}

        {/* Sticky Fee & Navigation Bar */}
        <div className="mv-form-sticky-bar">
          <div className="mv-form-sticky-bar__total">
            <small>{participants.length} participant{participants.length > 1 ? 's' : ''} × ₹{fee}</small>
            <strong>₹{totalAmount}</strong>
          </div>
          <div className="mv-form-sticky-bar__btns">
            {step > 1 && (
              <button
                type="button"
                className="mv-btn mv-btn--outline-light"
                onClick={() => { setErrors({}); setGlobalError(''); setStep((s) => s - 1); scrollToFormTop(); }}
              >
                <ArrowLeft size={16} aria-hidden="true" /> Back
              </button>
            )}
            {step < 4 ? (
              <button type="button" className="mv-btn mv-btn--primary" onClick={handleNext}>
                Next Step <ArrowRight size={16} aria-hidden="true" />
              </button>
            ) : (
              <button type="submit" className="mv-btn mv-btn--primary" disabled={submitting}>
                <ShieldCheck size={17} aria-hidden="true" />
                {submitting ? 'Saving Registration...' : `Save & Proceed (₹${totalAmount})`}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
};

export default MaruthamRegistrationForm;
