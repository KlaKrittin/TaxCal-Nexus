const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const Goal = require('../models/Goal');

// GET all transactions for a user
router.get('/', async (req, res) => {
    try {
        const { userId } = req.query;
        if (!userId) return res.status(400).json({ message: 'User ID is required' });

        const transactions = await Transaction.find({ userId }).sort({ date: -1 });
        res.json(transactions);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST new transaction
router.post('/', async (req, res) => {
    try {
        const { userId, type, amount, category, description, date, goalId } = req.body;

        // If it's a Goal transaction, validate and update
        if (type === 'goal' && goalId) {
            const goal = await Goal.findById(goalId);
            if (!goal) return res.status(404).json({ message: 'Goal not found' });

            if (goal.currentAmount + Number(amount) > goal.targetAmount) {
                return res.status(400).json({
                    message: `Amount exceeds goal target! Remaining: ${(goal.targetAmount - goal.currentAmount).toLocaleString()}`
                });
            }

            await Goal.findByIdAndUpdate(goalId, {
                $inc: { currentAmount: Number(amount) }
            });
        }

        const newTransaction = new Transaction({
            userId,
            type,
            amount,
            category,
            description,
            date,
            goalId: type === 'goal' ? goalId : undefined
        });

        const savedTransaction = await newTransaction.save();

        res.status(201).json(savedTransaction);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE transaction
router.delete('/:id', async (req, res) => {
    try {
        const transaction = await Transaction.findById(req.params.id);
        if (!transaction) return res.status(404).json({ message: 'Transaction not found' });

        await Transaction.findByIdAndDelete(req.params.id);

        // If it was a Goal transaction, revert the Goal's currentAmount
        if (transaction.type === 'goal' && transaction.goalId) {
            await Goal.findByIdAndUpdate(transaction.goalId, {
                $inc: { currentAmount: -Number(transaction.amount) }
            });
        }

        res.json({ message: 'Transaction deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
