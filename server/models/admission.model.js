const mongoose = require('mongoose');

const admissionSchema = new mongoose.Schema({
    enquiryId: {
        type: String,
        unique: true,
        sparse: true,
        trim: true,
        index: true
    },
    studentName: {
        type: String,
        required: true,
        trim: true
    },
    countryCode: {
        type: String,
        default: '+91',
        trim: true
    },
    phone: {
        type: String,
        required: true,
        trim: true,
        index: true
    },
    email: {
        type: String,
        required: false,
        default: '',
        trim: true,
        lowercase: true
    },
    course: {
        type: String,
        required: true,
        trim: true
    },
    department: {
        type: String,
        default: '',
        trim: true
    },
    qualification: {
        type: String,
        required: true,
        trim: true
    },
    academicLevel: {
        type: String,
        default: '',
        trim: true
    },
    city: {
        type: String,
        required: false,
        default: '',
        trim: true
    },
    message: {
        type: String,
        default: '',
        trim: true
    },
    source: {
        type: String,
        enum: ['website', 'chatbot'],
        default: 'website',
        index: true
    },
    consentStatus: {
        type: Boolean,
        default: true
    },
    chatSessionId: {
        type: String,
        default: ''
    },
    isRead: {
        type: Boolean,
        default: false
    },
    status: {
        type: String,
        enum: ['New', 'Contacted', 'Follow-up', 'Admitted', 'Converted', 'Closed', 'Archived'],
        default: 'New',
        index: true
    }
}, { timestamps: true });

admissionSchema.index({ createdAt: -1 });
admissionSchema.index({ phone: 1, course: 1, createdAt: -1 });

module.exports = mongoose.model('Admission', admissionSchema);
