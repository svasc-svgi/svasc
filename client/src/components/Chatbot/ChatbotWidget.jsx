import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Minus, X, RotateCcw } from 'lucide-react';
import {
  initChatSession,
  restoreChatSession,
  verifyChatMobile,
  skipChatMobile,
  sendChatMessage
} from '../../services/chatbotService';
import ChatbotLauncher from './ChatbotLauncher';
import MobileNumberStep from './MobileNumberStep';
import WelcomeQuickActions from './WelcomeQuickActions';
import ChatMessage from './ChatMessage';
import TypingIndicator from './TypingIndicator';
import ChatInput from './ChatInput';
import AdmissionEnquiryFlow from './AdmissionEnquiryFlow';
import styles from './ChatbotWidget.module.css';

const SESSION_ID_KEY = 'svasc_chat_session_id';
const VISITOR_ID_KEY = 'svasc_chat_visitor_id';
const OPEN_STATE_KEY = 'svasc_chat_open';

const ChatbotWidget = () => {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  const [isOpen, setIsOpen] = useState(() => {
    try {
      return sessionStorage.getItem(OPEN_STATE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [isMinimized, setIsMinimized] = useState(false);

  const [sessionId, setSessionId] = useState(() => sessionStorage.getItem(SESSION_ID_KEY) || '');
  const [visitorId, setVisitorId] = useState(() => localStorage.getItem(VISITOR_ID_KEY) || '');
  const [mobileGateStatus, setMobileGateStatus] = useState('pending');
  const [mobileDigitsHint, setMobileDigitsHint] = useState('');
  const [messages, setMessages] = useState([]);

  const [gateLoading, setGateLoading] = useState(false);
  const [botTyping, setBotTyping] = useState(false);
  const [showEnquiryFlow, setShowEnquiryFlow] = useState(false);

  const scrollEndRef = useRef(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(OPEN_STATE_KEY, isOpen ? 'true' : 'false');
    } catch {
      // Ignore storage error
    }
  }, [isOpen]);

  // Ensure persistent session across all SVASC route navigations
  useEffect(() => {
    if (isAdminRoute) return;
    let mounted = true;

    const bootstrapSession = async () => {
      try {
        const res = sessionId
          ? await restoreChatSession(sessionId, visitorId)
          : await initChatSession({ sessionId, visitorId });

        const data = res?.data;
        if (!mounted || !data) return;

        setSessionId(data.sessionId);
        setVisitorId(data.visitorId);
        setMobileGateStatus(data.mobileGateStatus || 'pending');
        setMessages(Array.isArray(data.conversationHistory) ? data.conversationHistory : []);

        sessionStorage.setItem(SESSION_ID_KEY, data.sessionId);
        localStorage.setItem(VISITOR_ID_KEY, data.visitorId);
      } catch {
        // Fallback local visitor/session state remains usable
      }
    };

    bootstrapSession();
    return () => { mounted = false; };
  }, [isAdminRoute]);

  useEffect(() => {
    if (isOpen && !isMinimized && scrollEndRef.current) {
      scrollEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, botTyping, showEnquiryFlow, isOpen, isMinimized]);

  if (isAdminRoute) {
    return null;
  }

  const handleVerifyMobile = async (digits, consent) => {
    setGateLoading(true);
    try {
      const res = await verifyChatMobile({
        sessionId,
        visitorId,
        mobile: digits,
        consent
      });
      const data = res?.data;
      if (data) {
        setSessionId(data.sessionId);
        setVisitorId(data.visitorId);
        setMobileGateStatus('verified');
        setMobileDigitsHint(digits);
        sessionStorage.setItem(SESSION_ID_KEY, data.sessionId);
        localStorage.setItem(VISITOR_ID_KEY, data.visitorId);
      }
    } finally {
      setGateLoading(false);
    }
  };

  const handleSkipMobile = async () => {
    setGateLoading(true);
    try {
      const res = await skipChatMobile({ sessionId, visitorId });
      const data = res?.data;
      if (data) {
        setSessionId(data.sessionId);
        setVisitorId(data.visitorId);
        setMobileGateStatus('skipped');
        sessionStorage.setItem(SESSION_ID_KEY, data.sessionId);
        localStorage.setItem(VISITOR_ID_KEY, data.visitorId);
      } else {
        setMobileGateStatus('skipped');
      }
    } catch {
      setMobileGateStatus('skipped');
    } finally {
      setGateLoading(false);
    }
  };

  const handleSend = async (rawText, quickAction = null) => {
    const labelMap = {
      courses: 'What UG, PG & Ph.D courses and departments are offered at SVASC?',
      library_facilities: 'Tell me about Library & Campus Facilities at SVASC.'
    };
    const displayText = quickAction ? labelMap[quickAction] : rawText;
    if (!displayText) return;

    const optimisticUserMsg = {
      role: 'user',
      text: displayText,
      citations: [],
      createdAt: new Date().toISOString()
    };

    setMessages((prev) => [...prev, optimisticUserMsg]);
    setBotTyping(true);

    try {
      const res = await sendChatMessage({
        sessionId,
        visitorId,
        message: displayText,
        quickAction
      });
      const payload = res?.data;
      if (payload?.sessionId) {
        setSessionId(payload.sessionId);
        sessionStorage.setItem(SESSION_ID_KEY, payload.sessionId);
      }
      if (payload?.reply) {
        setMessages((prev) => [...prev, payload.reply]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err.message || 'I am having trouble connecting right now. You can also contact SVASC Admissions at +91 9150868666 or principal@svasc.org.',
          citations: [{ title: 'SVASC Admissions Portal', url: '/admission' }],
          createdAt: new Date().toISOString()
        }
      ]);
    } finally {
      setBotTyping(false);
    }
  };

  const handleResetChat = async () => {
    setShowEnquiryFlow(false);
    setMessages([]);
    try {
      const res = await initChatSession({ visitorId });
      const data = res?.data;
      if (data) {
        setSessionId(data.sessionId);
        sessionStorage.setItem(SESSION_ID_KEY, data.sessionId);
        // Preserve mobileGateStatus locally if already verified/skipped in this browser visit
        if (mobileGateStatus === 'pending') {
          setMobileGateStatus(data.mobileGateStatus || 'pending');
        }
      }
    } catch {
      // Keep clean empty conversation UI
    }
  };

  if (!isOpen) {
    return (
      <ChatbotLauncher
        onOpen={() => {
          setIsOpen(true);
          setIsMinimized(false);
        }}
      />
    );
  }

  return (
    <aside
      className={`${styles.widgetContainer} ${isMinimized ? styles.widgetMinimized : ''}`}
      aria-label="SVASC AI Assistant"
    >
      <header className={styles.widgetHeader}>
        <div className={styles.headerIdentity}>
          <div className={styles.headerLogoCircle}>
            <img src="/SVCAS-Logo.png" alt="SVASC Crest" className={styles.headerLogoImg} />
          </div>
          <div className={styles.headerTextWrap}>
            <h2 className={styles.headerTitle}>
              Pro Admi
              <span className={styles.headerBadge}>SVASC AI</span>
            </h2>
            <p className={styles.headerSubtitle}>
              Your Personal SVASC Assistant
            </p>
          </div>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            onClick={handleResetChat}
            className={styles.iconBtn}
            title="Start New Conversation"
            aria-label="Reset conversation"
          >
            <RotateCcw size={15} />
          </button>
          <button
            type="button"
            onClick={() => setIsMinimized((m) => !m)}
            className={styles.iconBtn}
            title={isMinimized ? 'Expand chat' : 'Minimize chat'}
            aria-label={isMinimized ? 'Expand chat' : 'Minimize chat'}
          >
            <Minus size={16} />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className={styles.iconBtn}
            title="Close chat"
            aria-label="Close chat"
          >
            <X size={16} />
          </button>
        </div>
      </header>

      {!isMinimized && (
        <>
          <div className={styles.widgetBody}>
            {mobileGateStatus === 'pending' && (
              <MobileNumberStep
                onVerify={handleVerifyMobile}
                onSkip={handleSkipMobile}
                loading={gateLoading}
              />
            )}

            <WelcomeQuickActions
              disabled={botTyping}
              onDirectAdmission={() => setShowEnquiryFlow(true)}
              onQuickQuery={(action) => {
                setShowEnquiryFlow(false);
                handleSend('', action);
              }}
            />

            {messages.map((msg, idx) => (
              <ChatMessage
                key={idx}
                message={msg}
                onOpenDirectAdmission={() => setShowEnquiryFlow(true)}
              />
            ))}

            {botTyping && <TypingIndicator />}

            {showEnquiryFlow && (
              <AdmissionEnquiryFlow
                sessionId={sessionId}
                visitorId={visitorId}
                initialMobile={mobileDigitsHint}
                onCancel={() => setShowEnquiryFlow(false)}
                onSuccess={(data) => {
                  setMessages((prev) => [
                    ...prev,
                    {
                      role: 'assistant',
                      text: `Enquiry Confirmed! Reference ID: **${data.enquiryId}** for **${data.course}**. Our SVASC Admissions Team will contact you shortly.`,
                      citations: [{ title: 'Admission Portal', url: '/admission' }],
                      createdAt: new Date().toISOString()
                    }
                  ]);
                }}
              />
            )}

            <div ref={scrollEndRef} />
          </div>

          <ChatInput
            disabled={botTyping}
            onSend={(txt) => {
              setShowEnquiryFlow(false);
              return handleSend(txt, null);
            }}
            onOpenDirectAdmission={() => setShowEnquiryFlow(true)}
          />
        </>
      )}
    </aside>
  );
};

export default ChatbotWidget;
