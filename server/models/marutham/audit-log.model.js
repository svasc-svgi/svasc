const mongoose = require('mongoose');

const maruthamAuditLogSchema = new mongoose.Schema(
    {
        registrationId: { type: String, default: '', index: true },
        eventId: { type: String, default: '', index: true },
        orderId: { type: String, default: '', index: true },
        action: { type: String, required: true, index: true },
        previousStatus: { type: String, default: '' },
        newStatus: { type: String, default: '' },
        actor: { type: String, default: 'system' },
        message: { type: String, default: '' },
        meta: { type: mongoose.Schema.Types.Mixed, default: null },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
        collection: 'marutham_audit_logs',
    }
);

maruthamAuditLogSchema.index({ registrationId: 1, createdAt: -1 });
maruthamAuditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('MaruthamAuditLog', maruthamAuditLogSchema);
