const mongoose = require('mongoose');

const maruthamParticipantSchema = new mongoose.Schema(
    {
        registrationRef: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'MaruthamRegistration',
            required: true,
            index: true,
        },
        registrationId: { type: String, required: true, index: true },
        fullName: { type: String, required: true, trim: true },
        gender: { type: String, trim: true, default: '' },
        mobile: { type: String, required: true, trim: true },
        collegeIdNumber: { type: String, required: true, trim: true },
        collegeName: { type: String, required: true, trim: true },
        eventIds: [{ type: String, required: true }],
        eventNames: [{ type: String, required: true }],
    },
    {
        timestamps: true,
        collection: 'marutham_participants',
    }
);

maruthamParticipantSchema.index({ registrationId: 1, collegeIdNumber: 1 });

module.exports = mongoose.model('MaruthamParticipant', maruthamParticipantSchema);
