const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema(
    {
        _id: false,
        fullName: { type: String, required: true, trim: true },
        gender: { type: String, trim: true, default: '' },
        mobile: { type: String, trim: true, default: '' },
        collegeIdNumber: { type: String, trim: true, default: '' },
        role: { type: String, trim: true, default: '' },
    },
    { _id: false }
);

const maruthamEventEntrySchema = new mongoose.Schema(
    {
        registrationRef: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'MaruthamRegistration',
            required: true,
            index: true,
        },
        registrationId: { type: String, required: true, index: true },
        eventId: { type: String, required: true, index: true },
        eventName: { type: String, required: true, trim: true },
        category: { type: String, trim: true, default: '' },
        collegeName: { type: String, required: true, trim: true },
        teamName: { type: String, trim: true, default: '' },
        members: [memberSchema],
        extraFields: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
    {
        timestamps: true,
        collection: 'marutham_event_entries',
    }
);

maruthamEventEntrySchema.index({ eventId: 1, createdAt: -1 });

module.exports = mongoose.model('MaruthamEventEntry', maruthamEventEntrySchema);
