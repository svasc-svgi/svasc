const mongoose = require('mongoose');

const eventsGridSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    subtitle: {
        type: String,
        trim: true,
        default: ''
    },
    slug: {
        type: String,
        trim: true,
        default: ''
    },
    date: {
        type: String,
        default: '',
        trim: true
    },
    venue: {
        type: String,
        default: '',
        trim: true
    },
    description: {
        type: String,
        default: ''
    },
    image: {
        type: String,
        required: true
    },
    status: {
        type: String,
        trim: true,
        default: 'Upcoming'
    },
    eventSection: {
        type: String,
        enum: ['campus', 'marutham', 'featured'],
        default: 'campus'
    },
    featuredOnHome: {
        type: Boolean,
        default: false
    },
    isUpcoming: {
        type: Boolean,
        default: true
    },
    isPublished: {
        type: Boolean,
        default: true
    },
    exploreUrl: {
        type: String,
        trim: true,
        default: ''
    },
    registrationUrl: {
        type: String,
        trim: true,
        default: ''
    },
    order: {
        type: Number,
        default: 0
    },
    spanTwoCols: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

eventsGridSchema.index({ order: 1, createdAt: -1 });
eventsGridSchema.index({ eventSection: 1, isPublished: 1, order: 1 });
eventsGridSchema.index({ featuredOnHome: 1, isUpcoming: 1, isPublished: 1, order: 1 });

module.exports = mongoose.model('EventsGrid', eventsGridSchema);
