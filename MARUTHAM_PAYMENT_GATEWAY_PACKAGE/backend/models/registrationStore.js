const fs = require('fs');
const path = require('path');

const DATA_DIR = path.resolve(__dirname, '../data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const DEFAULT_STATE = {
  counters: {
    registration: 0,
    eventId: 0,
  },
  registrations: [],
  orders: [],
  transactions: [],
};

let writeLock = Promise.resolve();

const ensureDir = () => {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
};

const readState = () => {
  ensureDir();
  if (!fs.existsSync(STORE_PATH)) {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      counters: { ...DEFAULT_STATE.counters, ...(parsed.counters || {}) },
      registrations: Array.isArray(parsed.registrations) ? parsed.registrations : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
};

const writeStateAtomic = (state) => {
  ensureDir();
  const tmpPath = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
};

/**
 * Serialized mutex helper so concurrent requests/webhooks never overwrite
 * counters, Event IDs, or payment statuses in the local standalone store.
 * Swap this repository with MongoDB/PostgreSQL in production (see mongodb.schema.js).
 */
const withTransaction = (fn) => {
  const next = writeLock.then(async () => {
    const state = readState();
    const result = await fn(state);
    writeStateAtomic(state);
    return result;
  });
  writeLock = next.catch(() => {});
  return next;
};

const getSnapshot = () => readState();

module.exports = {
  STORE_PATH,
  withTransaction,
  getSnapshot,
};
