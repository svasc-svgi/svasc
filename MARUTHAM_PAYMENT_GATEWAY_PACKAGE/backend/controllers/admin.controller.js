const { getSnapshot } = require('../models/registrationStore');

const escapeCsv = (val) => {
  const s = val === null || val === undefined ? '' : String(val);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const listRegistrations = (req, res) => {
  const {
    search = '',
    eventId = 'all',
    foodPreference = 'all',
    paymentStatus = 'all',
    registrationStatus = 'all',
  } = req.query;

  const state = getSnapshot();
  const q = String(search || '').trim().toLowerCase();

  const filtered = state.registrations.filter((r) => {
    if (foodPreference !== 'all' && r.foodPreference !== foodPreference.toUpperCase()) return false;
    if (paymentStatus !== 'all' && r.paymentStatus !== paymentStatus.toUpperCase()) return false;
    if (registrationStatus !== 'all' && r.registrationStatus !== registrationStatus.toUpperCase()) return false;
    if (eventId !== 'all' && !(r.selectedEvents || []).some((e) => e.eventId === eventId)) return false;
    if (q) {
      const hay = [
        r.registrationId,
        r.eventId || '',
        r.fullName,
        r.collegeName,
        r.department,
        r.mobile,
        r.email,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const all = state.registrations;
  const stats = {
    total: all.length,
    confirmed: all.filter((r) => r.registrationStatus === 'CONFIRMED').length,
    paid: all.filter((r) => r.paymentStatus === 'SUCCESS').length,
    pending: all.filter((r) => r.paymentStatus === 'PENDING' || r.paymentStatus === 'NOT_INITIATED').length,
    failed: all.filter((r) => r.paymentStatus === 'FAILED').length,
    cancelled: all.filter((r) => r.paymentStatus === 'CANCELLED').length,
    vegCount: all.filter((r) => r.foodPreference === 'VEG').length,
    nonVegCount: all.filter((r) => r.foodPreference === 'NON-VEG').length,
  };

  return res.status(200).json({
    success: true,
    stats,
    totalFiltered: filtered.length,
    data: filtered,
  });
};

const exportCsv = (_req, res) => {
  const { registrations } = getSnapshot();
  const headers = [
    'Event ID',
    'Registration ID',
    'Student Name',
    'College Name',
    'Department',
    'Year of Study',
    'College ID',
    'Mobile',
    'Email',
    'Food Preference',
    'Selected Events',
    'Event Count',
    'Amount (INR)',
    'Service Charge (INR)',
    'Total Payable (INR)',
    'Payment Status',
    'Confirmation Status',
    'Order ID',
    'Transaction Ref',
    'Confirmed At',
    'Registered At',
  ];
  const rows = registrations.map((r) => [
    r.eventId || 'Pending Payment',
    r.registrationId,
    r.fullName,
    r.collegeName,
    r.department,
    r.yearOfStudy,
    r.collegeIdNumber,
    r.mobile,
    r.email,
    r.foodPreference,
    (r.selectedEvents || []).map((e) => e.eventName).join(' | '),
    r.eventCount,
    r.amount,
    r.serviceCharge || 0,
    r.totalPayable,
    r.paymentStatus,
    r.registrationStatus,
    r.orderId || '',
    r.transactionId || '',
    r.confirmedAt || '',
    r.createdAt || '',
  ]);
  const csv =
    '\uFEFF' +
    [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="marutham-standalone-registrations.csv"');
  return res.status(200).send(csv);
};

const listTransactionLogs = (_req, res) => {
  const { transactions } = getSnapshot();
  return res.status(200).json({
    success: true,
    total: transactions.length,
    data: transactions,
  });
};

module.exports = {
  listRegistrations,
  exportCsv,
  listTransactionLogs,
};
