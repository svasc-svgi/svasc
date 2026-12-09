import React, { useState } from 'react';
import { X } from 'lucide-react';
import styles from './ChatbotWidget.module.css';

const ChatbotLauncher = ({ onOpen }) => {
  const [showGreeting, setShowGreeting] = useState(true);

  return (
    <div className={styles.launcherWrapper}>
      {showGreeting && (
        <div
          className={styles.launcherBubble}
          onClick={onOpen}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpen();
            }
          }}
          aria-label="Open Pro Admi SVASC AI Assistant"
        >
          <button
            type="button"
            className={styles.launcherBubbleClose}
            onClick={(e) => {
              e.stopPropagation();
              setShowGreeting(false);
            }}
            aria-label="Dismiss chat greeting"
          >
            <X size={12} strokeWidth={3} />
          </button>

          <p className={styles.launcherBubbleText}>
            Hey! I&apos;m <strong>Pro Admi</strong>,<br />
            your personal SVASC AI
          </p>

          <span className={styles.launcherBubbleTail} aria-hidden="true" />
        </div>
      )}

      <button
        type="button"
        onClick={onOpen}
        className={styles.launcherCircleBtn}
        aria-label="Open Pro Admi, your personal SVASC AI"
        title="Hey I'm Pro Admi, your personal SVASC AI"
      >
        <span className={styles.launcherInnerWhite}>
          <img
            src="/SVCAS-Logo.png"
            alt="SVASC Logo"
            className={styles.launcherAvatar}
          />
        </span>
      </button>
    </div>
  );
};

export default ChatbotLauncher;
