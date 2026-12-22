/**
 * Production MongoDB / Mongoose Reference Schema
 * Compatible with the main SVASC website database (dedicated Marutham collections).
 *
 * When moving from the standalone JSON store (registrationStore.js) to MongoDB,
 * enforce these exact unique & sparse indexes before enabling live bank traffic.
 */
const REFERENCE_SCHEMAS = {
  marutham_registrations: {
    registrationId: { type: 'String', required: true, unique: true, index: true },
    eventId: { type: 'String', unique: true, sparse: true }, // OMIT until verified SUCCESS
    idempotencyKey: { type: 'String', unique: true, sparse: true },
    fullName: { type: 'String', required: true },
    collegeName: { type: 'String', required: true, index: true },
    department: { type: 'String', required: true },
    yearOfStudy: { type: 'String', required: true },
    collegeIdNumber: { type: 'String', required: true, index: true },
    mobile: { type: 'String', required: true, index: true },
    email: { type: 'String', required: true, lowercase: true, index: true },
    foodPreference: { type: 'String', enum: ['VEG', 'NON-VEG'], required: true },
    selectedEvents: [
      {
        eventId: { type: 'String', required: true },
        eventName: { type: 'String', required: true },
        category: { type: 'String' },
      },
    ], // HARD RULE: validate selectedEvents.length >= 1 && <= 3
    teamDetails: { type: 'Object' },
    amount: { type: 'Number', required: true },
    serviceCharge: { type: 'Number', default: 0 },
    totalPayable: { type: 'Number', required: true },
    currency: { type: 'String', default: 'INR' },
    registrationStatus: {
      type: 'String',
      enum: ['PENDING_PAYMENT', 'CONFIRMED', 'FAILED', 'CANCELLED'],
      default: 'PENDING_PAYMENT',
    },
    paymentStatus: {
      type: 'String',
      enum: ['NOT_INITIATED', 'PENDING', 'SUCCESS', 'FAILED', 'CANCELLED', 'REFUNDED'],
      default: 'NOT_INITIATED',
    },
    orderId: { type: 'String', index: true },
    transactionId: { type: 'String', unique: true, sparse: true },
    confirmedAt: { type: 'Date', default: null },
    createdAt: { type: 'Date' },
    updatedAt: { type: 'Date' },
  },
  marutham_payments: {
    orderId: { type: 'String', required: true, unique: true },
    registrationId: { type: 'String', required: true, index: true },
    idempotencyKey: { type: 'String', unique: true, sparse: true },
    amount: { type: 'Number', required: true },
    currency: { type: 'String', default: 'INR' },
    status: {
      type: 'String',
      enum: ['NOT_INITIATED', 'PENDING', 'SUCCESS', 'FAILED', 'CANCELLED', 'REFUNDED'],
      default: 'PENDING',
    },
    transactionId: { type: 'String', unique: true, sparse: true },
    gatewayReferenceId: { type: 'String' },
    webhookVerified: { type: 'Boolean', default: false },
    verifiedAt: { type: 'Date', default: null },
  },
  marutham_counters: {
    _id: { type: 'String' }, // e.g., 'event-id-MAR-2026'
    seq: { type: 'Number', default: 0 },
  },
  marutham_audit_logs: {
    registrationId: { type: 'String', index: true },
    eventId: { type: 'String', index: true },
    orderId: { type: 'String', index: true },
    action: { type: 'String', required: true },
    previousStatus: { type: 'String' },
    newStatus: { type: 'String' },
    actor: { type: 'String' },
    message: { type: 'String' },
    createdAt: { type: 'Date' },
  },
};

module.exports = { REFERENCE_SCHEMAS };
