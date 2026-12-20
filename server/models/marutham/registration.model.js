const mongoose = require('mongoose');

const maruthamRegistrationSchema = new mongoose.Schema(
    {
        registrationId: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },
        contactName: { type: String, required: true, trim: true },
        mobile: { type: String, required: true, trim: true, index: true },
        email: { type: String, required: true, trim: true, lowercase: true, index: true },
        collegeName: { type: String, required: true, trim: true, index: true },
        department: { type: String, required: true, trim: true },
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
        paymentStatus: {
            type: String,
            enum: ['pending', 'paid', 'failed', 'cancelled'],
            default: 'pending',
            index: true,
        },
        paymentOrderId: { type: String, default: '', index: true },
        transactionId: { type: String, default: '' },
        gatewayReferenceId: { type: String, default: '' },
        paymentGatewayMode: { type: String, default: 'pending_credentials' },
        duplicateFlag: { type: Boolean, default: false },
        duplicateNote: { type: String, default: '' },
    },
    {
        timestamps: true,
        collection: 'marutham_registrations',
    }
);

maruthamRegistrationSchema.index({ createdAt: -1 });
maruthamRegistrationSchema.index({ collegeName: 1, mobile: 1 });

module.exports = mongoose.model('MaruthamRegistration', maruthamRegistrationSchema);
