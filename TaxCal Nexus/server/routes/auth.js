const express = require('express');
const router = express.Router();
const User = require('../models/User');

// Register simplified
router.post('/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        // In real app, hash password
        const user = new User({ username, password });
        await user.save();
        res.status(201).json(user);
    } catch (error) {
        // Handle duplicate username with a user-friendly message
        if (error.code === 11000) {
            return res.status(400).json({ error: 'That username is taken' });
        }
        res.status(400).json({ error: error.message });
    }
});

// Login simplified
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username, password });
        if (!user) return res.status(400).json({ error: 'Invalid credentials' });
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
