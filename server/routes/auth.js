const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { requireAuth, generateToken } = require('../middleware/auth');

// Seed default Admin and User accounts on startup or demand
router.post('/seed', async (req, res) => {
  try {
    let admin = await User.findOne({ email: 'admin@rag.ai' });
    if (!admin) {
      admin = new User({
        name: 'System Admin',
        email: 'admin@rag.ai',
        password: 'admin123',
        role: 'admin',
      });
      await admin.save();
    }

    let user = await User.findOne({ email: 'user@rag.ai' });
    if (!user) {
      user = new User({
        name: 'Naghul Varshan',
        email: 'user@rag.ai',
        password: 'user123',
        role: 'user',
      });
      await user.save();
    }

    res.json({ message: 'Default demo accounts verified/seeded successfully.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ message: 'An account with this email already exists.' });
    }

    const validRole = role === 'admin' ? 'admin' : 'user';
    const user = new User({
      name,
      email: email.toLowerCase(),
      password,
      role: validRole,
    });

    await user.save();

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = generateToken(user._id, user.role);

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Current User Profile
router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      createdAt: req.user.createdAt,
    },
  });
});

module.exports = router;
