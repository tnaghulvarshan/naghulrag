const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const Document = require('../models/Document');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const RAG_SERVICE_URL = process.env.RAG_SERVICE_URL || 'http://127.0.0.1:8000';

// Configure temporary multer disk storage
const upload = multer({
  dest: path.join(__dirname, '../temp_uploads'),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
});

// Ensure temp_uploads folder exists
if (!fs.existsSync(path.join(__dirname, '../temp_uploads'))) {
  fs.mkdirSync(path.join(__dirname, '../temp_uploads'), { recursive: true });
}

// GET all documents (Visible to both Users and Admins)
router.get('/', requireAuth, async (req, res) => {
  try {
    const documents = await Document.find().sort({ createdAt: -1 });
    res.json({ documents });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ADMIN ONLY: Upload File(s) for RAG Ingestion (Supports single and multiple files)
router.post('/upload', requireAuth, requireAdmin, upload.any(), async (req, res) => {
  const rawFiles = req.files || (req.file ? [req.file] : []);
  if (!rawFiles || rawFiles.length === 0) {
    return res.status(400).json({ message: 'No file(s) uploaded.' });
  }

  const successDocs = [];
  const errors = [];

  for (const file of rawFiles) {
    const tempFilePath = file.path;
    const originalName = file.originalname;

    try {
      // Forward multipart file to Python RAG FastAPI service
      const formData = new FormData();
      formData.append('file', fs.createReadStream(tempFilePath), originalName);

      const ragResponse = await axios.post(`${RAG_SERVICE_URL}/api/rag/ingest`, formData, {
        headers: {
          ...formData.getHeaders(),
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      });

      const docMeta = ragResponse.data.document || {};

      // Save/Upsert in MongoDB
      const doc = await Document.findOneAndUpdate(
        { source: originalName },
        {
          source: originalName,
          fileName: originalName,
          fileType: docMeta.file_type || path.extname(originalName).toLowerCase(),
          fileSize: docMeta.file_size || file.size,
          fileSizeFormatted: docMeta.file_size_formatted || `${(file.size / 1024).toFixed(1)} KB`,
          totalChunks: docMeta.total_chunks || 0,
          sourcePath: docMeta.source_path || originalName,
          uploadedBy: req.user._id,
          uploaderName: req.user.name,
          createdAt: new Date(),
        },
        { upsert: true, new: true }
      );

      successDocs.push(doc);

      // Clean up temp file
      try {
        fs.unlinkSync(tempFilePath);
      } catch (_) {}
    } catch (err) {
      try {
        fs.unlinkSync(tempFilePath);
      } catch (_) {}

      const errorMsg = err.response?.data?.detail || err.response?.data?.message || err.message;
      errors.push({
        filename: originalName,
        error: errorMsg,
      });
    }
  }

  if (successDocs.length === 0 && errors.length > 0) {
    return res.status(500).json({
      message: `Failed to ingest file(s): ${errors.map((e) => `${e.filename} (${e.error})`).join(', ')}`,
      errors,
    });
  }

  const summaryMessage =
    rawFiles.length === 1
      ? `File '${rawFiles[0].originalname}' successfully ingested into RAG vector database.`
      : `Successfully ingested ${successDocs.length} of ${rawFiles.length} file(s) into RAG vector database.${
          errors.length > 0 ? ` (${errors.length} failed)` : ''
        }`;

  res.status(201).json({
    message: summaryMessage,
    total: rawFiles.length,
    successful: successDocs.length,
    failed: errors.length,
    documents: successDocs,
    document: successDocs[0] || null, // backward compatibility
    errors: errors.length > 0 ? errors : undefined,
  });
});

// ADMIN ONLY: Ingest Web URL
router.post('/upload-url', requireAuth, requireAdmin, async (req, res) => {
  const { url } = req.body;

  if (!url || !url.startsWith('http')) {
    return res.status(400).json({ message: 'A valid http/https URL is required.' });
  }

  try {
    const ragResponse = await axios.post(`${RAG_SERVICE_URL}/api/rag/ingest-url`, { url });
    const docMeta = ragResponse.data.document || {};

    // Save/Upsert in MongoDB
    const doc = await Document.findOneAndUpdate(
      { source: url },
      {
        source: url,
        fileName: url,
        fileType: 'web',
        fileSize: docMeta.file_size || 0,
        fileSizeFormatted: docMeta.file_size_formatted || 'N/A',
        totalChunks: docMeta.total_chunks || 0,
        sourcePath: url,
        uploadedBy: req.user._id,
        uploaderName: req.user.name,
        createdAt: new Date(),
      },
      { upsert: true, new: true }
    );

    res.status(201).json({
      message: `Webpage '${url}' successfully ingested into RAG vector database.`,
      document: doc,
    });
  } catch (err) {
    const errorMsg = err.response?.data?.detail || err.message;
    res.status(500).json({ message: `RAG URL Ingestion Error: ${errorMsg}` });
  }
});

// ADMIN ONLY: Delete Document
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ message: 'Document not found.' });
    }

    // Delete from Pinecone via RAG service
    try {
      await axios.delete(`${RAG_SERVICE_URL}/api/rag/documents/${encodeURIComponent(doc.source)}`);
    } catch (ragErr) {
      console.warn('Warning during Pinecone delete:', ragErr.message);
    }

    // Delete from MongoDB
    await Document.findByIdAndDelete(req.params.id);

    res.json({ message: `Document '${doc.fileName}' deleted successfully.` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
