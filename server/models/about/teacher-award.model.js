const mongoose = require('mongoose');

const teacherAwardSchema = new mongoose.Schema({
    year: {
        type: Number,
        required: true
    },
    awardName: {
        type: String,
        required: true,
        trim: true
    },
    facultyName: {
        type: String,
        required: true,
        trim: true
    }
}, {
    timestamps: true
});

teacherAwardSchema.index({ year: -1, createdAt: 1 });

module.exports = mongoose.model('TeacherAward', teacherAwardSchema);
