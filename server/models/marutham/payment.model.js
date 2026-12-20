const mongoose = require('mongoose');

const PAYMENT_STATUSES = [
    'NOT_INITIATED',
    'PENDING',
    'SUCCESS',
    'FAILED',
    'CANCELLED',
    'REFUNDED',
];

const maruthamPaymentSchema = new mongoose.Schema(
    {
        registrationRef: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'MaruthamRegistration',
            required: true,
            index: true,
        },
        registrationId: { type: String, required: true, index: true },
        orderId: { type: String, required: true, unique: true, index: true },
        idempotencyKey: {
            type: String,
            unique: true,
            sparse: true,
            trim: true,
        },
        amount: { type: Number, required: true, min: 0 },
        currency: { type: String, default: 'INR' },
        status: {
            type: String,
            enum: PAYMENT_STATUSES,
            default: 'NOT_INITIATED',
            index: true,
        },
        gateway: { type: String, default: 'pending_bank_credentials' },
        gatewayMode: { type: String, default: 'pending_credentials' },
        // Sparse unique prevents duplicate processing of the same bank transaction reference
        transactionId: { type: String, unique: true, sparse: true, trim: true },
        gatewayReferenceId: { type: String, default: '' },
        webhookVerified: { type: Boolean, default: false },
        verificationMethod: { type: String, default: '' },
        verifiedAt: { type: Date, default: null },
        webhookPayload: { type: mongoose.Schema.Types.Mixed, default: null },
        notes: { type: String, default: '' },
    },
    {
        timestamps: true,
        collection: 'marutham_payments',
    }
);

module.exports = mongoose.model('MaruthamPayment', maruthamPaymentSchema);
