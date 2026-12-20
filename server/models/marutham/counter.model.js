const mongoose = require('mongoose');

const maruthamCounterSchema = new mongoose.Schema(
    {
        _id: { type: String, required: true },
        seq: { type: Number, default: 0 },
    },
    {
        collection: 'marutham_counters',
        timestamps: true,
    }
);

module.exports = mongoose.model('MaruthamCounter', maruthamCounterSchema);
