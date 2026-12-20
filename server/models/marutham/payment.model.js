const mongoose = require('mongoose');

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
        amount: { type: Number, required: true, min: 0 },
        currency: { type: String, default: 'INR' },
        status: {
            type: String,
            enum: ['pending', 'paid', 'failed', 'cancelled'],
            default: 'pending',
            index: true,
        },
        gateway: { type: String, default: 'pending_bank_credentials' },
        gatewayMode: { type: String, default: 'pending_credentials' },
        transactionId: { type: String, default: '' },
        gatewayReferenceId: { type: String, default: '' },
        webhookVerified: { type: Boolean, default: false },
        webhookPayload: { type: mongoose.Schema.Types.Mixed, default: null },
        notes: { type: String, default: '' },
    },
    {
        timestamps: true,
        collection: 'marutham_payments',
    }
);

module.exports = mongoose.model('MaruthamPayment', maruthamPaymentSchema);
