import React, { useState, useEffect, useMemo } from 'react';
import { CheckCircle2, ArrowRight, ArrowLeft, Loader2 } from 'lucide-react';
import {
  getVerifiedChatPrograms,
  submitChatbotEnquiry
} from '../../services/chatbotService';
import styles from './ChatbotWidget.module.css';

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

const QUALIFICATION_OPTIONS = [
  '12th Standard / HSC Completed',
  '12th Standard Appearing',
  'Undergraduate Degree (for PG)',
  'Postgraduate Degree (for Ph.D)',
  'Diploma / Lateral Entry'
];

const AdmissionEnquiryFlow = ({
  sessionId,
  visitorId,
  initialMobile = '',
  onCancel,
  onSuccess
}) => {
  const [step, setStep] = useState(1); // 1: Name, 2: Mobile, 3: Course, 4: Qualification, 5: Review, 6: Success
  const [editingFromReview, setEditingFromReview] = useState(false);

  const [studentName, setStudentName] = useState('');
  const [mobile, setMobile] = useState(initialMobile.replace(/\D/g, '').slice(0, 10));
  const [course, setCourse] = useState('');
  const [department, setDepartment] = useState('');
  const [qualification, setQualification] = useState('');
  const [consent, setConsent] = useState(true);
  const [courseFilter, setCourseFilter] = useState('');

  const [programs, setPrograms] = useState([]);
  const [programsLoading, setProgramsLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    let mounted = true;
    getVerifiedChatPrograms()
      .then((res) => {
        if (!mounted) return;
        const flat = res?.data?.flat || [];
        setPrograms(flat);
      })
      .catch(() => {
        if (mounted) setPrograms([]);
      })
      .finally(() => {
        if (mounted) setProgramsLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const filteredPrograms = useMemo(() => {
    const q = courseFilter.trim().toLowerCase();
    if (!q) return programs;
    return programs.filter((p) =>
      p.title.toLowerCase().includes(q) ||
      (p.department || '').toLowerCase().includes(q) ||
      (p.programType || '').toLowerCase().includes(q)
    );
  }, [programs, courseFilter]);

  const advanceOrReturnToReview = (nextStep) => {
    setError('');
    if (editingFromReview) {
      setEditingFromReview(false);
      setStep(5);
    } else {
      setStep(nextStep);
    }
  };

  const handleNextName = (e) => {
    e.preventDefault();
    if (studentName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    advanceOrReturnToReview(2);
  };

  const handleNextMobile = (e) => {
    e.preventDefault();
    if (!INDIAN_MOBILE_REGEX.test(mobile)) {
      setError('Please enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    advanceOrReturnToReview(3);
  };

  const handleNextCourse = () => {
    if (!course) {
      setError('Please select a course to continue.');
      return;
    }
    advanceOrReturnToReview(4);
  };

  const handleNextQualification = (qual) => {
    setQualification(qual);
    advanceOrReturnToReview(5);
  };

  const handleSubmit = async () => {
    if (!consent) {
      setError('Please confirm consent so SVASC Admissions can reach out.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await submitChatbotEnquiry({
        sessionId,
        visitorId,
        studentName: studentName.trim(),
        mobile,
        course,
        department,
        qualification,
        academicLevel: qualification,
        consent: true
      });
      const data = res?.data;
      setReceipt(data);
      setStep(6);
      if (onSuccess) onSuccess(data);
    } catch (err) {
      setError(err.message || 'Could not submit your enquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (targetStep) => {
    setEditingFromReview(true);
    setError('');
    setStep(targetStep);
  };

  if (step === 6 && receipt) {
    return (
      <div className={styles.enquiryCard} role="status">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#15803d' }}>
          <CheckCircle2 size={20} />
          <strong style={{ fontSize: '14px' }}>Enquiry Confirmed!</strong>
        </div>

        <p style={{ margin: 0, fontSize: '12.5px', color: '#334155', lineHeight: 1.5 }}>
          Thank you, <strong>{receipt.studentName}</strong>. Your SVASC admission enquiry has been saved.
        </p>

        <div className={styles.reviewRow}>
          <span style={{ color: '#64748b' }}>Reference ID</span>
          <strong style={{ color: '#002147', letterSpacing: '0.5px' }}>{receipt.enquiryId}</strong>
        </div>
        <div className={styles.reviewRow}>
          <span style={{ color: '#64748b' }}>Programme</span>
          <strong style={{ color: '#002147', textAlign: 'right' }}>{receipt.course}</strong>
        </div>

        <p style={{ margin: 0, fontSize: '11.5px', color: '#64748b' }}>
          Need immediate help? Call +91 9150868666 or email principal@svasc.org.
        </p>

        <button
          type="button"
          onClick={onCancel}
          className={styles.primaryBtn}
        >
          Back to Chat
        </button>
      </div>
    );
  }

  return (
    <div className={styles.enquiryCard}>
      <div className={styles.enquiryHeader}>
        <span className={styles.enquiryStepBadge}>
          Direct Admission • Step {Math.min(step, 5)} of 5
        </span>
        <button type="button" onClick={onCancel} className={styles.enquiryCancelBtn}>
          Cancel
        </button>
      </div>

      {step === 1 && (
        <form onSubmit={handleNextName} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label className={styles.gateTitle}>1. What is your full name?</label>
          <input
            type="text"
            value={studentName}
            onChange={(e) => { setStudentName(e.target.value); setError(''); }}
            placeholder="e.g. Karthik Raja"
            autoFocus
            className={styles.fieldInput}
          />
          {error && <p className={styles.errorText}>{error}</p>}
          <button type="submit" className={styles.primaryBtn}>
            Next <ArrowRight size={14} />
          </button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleNextMobile} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label className={styles.gateTitle}>2. Enter your 10-digit mobile number</label>
          <div className={styles.mobileInputGroup}>
            <span className={styles.countryPrefix}>+91</span>
            <input
              type="tel"
              inputMode="numeric"
              value={mobile}
              onChange={(e) => { setMobile(e.target.value.replace(/\D/g, '').slice(0, 10)); setError(''); }}
              placeholder="10-digit mobile number"
              maxLength={10}
              autoFocus
              className={styles.mobileInput}
            />
          </div>
          {error && <p className={styles.errorText}>{error}</p>}
          <div className={styles.gateButtons}>
            <button type="button" onClick={() => setStep(1)} className={styles.secondaryBtn}>
              <ArrowLeft size={14} />
            </button>
            <button type="submit" className={styles.primaryBtn}>
              Next <ArrowRight size={14} />
            </button>
          </div>
        </form>
      )}

      {step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label className={styles.gateTitle}>3. Select your preferred SVASC course</label>
          <input
            type="text"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            placeholder="Filter courses (e.g. B.Sc, BCA, M.Com, Ph.D)..."
            className={styles.fieldInput}
          />

          <div className={styles.courseScrollList}>
            {programsLoading ? (
              <div style={{ padding: '16px', textAlign: 'center', fontSize: '12px', color: '#64748b' }}>
                Loading verified SVASC programmes...
              </div>
            ) : filteredPrograms.length === 0 ? (
              <div style={{ padding: '12px', textAlign: 'center', fontSize: '12px', color: '#64748b' }}>
                No matching courses found.
              </div>
            ) : (
              filteredPrograms.map((p) => {
                const selected = course === p.title;
                return (
                  <button
                    key={`${p.slug}-${p.title}`}
                    type="button"
                    onClick={() => {
                      setCourse(p.title);
                      setDepartment(p.department || '');
                      setError('');
                    }}
                    className={`${styles.courseOptionBtn} ${selected ? styles.courseOptionSelected : ''}`}
                  >
                    <span>{p.title}</span>
                    <span style={{ fontSize: '10.5px', color: '#64748b' }}>
                      {p.programType} • {p.department}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {error && <p className={styles.errorText}>{error}</p>}
          <div className={styles.gateButtons}>
            <button type="button" onClick={() => setStep(2)} className={styles.secondaryBtn}>
              <ArrowLeft size={14} />
            </button>
            <button type="button" onClick={handleNextCourse} className={styles.primaryBtn}>
              Next <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
          <label className={styles.gateTitle}>4. Current qualification / academic level</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            {QUALIFICATION_OPTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleNextQualification(q)}
                className={`${styles.courseOptionBtn} ${qualification === q ? styles.courseOptionSelected : ''}`}
                style={{ border: '1px solid #e2e8f0' }}
              >
                {q}
              </button>
            ))}
          </div>
          <div className={styles.gateButtons}>
            <button type="button" onClick={() => setStep(3)} className={styles.secondaryBtn}>
              <ArrowLeft size={14} /> Back
            </button>
          </div>
        </div>
      )}

      {step === 5 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label className={styles.gateTitle}>5. Review &amp; Confirm Enquiry</label>

          <div className={styles.reviewRow}>
            <div>
              <div style={{ fontSize: '10.5px', color: '#64748b' }}>Student Name</div>
              <strong>{studentName}</strong>
            </div>
            <button type="button" onClick={() => startEdit(1)} className={styles.editMiniBtn}>Edit</button>
          </div>

          <div className={styles.reviewRow}>
            <div>
              <div style={{ fontSize: '10.5px', color: '#64748b' }}>Mobile Number</div>
              <strong>+91 {mobile}</strong>
            </div>
            <button type="button" onClick={() => startEdit(2)} className={styles.editMiniBtn}>Edit</button>
          </div>

          <div className={styles.reviewRow}>
            <div>
              <div style={{ fontSize: '10.5px', color: '#64748b' }}>Preferred Course</div>
              <strong>{course}</strong>
            </div>
            <button type="button" onClick={() => startEdit(3)} className={styles.editMiniBtn}>Edit</button>
          </div>

          <div className={styles.reviewRow}>
            <div>
              <div style={{ fontSize: '10.5px', color: '#64748b' }}>Qualification</div>
              <strong>{qualification}</strong>
            </div>
            <button type="button" onClick={() => startEdit(4)} className={styles.editMiniBtn}>Edit</button>
          </div>

          <label className={styles.consentRow}>
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => { setConsent(e.target.checked); setError(''); }}
              className={styles.consentCheckbox}
            />
            <span>I authorize SVASC Admissions Office to call or message me regarding this enquiry.</span>
          </label>

          {error && <p className={styles.errorText}>{error}</p>}

          <div className={styles.gateButtons}>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className={styles.goldBtn}
              style={{ flex: 1 }}
            >
              {submitting ? (
                <>
                  <Loader2 size={14} /> Submitting...
                </>
              ) : (
                'Confirm & Submit Enquiry'
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdmissionEnquiryFlow;
