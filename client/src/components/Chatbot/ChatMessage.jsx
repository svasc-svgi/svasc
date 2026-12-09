import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, GraduationCap } from 'lucide-react';
import styles from './ChatbotWidget.module.css';

/**
 * Safely renders inline bold markers (**text**) as React nodes (never uses raw HTML injection).
 */
const renderInlineText = (line) => {
  const parts = String(line || '').split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
};

const formatTime = (value) => {
  if (!value) return '';
  try {
    return new Date(value).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '';
  }
};

const ChatMessage = ({ message, onNavigate, onOpenDirectAdmission }) => {
  const isUser = message.role === 'user';
  const lines = String(message.text || '').split(/\n+/).filter(Boolean);

  return (
    <div className={`${styles.messageRow} ${isUser ? styles.messageRowUser : styles.messageRowBot}`}>
      {!isUser && (
        <img
          src="/SVCAS-Logo.png"
          alt="SVASC Assistant"
          className={styles.botMsgAvatar}
        />
      )}

      <div className={`${styles.bubble} ${isUser ? styles.bubbleUser : styles.bubbleBot}`}>
        {lines.map((line, index) => {
          const trimmed = line.replace(/`([^`]+)`/g, '$1').trim();
          const isNumberedItem = /^\d+\.\s/.test(trimmed);
          return (
            <p
              key={index}
              className={styles.messageParagraph}
              style={isNumberedItem ? { paddingLeft: '14px' } : undefined}
            >
              {renderInlineText(trimmed)}
            </p>
          );
        })}

        {!isUser && message.suggestDirectAdmission && onOpenDirectAdmission && (
          <div style={{ marginTop: '10px' }}>
            <button
              type="button"
              onClick={onOpenDirectAdmission}
              className={styles.goldBtn}
              style={{ width: '100%', justifyContent: 'center', fontSize: '12.5px', padding: '8px 12px' }}
            >
              <GraduationCap size={15} />
              <span>Apply Now — Direct Admission</span>
            </button>
          </div>
        )}

        {!isUser && Array.isArray(message.citations) && message.citations.length > 0 && (
          <div className={styles.citationRow}>
            {message.citations.map((cit, idx) => (
              <Link
                key={`${cit.url}-${idx}`}
                to={cit.url}
                onClick={() => onNavigate && onNavigate(cit.url)}
                className={styles.citationLink}
              >
                <span>{cit.title}</span>
                <ExternalLink size={10} />
              </Link>
            ))}
          </div>
        )}

        <span className={`${styles.msgMeta} ${isUser ? styles.msgMetaUser : ''}`}>
          {formatTime(message.createdAt)}
        </span>
      </div>
    </div>
  );
};

export default ChatMessage;
