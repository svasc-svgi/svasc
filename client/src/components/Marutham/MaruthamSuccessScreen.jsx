import React from 'react';
import { Link } from 'react-router-dom';
import { Printer, FileText, RefreshCw, CheckCircle2 } from 'lucide-react';
import svascLogo from '../Home/SVCAS-Logo.jpg';

/**
 * Google Pay–style animated registration success screen.
 * MUST only be rendered after authoritative backend payment verification confirms
 * `registrationStatus === 'CONFIRMED' && paymentStatus === 'SUCCESS' && eventId`.
 */
const MaruthamSuccessScreen = ({
  registration,
  qrUrl = '',
  showActions = true,
  onNewRegistration = null,
}) => {
  if (!registration || !registration.eventId) return null;

  const paymentRef =
    registration.transactionId || registration.gatewayReferenceId || registration.paymentOrderId || 'Verified';

  return (
    <div className="mv-success-hero mv-success-hero--verified" role="status" aria-live="polite">
      <div className="mv-success-rings" aria-hidden="true">
        <div className="mv-success-pulse" />
        <svg className="mv-success-svg" viewBox="0 0 100 100">
          <circle className="mv-success-circle" cx="50" cy="50" r="45" />
          <path className="mv-success-check" d="M30 52 L44 66 L72 36" />
        </svg>
      </div>

      <img src={svascLogo} alt="SVASC College Emblem" className="mv-success-logo" />

      <h1 className="mv-success-title">You&apos;re Successfully Registered!</h1>
      <p className="mv-success-msg">
        Welcome to <strong>MARUTHAM – Intelligent Farming!</strong> Your registration has been successfully completed. We are excited to have you participate in this event.
      </p>

      <div className="mv-event-id-box">
        <small>Unique Registration ID</small>
        <strong>{registration.eventId}</strong>
      </div>

      <div className="mv-success-meta-grid">
        <div>
          <small>Participant Name</small>
          <strong>{registration.contactName || '—'}</strong>
        </div>
        <div>
          <small>Payment Status</small>
          <strong className="mv-success-status-text">
            <CheckCircle2 size={14} aria-hidden="true" /> PAID (VERIFIED)
          </strong>
        </div>
        <div>
          <small>Amount Paid</small>
          <strong>₹{registration.amount || 250}</strong>
        </div>
        <div>
          <small>Payment Confirmation Ref</small>
          <strong className="mv-mono-ref">{paymentRef}</strong>
        </div>
        {registration.registrationId && (
          <div>
            <small>Order / Internal Ref</small>
            <strong className="mv-mono-ref">{registration.registrationId}</strong>
          </div>
        )}
      </div>

      {qrUrl && (
        <div className="mv-success-qr">
          <img src={qrUrl} alt={`QR code for ${registration.eventId}`} />
          <span>Show this ID &amp; QR at the Registration Counter</span>
        </div>
      )}

      {showActions && (
        <div className="mv-success-actions no-print">
          <button
            type="button"
            className="mv-btn mv-btn--primary"
            onClick={() => window.print()}
          >
            <Printer size={16} aria-hidden="true" /> Download / Print Confirmation
          </button>
          <Link
            to={`/marutham/receipt/${encodeURIComponent(registration.eventId)}`}
            className="mv-btn mv-btn--navy"
          >
            <FileText size={16} aria-hidden="true" /> View Receipt
          </Link>
          {onNewRegistration && (
            <button
              type="button"
              className="mv-btn mv-btn--outline-navy"
              onClick={onNewRegistration}
            >
              <RefreshCw size={15} aria-hidden="true" /> New Registration
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default MaruthamSuccessScreen;
