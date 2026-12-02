const mongoose = require('mongoose');

const visionMissionSchema = new mongoose.Schema({
    key: {
        type: String,
        default: 'vision-mission',
        unique: true,
        trim: true,
    },
    visionTitle: {
        type: String,
        default: 'Our Aspiration',
        trim: true,
    },
    vision: {
        type: String,
        required: true,
        trim: true,
    },
    mission: {
        type: String,
        required: true,
        trim: true,
    },
}, {
    timestamps: true,
});

module.exports = mongoose.model('VisionMission', visionMissionSchema);
