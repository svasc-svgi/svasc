const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema({
    name: { type: String, trim: true },
    designation: { type: String, trim: true },
    category: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },   // Optional
    email: { type: String, trim: true, default: '' }    // Optional
}, { _id: false });

const roleSchema = new mongoose.Schema({
    role: { type: String, trim: true },
    responsibility: { type: String, trim: true }
}, { _id: false });

const linkSchema = new mongoose.Schema({
    label: { type: String, trim: true, default: '' },
    url: { type: String, trim: true, default: '' }
}, { _id: false });

const activityCardSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    slug: {
        type: String,
        trim: true,
        default: ''
    },
    link: {
        type: String,
        trim: true,
        default: ''
    },
    shortDescription: {
        type: String,
        default: ''
    },
    fullDescription: {
        type: String,
        default: ''
    },
    description: {
        type: String,
        default: ''
    },
    intro: {
        type: String,
        default: ''
    },
    motto: {
        type: String,
        default: ''
    },
    mode: {
        type: String,
        enum: ['structured', 'html'],
        default: 'structured'
    },
    image: {
        type: String,
        required: true
    },
    contactEmail: { type: String, trim: true, default: '' },
    contactPhone: { type: String, trim: true, default: '' },
    websiteUrl: { type: String, trim: true, default: '' },
    links: { type: [linkSchema], default: [] },
    isPublished: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    // Optional structured fields for card
    vision: { type: String, default: '' },
    mission: { type: String, default: '' },
    objectives: { type: String, default: '' },
    showRoles: { type: Boolean, default: false },
    roles: { type: [roleSchema], default: [] },
    showMembers: { type: Boolean, default: false },
    memberFormat: { type: String, enum: ['table', 'list'], default: 'table' },
    membersTitle: { type: String, default: '' },
    membersSubtitle: { type: String, default: '' },
    coordinator: { type: String, default: '' },
    memberList: { type: String, default: '' },
    members: { type: [memberSchema], default: [] },
    galleryTitle: { type: String, default: '' },
    gallerySubtitle: { type: String, default: '' },
    gallery: {
        type: [{
            title: { type: String, trim: true, default: '' },
            category: { type: String, trim: true, default: '' },
            date: { type: String, trim: true, default: '' },
            image: { type: String, trim: true, default: '' },
            description: { type: String, default: '' },
        }],
        default: [],
    },
    extraSections: {
        type: [{
            kind: { type: String, enum: ['prose', 'list', 'numbered', 'cards'], default: 'prose' },
            title: { type: String, trim: true, default: '' },
            subtitle: { type: String, trim: true, default: '' },
            body: { type: [String], default: [] },
            items: { type: [mongoose.Schema.Types.Mixed], default: [] },
        }],
        default: [],
    }
}, { _id: true });

const activitiesSchema = new mongoose.Schema({
    category: {
        type: String,
        required: true,
        trim: true
    },
    slug: {
        type: String,
        trim: true,
        default: ''
    },
    isPublished: {
        type: Boolean,
        default: true
    },
    // Structured fields for category header overview
    categoryMode: { type: String, enum: ['structured', 'html'], default: 'structured' },
    intro: { type: String, default: '' },
    vision: { type: String, default: '' },
    mission: { type: String, default: '' },
    clubsSummary: { type: String, default: '' },
    objectives: { type: String, default: '' },
    description: {
        type: String,
        default: ''
    },
    bannerImage: {
        type: String,
        required: true
    },
    cards: {
        type: [activityCardSchema],
        default: []
    },
    order: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

activitiesSchema.index({ order: 1, createdAt: -1 });
activitiesSchema.index({ category: 1 });

module.exports = mongoose.model('Activities', activitiesSchema);
