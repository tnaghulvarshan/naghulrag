import React, { useState } from 'react';
import { X, FileText, Globe, Trash2, Calendar, Database, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../api';

export default function DocumentsModal({ isOpen, onClose, documents, user, onDocumentDeleted }) {
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const isAdmin = user?.role === 'admin';

  const handleDelete = async (docId, fileName) => {
    if (!window.confirm(`Are you sure you want to delete '${fileName}' and purge all its vectors from Pinecone?`)) {
      return;
    }

    setDeletingId(docId);
    setError(null);

    try {
      await api.delete(`/documents/${docId}`);
      onDocumentDeleted();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to delete document.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)' }}>
              Knowledge Base & Documents
            </h2>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
              All indexed files and web pages currently available in the Pinecone vector index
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

        {error && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '8px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13px',
              backgroundColor: 'rgba(244, 63, 94, 0.15)',
              color: '#fb7185',
              border: '1px solid rgba(244, 63, 94, 0.3)',
            }}
          >
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* Documents List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '420px', overflowY: 'auto' }}>
          {documents.length === 0 ? (
            <div style={{ padding: '30px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
              No documents currently indexed in Pinecone.
            </div>
          ) : (
            documents.map((doc) => {
              const isWeb = doc.fileType === 'web' || doc.source?.startsWith('http');
              return (
                <div
                  key={doc._id || doc.source}
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '10px',
                    padding: '12px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        backgroundColor: isWeb ? 'rgba(59, 130, 246, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {isWeb ? <Globe size={18} color="#60a5fa" /> : <FileText size={18} color="var(--accent-gold)" />}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '14px',
                          fontWeight: 500,
                          color: 'var(--text-primary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {doc.fileName || doc.source}
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          fontSize: '11px',
                          color: 'var(--text-muted)',
                          marginTop: '3px',
                        }}
                      >
                        <span>{doc.fileType?.toUpperCase()}</span>
                        <span>•</span>
                        <span>{doc.fileSizeFormatted || 'N/A'}</span>
                        <span>•</span>
                        <span>{doc.totalChunks} Chunks</span>
                      </div>
                    </div>
                  </div>

                  {/* Admin Delete Action */}
                  {isAdmin && doc._id && (
                    <button
                      onClick={() => handleDelete(doc._id, doc.fileName || doc.source)}
                      disabled={deletingId === doc._id}
                      title="Purge vectors from Pinecone"
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '6px',
                        borderRadius: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginLeft: '12px',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
