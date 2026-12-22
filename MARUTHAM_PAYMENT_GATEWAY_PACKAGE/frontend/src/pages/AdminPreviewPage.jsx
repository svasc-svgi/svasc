import React, { useState } from 'react';
import { Download, Lock, RefreshCw, AlertCircle } from 'lucide-react';
import { apiGet } from '../services/apiClient';
import { PUBLIC_GATEWAY_CONFIG } from '../payment/gatewayConfig';

const AdminPreviewPage = () => {
  const [adminKey, setAdminKey] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [stats, setStats] = useState(null);
  const [rows, setRows] = useState([]);
  const [logs, setLogs] = useState([]);
  const [foodFilter, setFoodFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = async (key = adminKey, food = foodFilter, payStatus = statusFilter) => {
    if (!key.trim()) {
      setError('Enter the ADMIN_API_KEY configured in backend/.env');
      return;
    }
    try {
      setBusy(true);
      setError('');
      const qs = new URLSearchParams({
        foodPreference: food,
        paymentStatus: payStatus,
      }).toString();
      const [regRes, logRes] = await Promise.all([
        apiGet(`/admin/registrations?${qs}`, { 'X-Admin-Key': key.trim() }),
        apiGet('/admin/transactions', { 'X-Admin-Key': key.trim() }),
      ]);
      setStats(regRes.stats);
      setRows(regRes.data || []);
      setLogs(logRes.data || []);
      setLoaded(true);
    } catch (err) {
      setError(err.message || 'Could not load admin data.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await fetch(`${PUBLIC_GATEWAY_CONFIG.apiBaseUrl}/admin/registrations/export`, {
        headers: { 'X-Admin-Key': adminKey.trim() },
      });
      if (!res.ok) throw new Error('Export failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'marutham-standalone-registrations.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="ms-main">
      <section className="ms-hero" style={{ paddingBottom: 42 }}>
        <div className="ms-container">
          <span className="ms-badge">Protected Admin Management</span>
          <h1 style={{ fontSize: 'clamp(26px, 3.6vw, 36px)' }}>Registration &amp; Payment Records</h1>
          <p className="ms-hero__sub">
            Displays live registrations including Food Preference (VEG / NON-VEG), 3-event selection, payment status, Event ID, and transaction logs.
          </p>
        </div>
      </section>

      <div className="ms-container" style={{ paddingTop: 28, paddingBottom: 48 }}>
        <div className="ms-card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end' }}>
            <div className="ms-field" style={{ flex: '1 1 280px' }}>
              <label htmlFor="ms-admin-key">
                <Lock size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                ADMIN_API_KEY (from backend/.env)
              </label>
              <input
                id="ms-admin-key"
                type="password"
                value={adminKey}
                onChange={(e) => setAdminKey(e.target.value)}
                placeholder="Paste backend ADMIN_API_KEY"
              />
            </div>
            <button type="button" className="ms-btn ms-btn--navy" disabled={busy} onClick={() => loadData()}>
              <RefreshCw size={15} /> {busy ? 'Loading...' : loaded ? 'Refresh Records' : 'Unlock Admin View'}
            </button>
            {loaded && (
              <button type="button" className="ms-btn ms-btn--gold" onClick={handleExportCsv}>
                <Download size={15} /> Export CSV
              </button>
            )}
          </div>
          {error && (
            <div className="ms-alert ms-alert--error" role="alert" style={{ marginTop: 14 }}>
              <AlertCircle size={17} /> <span>{error}</span>
            </div>
          )}
        </div>

        {loaded && stats && (
          <>
            <div className="ms-admin-stats">
              {[
                { label: 'Total', val: stats.total },
                { label: 'Confirmed', val: stats.confirmed },
                { label: 'Paid', val: stats.paid },
                { label: 'Pending', val: stats.pending },
                { label: 'Failed', val: stats.failed },
                { label: 'VEG', val: stats.vegCount },
                { label: 'NON-VEG', val: stats.nonVegCount },
              ].map((s) => (
                <div key={s.label} className="ms-stat-box">
                  <small>{s.label}</small>
                  <strong>{s.val}</strong>
                </div>
              ))}
            </div>

            <div className="ms-card" style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
                <select
                  value={foodFilter}
                  onChange={(e) => {
                    setFoodFilter(e.target.value);
                    loadData(adminKey, e.target.value, statusFilter);
                  }}
                  style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1' }}
                >
                  <option value="all">All Food Preferences</option>
                  <option value="VEG">VEG Only</option>
                  <option value="NON-VEG">NON-VEG Only</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    loadData(adminKey, foodFilter, e.target.value);
                  }}
                  style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1' }}
                >
                  <option value="all">All Payment Statuses</option>
                  <option value="NOT_INITIATED">NOT_INITIATED</option>
                  <option value="PENDING">PENDING</option>
                  <option value="SUCCESS">SUCCESS</option>
                  <option value="FAILED">FAILED</option>
                  <option value="CANCELLED">CANCELLED</option>
                  <option value="REFUNDED">REFUNDED</option>
                </select>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="ms-table">
                  <thead>
                    <tr>
                      <th>Event ID</th>
                      <th>Reg ID</th>
                      <th>Student</th>
                      <th>College</th>
                      <th>Food</th>
                      <th>Events (Max 3)</th>
                      <th>Amount</th>
                      <th>Payment Status</th>
                      <th>Confirmation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={9} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>
                          No registrations found yet.
                        </td>
                      </tr>
                    ) : (
                      rows.map((r) => (
                        <tr key={r.registrationId}>
                          <td className="ms-mono">{r.eventId || '—'}</td>
                          <td className="ms-mono">{r.registrationId}</td>
                          <td><strong>{r.fullName}</strong><br /><small>{r.mobile}</small></td>
                          <td>{r.collegeName}<br /><small>{r.department} · {r.yearOfStudy}</small></td>
                          <td>
                            <span className={`ms-food-tag ${r.foodPreference === 'VEG' ? 'is-veg' : 'is-nonveg'}`}>
                              {r.foodPreference}
                            </span>
                          </td>
                          <td>{(r.selectedEvents || []).map((e) => e.eventName).join(', ')} ({r.eventCount}/3)</td>
                          <td>₹{r.totalPayable}</td>
                          <td><strong>{r.paymentStatus}</strong></td>
                          <td>{r.registrationStatus}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="ms-card">
              <h3 style={{ margin: '0 0 12px', color: '#0b1c2d' }}>Transaction &amp; Audit Log ({logs.length})</h3>
              <div style={{ display: 'grid', gap: 8, maxHeight: 280, overflowY: 'auto' }}>
                {logs.map((l) => (
                  <div key={l.logId} className="ms-log-row">
                    <strong>{l.action}</strong>{' '}
                    <small>{l.registrationId} {l.orderId ? `· ${l.orderId}` : ''} · {l.timestamp}</small>
                    <div>{l.message}</div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
};

export default AdminPreviewPage;
