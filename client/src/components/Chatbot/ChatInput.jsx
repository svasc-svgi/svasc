import React, { useState } from 'react';
import { SendHorizontal, GraduationCap } from 'lucide-react';
import styles from './ChatbotWidget.module.css';

const ChatInput = ({ onSend, onOpenDirectAdmission, disabled }) => {
  const [text, setText] = useState('');

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    setText('');
    await onSend(trimmed);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className={styles.inputFooter}>
      <form onSubmit={handleSubmit} className={styles.inputForm}>
        <textarea
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask me anything about SVASC..."
          disabled={disabled}
          className={styles.chatTextarea}
          aria-label="Ask SVASC AI Assistant"
        />

        <button
          type="button"
          onClick={onOpenDirectAdmission}
          disabled={disabled}
          title="Start Direct Admission Enquiry"
          className={styles.secondaryBtn}
          style={{ padding: '6px 9px', borderRadius: '8px', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px' }}
        >
          <GraduationCap size={14} />
          <span>Apply</span>
        </button>

        <button
          type="submit"
          disabled={disabled || !text.trim()}
          className={styles.sendBtn}
          aria-label="Send message"
        >
          <SendHorizontal size={16} />
        </button>
      </form>
      <p className={styles.footerNote}>
        SVASC Assistant • English / தமிழ் / Tanglish • +91 9150868666
      </p>
    </div>
  );
};

export default ChatInput;
