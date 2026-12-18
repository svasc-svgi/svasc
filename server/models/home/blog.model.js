const mongoose = require('mongoose');

const blogSchema = new mongoose.Schema({
    sourceBlogId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Blogs',
        default: null
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    category: {
        type: String,
        trim: true,
        default: ''
    },
    date: {
        type: String,
        trim: true,
        default: ''
    },
    day: {
        type: Number,
        min: 1,
        max: 31,
        default: null
    },
    month: {
        type: String,
        trim: true,
        default: ''
    },
    year: {
        type: Number,
        min: 1900,
        max: 2200,
        default: null
    },
    description: {
        type: String,
        required: true,
        trim: true
    },
    image: {
        type: String,
        required: true
    }
}, {
    timestamps: true,
    // Dedicated collection to prevent colliding with the main `Blogs` collection ('blogs')
    collection: 'homeblogs'
});

blogSchema.index({ createdAt: -1 });
blogSchema.index({ sourceBlogId: 1 });

module.exports = mongoose.model('Blog', blogSchema);
