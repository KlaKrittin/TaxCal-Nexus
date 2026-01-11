const express = require('express');
const router = express.Router();
const TaxRecord = require('../models/TaxRecord');

// Thai Tax Brackets (2025 Ref)
const TAX_BRACKETS = [
    { min: 0, max: 150000, rate: 0 },
    { min: 150000, max: 300000, rate: 0.05 },
    { min: 300000, max: 500000, rate: 0.10 },
    { min: 500000, max: 750000, rate: 0.15 },
    { min: 750000, max: 1000000, rate: 0.20 },
    { min: 1000000, max: 2000000, rate: 0.25 },
    { min: 2000000, max: 5000000, rate: 0.30 },
    { min: 5000000, max: Infinity, rate: 0.35 }
];

function calculateTax(netIncome) {
    let tax = 0;
    let remainingIncome = netIncome;
    let accumulatedIncome = 0;
    let breakdown = [];

    for (let bracket of TAX_BRACKETS) {
        if (accumulatedIncome >= netIncome) break;

        const range = bracket.max - bracket.min;
        const taxableAmount = Math.min(Math.max(netIncome - bracket.min, 0), range);
        const taxInBracket = taxableAmount * bracket.rate;

        if (taxableAmount > 0) {
            tax += taxInBracket;
            breakdown.push({
                min: bracket.min,
                max: bracket.max,
                rate: bracket.rate,
                taxable: taxableAmount,
                tax: taxInBracket
            });
        }
        accumulatedIncome += taxableAmount;
    }

    return { totalTax: tax, breakdown };
}

// Net Income = Annual Income - Expenses - Deductions
// Simplified: User provides annual income and total deductions
router.post('/calculate', (req, res) => {
    const { annualIncome, deductions = 0 } = req.body;
    
    // Basic standard deduction (Expenses): 50%, max 100,000 THB (General rule)
    // We will assume 'annualIncome' is gross.
    
    // Standard Expense Deduction
    const expenseDeduction = Math.min(annualIncome * 0.5, 100000);
    
    // Net Income
    const netIncome = Math.max(annualIncome - expenseDeduction - deductions, 0);

    const result = calculateTax(netIncome);

    res.json({
        annualIncome,
        expenses: expenseDeduction,
        deductions,
        netIncome,
        taxPayable: result.totalTax,
        breakdown: result.breakdown
    });
});

router.post('/save', async (req, res) => {
    try {
        const record = new TaxRecord(req.body);
        await record.save();
        res.status(201).json(record);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/history', async (req, res) => {
    try {
        const records = await TaxRecord.find().sort({ createdAt: -1 });
        res.json(records);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
