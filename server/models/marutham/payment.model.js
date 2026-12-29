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
        gateway: { type: String, default: 'iobpay_pending_spec_and_credentials' },
        gatewayMode: { type: String, default: 'iobpay_pending_spec_and_credentials' },
        merchantId: { type: String, default: '' },
        merchantName: { type: String, default: '' },
        environment: { type: String, default: '' },
        // Sparse unique prevents duplicate processing of the same bank transaction reference
        transactionId: { type: String, unique: true, sparse: true, trim: true },
        bankTransactionRef: { type: String, default: '', trim: true },
        gatewayReferenceId: { type: String, default: '' },
        paymentMode: { type: String, default: '' },
        returnUrl: { type: String, default: '' },
        callbackReceivedAt: { type: Date, default: null },
        lastStatusCheckAt: { type: Date, default: null },
        statusCheckCount: { type: Number, default: 0 },
        statusCheckHistory: [
            {
                _id: false,
                checkedAt: { type: Date, default: Date.now },
                source: { type: String, default: '' },
                status: { type: String, default: '' },
                code: { type: String, default: '' },
                reason: { type: String, default: '' },
                bankRef: { type: String, default: '' },
            },
        ],
        failureReason: { type: String, default: '' },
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
