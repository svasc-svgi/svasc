import React, { useState } from 'react';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import styles from './ChatbotWidget.module.css';

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

const MobileNumberStep = ({ onVerify, onSkip, loading }) => {
  const [digits, setDigits] = useState('');
  const [consent, setConsent] = useState(true);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10);
    setDigits(cleaned);
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!INDIAN_MOBILE_REGEX.test(digits)) {
      setError('Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.');
      return;
    }
    if (!consent) {
      setError('Please tick consent so SVASC Admissions Team can contact you.');
      return;
    }
    try {
      await onVerify(digits, consent);
    } catch (err) {
      setError(err.message || 'Verification failed. Please check your number.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className={styles.gateCard} noValidate>
      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
        <ShieldCheck size={18} color="#002147" />
        <h3 className={styles.gateTitle}>Welcome to SVASC Admissions Assistant</h3>
      </div>

      <p className={styles.gateDesc}>
        Share your mobile number for quick admission updates & callback assistance, or skip to start asking right away.
      </p>

      <div className={styles.mobileInputGroup}>
        <span className={styles.countryPrefix}>+91</span>
        <input
          type="tel"
          inputMode="numeric"
          placeholder="10-digit mobile number"
          value={digits}
          onChange={handleChange}
          maxLength={10}
          className={styles.mobileInput}
          aria-label="10-digit Indian mobile number"
        />
      </div>

      <label className={styles.consentRow}>
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            if (error) setError('');
          }}
          className={styles.consentCheckbox}
        />
        <span>
          I allow Shree Venkateshwara Arts &amp; Science College (SVASC) to contact me regarding admissions and programmes.
        </span>
      </label>

      {error && <p className={styles.errorText} role="alert">{error}</p>}

      <div className={styles.gateButtons}>
        <button
          type="submit"
          disabled={loading}
          className={styles.primaryBtn}
        >
          <span>{loading ? 'Saving...' : 'Continue'}</span>
          <ArrowRight size={14} />
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={onSkip}
          className={styles.secondaryBtn}
        >
          Skip for now
        </button>
      </div>
    </form>
  );
};

export default MobileNumberStep;
