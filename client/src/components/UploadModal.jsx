import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  Globe,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Plus,
  FileSpreadsheet,
  FileImage,
  FileCode,
  Files,
} from 'lucide-react';
import api from '../api';

function formatSize(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileIcon(fileName) {
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (['csv', 'xlsx', 'xls'].includes(ext)) {
    return <FileSpreadsheet size={18} color="var(--accent-emerald)" />;
  }
  if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'].includes(ext)) {
    return <FileImage size={18} color="var(--accent-purple)" />;
  }
  if (['json', 'js', 'py', 'html', 'css', 'ts'].includes(ext)) {
    return <FileCode size={18} color="var(--accent-blue)" />;
  }
  return <FileText size={18} color="var(--accent-gold)" />;
}

export default function UploadModal({ isOpen, onClose, onUploadSuccess }) {
  const [tab, setTab] = useState('file'); // 'file' | 'url'
  const [files, setFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const [status, setStatus] = useState(null); // { type: 'success' | 'error', message: string, details?: Array }
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleFilesAdded = (incomingFiles) => {
    if (!incomingFiles || incomingFiles.length === 0) return;

    const newFilesList = Array.from(incomingFiles);
    setFiles((prev) => {
      // Avoid duplicate files by name and size
      const existingKeys = new Set(prev.map((f) => `${f.name}-${f.size}`));
      const filtered = newFilesList.filter((f) => !existingKeys.has(`${f.name}-${f.size}`));
      return [...prev, ...filtered];
    });
    setStatus(null);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesAdded(e.dataTransfer.files);
    }
  };

  const removeFile = (indexToRemove) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const clearAllFiles = () => {
    setFiles([]);
    setStatus(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const totalSize = files.reduce((acc, f) => acc + (f.size || 0), 0);

  const handleMultipleFilesSubmit = async (e) => {
    e.preventDefault();
    if (files.length === 0) {
      setStatus({ type: 'error', message: 'Please select one or more files to upload.' });
      return;
    }

    setLoading(true);
    setStatus(null);
    setUploadProgress({ current: 0, total: files.length });

    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });

    try {
      const res = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const successfulCount = res.data.successful || (res.data.documents ? res.data.documents.length : files.length);
      const errors = res.data.errors || [];

      if (errors.length === 0) {
        setStatus({
          type: 'success',
          message:
            files.length === 1
              ? `File successfully ingested into Pinecone!`
              : `All ${successfulCount} files successfully chunked & ingested into Pinecone!`,
        });
      } else {
        setStatus({
          type: 'warning',
          message: `Ingested ${successfulCount} of ${files.length} files. ${errors.length} file(s) failed.`,
          details: errors,
        });
      }

      setFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = '';

      setTimeout(() => {
        onUploadSuccess();
        if (errors.length === 0) {
          onClose();
          setStatus(null);
        }
      }, 1600);
    } catch (err) {
      setStatus({
        type: 'error',
        message: err.response?.data?.message || err.message || 'Failed to upload and ingest files.',
      });
    } finally {
      setLoading(false);
      setUploadProgress({ current: 0, total: 0 });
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
      <div
        className="modal-content"
        style={{ maxWidth: '600px', width: '92%' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Files size={20} color="var(--accent-gold)" />
              <span>Admin Ingest Hub</span>
            </h2>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Add documents or web pages to the Pinecone vector index for RAG retrieval
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: 'var(--radius-sm)',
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
            marginBottom: '18px',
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
              transition: 'all 0.15s ease',
            }}
          >
            <FileText size={14} />
            <span>Upload Files {files.length > 0 && `(${files.length})`}</span>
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
              transition: 'all 0.15s ease',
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
              padding: '12px 14px',
              borderRadius: '8px',
              marginBottom: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              fontSize: '13px',
              backgroundColor:
                status.type === 'success'
                  ? 'rgba(16, 185, 129, 0.15)'
                  : status.type === 'warning'
                  ? 'rgba(245, 158, 11, 0.15)'
                  : 'rgba(244, 63, 94, 0.15)',
              color:
                status.type === 'success'
                  ? '#34d399'
                  : status.type === 'warning'
                  ? '#fbbf24'
                  : '#fb7185',
              border: `1px solid ${
                status.type === 'success'
                  ? 'rgba(16, 185, 129, 0.3)'
                  : status.type === 'warning'
                  ? 'rgba(245, 158, 11, 0.3)'
                  : 'rgba(244, 63, 94, 0.3)'
              }`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {status.type === 'success' ? (
                <CheckCircle2 size={16} />
              ) : status.type === 'warning' ? (
                <AlertCircle size={16} />
              ) : (
                <AlertCircle size={16} />
              )}
              <span style={{ fontWeight: 500 }}>{status.message}</span>
            </div>
            {status.details && status.details.length > 0 && (
              <ul style={{ paddingLeft: '24px', fontSize: '12px', marginTop: '4px' }}>
                {status.details.map((d, i) => (
                  <li key={i}>{d.filename}: {d.error}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Multiple Files Ingest Form */}
        {tab === 'file' && (
          <form onSubmit={handleMultipleFilesSubmit}>
            {/* Drag & Drop Zone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: isDragging ? '2px dashed var(--accent-gold)' : '2px dashed var(--border-subtle)',
                borderRadius: '12px',
                padding: files.length > 0 ? '20px 16px' : '32px 20px',
                textAlign: 'center',
                backgroundColor: isDragging ? 'rgba(245, 158, 11, 0.08)' : 'rgba(255, 255, 255, 0.02)',
                marginBottom: '16px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <Upload
                size={34}
                color={isDragging ? 'var(--accent-gold)' : 'var(--accent-gold)'}
                style={{
                  marginBottom: '10px',
                  transform: isDragging ? 'scale(1.1)' : 'scale(1)',
                  transition: 'transform 0.2s',
                }}
              />
              <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>
                {isDragging
                  ? 'Drop files here to add'
                  : 'Click or drag & drop multiple files'}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                PDF, TXT, DOCX, CSV, Excel, Images (Select multiple files at once)
              </div>
              <input
                ref={fileInputRef}
                id="file-upload-input"
                type="file"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleFilesAdded(e.target.files);
                  }
                }}
                accept=".pdf,.txt,.docx,.csv,.xlsx,.xls,.rtf,.png,.jpg,.jpeg"
              />
            </div>

            {/* Selected Files Queue Preview */}
            {files.length > 0 && (
              <div style={{ marginBottom: '16px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '8px',
                    fontSize: '12px',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <span style={{ fontWeight: 600 }}>
                    Selected Files ({files.length}) • {formatSize(totalSize)}
                  </span>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={loading}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--accent-gold)',
                        fontSize: '12px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Plus size={13} /> Add more
                    </button>
                    <button
                      type="button"
                      onClick={clearAllFiles}
                      disabled={loading}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--accent-rose)',
                        fontSize: '12px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Trash2 size={13} /> Clear all
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    maxHeight: '160px',
                    overflowY: 'auto',
                    backgroundColor: 'var(--bg-input)',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    padding: '6px 8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  {files.map((file, idx) => (
                    <div
                      key={`${file.name}-${idx}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 8px',
                        backgroundColor: 'var(--bg-card)',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                        {getFileIcon(file.name)}
                        <span
                          style={{
                            color: 'var(--text-primary)',
                            fontWeight: 500,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            maxWidth: '300px',
                          }}
                          title={file.name}
                        >
                          {file.name}
                        </span>
                        <span style={{ color: 'var(--text-muted)', fontSize: '11px', flexShrink: 0 }}>
                          ({formatSize(file.size)})
                        </span>
                      </div>

                      {!loading && (
                        <button
                          type="button"
                          onClick={() => removeFile(idx)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            padding: '4px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: '4px',
                            transition: 'color 0.15s',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent-rose)')}
                          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                          title="Remove file"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Ingestion Submit Button */}
            <button
              type="submit"
              disabled={loading || files.length === 0}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: files.length > 0 && !loading ? 'var(--accent-gold)' : '#383838',
                border: 'none',
                color: files.length > 0 && !loading ? '#000000' : 'var(--text-muted)',
                fontWeight: 600,
                fontSize: '14px',
                cursor: files.length > 0 && !loading ? 'pointer' : 'default',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'background-color 0.2s',
              }}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>
                    Chunking & Embedding {files.length} file{files.length > 1 ? 's' : ''} into Pinecone...
                  </span>
                </>
              ) : (
                <>
                  <Upload size={16} />
                  <span>
                    {files.length === 0
                      ? 'Select files to ingest'
                      : `Upload & Ingest ${files.length} File${files.length > 1 ? 's' : ''} into RAG`}
                  </span>
                </>
              )}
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
                backgroundColor: url.trim() && !loading ? 'var(--accent-gold)' : '#383838',
                border: 'none',
                color: url.trim() && !loading ? '#000000' : 'var(--text-muted)',
                fontWeight: 600,
                fontSize: '14px',
                cursor: url.trim() && !loading ? 'pointer' : 'default',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'background-color 0.2s',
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

