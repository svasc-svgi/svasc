import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Printer,
  ArrowLeft,
  Clock,
  AlertCircle,
  Lock,
  CheckCircle2,
  XCircle,
  CreditCard,
} from 'lucide-react';
import { getMaruthamReceipt, createMaruthamPaymentOrder } from '../services/maruthamService';
import { MARUTHAM_CONFIG } from '../config/maruthamConfig';
import svascLogo from '../components/Home/SVCAS-Logo.jpg';
import './Marutham.css';

const formatDateTime = (val) => {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const MaruthamReceipt = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyErr, setVerifyErr] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [payBusy, setPayBusy] = useState(false);
  const [payNote, setPayNote] = useState('');

  const handlePayNowReceipt = async () => {
    const regId = data?.registration?.registrationId;
    if (!regId || payBusy) return;
    setPayNote('');
    try {
      setPayBusy(true);
      const res = await createMaruthamPaymentOrder(regId);
      const order = res?.data?.order;
      if (order && typeof order.checkoutUrl === 'string' && /^https:\/\//.test(order.checkoutUrl)) {
        window.location.assign(order.checkoutUrl);
        return;
      }
      setPayNote(
        res?.message ||
          'Payment order is ready in PENDING state. Bank payment gateway activation is awaiting merchant credentials.'
      );
      let savedContact = '';
      try {
        savedContact =
          sessionStorage.getItem(`mv_contact_${regId}`) ||
          sessionStorage.getItem(`mv_contact_${String(id || '').toUpperCase()}`) ||
          '';
      } catch {}
      await loadRecord(savedContact);
    } catch (err) {
      setPayNote(err?.response?.data?.message || err?.message || 'Could not create payment order.');
    } finally {
      setPayBusy(false);
    }
  };

  const loadRecord = useCallback(async (contactValue = '') => {
    try {
      setLoading(true);
      setError('');
      const res = await getMaruthamReceipt(id, contactValue);
      if (res?.success && res?.data) {
        setData(res.data);
        const reg = res.data.registration;
        const qrText = reg.eventId || reg.registrationId;
        if (qrText) {
          const qr = await QRCode.toDataURL(qrText, {
            width: 220,
            margin: 1,
            color: { dark: '#0B1C2D', light: '#FFFFFF' },
          });
          setQrUrl(qr);
        }
      } else {
        setError(res?.message || 'Registration record not found.');
      }
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Could not load registration record.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let savedContact = '';
    try {
      savedContact =
        sessionStorage.getItem(`mv_contact_${String(id || '').toUpperCase()}`) ||
        sessionStorage.getItem(`mv_contact_${id}`) ||
        '';
    } catch {}
    loadRecord(savedContact);
  }, [id, loadRecord]);

  const handleVerifyOwner = async (e) => {
    e.preventDefault();
    setVerifyErr('');
    const contact = verifyInput.trim();
    if (!contact) {
      setVerifyErr('Enter your registered 10-digit mobile number or email address.');
      return;
    }
    try {
      setVerifying(true);
      const res = await getMaruthamReceipt(id, contact);
      if (res?.data?.verified) {
        try {
          sessionStorage.setItem(`mv_contact_${String(id || '').toUpperCase()}`, contact);
        } catch {}
        setData(res.data);
      }
    } catch (err) {
      setVerifyErr(
        err?.response?.data?.message || 'Verification failed. Check your mobile number or email.'
      );
    } finally {
      setVerifying(false);
    }
  };

  const reg = data?.registration;
  const isConfirmedPaid = Boolean(
    reg &&
      reg.registrationStatus === 'CONFIRMED' &&
      reg.paymentStatus === 'SUCCESS' &&
      reg.eventId
  );
  const isFailedOrCancelled = Boolean(
    reg && ['FAILED', 'CANCELLED', 'REFUNDED'].includes(reg.paymentStatus)
  );

  return (
    <div className="mv-page mv-receipt-page" style={{ paddingBottom: 60 }}>
      <div className="mv-container" style={{ maxWidth: 880 }}>
        <div className="mv-receipt-topbar no-print">
          <Link to="/marutham" className="mv-btn mv-btn--outline-navy">
            <ArrowLeft size={16} aria-hidden="true" /> Back to Marutham
          </Link>
          {data && (
            <button type="button" className="mv-btn mv-btn--navy" onClick={() => window.print()}>
              <Printer size={16} aria-hidden="true" /> Download / Print Confirmation
            </button>
          )}
        </div>

        {loading && (
          <div className="mv-form-card" style={{ textAlign: 'center', padding: 48 }}>
            <p style={{ margin: 0, color: '#4b5563' }}>Loading registration record...</p>
          </div>
        )}

        {!loading && error && (
          <div className="mv-inline-alert" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {!loading && reg && (
          <div className="mv-receipt-sheet">
            <div className="mv-receipt-head">
              <div className="mv-receipt-brand">
                <img src={svascLogo} alt="Shree Venkateshwara Arts and Science College logo" />
                <div>
                  <p className="mv-receipt-fest">{MARUTHAM_CONFIG.festHeadline}</p>
                  <p className="mv-receipt-college">{MARUTHAM_CONFIG.organiserLine}</p>
                </div>
              </div>
              <span
                className={`mv-status-pill ${
                  isConfirmedPaid
                    ? 'mv-status-pill--paid'
                    : isFailedOrCancelled
                      ? 'mv-status-pill--failed'
                      : 'mv-status-pill--pending'
                }`}
              >
                {isConfirmedPaid ? (
                  <>
                    <CheckCircle2 size={15} aria-hidden="true" /> CONFIRMED · PAID
                  </>
                ) : isFailedOrCancelled ? (
                  <>
                    <XCircle size={15} aria-hidden="true" /> {reg.paymentStatus}
                  </>
                ) : (
                  <>
                    <Clock size={15} aria-hidden="true" /> PENDING PAYMENT
                  </>
                )}
              </span>
            </div>

            {/* PREMIUM SUCCESS ANIMATION — SHOWN ONLY AFTER VERIFIED PAYMENT SUCCESS */}
            {isConfirmedPaid && (
              <div className="mv-success-hero">
                <div className="mv-success-rings" aria-hidden="true">
                  <div className="mv-success-pulse" />
                  <svg className="mv-success-svg" viewBox="0 0 100 100">
                    <circle className="mv-success-circle" cx="50" cy="50" r="45" />
                    <path className="mv-success-check" d="M30 52 L44 66 L72 36" />
                  </svg>
                </div>

                <img
                  src={svascLogo}
                  alt="SVASC College Emblem"
                  className="mv-success-logo"
                />

                <h1 className="mv-success-title">CONGRATULATIONS!</h1>
                <p className="mv-success-msg">
                  Your registration for MARUTHAM – National Level Inter-College Meet has been successfully confirmed. We look forward to welcoming you!
                </p>

                <div className="mv-event-id-box">
                  <small>Permanent Unique Event ID</small>
                  <strong>{reg.eventId}</strong>
                </div>
              </div>
            )}

            {/* HONEST PENDING / FAILED BANNER — NEVER FAKES SUCCESS */}
            {!isConfirmedPaid && (
              <div
                style={{
                  padding: '24px 28px',
                  background: isFailedOrCancelled ? '#fef2f2' : '#fffbeb',
                  borderBottom: `1px solid ${isFailedOrCancelled ? '#fca5a5' : '#fcd34d'}`,
                  color: isFailedOrCancelled ? '#991b1b' : '#92400e',
                }}
              >
                <h2 style={{ margin: '0 0 6px', fontSize: 20, fontFamily: 'Poppins, sans-serif' }}>
                  {isFailedOrCancelled
                    ? `Payment Status: ${reg.paymentStatus}`
                    : 'Registration Saved — Awaiting Verified Payment'}
                </h2>
                <p style={{ margin: 0, fontSize: 14.5 }}>
                  {isFailedOrCancelled
                    ? 'Your payment was not completed. Please contact the event coordinators if money was debited.'
                    : 'Online payment gateway activation is currently pending bank merchant credentials. Your unique permanent Event ID (e.g., MAR-2026-000001) and confirmation certificate will be generated automatically only after verified payment completion.'}
                </p>
                {!isFailedOrCancelled && (
                  <div className="no-print" style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="mv-btn mv-btn--primary"
                      disabled={payBusy}
                      onClick={handlePayNowReceipt}
                    >
                      <CreditCard size={17} aria-hidden="true" />
                      {payBusy ? 'Preparing Order...' : `Pay Now (Rs. ${reg.amount || 250})`}
                    </button>
                    {payNote && (
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: '#0b1c2d' }}>{payNote}</span>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="mv-receipt-body">
              <div className="mv-receipt-meta">
                <div className="mv-detail-grid">
                  <div className="mv-detail-item">
                    <small>Student Name</small>
                    <strong>{reg.contactName}</strong>
                  </div>
                  <div className="mv-detail-item">
                    <small>Unique Event ID</small>
                    <strong>{reg.eventId || 'Assigned after verified payment'}</strong>
                  </div>
                  <div className="mv-detail-item">
                    <small>Internal Registration ID</small>
                    <strong>{reg.registrationId}</strong>
                  </div>
                  <div className="mv-detail-item">
                    <small>College Name</small>
                    <strong>{reg.collegeName}</strong>
                  </div>
                  <div className="mv-detail-item">
                    <small>Department &amp; Year</small>
                    <strong>
                      {reg.department}
                      {reg.yearOfStudy ? ` · ${reg.yearOfStudy}` : ''}
                    </strong>
                  </div>
                  {(reg.city || reg.state) && (
                    <div className="mv-detail-item">
                      <small>City &amp; State</small>
                      <strong>{[reg.city, reg.state].filter(Boolean).join(', ')}</strong>
                    </div>
                  )}
                  {reg.foodPreference && (
                    <div className="mv-detail-item">
                      <small>Food Preference</small>
                      <strong>{reg.foodPreference}</strong>
                    </div>
                  )}
                  <div className="mv-detail-item">
                    <small>Selected Competition(s)</small>
                    <strong>
                      {(reg.selectedEvents || []).map((e) => e.eventName).join(', ') || '—'}
                    </strong>
                  </div>
                  <div className="mv-detail-item">
                    <small>Event Date</small>
                    <strong>{MARUTHAM_CONFIG.dateDisplay}</strong>
                  </div>
                  <div className="mv-detail-item">
                    <small>Event Venue</small>
                    <strong>{MARUTHAM_CONFIG.placeholders.fullVenueAddress}</strong>
                  </div>
                  <div className="mv-detail-item">
                    <small>Registration Status</small>
                    <strong>{isConfirmedPaid ? 'CONFIRMED' : reg.registrationStatus}</strong>
                  </div>
                  <div className="mv-detail-item">
                    <small>Payment Status</small>
                    <strong>{isConfirmedPaid ? 'PAID (VERIFIED)' : reg.paymentStatus}</strong>
                  </div>
                  <div className="mv-detail-item">
                    <small>Total Amount</small>
                    <strong>
                      ₹{reg.amount} ({reg.totalParticipants} × ₹{reg.feePerParticipant})
                    </strong>
                  </div>
                  <div className="mv-detail-item">
                    <small>Payment Reference</small>
                    <strong>{reg.transactionId || reg.paymentOrderId || 'Pending'}</strong>
                  </div>
                  <div className="mv-detail-item">
                    <small>Registered On</small>
                    <strong>{formatDateTime(reg.createdAt)}</strong>
                  </div>
                  <div className="mv-detail-item">
                    <small>Confirmation Date</small>
                    <strong>{isConfirmedPaid ? formatDateTime(reg.confirmedAt) : 'Pending Payment'}</strong>
                  </div>
                </div>

                {qrUrl && (
                  <div className="mv-confirm-card__qr">
                    <img src={qrUrl} alt={`QR code for ${reg.eventId || reg.registrationId}`} />
                    <span>{reg.eventId || reg.registrationId}</span>
                  </div>
                )}
              </div>

              {/* Ownership verification gate for private participant/contact info */}
              {!data.verified && (
                <div className="mv-verify-gate no-print">
                  <h4>
                    <Lock size={15} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 6 }} />
                    Verify Ownership to View Full Record
                  </h4>
                  <p>
                    Contact info is masked for student privacy. Enter your registered mobile number or email address to view participant names, mobile numbers, and full team entries.
                  </p>
                  {verifyErr && (
                    <div className="mv-inline-alert" role="alert">
                      <AlertCircle size={16} aria-hidden="true" />
                      <span>{verifyErr}</span>
                    </div>
                  )}
                  <form className="mv-lookup-form" style={{ gridTemplateColumns: '1fr auto' }} onSubmit={handleVerifyOwner}>
                    <div className="mv-field">
                      <label htmlFor="mv-verify-input">Registered Mobile or Email</label>
                      <input
                        id="mv-verify-input"
                        type="text"
                        placeholder="Enter 10-digit mobile or email"
                        value={verifyInput}
                        onChange={(e) => setVerifyInput(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="mv-btn mv-btn--navy" disabled={verifying}>
                      {verifying ? 'Verifying...' : 'Unlock Full Record'}
                    </button>
                  </form>
                </div>
              )}

              {/* Full Participants & Teams when owner verified */}
              {data.verified && Array.isArray(data.participants) && data.participants.length > 0 && (
                <div style={{ marginTop: 28 }}>
                  <h3 style={{ margin: '0 0 12px', fontFamily: 'Poppins, sans-serif', color: '#0b1c2d', fontSize: 18 }}>
                    Registered Participants ({data.participants.length})
                  </h3>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                      <thead>
                        <tr style={{ background: '#0b1c2d', color: '#fff', textAlign: 'left' }}>
                          <th style={{ padding: '10px 12px' }}>#</th>
                          <th style={{ padding: '10px 12px' }}>Name</th>
                          <th style={{ padding: '10px 12px' }}>Gender</th>
                          <th style={{ padding: '10px 12px' }}>Mobile</th>
                          <th style={{ padding: '10px 12px' }}>College ID</th>
                          <th style={{ padding: '10px 12px' }}>Events</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.participants.map((p, idx) => (
                          <tr key={p._id || idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                            <td style={{ padding: '10px 12px' }}>{idx + 1}</td>
                            <td style={{ padding: '10px 12px', fontWeight: 600 }}>{p.fullName}</td>
                            <td style={{ padding: '10px 12px' }}>{p.gender}</td>
                            <td style={{ padding: '10px 12px' }}>{p.mobile}</td>
                            <td style={{ padding: '10px 12px' }}>{p.collegeIdNumber}</td>
                            <td style={{ padding: '10px 12px' }}>{(p.eventNames || []).join(', ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MaruthamReceipt;
