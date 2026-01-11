const express = require('express');
const router = express.Router();
const Goal = require('../models/Goal');

// GET all goals for a user
router.get('/', async (req, res) => {
    try {
        const { userId } = req.query;
        if (!userId) return res.status(400).json({ message: 'User ID is required' });

        const goals = await Goal.find({ userId });
        res.json(goals);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST new goal
router.post('/', async (req, res) => {
    try {
        const { userId, title, targetAmount, currentAmount, color, deadline } = req.body;

        const newGoal = new Goal({
            userId,
            title,
            targetAmount,
            currentAmount: currentAmount || 0,
            color,
            deadline
        });

        const savedGoal = await newGoal.save();
        res.status(201).json(savedGoal);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// PUT update goal (e.g., adding funds)
router.put('/:id', async (req, res) => {
    try {
        const { title, targetAmount, currentAmount, color, deadline } = req.body;
        const updatedGoal = await Goal.findByIdAndUpdate(
            req.params.id,
            { title, targetAmount, currentAmount, color, deadline },
            { new: true }
        );
        res.json(updatedGoal);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE goal
router.delete('/:id', async (req, res) => {
    try {
        await Goal.findByIdAndDelete(req.params.id);
        res.json({ message: 'Goal deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
