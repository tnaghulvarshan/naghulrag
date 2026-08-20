import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Plus,
  ArrowUp,
  Sparkles,
  Mic,
  Lightbulb,
  FileText,
  Globe,
  PenTool,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Layers,
  Copy,
  Check
} from 'lucide-react';

export default function ChatArea({
  user,
  session,
  onSendMessage,
  loading,
  onOpenUpload,
  onOpenDocuments,
  documentsCount
}) {
  const [input, setInput] = useState('');
  const [thinkActive, setThinkActive] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [expandedSources, setExpandedSources] = useState({});
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const isAdmin = user?.role === 'admin';

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [session?.messages, loading]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    if (!input.trim() || loading) return;
    onSendMessage(input.trim());
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleInputResize = (e) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`;
  };

  const copyToClipboard = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const toggleSources = (idx) => {
    setExpandedSources((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const renderConfidenceBadge = (confidence) => {
    if (confidence === 'High') {
      return (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 9px', borderRadius: '12px', backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#34d399', fontSize: '11px', fontWeight: 600, border: '1px solid rgba(16, 185, 129, 0.3)', marginBottom: '10px' }}>
          <CheckCircle2 size={13} />
          <span>Confidence: High</span>
        </div>
      );
    }
    if (confidence === 'Medium') {
      return (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 9px', borderRadius: '12px', backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24', fontSize: '11px', fontWeight: 600, border: '1px solid rgba(245, 158, 11, 0.3)', marginBottom: '10px' }}>
          <AlertCircle size={13} />
          <span>Confidence: Medium</span>
        </div>
      );
    }
    if (confidence === 'Low') {
      return (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 9px', borderRadius: '12px', backgroundColor: 'rgba(244, 63, 94, 0.15)', color: '#fb7185', fontSize: '11px', fontWeight: 600, border: '1px solid rgba(244, 63, 94, 0.3)', marginBottom: '10px' }}>
          <AlertCircle size={13} />
          <span>Confidence: Low</span>
        </div>
      );
    }
    return null;
  };

  const messages = session?.messages || [];
  const isEmpty = messages.length === 0;

  return (
    <main
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        backgroundColor: 'var(--bg-main)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Top Bar */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 24px',
          borderBottom: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-main)',
          zIndex: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>
            GPT-OSS-120B
          </span>
          <span
            style={{
              fontSize: '11px',
              padding: '2px 8px',
              borderRadius: '9999px',
              backgroundColor: 'var(--bg-input)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            BAAI BGE-Large (Pinecone)
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={onOpenDocuments}
            style={{
              background: 'transparent',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-pill)',
              color: 'var(--text-secondary)',
              fontSize: '12px',
              padding: '5px 12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <FileText size={13} />
            <span>{documentsCount} Document(s) Loaded</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '20px 16px 140px',
        }}
      >
        {isEmpty ? (
          /* Empty State Matching Reference Screenshot: "Where should we begin?" */
          <div
            style={{
              marginTop: 'auto',
              marginBottom: 'auto',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              maxWidth: '680px',
              width: '100%',
              animation: 'fadeIn 0.3s ease-out',
            }}
          >
            <h1
              style={{
                fontSize: '28px',
                fontWeight: 600,
                color: '#f3f4f6',
                marginBottom: '32px',
                letterSpacing: '-0.5px',
              }}
            >
              Where should we begin?
            </h1>

            {/* Action Chips */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '10px',
                justifyContent: 'center',
                marginBottom: '20px',
              }}
            >
              <button
                onClick={() => onSendMessage("Summarize the key information from uploaded documents")}
                className="pill-button"
              >
                <PenTool size={14} color="var(--accent-gold)" />
                <span>Write or edit summary</span>
              </button>

              <button
                onClick={onOpenDocuments}
                className="pill-button"
              >
                <Globe size={14} color="#60a5fa" />
                <span>Browse stored knowledge</span>
              </button>

              {isAdmin ? (
                <button
                  onClick={onOpenUpload}
                  className="pill-button"
                  style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
                >
                  <Plus size={14} />
                  <span>Admin: Ingest new PDF/URL</span>
                </button>
              ) : (
                <button
                  onClick={() => onSendMessage("What documents and sources are available in the system?")}
                  className="pill-button"
                >
                  <Lightbulb size={14} color="#34d399" />
                  <span>Ask what I can query</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Chat Message Stream */
          <div style={{ width: '100%', maxWidth: '780px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isUser ? 'flex-end' : 'flex-start',
                    width: '100%',
                  }}
                >
                  {isUser ? (
                    /* User Bubble */
                    <div
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        padding: '12px 18px',
                        borderRadius: '20px',
                        maxWidth: '85%',
                        fontSize: '15px',
                        lineHeight: 1.5,
                        whiteSpace: 'pre-wrap',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {msg.content}
                    </div>
                  ) : (
                    /* Assistant Message */
                    <div
                      style={{
                        width: '100%',
                        backgroundColor: 'transparent',
                        borderRadius: '12px',
                        padding: '8px 0',
                      }}
                    >
                      {/* Confidence Badge */}
                      {renderConfidenceBadge(msg.confidence)}

                      {/* Content Markdown */}
                      <div
                        style={{
                          color: '#e5e7eb',
                          fontSize: '15px',
                          lineHeight: 1.65,
                        }}
                      >
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>

                      {/* Sources Cited Section if available */}
                      {msg.sources && msg.sources.length > 0 && (
                        <div
                          style={{
                            marginTop: '16px',
                            borderTop: '1px solid var(--border-subtle)',
                            paddingTop: '12px',
                          }}
                        >
                          <div
                            onClick={() => toggleSources(idx)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              cursor: 'pointer',
                              color: 'var(--text-secondary)',
                              fontSize: '12px',
                              fontWeight: 500,
                            }}
                          >
                            <Layers size={14} color="var(--accent-gold)" />
                            <span>
                              Retrieved Context ({msg.sources.length} chunk{msg.sources.length > 1 ? 's' : ''})
                            </span>
                            {expandedSources[idx] ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </div>

                          {expandedSources[idx] && (
                            <div
                              style={{
                                marginTop: '10px',
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                                gap: '10px',
                                animation: 'fadeIn 0.2s ease-out',
                              }}
                            >
                              {msg.sources.map((src, sIdx) => (
                                <div
                                  key={sIdx}
                                  style={{
                                    backgroundColor: 'var(--bg-card)',
                                    border: '1px solid var(--border-subtle)',
                                    borderRadius: '8px',
                                    padding: '10px 12px',
                                    fontSize: '12px',
                                  }}
                                >
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      marginBottom: '4px',
                                    }}
                                  >
                                    <span style={{ fontWeight: 600, color: 'var(--accent-gold)' }}>
                                      [Source {src.source_id}]
                                    </span>
                                    <span style={{ fontSize: '10px', color: '#10b981', fontWeight: 600 }}>
                                      Score: {(src.score || 0).toFixed(3)}
                                    </span>
                                  </div>
                                  <div
                                    style={{
                                      color: 'var(--text-primary)',
                                      fontWeight: 500,
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      marginBottom: '4px',
                                    }}
                                  >
                                    {src.source}
                                  </div>
                                  <div
                                    style={{
                                      color: 'var(--text-muted)',
                                      fontSize: '11px',
                                      lineHeight: 1.4,
                                      display: '-webkit-box',
                                      WebkitLineClamp: 3,
                                      WebkitBoxOrient: 'vertical',
                                      overflow: 'hidden',
                                    }}
                                  >
                                    {src.snippet}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Action buttons (Copy) */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px' }}>
                        <button
                          onClick={() => copyToClipboard(msg.content, idx)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            padding: '4px 6px',
                            borderRadius: '4px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '12px',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
                          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                        >
                          {copiedIndex === idx ? <Check size={13} color="#10b981" /> : <Copy size={13} />}
                          <span>{copiedIndex === idx ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Loading Indicator */}
            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 0' }}>
                <div
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    border: '2px solid var(--border-subtle)',
                    borderTopColor: 'var(--accent-gold)',
                    animation: 'spin 0.8s linear infinite',
                  }}
                />
                <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                  Retrieving Pinecone chunks & generating verified response...
                </span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Floating Pill Input Bar (Matching ChatGPT UI Screenshot) */}
      <div
        style={{
          position: 'absolute',
          bottom: '24px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '90%',
          maxWidth: '760px',
          zIndex: 30,
        }}
      >
        <div
          style={{
            backgroundColor: 'var(--bg-input)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '26px',
            boxShadow: 'var(--shadow-pill)',
            display: 'flex',
            alignItems: 'center',
            padding: '8px 12px 8px 16px',
            gap: '10px',
            transition: 'border-color 0.15s ease',
          }}
          onFocusCapture={(e) => (e.currentTarget.style.borderColor = 'var(--border-focus)')}
          onBlurCapture={(e) => (e.currentTarget.style.borderColor = 'var(--border-subtle)')}
        >
          {/* + Attachment Button (Admin only / Tooltip for User) */}
          <button
            onClick={() => {
              if (isAdmin) {
                onOpenUpload();
              } else {
                alert("🔒 Document and URL uploads are restricted to Administrators. Users can freely chat and ask questions against indexed documents.");
              }
            }}
            title={isAdmin ? "Admin: Upload File or URL" : "Only Admin can upload files"}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: 'none',
              color: isAdmin ? 'var(--accent-gold)' : 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              transition: 'background-color 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.08)')}
          >
            <Plus size={18} />
          </button>

          {/* Text Input */}
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={handleInputResize}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything..."
            style={{
              flex: 1,
              backgroundColor: 'transparent',
              border: 'none',
              color: 'var(--text-primary)',
              fontSize: '15px',
              outline: 'none',
              resize: 'none',
              maxHeight: '180px',
              lineHeight: 1.4,
              padding: '6px 0',
            }}
          />

          {/* Right Action Icons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            {/* Think toggle button */}
            <button
              onClick={() => setThinkActive(!thinkActive)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '5px 10px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: thinkActive ? 'rgba(245, 158, 11, 0.2)' : 'transparent',
                border: thinkActive ? '1px solid var(--accent-gold)' : 'none',
                color: thinkActive ? 'var(--accent-gold)' : 'var(--text-secondary)',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              <Sparkles size={14} />
              <span>Think</span>
            </button>

            {/* Microphone Icon */}
            <button
              title="Voice Input"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                padding: '6px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Mic size={18} />
            </button>

            {/* Golden Voice / Submit Button (Matching reference screenshot) */}
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                backgroundColor: input.trim() ? 'var(--accent-gold)' : '#383838',
                border: 'none',
                color: input.trim() ? '#000000' : 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: input.trim() ? 'pointer' : 'default',
                transition: 'all 0.15s ease',
              }}
            >
              <ArrowUp size={18} strokeWidth={2.5} />
            </button>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: '6px', fontSize: '11px', color: 'var(--text-muted)' }}>
          Strictly grounded in Pinecone context • Anti-hallucination enabled
        </div>
      </div>
    </main>
  );
}
