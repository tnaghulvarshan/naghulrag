import React, { useState } from 'react';
import { X, Upload, Globe, FileText, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import api from '../api';

export default function UploadModal({ isOpen, onClose, onUploadSuccess }) {
  const [tab, setTab] = useState('file'); // 'file' | 'url'
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'success' | 'error', message: string }

  if (!isOpen) return null;

  const handleFileSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setStatus({ type: 'error', message: 'Please select a file to upload.' });
      return;
    }

    setLoading(true);
    setStatus(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setStatus({ type: 'success', message: res.data.message || 'File ingested successfully into Pinecone!' });
      setFile(null);
      setTimeout(() => {
        onUploadSuccess();
        onClose();
        setStatus(null);
      }, 1400);
    } catch (err) {
      setStatus({
        type: 'error',
        message: err.response?.data?.message || err.message || 'Failed to upload and ingest file.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUrlSubmit = async (e) => {
    e.preventDefault();
    if (!url.trim() || !url.startsWith('http')) {
      setStatus({ type: 'error', message: 'Please enter a valid URL starting with http:// or https://' });
      return;
    }

    setLoading(true);
    setStatus(null);

    try {
      const res = await api.post('/documents/upload-url', { url: url.trim() });
      setStatus({ type: 'success', message: res.data.message || 'Webpage ingested successfully into Pinecone!' });
      setUrl('');
      setTimeout(() => {
        onUploadSuccess();
        onClose();
        setStatus(null);
      }, 1400);
    } catch (err) {
      setStatus({
        type: 'error',
        message: err.response?.data?.message || err.message || 'Failed to ingest webpage.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)' }}>
              Admin Ingest Hub
            </h2>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Add new documents or webpages to the Pinecone vector index
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '4px',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Toggle */}
        <div
          style={{
            display: 'flex',
            backgroundColor: 'var(--bg-input)',
            borderRadius: 'var(--radius-pill)',
            padding: '4px',
            marginBottom: '20px',
          }}
        >
          <button
            onClick={() => {
              setTab('file');
              setStatus(null);
            }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: 'var(--radius-pill)',
              border: 'none',
              backgroundColor: tab === 'file' ? 'var(--bg-card)' : 'transparent',
              color: tab === 'file' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontSize: '13px',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <FileText size={14} />
            <span>Upload File</span>
          </button>

          <button
            onClick={() => {
              setTab('url');
              setStatus(null);
            }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: 'var(--radius-pill)',
              border: 'none',
              backgroundColor: tab === 'url' ? 'var(--bg-card)' : 'transparent',
              color: tab === 'url' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontSize: '13px',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <Globe size={14} />
            <span>Ingest Web URL</span>
          </button>
        </div>

        {/* Status Message */}
        {status && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '8px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13px',
              backgroundColor: status.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)',
              color: status.type === 'success' ? '#34d399' : '#fb7185',
              border: `1px solid ${status.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`,
            }}
          >
            {status.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{status.message}</span>
          </div>
        )}

        {/* File Ingest Form */}
        {tab === 'file' && (
          <form onSubmit={handleFileSubmit}>
            <div
              style={{
                border: '2px dashed var(--border-subtle)',
                borderRadius: '12px',
                padding: '30px 20px',
                textAlign: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.02)',
                marginBottom: '16px',
                cursor: 'pointer',
              }}
              onClick={() => document.getElementById('file-upload-input').click()}
            >
              <UploadCloud size={36} color="var(--accent-gold)" style={{ marginBottom: '10px' }} />
              <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>
                {file ? file.name : 'Click to select document'}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                PDF, TXT, DOCX, CSV, Excel, RTF, Images (Max 50MB)
              </div>
              <input
                id="file-upload-input"
                type="file"
                style={{ display: 'none' }}
                onChange={(e) => setFile(e.target.files[0])}
                accept=".pdf,.txt,.docx,.csv,.xlsx,.xls,.rtf,.png,.jpg,.jpeg"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !file}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: file ? 'var(--accent-gold)' : '#383838',
                border: 'none',
                color: file ? '#000000' : 'var(--text-muted)',
                fontWeight: 600,
                fontSize: '14px',
                cursor: file && !loading ? 'pointer' : 'default',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
              <span>{loading ? 'Chunking & Embedding into Pinecone...' : 'Upload & Ingest into RAG'}</span>
            </button>
          </form>
        )}

        {/* URL Ingest Form */}
        {tab === 'url' && (
          <form onSubmit={handleUrlSubmit}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                Webpage URL
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://en.wikipedia.org/wiki/..."
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loading || !url.trim()}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: url.trim() ? 'var(--accent-gold)' : '#383838',
                border: 'none',
                color: url.trim() ? '#000000' : 'var(--text-muted)',
                fontWeight: 600,
                fontSize: '14px',
                cursor: url.trim() && !loading ? 'pointer' : 'default',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Globe size={16} />}
              <span>{loading ? 'Fetching & Ingesting Webpage...' : 'Ingest Web URL into RAG'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function UploadCloud(props) {
  return <Upload {...props} />;
}
