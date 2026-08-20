const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const authRoutes = require('./routes/auth');
const chatRoutes = require('./routes/chat');
const documentRoutes = require('./routes/documents');
const adminRoutes = require('./routes/admin');
const User = require('./models/User');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rag_app';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Connect to MongoDB
mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    console.log('✅ Connected to MongoDB successfully.');
    // Seed default admin and user if missing
    try {
      const adminExists = await User.findOne({ email: 'admin@rag.ai' });
      if (!adminExists) {
        await User.create({
          name: 'System Admin',
          email: 'admin@rag.ai',
          password: 'admin123',
          role: 'admin',
        });
        console.log('✨ Seeded default Admin: admin@rag.ai / admin123');
      }

      const userExists = await User.findOne({ email: 'user@rag.ai' });
      if (!userExists) {
        await User.create({
          name: 'Naghul Varshan',
          email: 'user@rag.ai',
          password: 'user123',
          role: 'user',
        });
        console.log('✨ Seeded default User: user@rag.ai / user123');
      }
    } catch (seedErr) {
      console.warn('Seeding note:', seedErr.message);
    }
  })
  .catch((err) => {
    console.error('❌ MongoDB Connection Error:', err.message);
  });

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', server: 'Node.js Express RAG Backend' });
});

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Node.js backend server running on http://localhost:${PORT}`);
});
