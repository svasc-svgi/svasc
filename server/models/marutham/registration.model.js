const mongoose = require('mongoose');

const PAYMENT_STATUSES = [
    'NOT_INITIATED',
    'PENDING',
    'SUCCESS',
    'FAILED',
    'CANCELLED',
    'REFUNDED',
];

const REGISTRATION_STATUSES = [
    'PENDING_PAYMENT',
    'CONFIRMED',
    'FAILED',
    'CANCELLED',
];

const maruthamRegistrationSchema = new mongoose.Schema(
    {
        // Internal registration reference assigned immediately on submission (e.g., MV27-0001)
        registrationId: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },
        // Permanent unique Event ID assigned ONLY after verified payment SUCCESS (e.g., MAR-2026-000001)
        // Left omitted (undefined) while pending so MongoDB sparse unique index never collides.
        eventId: {
            type: String,
            unique: true,
            sparse: true,
            trim: true,
        },
        // Client-provided idempotency key to prevent duplicate POST submissions on retries/double-clicks
        idempotencyKey: {
            type: String,
            unique: true,
            sparse: true,
            trim: true,
        },
        contactName: { type: String, required: true, trim: true },
        mobile: { type: String, required: true, trim: true, index: true },
        email: { type: String, required: true, trim: true, lowercase: true, index: true },
        collegeName: { type: String, required: true, trim: true, index: true },
        department: { type: String, required: true, trim: true },
        yearOfStudy: { type: String, trim: true, default: '' },
        city: { type: String, trim: true, default: '' },
        state: { type: String, trim: true, default: '' },
        collegeIdNumber: { type: String, trim: true, default: '' },
        foodPreference: {
            type: String,
            enum: ['', 'VEG', 'NON-VEG'],
            default: '',
            index: true,
        },
        facultyInCharge: { type: String, trim: true, default: '' },
        selectedEvents: [
            {
                _id: false,
                eventId: { type: String, required: true },
                eventName: { type: String, required: true },
                category: { type: String, default: '' },
            },
        ],
        totalParticipants: { type: Number, required: true, min: 1 },
        feePerParticipant: { type: Number, required: true, default: 250 },
        amount: { type: Number, required: true, min: 0 },
        acceptedRules: { type: Boolean, required: true, default: false },
        registrationStatus: {
            type: String,
            enum: REGISTRATION_STATUSES,
            default: 'PENDING_PAYMENT',
            index: true,
        },
        paymentStatus: {
            type: String,
            enum: PAYMENT_STATUSES,
            default: 'PENDING',
            index: true,
        },
        paymentOrderId: { type: String, default: '', index: true },
        transactionId: { type: String, default: '' },
        gatewayReferenceId: { type: String, default: '' },
        paymentGatewayMode: { type: String, default: 'pending_credentials' },
        confirmedAt: { type: Date, default: null },
        duplicateFlag: { type: Boolean, default: false },
        duplicateAttemptCount: { type: Number, default: 0 },
        lastDuplicateAttemptAt: { type: Date, default: null },
        duplicateNote: { type: String, default: '' },
    },
    {
        timestamps: true,
        collection: 'marutham_registrations',
    }
);

maruthamRegistrationSchema.index({ createdAt: -1 });
maruthamRegistrationSchema.index({ collegeName: 1, mobile: 1 });
maruthamRegistrationSchema.index({ registrationStatus: 1, paymentStatus: 1 });

const MaruthamRegistration = mongoose.model('MaruthamRegistration', maruthamRegistrationSchema);
MaruthamRegistration.PAYMENT_STATUSES = PAYMENT_STATUSES;
MaruthamRegistration.REGISTRATION_STATUSES = REGISTRATION_STATUSES;

module.exports = MaruthamRegistration;
