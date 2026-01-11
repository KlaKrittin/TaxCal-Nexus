const mongoose = require('mongoose');

const TaxRecordSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    annualIncome: { type: Number, required: true },
    deductions: { type: Object, default: {} }, // e.g. { socialSecurity: 9000, donation: 0 }
    taxPayable: { type: Number, required: true },
    taxDetails: { type: Array }, // Detailed breakdown of tax step calculation
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('TaxRecord', TaxRecordSchema);
