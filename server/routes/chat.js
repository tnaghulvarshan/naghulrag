const express = require('express');
const router = express.Router();
const axios = require('axios');

const ChatSession = require('../models/ChatSession');
const { requireAuth } = require('../middleware/auth');

const RAG_SERVICE_URL = process.env.RAG_SERVICE_URL || 'http://127.0.0.1:8000';

// Helper to extract confidence level from LLM output
function extractConfidence(answer) {
  if (/Confidence:\s*High/i.test(answer)) return 'High';
  if (/Confidence:\s*Medium/i.test(answer)) return 'Medium';
  if (/Confidence:\s*Low/i.test(answer)) return 'Low';
  return 'N/A';
}

// GET all chat sessions for the current user (Recents list)
router.get('/sessions', requireAuth, async (req, res) => {
  try {
    const sessions = await ChatSession.find({ userId: req.user._id })
      .select('title createdAt updatedAt')
      .sort({ updatedAt: -1 });

    res.json({ sessions });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST Create new chat session
router.post('/sessions', requireAuth, async (req, res) => {
  try {
    const session = new ChatSession({
      userId: req.user._id,
      title: 'New Chat',
      messages: [],
    });

    await session.save();
    res.status(201).json({ session });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET single session by ID with full messages
router.get('/sessions/:id', requireAuth, async (req, res) => {
  try {
    const session = await ChatSession.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!session) {
      return res.status(404).json({ message: 'Chat session not found.' });
    }

    res.json({ session });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE chat session
router.delete('/sessions/:id', requireAuth, async (req, res) => {
  try {
    const session = await ChatSession.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!session) {
      return res.status(404).json({ message: 'Chat session not found.' });
    }

    res.json({ message: 'Session deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST Send Question in a session (Available to BOTH User & Admin)
router.post('/sessions/:id/message', requireAuth, async (req, res) => {
  const { question } = req.body;

  if (!question || !question.trim()) {
    return res.status(400).json({ message: 'Question cannot be empty.' });
  }

  try {
    let session = await ChatSession.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!session) {
      return res.status(404).json({ message: 'Chat session not found.' });
    }

    // 1. Add User message to session
    session.messages.push({
      role: 'user',
      content: question.trim(),
      timestamp: new Date(),
    });

    // Update title if first message
    if (session.messages.length === 1 || session.title === 'New Chat') {
      session.title = question.trim().slice(0, 36) + (question.trim().length > 36 ? '...' : '');
    }

    // 2. Call Python RAG Engine
    let assistantAnswer = '';
    let retrievedChunks = [];
    let confidence = 'N/A';

    try {
      const ragResponse = await axios.post(`${RAG_SERVICE_URL}/api/rag/ask`, {
        question: question.trim(),
      });

      assistantAnswer = ragResponse.data.answer;
      retrievedChunks = ragResponse.data.retrieved || [];
      confidence = extractConfidence(assistantAnswer);
    } catch (ragErr) {
      assistantAnswer = `⚠️ Error communicating with RAG Engine: ${ragErr.response?.data?.detail || ragErr.message}`;
      confidence = 'Low';
    }

    // 3. Add Assistant response to session
    const assistantMsg = {
      role: 'assistant',
      content: assistantAnswer,
      confidence,
      sources: retrievedChunks,
      timestamp: new Date(),
    };

    session.messages.push(assistantMsg);
    await session.save();

    res.json({
      session,
      message: assistantMsg,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
