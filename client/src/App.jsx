import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import UploadModal from './components/UploadModal';
import DocumentsModal from './components/DocumentsModal';
import AdminDashboard from './components/AdminDashboard';
import AuthModal from './components/AuthModal';
import api from './api';

export default function App() {
  const [user, setUser] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [currentSession, setCurrentSession] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [documentsModalOpen, setDocumentsModalOpen] = useState(false);
  const [adminDashboardOpen, setAdminDashboardOpen] = useState(false);

  // Initialize Auth & App state
  useEffect(() => {
    const savedUser = localStorage.getItem('rag_user');
    const token = localStorage.getItem('rag_token');

    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
        verifyAuth();
      } catch (_) {
        setAuthModalOpen(true);
      }
    } else {
      setAuthModalOpen(true);
    }

    const handleAuthChange = () => {
      setUser(null);
      setAuthModalOpen(true);
    };

    window.addEventListener('auth_state_changed', handleAuthChange);
    return () => window.removeEventListener('auth_state_changed', handleAuthChange);
  }, []);

  // Fetch sessions and documents whenever user logs in
  useEffect(() => {
    if (user) {
      loadSessions();
      loadDocuments();
    }
  }, [user]);

  // Load single session when currentSessionId changes
  useEffect(() => {
    if (currentSessionId && user) {
      loadSessionDetails(currentSessionId);
    } else {
      setCurrentSession(null);
    }
  }, [currentSessionId]);

  const verifyAuth = async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      localStorage.setItem('rag_user', JSON.stringify(res.data.user));
    } catch (_) {
      handleLogout();
    }
  };

  const loadSessions = async () => {
    try {
      const res = await api.get('/chat/sessions');
      const fetchedSessions = res.data.sessions || [];
      setSessions(fetchedSessions);

      if (fetchedSessions.length > 0 && !currentSessionId) {
        setCurrentSessionId(fetchedSessions[0]._id);
      }
    } catch (err) {
      console.error('Failed to load sessions:', err);
    }
  };

  const loadSessionDetails = async (id) => {
    try {
      const res = await api.get(`/chat/sessions/${id}`);
      setCurrentSession(res.data.session);
    } catch (err) {
      console.error('Failed to load session details:', err);
    }
  };

  const loadDocuments = async () => {
    try {
      const res = await api.get('/documents');
      setDocuments(res.data.documents || []);
    } catch (err) {
      console.error('Failed to load documents:', err);
    }
  };

  const handleNewChat = async () => {
    try {
      const res = await api.post('/chat/sessions');
      const newSession = res.data.session;
      setSessions((prev) => [newSession, ...prev]);
      setCurrentSessionId(newSession._id);
      setCurrentSession(newSession);
    } catch (err) {
      console.error('Failed to create new chat:', err);
    }
  };

  const handleDeleteSession = async (id) => {
    try {
      await api.delete(`/chat/sessions/${id}`);
      setSessions((prev) => prev.filter((s) => s._id !== id));
      if (currentSessionId === id) {
        const remaining = sessions.filter((s) => s._id !== id);
        if (remaining.length > 0) {
          setCurrentSessionId(remaining[0]._id);
        } else {
          setCurrentSessionId(null);
          setCurrentSession(null);
        }
      }
    } catch (err) {
      console.error('Failed to delete session:', err);
    }
  };

  const handleSendMessage = async (question) => {
    if (!question || loading) return;

    let targetSessionId = currentSessionId;

    // If no active session, create one first
    if (!targetSessionId) {
      try {
        const createRes = await api.post('/chat/sessions');
        const newSession = createRes.data.session;
        setSessions((prev) => [newSession, ...prev]);
        targetSessionId = newSession._id;
        setCurrentSessionId(newSession._id);
        setCurrentSession(newSession);
      } catch (err) {
        console.error('Failed to create session for message:', err);
        return;
      }
    }

    // Optimistically add user message to UI
    const optimisticUserMsg = {
      role: 'user',
      content: question,
      timestamp: new Date(),
    };

    setCurrentSession((prev) => {
      if (!prev) return { _id: targetSessionId, messages: [optimisticUserMsg] };
      return {
        ...prev,
        messages: [...prev.messages, optimisticUserMsg],
      };
    });

    setLoading(true);

    try {
      const res = await api.post(`/chat/sessions/${targetSessionId}/message`, {
        question,
      });

      setCurrentSession(res.data.session);

      // Update session title in sidebar
      setSessions((prev) =>
        prev.map((s) => (s._id === targetSessionId ? { ...s, title: res.data.session.title } : s))
      );
    } catch (err) {
      console.error('Failed to send question:', err);
      const errorAssistantMsg = {
        role: 'assistant',
        content: `⚠️ Failed to get answer from RAG engine: ${err.response?.data?.message || err.message}`,
        confidence: 'Low',
        timestamp: new Date(),
      };
      setCurrentSession((prev) => ({
        ...prev,
        messages: [...(prev?.messages || []), errorAssistantMsg],
      }));
    } finally {
      setLoading(false);
    }
  };

  const handleAuthSuccess = (authenticatedUser) => {
    setUser(authenticatedUser);
    setAuthModalOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('rag_token');
    localStorage.removeItem('rag_user');
    setUser(null);
    setSessions([]);
    setCurrentSessionId(null);
    setCurrentSession(null);
    setAuthModalOpen(true);
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden' }}>
      {/* Left Sidebar */}
      <Sidebar
        user={user}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={setCurrentSessionId}
        onNewChat={handleNewChat}
        onDeleteSession={handleDeleteSession}
        onOpenUpload={() => setUploadModalOpen(true)}
        onOpenDocuments={() => setDocumentsModalOpen(true)}
        onOpenAdmin={() => setAdminDashboardOpen(true)}
        onLogout={handleLogout}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />

      {/* Main Canvas */}
      <ChatArea
        user={user}
        session={currentSession}
        onSendMessage={handleSendMessage}
        loading={loading}
        onOpenUpload={() => setUploadModalOpen(true)}
        onOpenDocuments={() => setDocumentsModalOpen(true)}
        documentsCount={documents.length}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onAuthSuccess={handleAuthSuccess}
      />

      {/* Upload Modal (Admin only) */}
      <UploadModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onUploadSuccess={() => {
          loadDocuments();
        }}
      />

      {/* Documents Library Modal */}
      <DocumentsModal
        isOpen={documentsModalOpen}
        onClose={() => setDocumentsModalOpen(false)}
        documents={documents}
        user={user}
        onDocumentDeleted={() => loadDocuments()}
      />

      {/* Admin Dashboard */}
      <AdminDashboard
        isOpen={adminDashboardOpen}
        onClose={() => setAdminDashboardOpen(false)}
        onOpenUpload={() => setUploadModalOpen(true)}
        onRefreshData={() => loadDocuments()}
      />
    </div>
  );
}
