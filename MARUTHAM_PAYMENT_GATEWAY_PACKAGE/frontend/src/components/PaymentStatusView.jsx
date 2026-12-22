import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  Clock,
  ShieldAlert,
  RefreshCw,
  Printer,
  CreditCard,
  ArrowLeft,
} from 'lucide-react';
import { PAYMENT_STATUS_META, PAYMENT_STATUSES } from '../payment/paymentStatuses';
import { MARUTHAM_CONFIG } from '../config/maruthamConfig';

const PaymentStatusView = ({
  registration,
  paymentOrder,
  onPayNow,
  onRefreshStatus,
  onBackToForm,
  payBusy,
  statusBusy,
  payMessage,
}) => {
  const [qrUrl, setQrUrl] = useState('');
  const status = registration?.paymentStatus || PAYMENT_STATUSES.NOT_INITIATED;
  const meta = PAYMENT_STATUS_META[status] || PAYMENT_STATUS_META.NOT_INITIATED;
  const isConfirmedPaid = Boolean(
    status === PAYMENT_STATUSES.SUCCESS &&
      registration?.registrationStatus === 'CONFIRMED' &&
      registration?.eventId
  );

  useEffect(() => {
    const code = registration?.eventId || registration?.registrationId;
    if (!code) return;
    QRCode.toDataURL(code, {
      width: 200,
      margin: 1,
      color: { dark: '#0B1C2D', light: '#FFFFFF' },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, [registration?.eventId, registration?.registrationId]);

  return (
    <div className="ms-card ms-payment-view">
      <div className="ms-payment-head">
        <div>
          <span className={`ms-status-pill is-${meta.tone}`}>
            {isConfirmedPaid ? <CheckCircle2 size={14} /> : <Clock size={14} />}
            {status} — {meta.label}
          </span>
          <h2>
            {isConfirmedPaid
              ? 'CONGRATULATIONS! Registration Confirmed'
              : 'Registration Saved — Ready for Payment'}
          </h2>
          <p>{meta.description}</p>
        </div>
        {qrUrl && (
          <div className="ms-qr">
            <img src={qrUrl} alt={`QR code for ${registration.eventId || registration.registrationId}`} />
            <span>{registration.eventId || registration.registrationId}</span>
          </div>
        )}
      </div>

      {!isConfirmedPaid && (
        <div className="ms-alert ms-alert--warn" role="note">
          <ShieldAlert size={18} aria-hidden="true" />
          <span>
            <strong>Bank Integration Pending:</strong> {MARUTHAM_CONFIG.placeholders.gatewayNote}
          </span>
        </div>
      )}

      {payMessage && (
        <div className="ms-alert ms-alert--info" role="status">
          <span>{payMessage}</span>
        </div>
      )}

      <div className="ms-summary-grid" style={{ marginTop: 18 }}>
        <div><small>Internal Registration Ref</small><strong className="ms-mono">{registration.registrationId}</strong></div>
        <div>
          <small>Confirmed Event ID</small>
          <strong className="ms-mono">
            {registration.eventId || 'Issued only after verified payment'}
          </strong>
        </div>
        <div><small>Student Name</small><strong>{registration.fullName}</strong></div>
        <div><small>College</small><strong>{registration.collegeName}</strong></div>
        <div><small>Department / Year</small><strong>{registration.department} · {registration.yearOfStudy}</strong></div>
        <div><small>Food Preference</small><strong>{registration.foodPreference}</strong></div>
        <div className="ms-summary-grid__full">
          <small>Selected Events ({registration.eventCount} / 3)</small>
          <strong>{(registration.selectedEvents || []).map((e) => e.eventName).join(', ')}</strong>
        </div>
        <div><small>Total Payable</small><strong>₹{registration.totalPayable} ({registration.currency})</strong></div>
        <div><small>Order / Txn Ref</small><strong className="ms-mono">{paymentOrder?.orderId || registration.orderId || 'Not yet created'}</strong></div>
      </div>

      {paymentOrder && (
        <div className="ms-order-box">
          <h4>Bank Gateway Payment Order Payload (Backend-Generated)</h4>
          <pre>{JSON.stringify(paymentOrder, null, 2)}</pre>
        </div>
      )}

      <div className="ms-payment-actions no-print">
        <button type="button" className="ms-btn ms-btn--outline" onClick={onBackToForm}>
          <ArrowLeft size={16} aria-hidden="true" /> Register Another Student
        </button>

        <button
          type="button"
          className="ms-btn ms-btn--outline"
          disabled={statusBusy}
          onClick={onRefreshStatus}
        >
          <RefreshCw size={16} aria-hidden="true" />
          {statusBusy ? 'Checking...' : 'Check Payment Status'}
        </button>

        <button type="button" className="ms-btn ms-btn--navy" onClick={() => window.print()}>
          <Printer size={16} aria-hidden="true" /> Print Summary
        </button>

        {!isConfirmedPaid && (
          <button
            type="button"
            className="ms-btn ms-btn--gold"
            disabled={payBusy}
            onClick={onPayNow}
          >
            <CreditCard size={17} aria-hidden="true" />
            {payBusy ? 'Creating Order...' : `Pay Now (₹${registration.totalPayable})`}
          </button>
        )}
      </div>
    </div>
  );
};

export default PaymentStatusView;
