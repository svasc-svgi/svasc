import React from 'react';
import { GraduationCap, BookOpen, Building2, ChevronRight } from 'lucide-react';
import styles from './ChatbotWidget.module.css';

const WelcomeQuickActions = ({ onDirectAdmission, onQuickQuery, disabled }) => {
  return (
    <div className={styles.welcomeCard}>
      <h4 className={styles.welcomeHeading}>
        Hey! I&apos;m Pro Admi, your personal SVASC AI
      </h4>
      <p className={styles.welcomeSubtext}>
        Ask in English, Tamil (தமிழ்), or Tanglish about courses, library, free bus routes, placements, or apply directly.
      </p>

      <div className={styles.quickActionsGrid}>
        <button
          type="button"
          disabled={disabled}
          onClick={onDirectAdmission}
          className={styles.quickActionBtn}
        >
          <span className={styles.quickActionLeft}>
            <span className={styles.quickActionIcon}>
              <GraduationCap size={16} />
            </span>
            <span>
              <span className={styles.quickActionTitle}>Direct Admission</span>
              <span className={styles.quickActionHint}>Step-by-step 2026–27 enquiry &amp; Ref ID</span>
            </span>
          </span>
          <ChevronRight size={15} color="#64748b" />
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onQuickQuery('courses')}
          className={styles.quickActionBtn}
        >
          <span className={styles.quickActionLeft}>
            <span className={styles.quickActionIcon}>
              <BookOpen size={16} />
            </span>
            <span>
              <span className={styles.quickActionTitle}>Courses &amp; Departments</span>
              <span className={styles.quickActionHint}>UG, PG &amp; Ph.D programmes at SVASC</span>
            </span>
          </span>
          <ChevronRight size={15} color="#64748b" />
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onQuickQuery('library_facilities')}
          className={styles.quickActionBtn}
        >
          <span className={styles.quickActionLeft}>
            <span className={styles.quickActionIcon}>
              <Building2 size={16} />
            </span>
            <span>
              <span className={styles.quickActionTitle}>Library &amp; Facilities</span>
              <span className={styles.quickActionHint}>Library, free buses, hostel, labs &amp; smart class</span>
            </span>
          </span>
          <ChevronRight size={15} color="#64748b" />
        </button>
      </div>
    </div>
  );
};

export default WelcomeQuickActions;
