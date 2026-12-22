const crypto = require('crypto');

const appendTransactionLog = (state, entry) => {
  const rec = {
    logId: `LOG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    timestamp: new Date().toISOString(),
    registrationId: entry.registrationId || '',
    eventId: entry.eventId || '',
    orderId: entry.orderId || '',
    action: entry.action || 'UNKNOWN',
    previousStatus: entry.previousStatus || '',
    newStatus: entry.newStatus || '',
    actor: entry.actor || 'system',
    message: entry.message || '',
    meta: entry.meta || null,
  };
  state.transactions.unshift(rec);
  return rec;
};

module.exports = { appendTransactionLog };
