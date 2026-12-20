import React, { useState, useEffect, useCallback } from 'react';
import { Folder, FolderOpen, Download, Search, Eye, X, RefreshCw, Sparkles } from 'lucide-react';
import {
  getMaruthamAdminStats,
  getMaruthamAdminRegistrations,
  getMaruthamAdminRegistrationDetail,
  getMaruthamAdminCelebrity,
  updateMaruthamAdminCelebrity,
  downloadMaruthamExport,
} from '../../../services/maruthamService';
import defaultEvents from '../../../data/maruthamEvents.json';

const MaruthamAdminTab = () => {
  const [folderOpen, setFolderOpen] = useState(true);
  const [stats, setStats] = useState(null);
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('all');
  const [collegeFilter, setCollegeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  // Detail modal
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Celebrity Mystery Reveal editor
  const [celebrity, setCelebrity] = useState({
    heading: 'A LEGEND IS COMING…',
    promoLine: '',
    supportingText: '',
    ctaLabel: 'THE REVEAL IS COMING SOON',
    celebrityName: '',
    celebrityTitle: '',
    celebrityImage: '',
    revealAnnouncement: '',
    isRevealed: false,
    isVisible: true,
  });
  const [celebMsg, setCelebMsg] = useState('');
  const [celebSaving, setCelebSaving] = useState(false);

  const loadStatsAndCelebrity = useCallback(async () => {
    try {
      const [sRes, cRes] = await Promise.all([
        getMaruthamAdminStats(),
        getMaruthamAdminCelebrity(),
      ]);
      if (sRes?.data) setStats(sRes.data);
      if (cRes?.data) setCelebrity(cRes.data);
    } catch (err) {
      setError(err.message || 'Could not load Marutham statistics.');
    }
  }, []);

  const loadRegistrations = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getMaruthamAdminRegistrations({
        search,
        eventId: eventFilter,
        college: collegeFilter,
        paymentStatus: statusFilter,
        dateFrom,
        dateTo,
        page,
        limit: 20,
      });
      setRows(Array.isArray(res?.data) ? res.data : []);
      if (res?.pagination) setPagination(res.pagination);
    } catch (err) {
      setError(err.message || 'Could not load registrations.');
    } finally {
      setLoading(false);
    }
  }, [search, eventFilter, collegeFilter, statusFilter, dateFrom, dateTo, page]);

  useEffect(() => {
    loadStatsAndCelebrity();
  }, [loadStatsAndCelebrity]);

  useEffect(() => {
    if (folderOpen) loadRegistrations();
  }, [folderOpen, loadRegistrations]);

  const handleOpenDetail = async (regId) => {
    try {
      setDetailLoading(true);
      const res = await getMaruthamAdminRegistrationDetail(regId);
      if (res?.data) setDetail(res.data);
    } catch (err) {
      setError(err.message || 'Could not load registration detail.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleExport = async (format, evId = eventFilter) => {
    try {
      setExporting(true);
      setError('');
      await downloadMaruthamExport({ format, eventId: evId, paymentStatus: statusFilter });
    } catch (err) {
      setError(err.message || 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleSaveCelebrity = async (e) => {
    e.preventDefault();
    try {
      setCelebSaving(true);
      setCelebMsg('');
      const res = await updateMaruthamAdminCelebrity(celebrity);
      if (res?.data) setCelebrity(res.data);
      setCelebMsg(res?.message || 'Celebrity reveal settings saved.');
    } catch (err) {
      setCelebMsg(`Error: ${err.message}`);
    } finally {
      setCelebSaving(false);
    }
  };

  const cardStyle = {
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: 10,
    padding: '16px 18px',
  };

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Header folder toggle */}
      <div style={{ ...cardStyle, borderColor: '#c9a24b', background: '#14110f', color: '#faf6ec' }}>
        <button
          type="button"
          onClick={() => setFolderOpen((v) => !v)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'transparent',
            border: 'none',
            color: '#faf6ec',
            cursor: 'pointer',
            padding: 0,
            textAlign: 'left',
            gap: 12,
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {folderOpen ? <FolderOpen size={22} color="#c9a24b" /> : <Folder size={22} color="#c9a24b" />}
            <span>
              <strong style={{ display: 'block', fontSize: '1.05rem', letterSpacing: '0.04em' }}>
                MARUTHAM – NATIONAL LEVEL INTER-COLLEGE MEET
              </strong>
              <small style={{ color: '#cfc6b5' }}>
                Live registrations from dedicated MongoDB collections (gateway mode: {stats?.paymentGatewayMode || 'pending_credentials'})
              </small>
            </span>
          </span>
          <span style={{ fontSize: '0.82rem', color: '#c9a24b', fontWeight: 700 }}>
            {folderOpen ? 'Hide Folder' : 'Open Folder'}
          </span>
        </button>
      </div>

      {error && (
        <div style={{ padding: '12px 14px', borderRadius: 8, background: '#fef2f2', border: '1px solid #dc2626', color: '#991b1b', fontWeight: 600 }}>
          {error}
        </div>
      )}

      {folderOpen && (
        <>
          {/* Summary Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
            {[
              { label: 'Total Registrations', val: stats?.totalRegistrations ?? 0, color: '#0f172a' },
              { label: 'Successful / Paid', val: stats?.paidRegistrations ?? 0, color: '#15803d' },
              { label: 'Pending Payments', val: stats?.pendingPayments ?? 0, color: '#b45309' },
              { label: 'Failed Payments', val: stats?.failedPayments ?? 0, color: '#b91c1c' },
              { label: 'Cancelled', val: stats?.cancelledPayments ?? 0, color: '#64748b' },
              { label: 'Unique Participants', val: stats?.totalParticipants ?? 0, color: '#1d4ed8' },
              { label: 'Duplicate Flags', val: stats?.duplicateAttempts ?? 0, color: '#7c2d12' },
            ].map((s) => (
              <div key={s.label} style={cardStyle}>
                <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>{s.label}</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: s.color, marginTop: 4 }}>{s.val}</div>
              </div>
            ))}
          </div>

          {/* Filters & Export Bar */}
          <div style={{ ...cardStyle, display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Registrations ({pagination.total})</h3>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => { loadStatsAndCelebrity(); loadRegistrations(); }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                >
                  <RefreshCw size={14} /> Refresh
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => handleExport('csv', 'all')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 6, border: '1px solid #14110f', background: '#14110f', color: '#faf6ec', cursor: 'pointer' }}
                >
                  <Download size={14} /> Export All CSV
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => handleExport('xls', 'all')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 6, border: '1px solid #15803d', background: '#15803d', color: '#fff', cursor: 'pointer' }}
                >
                  <Download size={14} /> Export All Excel
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
              <div style={{ position: 'relative' }}>
                <Search size={15} style={{ position: 'absolute', left: 10, top: 12, color: '#64748b' }} />
                <input
                  type="text"
                  placeholder="Search ID, name, mobile, email"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  style={{ width: '100%', padding: '9px 10px 9px 32px', borderRadius: 6, border: '1px solid #cbd5e1' }}
                />
              </div>
              <select
                value={eventFilter}
                onChange={(e) => { setEventFilter(e.target.value); setPage(1); }}
                style={{ padding: '9px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              >
                <option value="all">All Competitions</option>
                {defaultEvents.map((ev) => (
                  <option key={ev.id} value={ev.id}>{ev.name}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Filter by college"
                value={collegeFilter}
                onChange={(e) => { setCollegeFilter(e.target.value); setPage(1); }}
                style={{ padding: '9px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              />
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                style={{ padding: '9px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              >
                <option value="all">All Payment Statuses</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
                aria-label="From date"
                style={{ padding: '9px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
                aria-label="To date"
                style={{ padding: '9px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              />
            </div>

            {eventFilter !== 'all' && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => handleExport('csv', eventFilter)}
                  style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #c9a24b', background: '#fdf9ef', cursor: 'pointer', fontSize: '0.84rem' }}
                >
                  Export Selected Event CSV
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => handleExport('xls', eventFilter)}
                  style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #c9a24b', background: '#fdf9ef', cursor: 'pointer', fontSize: '0.84rem' }}
                >
                  Export Selected Event Excel
                </button>
              </div>
            )}

            {/* Table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem', minWidth: 920 }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '2px solid #e2e8f0' }}>
                    {['Reg ID', 'Contact', 'College / Dept', 'Mobile / Email', 'Events', 'Participants / Fee', 'Date', 'Payment Status', 'Ref', 'Action'].map((h) => (
                      <th key={h} style={{ padding: '10px 8px', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr><td colSpan={10} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>Loading registrations...</td></tr>
                  )}
                  {!loading && rows.length === 0 && (
                    <tr><td colSpan={10} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>No Marutham registrations match the current filters.</td></tr>
                  )}
                  {!loading && rows.map((r) => (
                    <tr key={r._id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '10px 8px', fontFamily: 'monospace', fontWeight: 700 }}>{r.registrationId}</td>
                      <td style={{ padding: '10px 8px' }}>{r.contactName}</td>
                      <td style={{ padding: '10px 8px' }}>
                        <strong>{r.collegeName}</strong>
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{r.department}</div>
                      </td>
                      <td style={{ padding: '10px 8px' }}>
                        <div>{r.mobile}</div>
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{r.email}</div>
                      </td>
                      <td style={{ padding: '10px 8px' }}>
                        {(r.selectedEvents || []).map((e) => e.eventName).join(', ')}
                      </td>
                      <td style={{ padding: '10px 8px', whiteSpace: 'nowrap' }}>
                        {r.totalParticipants} · ₹{r.amount}
                      </td>
                      <td style={{ padding: '10px 8px', whiteSpace: 'nowrap' }}>
                        {r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'}
                      </td>
                      <td style={{ padding: '10px 8px' }}>
                        <span style={{
                          padding: '3px 8px',
                          borderRadius: 999,
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          background: r.paymentStatus === 'paid' ? '#dcfce7' : r.paymentStatus === 'failed' ? '#fee2e2' : '#fef3c7',
                          color: r.paymentStatus === 'paid' ? '#166534' : r.paymentStatus === 'failed' ? '#991b1b' : '#92400e',
                        }}>
                          {r.paymentStatus}
                        </span>
                      </td>
                      <td style={{ padding: '10px 8px', fontSize: '0.78rem', fontFamily: 'monospace' }}>
                        {r.transactionId || r.paymentOrderId || '—'}
                      </td>
                      <td style={{ padding: '10px 8px' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(r.registrationId)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                        >
                          <Eye size={14} /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10 }}>
                <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={{ padding: '6px 12px' }}>Prev</button>
                <span>Page {pagination.page} / {pagination.totalPages}</span>
                <button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)} style={{ padding: '6px 12px' }}>Next</button>
              </div>
            )}
          </div>

          {/* Competition-wise counts */}
          <div style={cardStyle}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem' }}>Competition-wise Live Counts</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '8px' }}>Competition</th>
                    <th style={{ padding: '8px' }}>Category</th>
                    <th style={{ padding: '8px' }}>Teams / Entries</th>
                    <th style={{ padding: '8px' }}>Members</th>
                    <th style={{ padding: '8px' }}>Coordinator Export</th>
                  </tr>
                </thead>
                <tbody>
                  {(stats?.eventCounts || []).map((ec) => (
                    <tr key={ec.eventId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '8px', fontWeight: 600 }}>{ec.eventName}</td>
                      <td style={{ padding: '8px', color: '#475569' }}>{ec.category}</td>
                      <td style={{ padding: '8px' }}>{ec.entries}</td>
                      <td style={{ padding: '8px' }}>{ec.members}</td>
                      <td style={{ padding: '8px', display: 'flex', gap: 6 }}>
                        <button type="button" onClick={() => handleExport('csv', ec.eventId)} style={{ padding: '4px 8px', fontSize: '0.78rem', cursor: 'pointer' }}>CSV</button>
                        <button type="button" onClick={() => handleExport('xls', ec.eventId)} style={{ padding: '4px 8px', fontSize: '0.78rem', cursor: 'pointer' }}>Excel</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Celebrity Mystery Reveal Admin Control */}
          <div style={{ ...cardStyle, borderColor: '#7a1f1f' }}>
            <h3 style={{ margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={18} color="#7a1f1f" /> Special Celebrity Guest – Mystery Reveal Control
            </h3>
            <form onSubmit={handleSaveCelebrity} style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                <label style={{ display: 'grid', gap: 4, fontSize: '0.86rem', fontWeight: 600 }}>
                  Heading
                  <input value={celebrity.heading || ''} onChange={(e) => setCelebrity({ ...celebrity, heading: e.target.value })} style={{ padding: '8px', border: '1px solid #cbd5e1', borderRadius: 6 }} />
                </label>
                <label style={{ display: 'grid', gap: 4, fontSize: '0.86rem', fontWeight: 600 }}>
                  CTA Label
                  <input value={celebrity.ctaLabel || ''} onChange={(e) => setCelebrity({ ...celebrity, ctaLabel: e.target.value })} style={{ padding: '8px', border: '1px solid #cbd5e1', borderRadius: 6 }} />
                </label>
              </div>
              <label style={{ display: 'grid', gap: 4, fontSize: '0.86rem', fontWeight: 600 }}>
                Promotional One-Line Copy
                <input value={celebrity.promoLine || ''} onChange={(e) => setCelebrity({ ...celebrity, promoLine: e.target.value })} style={{ padding: '8px', border: '1px solid #cbd5e1', borderRadius: 6 }} />
              </label>
              <label style={{ display: 'grid', gap: 4, fontSize: '0.86rem', fontWeight: 600 }}>
                Supporting Text
                <textarea rows={2} value={celebrity.supportingText || ''} onChange={(e) => setCelebrity({ ...celebrity, supportingText: e.target.value })} style={{ padding: '8px', border: '1px solid #cbd5e1', borderRadius: 6 }} />
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                <label style={{ display: 'grid', gap: 4, fontSize: '0.86rem', fontWeight: 600 }}>
                  Official Celebrity Name (shown only after reveal)
                  <input value={celebrity.celebrityName || ''} onChange={(e) => setCelebrity({ ...celebrity, celebrityName: e.target.value })} style={{ padding: '8px', border: '1px solid #cbd5e1', borderRadius: 6 }} />
                </label>
                <label style={{ display: 'grid', gap: 4, fontSize: '0.86rem', fontWeight: 600 }}>
                  Official Celebrity Image URL
                  <input value={celebrity.celebrityImage || ''} onChange={(e) => setCelebrity({ ...celebrity, celebrityImage: e.target.value })} style={{ padding: '8px', border: '1px solid #cbd5e1', borderRadius: 6 }} />
                </label>
              </div>
              <label style={{ display: 'grid', gap: 4, fontSize: '0.86rem', fontWeight: 600 }}>
                Reveal Announcement Text
                <textarea rows={2} value={celebrity.revealAnnouncement || ''} onChange={(e) => setCelebrity({ ...celebrity, revealAnnouncement: e.target.value })} style={{ padding: '8px', border: '1px solid #cbd5e1', borderRadius: 6 }} />
              </label>
              <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                  <input type="checkbox" checked={Boolean(celebrity.isVisible)} onChange={(e) => setCelebrity({ ...celebrity, isVisible: e.target.checked })} />
                  Show Section on /marutham
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600, color: '#991b1b' }}>
                  <input type="checkbox" checked={Boolean(celebrity.isRevealed)} onChange={(e) => setCelebrity({ ...celebrity, isRevealed: e.target.checked })} />
                  Officially Reveal Celebrity Identity (OFF = 3 anonymous silhouettes)
                </label>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button type="submit" disabled={celebSaving} style={{ padding: '9px 18px', background: '#14110f', color: '#faf6ec', border: '1px solid #c9a24b', borderRadius: 6, fontWeight: 700, cursor: 'pointer' }}>
                  {celebSaving ? 'Saving...' : 'Save Celebrity Settings'}
                </button>
                {celebMsg && <span style={{ fontSize: '0.88rem', fontWeight: 600, color: '#166534' }}>{celebMsg}</span>}
              </div>
            </form>
          </div>
        </>
      )}

      {/* Registration detail modal */}
      {(detail || detailLoading) && (
        <div
          onClick={() => setDetail(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 720, maxHeight: '88vh', overflowY: 'auto', background: '#fff', borderRadius: 10, padding: 24 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>
                {detail ? `Registration ${detail.registration.registrationId}` : 'Loading...'}
              </h3>
              <button type="button" onClick={() => setDetail(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }} aria-label="Close detail modal">
                <X size={20} />
              </button>
            </div>
            {detail && (
              <div style={{ display: 'grid', gap: 14, fontSize: '0.92rem' }}>
                <div>
                  <strong>{detail.registration.collegeName}</strong> — {detail.registration.department}<br />
                  Contact: {detail.registration.contactName} · {detail.registration.mobile} · {detail.registration.email}<br />
                  Payment: <strong>{detail.registration.paymentStatus.toUpperCase()}</strong> · ₹{detail.registration.amount} ({detail.registration.totalParticipants} participants)
                </div>
                <div>
                  <h4>Event Entries & Teams</h4>
                  {(detail.eventEntries || []).map((ev) => (
                    <div key={ev._id} style={{ padding: 10, border: '1px solid #e2e8f0', borderRadius: 6, marginBottom: 8 }}>
                      <strong>{ev.eventName}</strong> {ev.teamName ? `— ${ev.teamName}` : ''}
                      <div>Members: {(ev.members || []).map((m) => `${m.fullName}${m.role ? ` (${m.role})` : ''} [${m.collegeIdNumber}]`).join(', ')}</div>
                      {ev.extraFields && Object.keys(ev.extraFields).length > 0 && (
                        <div style={{ color: '#475569', fontSize: '0.84rem' }}>
                          Extra: {Object.entries(ev.extraFields).map(([k, v]) => `${k}=${v}`).join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div>
                  <h4>Payment Transactions</h4>
                  {(detail.payments || []).map((pay) => (
                    <div key={pay._id} style={{ padding: 8, border: '1px solid #e2e8f0', borderRadius: 6, marginBottom: 6, fontSize: '0.84rem' }}>
                      Order: <code>{pay.orderId}</code> · Status: <strong>{pay.status}</strong> · ₹{pay.amount} · Gateway: {pay.gateway}
                      {pay.transactionId && <div>Txn: <code>{pay.transactionId}</code></div>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MaruthamAdminTab;
