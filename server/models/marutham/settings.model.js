const mongoose = require('mongoose');

const maruthamSettingsSchema = new mongoose.Schema(
    {
        key: { type: String, required: true, unique: true },
        seq: { type: Number, default: 0 },
        celebrity: {
            heading: { type: String, default: 'A LEGEND IS COMING…' },
            promoLine: {
                type: String,
                default:
                    "Three shadows. One unforgettable surprise. Can you guess who's making Marutham extraordinary?",
            },
            supportingText: {
                type: String,
                default:
                    'A special celebrity guest is coming to Marutham! The identity remains a mystery for now. Stay tuned for the grand reveal!',
            },
            ctaLabel: { type: String, default: 'THE REVEAL IS COMING SOON' },
            celebrityName: { type: String, default: '' },
            celebrityTitle: { type: String, default: '' },
            celebrityImage: { type: String, default: '' },
            revealAnnouncement: { type: String, default: '' },
            isRevealed: { type: Boolean, default: false },
            isVisible: { type: Boolean, default: true },
        },
    },
    {
        timestamps: true,
        collection: 'marutham_settings',
    }
);

module.exports = mongoose.model('MaruthamSettings', maruthamSettingsSchema);
