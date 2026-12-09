import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import styles from './ChatbotWidget.module.css';

const ChatbotLauncher = ({ onOpen }) => {
  const [showHint, setShowHint] = useState(true);

  return (
    <div className={styles.launcherWrapper}>
      {showHint && (
        <div className={styles.launcherPrompt} role="status">
          <span>Questions about SVASC courses, bus routes, or admissions?</span>
          <button
            type="button"
            className={styles.launcherPromptClose}
            onClick={() => setShowHint(false)}
            aria-label="Dismiss chat suggestion"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={onOpen}
        className={styles.launcherButton}
        aria-label="Open SVASC AI Assistant"
      >
        <span className={styles.launcherAvatarWrap}>
          <img
            src="/SVCAS-Logo.png"
            alt="SVASC"
            className={styles.launcherAvatar}
          />
          <span className={styles.onlineDot} aria-hidden="true" />
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <MessageCircle size={17} />
          <span>Ask SVASC</span>
        </span>
      </button>
    </div>
  );
};

export default ChatbotLauncher;
