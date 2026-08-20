const express = require('express');
const router = express.Router();
const axios = require('axios');

const User = require('../models/User');
const Document = require('../models/Document');
const ChatSession = require('../models/ChatSession');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const RAG_SERVICE_URL = process.env.RAG_SERVICE_URL || 'http://127.0.0.1:8000';

// GET Admin Overview Statistics
router.get('/stats', requireAuth, requireAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalDocs = await Document.countDocuments();
    const totalSessions = await ChatSession.countDocuments();

    // Query Python RAG service for Pinecone stats
    let pineconeStats = { total_vectors: 0, total_documents: 0 };
    try {
      const ragRes = await axios.get(`${RAG_SERVICE_URL}/api/rag/stats`);
      pineconeStats = ragRes.data;
    } catch (_) {}

    res.json({
      totalUsers,
      totalDocs,
      totalSessions,
      pineconeStats,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET All Users
router.get('/users', requireAuth, requireAdmin, async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT Change User Role (Admin can promote/demote)
router.put('/users/:id/role', requireAuth, requireAdmin, async (req, res) => {
  const { role } = req.body;
  if (!['user', 'admin'].includes(role)) {
    return res.status(400).json({ message: "Role must be 'user' or 'admin'." });
  }

  try {
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.json({ user, message: `Role updated to ${role}.` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
