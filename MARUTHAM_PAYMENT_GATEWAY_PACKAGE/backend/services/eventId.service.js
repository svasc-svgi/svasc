const env = require('../config/env');

/**
 * Generates internal registration reference (e.g., MV27-0001) inside a store transaction.
 */
const nextRegistrationId = (state) => {
  state.counters.registration = (state.counters.registration || 0) + 1;
  return `${env.registrationIdPrefix}-${String(state.counters.registration).padStart(4, '0')}`;
};

/**
 * Generates permanent unique Event ID (e.g., MAR-2026-000001) inside a store transaction.
 * MUST ONLY be called after verified payment SUCCESS.
 */
const nextEventId = (state) => {
  state.counters.eventId = (state.counters.eventId || 0) + 1;
  return `${env.eventIdPrefix}-${String(state.counters.eventId).padStart(6, '0')}`;
};

module.exports = { nextRegistrationId, nextEventId };
