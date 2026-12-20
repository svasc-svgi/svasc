import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { Printer, ArrowLeft } from 'lucide-react';
import { getMaruthamReceipt } from '../services/maruthamService';
import { MARUTHAM_CONFIG } from '../config/maruthamConfig';
import svascLogo from '../components/Home/SVCAS-Logo.jpg';
import './Marutham.css';

const MaruthamReceipt = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const res = await getMaruthamReceipt(id);
        if (!active) return;
        if (res?.success && res?.data) {
          setData(res.data);
          const qr = await QRCode.toDataURL(res.data.registration.registrationId, {
            width: 220,
            margin: 1,
            color: { dark: '#14110F', light: '#FAF6EC' },
          });
          if (active) setQrUrl(qr);
        } else {
          setError(res?.message || 'Receipt not found.');
        }
      } catch (err) {
        if (active) setError(err.message || 'Could not load receipt.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [id]);

  return (
    <div className="mv-page mv-receipt-page">
      <div className="mv-container" style={{ maxWidth: 820, paddingTop: 40, paddingBottom: 60 }}>
        <div className="mv-receipt-topbar no-print">
          <Link to="/marutham" className="mv-btn mv-btn--outline-gold">
            <ArrowLeft size={16} aria-hidden="true" /> Back to Marutham
          </Link>
          {data && (
            <button type="button" className="mv-btn mv-btn--primary" onClick={() => window.print()}>
              <Printer size={16} aria-hidden="true" /> Print Receipt
            </button>
          )}
        </div>

        {loading && <p className="mv-receipt-msg">Loading receipt...</p>}
        {error && <div className="mv-inline-alert" role="alert">{error}</div>}

        {data && (
          <div className="mv-receipt-sheet">
            <div className="mv-receipt-head">
              <div className="mv-receipt-brand">
                <img src={svascLogo} alt="SVASC emblem" />
                <div>
                  <p className="mv-receipt-fest">{MARUTHAM_CONFIG.festHeadline}</p>
                  <p className="mv-receipt-college">{MARUTHAM_CONFIG.organiserLine}</p>
                </div>
              </div>
              <span
                className={`mv-status-pill ${
                  data.registration.paymentStatus === 'paid'
                    ? 'mv-status-pill--paid'
                    : 'mv-status-pill--pending'
                }`}
              >
                {data.registration.paymentStatus === 'paid' ? 'CONFIRMED — PAID' : 'PENDING PAYMENT'}
              </span>
            </div>

            <div className="mv-receipt-body">
              <div className="mv-receipt-meta">
                <div>
                  <p><strong>Registration ID:</strong> <span className="mv-gold-mono">{data.registration.registrationId}</span></p>
                  <p><strong>College:</strong> {data.registration.collegeName}</p>
                  <p><strong>Department:</strong> {data.registration.department}</p>
                  <p><strong>Contact:</strong> {data.registration.contactName} ({data.registration.mobile})</p>
                  <p><strong>Email:</strong> {data.registration.email}</p>
                  <p><strong>Payment Ref:</strong> {data.registration.transactionId || data.registration.paymentOrderId || 'Pending'}</p>
                  <p><strong>Total Amount:</strong> {MARUTHAM_CONFIG.currencySymbol}{data.registration.amount} ({data.registration.totalParticipants} × {MARUTHAM_CONFIG.currencySymbol}{data.registration.feePerParticipant})</p>
                </div>
                {qrUrl && (
                  <div className="mv-confirm-card__qr">
                    <img src={qrUrl} alt={`QR code for ${data.registration.registrationId}`} />
                    <span>{data.registration.registrationId}</span>
                  </div>
                )}
              </div>

              <div className="mv-divider mv-divider--light" aria-hidden="true">
                <span />
              </div>

              <h3>Registered Events & Teams</h3>
              {(data.eventEntries || []).map((entry) => (
                <div key={entry._id || entry.eventId} className="mv-receipt-entry">
                  <strong>{entry.eventName}</strong>{' '}
                  <span className="mv-receipt-cat">({entry.category})</span>
                  {entry.teamName && <div>Team: {entry.teamName}</div>}
                  <div className="mv-review-members">
                    {(entry.members || [])
                      .map((m) => `${m.fullName}${m.role ? ` — ${m.role}` : ''}`)
                      .join(', ')}
                  </div>
                </div>
              ))}

              <p className="mv-confirm-card__reminder" style={{ marginTop: 20 }}>
                Bring your college ID card and show this receipt at the Registration Counter before {MARUTHAM_CONFIG.reportingTime} on {MARUTHAM_CONFIG.dateDisplay}.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MaruthamReceipt;
