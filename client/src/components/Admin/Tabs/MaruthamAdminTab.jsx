import React, { useState, useEffect, useCallback } from 'react';
import {
  Folder,
  FolderOpen,
  Download,
  Search,
  Eye,
  X,
  RefreshCw,
  Sparkles,
  History,
  AlertTriangle,
} from 'lucide-react';
import {
  getMaruthamAdminStats,
  getMaruthamAdminRegistrations,
  getMaruthamAdminRegistrationDetail,
  getMaruthamAdminCelebrity,
  updateMaruthamAdminCelebrity,
  downloadMaruthamExport,
  getMaruthamAdminPaymentConfig,
  recheckMaruthamAdminPayment,
} from '../../../services/maruthamService';
import defaultEvents from '../../../data/maruthamEvents.json';

const badgeStyle = (status) => {
  const s = String(status || '').toUpperCase();
  if (s === 'SUCCESS' || s === 'PAID' || s === 'CONFIRMED') {
    return { background: '#dcfce7', color: '#166534', border: '1px solid #86efac' };
  }
  if (s === 'FAILED' || s === 'CANCELLED' || s === 'REFUNDED') {
    return { background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5' };
  }
  return { background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d' };
};

const formatDate = (val) => {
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
  const [foodFilter, setFoodFilter] = useState('all');
  const [collegeFilter, setCollegeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [regStatusFilter, setRegStatusFilter] = useState('all');
  const [duplicateOnly, setDuplicateOnly] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  // Detail modal
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [gatewayConfig, setGatewayConfig] = useState(null);
  const [recheckingOrderId, setRecheckingOrderId] = useState('');
  const [recheckMsg, setRecheckMsg] = useState('');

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
      const [sRes, cRes, gRes] = await Promise.all([
        getMaruthamAdminStats(),
        getMaruthamAdminCelebrity(),
        getMaruthamAdminPaymentConfig().catch(() => null),
      ]);
      if (sRes?.data) setStats(sRes.data);
      if (cRes?.data) setCelebrity(cRes.data);
      if (gRes?.data) setGatewayConfig(gRes.data);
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
        foodPreference: foodFilter,
        college: collegeFilter,
        paymentStatus: statusFilter,
        registrationStatus: regStatusFilter,
        duplicateOnly: duplicateOnly ? 'true' : '',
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
  }, [
    search,
    eventFilter,
    foodFilter,
    collegeFilter,
    statusFilter,
    regStatusFilter,
    duplicateOnly,
    dateFrom,
    dateTo,
    page,
  ]);

  useEffect(() => {
    loadStatsAndCelebrity();
  }, [loadStatsAndCelebrity]);

  useEffect(() => {
    if (folderOpen) loadRegistrations();
  }, [folderOpen, loadRegistrations]);

  const handleOpenDetail = async (id) => {
    try {
      setDetailLoading(true);
      setRecheckMsg('');
      const res = await getMaruthamAdminRegistrationDetail(id);
      if (res?.data) setDetail(res.data);
    } catch (err) {
      setError(err.message || 'Could not load registration detail.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleRecheckPayment = async (orderId, registrationId) => {
    if (!orderId || recheckingOrderId) return;
    try {
      setRecheckingOrderId(orderId);
      setRecheckMsg('');
      const res = await recheckMaruthamAdminPayment(orderId);
      setRecheckMsg(res?.message || 'Status check completed.');
      await Promise.all([
        handleOpenDetail(registrationId),
        loadStatsAndCelebrity(),
        loadRegistrations(),
      ]);
    } catch (err) {
      setRecheckMsg(`Recheck failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setRecheckingOrderId('');
    }
  };

  const handleExport = async (format, evId = eventFilter) => {
    try {
      setExporting(true);
      setError('');
      await downloadMaruthamExport({
        format,
        eventId: evId,
        foodPreference: foodFilter,
        paymentStatus: statusFilter,
        registrationStatus: regStatusFilter,
      });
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
      {/* Header Folder Toggle (SVASC Navy + Gold) */}
      <div
        style={{
          ...cardStyle,
          borderColor: '#f5b400',
          borderWidth: 2,
          background: 'linear-gradient(120deg, #0b1c2d 0%, #003366 100%)',
          color: '#ffffff',
        }}
      >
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
            color: '#ffffff',
            cursor: 'pointer',
            padding: 0,
            textAlign: 'left',
            gap: 12,
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {folderOpen ? (
              <FolderOpen size={24} color="#f5b400" />
            ) : (
              <Folder size={24} color="#f5b400" />
            )}
            <span>
              <strong style={{ display: 'block', fontSize: '1.05rem', letterSpacing: '0.03em' }}>
                MARUTHAM – NATIONAL LEVEL INTER-COLLEGE MEET
              </strong>
              <small style={{ color: '#cbd5e1' }}>
                Live registrations from MongoDB · Gateway mode: {stats?.paymentGatewayMode || 'pending_credentials'}
              </small>
            </span>
          </span>
          <span style={{ fontSize: '0.84rem', color: '#ffc70b', fontWeight: 700 }}>
            {folderOpen ? 'Hide Folder' : 'Open Folder'}
          </span>
        </button>
      </div>

      {error && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 8,
            background: '#fef2f2',
            border: '1px solid #dc2626',
            color: '#991b1b',
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {folderOpen && (
        <>
          {/* Non-secret IOBPAY Gateway Readiness Summary */}
          {gatewayConfig?.iobpay && (
            <div
              style={{
                ...cardStyle,
                borderLeft: `4px solid ${gatewayConfig.iobpay.ready ? '#15803d' : '#f5b400'}`,
                background: '#f8fafc',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <strong style={{ color: '#0b1c2d', fontSize: '0.96rem' }}>
                    IOBPAY Gateway Status — MID {gatewayConfig.iobpay.merchantId} ({gatewayConfig.iobpay.merchantName})
                  </strong>
                  <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: 4 }}>
                    {gatewayConfig.iobpay.organisation} · Env: <strong>{gatewayConfig.iobpay.environment}</strong> · Provider: <strong>{gatewayConfig.activeProvider}</strong>
                  </div>
                </div>
                <span
                  style={{
                    ...badgeStyle(gatewayConfig.iobpay.ready ? 'SUCCESS' : 'PENDING'),
                    padding: '4px 10px',
                    borderRadius: 999,
                    fontSize: '0.75rem',
                    fontWeight: 700,
                  }}
                >
                  {gatewayConfig.iobpay.ready ? 'READY' : gatewayConfig.iobpay.mode}
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 8, fontSize: '0.8rem', color: '#334155' }}>
                <span>Endpoints (.bank.in): <strong>{gatewayConfig.iobpay.endpointsValid ? 'Valid HTTPS' : 'Check Needed'}</strong></span>
                <span>API Spec Verified: <strong>{gatewayConfig.iobpay.specVerified ? 'Yes' : 'Pending Bank Kit'}</strong></span>
                <span>Credentials Set: <strong>{gatewayConfig.iobpay.credentialsConfigured ? 'Yes' : 'Pending'}</strong></span>
                <span>Bank IPs (verify direction): <code>{(gatewayConfig.iobpay.bankIpAddresses || []).join(', ')}</code></span>
              </div>
              {!gatewayConfig.iobpay.ready && (
                <p style={{ margin: '8px 0 0', fontSize: '0.8rem', color: '#92400e' }}>
                  {gatewayConfig.iobpay.message} Support: {(gatewayConfig.iobpay.supportEmails || []).join(' / ')} · {gatewayConfig.iobpay.supportPhone}
                </p>
              )}
            </div>
          )}

          {/* Summary Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
            {[
              { label: 'Total Registrations', val: stats?.totalRegistrations ?? 0, color: '#0b1c2d' },
              { label: 'Confirmed Registrations', val: stats?.confirmedRegistrations ?? 0, color: '#15803d' },
              { label: 'Paid Registrations', val: stats?.paidRegistrations ?? 0, color: '#166534' },
              { label: 'Pending Payments', val: stats?.pendingPayments ?? 0, color: '#b45309' },
              { label: 'Failed Payments', val: stats?.failedPayments ?? 0, color: '#b91c1c' },
              { label: 'Cancelled Registrations', val: stats?.cancelledRegistrations ?? 0, color: '#64748b' },
              { label: 'Unique Participants', val: stats?.totalParticipants ?? 0, color: '#003366' },
              { label: 'Veg Food', val: stats?.vegCount ?? 0, color: '#15803d' },
              { label: 'Non-Veg Food', val: stats?.nonVegCount ?? 0, color: '#b91c1c' },
              { label: 'Duplicate Attempts', val: stats?.duplicateAttempts ?? 0, color: '#9a3412' },
            ].map((s) => (
              <div key={s.label} style={{ ...cardStyle, borderTop: `3px solid ${s.color}` }}>
                <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>{s.label}</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: s.color, marginTop: 4 }}>
                  {s.val}
                </div>
              </div>
            ))}
          </div>

          {/* Competition-wise & College-wise Breakdown */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
            <div style={cardStyle}>
              <h3 style={{ margin: '0 0 12px', fontSize: '1rem', color: '#0b1c2d' }}>
                Competition-wise Registration Count
              </h3>
              <div style={{ maxHeight: 280, overflowY: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ padding: '7px 8px' }}>Competition</th>
                      <th style={{ padding: '7px 8px', textAlign: 'right' }}>Teams</th>
                      <th style={{ padding: '7px 8px', textAlign: 'right' }}>Members</th>
                      <th style={{ padding: '7px 8px', textAlign: 'right' }}>CSV</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(stats?.eventCounts || []).map((ev) => (
                      <tr key={ev.eventId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '6px 8px', fontWeight: 600 }}>{ev.eventName}</td>
                        <td style={{ padding: '6px 8px', textAlign: 'right' }}>{ev.entries}</td>
                        <td style={{ padding: '6px 8px', textAlign: 'right' }}>{ev.members}</td>
                        <td style={{ padding: '6px 8px', textAlign: 'right' }}>
                          <button
                            type="button"
                            disabled={exporting}
                            onClick={() => handleExport('csv', ev.eventId)}
                            style={{
                              padding: '3px 7px',
                              fontSize: '0.72rem',
                              borderRadius: 4,
                              border: '1px solid #cbd5e1',
                              background: '#fff',
                              cursor: 'pointer',
                            }}
                          >
                            Export
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={cardStyle}>
              <h3 style={{ margin: '0 0 12px', fontSize: '1rem', color: '#0b1c2d' }}>
                College-wise Registration Count
              </h3>
              <div style={{ maxHeight: 280, overflowY: 'auto' }}>
                {!stats?.collegeCounts?.length ? (
                  <p style={{ margin: 0, color: '#64748b', fontSize: '0.88rem' }}>
                    No college registrations recorded yet.
                  </p>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
                        <th style={{ padding: '7px 8px' }}>College</th>
                        <th style={{ padding: '7px 8px', textAlign: 'right' }}>Regs</th>
                        <th style={{ padding: '7px 8px', textAlign: 'right' }}>Confirmed</th>
                        <th style={{ padding: '7px 8px', textAlign: 'right' }}>Participants</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.collegeCounts.map((c) => (
                        <tr key={c.collegeName} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '6px 8px', fontWeight: 600 }}>{c.collegeName}</td>
                          <td style={{ padding: '6px 8px', textAlign: 'right' }}>{c.registrations}</td>
                          <td style={{ padding: '6px 8px', textAlign: 'right', color: '#15803d', fontWeight: 700 }}>
                            {c.confirmed}
                          </td>
                          <td style={{ padding: '6px 8px', textAlign: 'right' }}>{c.participants}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>

          {/* Filters & Export Bar */}
          <div style={{ ...cardStyle, display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0b1c2d' }}>
                Registrations ({pagination.total})
              </h3>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => { loadStatsAndCelebrity(); loadRegistrations(); }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontWeight: 600 }}
                >
                  <RefreshCw size={14} /> Refresh
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => handleExport('csv', 'all')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 6, border: '1px solid #0b1c2d', background: '#0b1c2d', color: '#fff', cursor: 'pointer', fontWeight: 600 }}
                >
                  <Download size={14} /> Export CSV
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => handleExport('xls', 'all')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 6, border: '1px solid #15803d', background: '#15803d', color: '#fff', cursor: 'pointer', fontWeight: 600 }}
                >
                  <Download size={14} /> Export Excel
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: 10 }}>
              <div style={{ position: 'relative' }}>
                <Search size={15} style={{ position: 'absolute', left: 10, top: 12, color: '#64748b' }} />
                <input
                  type="text"
                  placeholder="Event ID, Reg ID, Name, College"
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

              <select
                value={foodFilter}
                onChange={(e) => { setFoodFilter(e.target.value); setPage(1); }}
                style={{ padding: '9px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              >
                <option value="all">All Food Preferences</option>
                <option value="VEG">VEG Only</option>
                <option value="NON-VEG">NON-VEG Only</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                style={{ padding: '9px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              >
                <option value="all">All Payment Statuses</option>
                <option value="NOT_INITIATED">NOT_INITIATED</option>
                <option value="PENDING">PENDING</option>
                <option value="SUCCESS">SUCCESS (PAID)</option>
                <option value="FAILED">FAILED</option>
                <option value="CANCELLED">CANCELLED</option>
                <option value="REFUNDED">REFUNDED</option>
              </select>

              <select
                value={regStatusFilter}
                onChange={(e) => { setRegStatusFilter(e.target.value); setPage(1); }}
                style={{ padding: '9px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              >
                <option value="all">All Confirmation Statuses</option>
                <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                <option value="CONFIRMED">CONFIRMED</option>
                <option value="FAILED">FAILED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>

              <input
                type="text"
                placeholder="Filter college"
                value={collegeFilter}
                onChange={(e) => { setCollegeFilter(e.target.value); setPage(1); }}
                style={{ padding: '9px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              />

              <input
                type="date"
                value={dateFrom}
                onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
                title="From date"
                style={{ padding: '9px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
                title="To date"
                style={{ padding: '9px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              />

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={duplicateOnly}
                  onChange={(e) => { setDuplicateOnly(e.target.checked); setPage(1); }}
                />
                Duplicates Only
              </label>
            </div>

            {/* Data Table (all 13 required columns) */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', minWidth: 1180, borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                <thead>
                  <tr style={{ background: '#0b1c2d', color: '#fff', textAlign: 'left' }}>
                    <th style={{ padding: '10px 10px' }}>Event ID</th>
                    <th style={{ padding: '10px 10px' }}>Registration ID</th>
                    <th style={{ padding: '10px 10px' }}>Student Name</th>
                    <th style={{ padding: '10px 10px' }}>College</th>
                    <th style={{ padding: '10px 10px' }}>Dept</th>
                    <th style={{ padding: '10px 10px' }}>Year</th>
                    <th style={{ padding: '10px 10px' }}>City / State</th>
                    <th style={{ padding: '10px 10px' }}>Mobile</th>
                    <th style={{ padding: '10px 10px' }}>Email</th>
                    <th style={{ padding: '10px 10px' }}>Food</th>
                    <th style={{ padding: '10px 10px' }}>Selected Competition</th>
                    <th style={{ padding: '10px 10px' }}>Reg Date</th>
                    <th style={{ padding: '10px 10px' }}>Payment Status</th>
                    <th style={{ padding: '10px 10px' }}>Txn Ref</th>
                    <th style={{ padding: '10px 10px' }}>Confirmation</th>
                    <th style={{ padding: '10px 10px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={16} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>
                        Loading registrations...
                      </td>
                    </tr>
                  ) : rows.length === 0 ? (
                    <tr>
                      <td colSpan={16} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>
                        No Marutham registrations match the current filters.
                      </td>
                    </tr>
                  ) : (
                    rows.map((r) => (
                      <tr key={r.registrationId} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '9px 10px', fontFamily: 'monospace', fontWeight: 700, color: r.eventId ? '#15803d' : '#94a3b8' }}>
                          {r.eventId || '—'}
                        </td>
                        <td style={{ padding: '9px 10px', fontFamily: 'monospace', fontWeight: 700, color: '#0b1c2d' }}>
                          {r.registrationId}
                          {r.duplicateFlag && (
                            <span
                              title={r.duplicateNote || 'Duplicate attempt flagged'}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                                marginLeft: 6,
                                padding: '1px 5px',
                                borderRadius: 4,
                                background: '#ffedd5',
                                color: '#9a3412',
                                fontSize: '0.7rem',
                                fontFamily: 'sans-serif',
                              }}
                            >
                              <AlertTriangle size={10} /> {r.duplicateAttemptCount || 1}
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '9px 10px', fontWeight: 600 }}>{r.contactName}</td>
                        <td style={{ padding: '9px 10px' }}>{r.collegeName}</td>
                        <td style={{ padding: '9px 10px' }}>{r.department}</td>
                        <td style={{ padding: '9px 10px' }}>{r.yearOfStudy || '—'}</td>
                        <td style={{ padding: '9px 10px' }}>
                          {r.city || r.state ? `${r.city || ''}${r.city && r.state ? ', ' : ''}${r.state || ''}` : '—'}
                        </td>
                        <td style={{ padding: '9px 10px' }}>{r.mobile}</td>
                        <td style={{ padding: '9px 10px' }}>{r.email}</td>
                        <td style={{ padding: '9px 10px' }}>
                          {r.foodPreference ? (
                            <span
                              style={{
                                background: r.foodPreference === 'VEG' ? '#dcfce7' : '#fee2e2',
                                color: r.foodPreference === 'VEG' ? '#166534' : '#991b1b',
                                border: `1px solid ${r.foodPreference === 'VEG' ? '#86efac' : '#fca5a5'}`,
                                padding: '3px 8px',
                                borderRadius: 999,
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {r.foodPreference}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td style={{ padding: '9px 10px' }}>
                          {(r.selectedEvents || []).map((e) => e.eventName).join(', ')}
                        </td>
                        <td style={{ padding: '9px 10px', whiteSpace: 'nowrap' }}>{formatDate(r.createdAt)}</td>
                        <td style={{ padding: '9px 10px' }}>
                          <span style={{ ...badgeStyle(r.paymentStatus), padding: '3px 8px', borderRadius: 999, fontSize: '0.72rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                            {r.paymentStatus}
                          </span>
                        </td>
                        <td style={{ padding: '9px 10px', fontFamily: 'monospace', fontSize: '0.75rem' }}>
                          {r.transactionId || r.paymentOrderId || '—'}
                        </td>
                        <td style={{ padding: '9px 10px' }}>
                          <span style={{ ...badgeStyle(r.registrationStatus), padding: '3px 8px', borderRadius: 999, fontSize: '0.72rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                            {r.registrationStatus || 'PENDING_PAYMENT'}
                          </span>
                        </td>
                        <td style={{ padding: '9px 10px' }}>
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(r.registrationId)}
                            disabled={detailLoading}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '5px 9px',
                              borderRadius: 6,
                              border: '1px solid #cbd5e1',
                              background: '#fff',
                              cursor: 'pointer',
                              fontWeight: 600,
                            }}
                          >
                            <Eye size={13} /> View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                >
                  Prev
                </button>
                <span style={{ fontSize: '0.84rem', color: '#475569' }}>
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Mystery Celebrity Reveal Settings */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <Sparkles size={18} color="#f5b400" />
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0b1c2d' }}>
            Mystery Celebrity Reveal Controls
          </h3>
        </div>
        <form onSubmit={handleSaveCelebrity} style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.88rem' }}>
              <input
                type="checkbox"
                checked={celebrity.isVisible}
                onChange={(e) => setCelebrity({ ...celebrity, isVisible: e.target.checked })}
              />
              Show Section on /marutham
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.88rem' }}>
              <input
                type="checkbox"
                checked={celebrity.isRevealed}
                onChange={(e) => setCelebrity({ ...celebrity, isRevealed: e.target.checked })}
              />
              Officially Reveal Celebrity
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            <input
              type="text"
              placeholder="Heading (e.g. A LEGEND IS COMING…)"
              value={celebrity.heading}
              onChange={(e) => setCelebrity({ ...celebrity, heading: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
            />
            <input
              type="text"
              placeholder="Celebrity Name (hidden until revealed)"
              value={celebrity.celebrityName}
              onChange={(e) => setCelebrity({ ...celebrity, celebrityName: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
            />
            <input
              type="text"
              placeholder="Celebrity Title / Role"
              value={celebrity.celebrityTitle}
              onChange={(e) => setCelebrity({ ...celebrity, celebrityTitle: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
            />
            <input
              type="text"
              placeholder="Celebrity Image URL"
              value={celebrity.celebrityImage}
              onChange={(e) => setCelebrity({ ...celebrity, celebrityImage: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="submit"
              disabled={celebSaving}
              style={{
                padding: '9px 18px',
                borderRadius: 6,
                border: 'none',
                background: '#003366',
                color: '#fff',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {celebSaving ? 'Saving...' : 'Save Reveal Settings'}
            </button>
            {celebMsg && (
              <span style={{ fontSize: '0.86rem', fontWeight: 600, color: celebMsg.startsWith('Error') ? '#b91c1c' : '#15803d' }}>
                {celebMsg}
              </span>
            )}
          </div>
        </form>
      </div>

      {/* Registration Detail Modal (with Payment Transactions & Audit Log History) */}
      {detail && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10050,
            background: 'rgba(11, 28, 45, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setDetail(null)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 860,
              maxHeight: '88vh',
              overflowY: 'auto',
              background: '#fff',
              borderRadius: 14,
              borderTop: '5px solid #f5b400',
              padding: 24,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0, color: '#0b1c2d' }}>
                  {detail.registration.registrationId}{' '}
                  {detail.registration.eventId && (
                    <span style={{ color: '#15803d', fontFamily: 'monospace' }}>
                      · {detail.registration.eventId}
                    </span>
                  )}
                </h3>
                <small style={{ color: '#64748b' }}>
                  {detail.registration.collegeName} · {detail.registration.department} ({detail.registration.yearOfStudy || '—'})
                </small>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                style={{ border: '1px solid #cbd5e1', background: '#fff', borderRadius: 999, width: 36, height: 36, cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 16, fontSize: '0.88rem' }}>
              <div><strong>Student:</strong> {detail.registration.contactName}</div>
              <div><strong>Mobile:</strong> {detail.registration.mobile}</div>
              <div><strong>Email:</strong> {detail.registration.email}</div>
              <div><strong>City / State:</strong> {[detail.registration.city, detail.registration.state].filter(Boolean).join(', ') || '—'}</div>
              <div><strong>Food Preference:</strong> {detail.registration.foodPreference || '—'}</div>
              <div><strong>Amount:</strong> ₹{detail.registration.amount}</div>
              <div><strong>Payment Status:</strong> {detail.registration.paymentStatus}</div>
              <div><strong>Confirmation:</strong> {detail.registration.registrationStatus}</div>
              <div><strong>Duplicate Attempts:</strong> {detail.registration.duplicateAttemptCount || 0}</div>
              <div><strong>Confirmed At:</strong> {formatDate(detail.registration.confirmedAt)}</div>
            </div>

            <h4 style={{ margin: '16px 0 8px', color: '#003366' }}>
              Participants ({detail.participants?.length || 0})
            </h4>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', marginBottom: 14 }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                  <th style={{ padding: 8 }}>Name</th>
                  <th style={{ padding: 8 }}>Gender</th>
                  <th style={{ padding: 8 }}>Mobile</th>
                  <th style={{ padding: 8 }}>College ID</th>
                  <th style={{ padding: 8 }}>Events</th>
                </tr>
              </thead>
              <tbody>
                {(detail.participants || []).map((p) => (
                  <tr key={p._id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: 8, fontWeight: 600 }}>{p.fullName}</td>
                    <td style={{ padding: 8 }}>{p.gender}</td>
                    <td style={{ padding: 8 }}>{p.mobile}</td>
                    <td style={{ padding: 8 }}>{p.collegeIdNumber}</td>
                    <td style={{ padding: 8 }}>{(p.eventNames || []).join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h4 style={{ margin: '16px 0 8px', color: '#003366' }}>
              Payment Transactions ({detail.payments?.length || 0})
            </h4>
            {recheckMsg && (
              <div style={{ marginBottom: 10, padding: '8px 12px', borderRadius: 6, background: '#f1f5f9', color: '#0b1c2d', fontSize: '0.82rem', fontWeight: 600 }}>
                {recheckMsg}
              </div>
            )}
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', marginBottom: 14 }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                  <th style={{ padding: 8 }}>Order ID</th>
                  <th style={{ padding: 8 }}>Amount</th>
                  <th style={{ padding: 8 }}>Status</th>
                  <th style={{ padding: 8 }}>Txn / Bank Ref</th>
                  <th style={{ padding: 8 }}>Mode</th>
                  <th style={{ padding: 8 }}>Verified</th>
                  <th style={{ padding: 8 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {(detail.payments || []).map((pay) => (
                  <tr key={pay._id || pay.orderId} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: 8, fontFamily: 'monospace' }}>
                      {pay.orderId}
                      {pay.merchantId && (
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          MID {pay.merchantId} ({pay.merchantName || '—'})
                        </div>
                      )}
                    </td>
                    <td style={{ padding: 8 }}>₹{pay.amount}</td>
                    <td style={{ padding: 8 }}>
                      <span style={{ ...badgeStyle(pay.status), padding: '2px 7px', borderRadius: 999, fontSize: '0.72rem', fontWeight: 700 }}>
                        {pay.status}
                      </span>
                    </td>
                    <td style={{ padding: 8, fontFamily: 'monospace' }}>
                      {pay.bankTransactionRef || pay.transactionId || '—'}
                    </td>
                    <td style={{ padding: 8 }}>{pay.paymentMode || pay.gatewayMode || '—'}</td>
                    <td style={{ padding: 8 }}>
                      {pay.webhookVerified ? `Yes (${pay.verificationMethod || 'verified'})` : 'No'}
                      {pay.lastStatusCheckAt && (
                        <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                          Checked {pay.statusCheckCount || 1}× · {formatDate(pay.lastStatusCheckAt)}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: 8 }}>
                      <button
                        type="button"
                        disabled={recheckingOrderId === pay.orderId}
                        onClick={() => handleRecheckPayment(pay.orderId, detail.registration.registrationId)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '4px 8px',
                          borderRadius: 6,
                          border: '1px solid #003366',
                          background: '#fff',
                          color: '#003366',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <RefreshCw size={12} />
                        {recheckingOrderId === pay.orderId ? 'Checking...' : 'Recheck Status'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h4 style={{ margin: '16px 0 8px', color: '#003366', display: 'flex', alignItems: 'center', gap: 6 }}>
              <History size={15} /> Registration &amp; Payment History ({detail.auditLogs?.length || 0})
            </h4>
            {!detail.auditLogs?.length ? (
              <p style={{ margin: 0, color: '#64748b', fontSize: '0.84rem' }}>No audit entries yet.</p>
            ) : (
              <div style={{ display: 'grid', gap: 8 }}>
                {detail.auditLogs.map((log, i) => (
                  <div
                    key={log._id || i}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: '#f8fafc',
                      borderLeft: '3px solid #003366',
                      fontSize: '0.82rem',
                    }}
                  >
                    <strong>{log.action}</strong>{' '}
                    <span style={{ color: '#64748b' }}>· {formatDate(log.createdAt)} · by {log.actor}</span>
                    {log.message && <div style={{ color: '#334155', marginTop: 2 }}>{log.message}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MaruthamAdminTab;
