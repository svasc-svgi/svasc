import React from 'react';
import styles from './ChatbotWidget.module.css';

const TypingIndicator = () => {
  return (
    <div className={`${styles.messageRow} ${styles.messageRowBot}`} aria-live="polite" aria-label="SVASC Assistant is typing">
      <img
        src="/SVCAS-Logo.png"
        alt="SVASC"
        className={styles.botMsgAvatar}
      />
      <div className={styles.typingBubble}>
        <span className={styles.typingDot} />
        <span className={styles.typingDot} />
        <span className={styles.typingDot} />
      </div>
    </div>
  );
};

export default TypingIndicator;
