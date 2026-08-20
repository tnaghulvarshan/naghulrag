const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  source: {
    type: String,
    required: true,
    unique: true,
  },
  fileName: {
    type: String,
    required: true,
  },
  fileType: {
    type: String,
    default: 'unknown',
  },
  fileSize: {
    type: Number,
    default: 0,
  },
  fileSizeFormatted: {
    type: String,
    default: 'N/A',
  },
  totalChunks: {
    type: Number,
    default: 0,
  },
  sourcePath: {
    type: String,
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  uploaderName: {
    type: String,
    default: 'Admin',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Document', documentSchema);
