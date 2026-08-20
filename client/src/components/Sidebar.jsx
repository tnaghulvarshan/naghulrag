import React, { useState } from 'react';
import {
  MessageSquarePlus,
  Image as ImageIcon,
  Library,
  Puzzle,
  FolderKanban,
  Code2,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  Trash2,
  ShieldAlert,
  UploadCloud,
  LogOut,
  Sparkles,
  Bot
} from 'lucide-react';

export default function Sidebar({
  user,
  sessions,
  currentSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onOpenUpload,
  onOpenDocuments,
  onOpenAdmin,
  onLogout,
  collapsed,
  setCollapsed
}) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const isAdmin = user?.role === 'admin';

  return (
    <aside
      style={{
        width: collapsed ? '68px' : '260px',
        backgroundColor: 'var(--bg-sidebar)',
        borderRight: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        transition: 'width 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        position: 'relative',
        zIndex: 20,
        userSelect: 'none'
      }}
    >
      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          padding: '16px 14px 12px',
        }}
      >
        {!collapsed && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '8px',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Bot size={18} color="#f3f4f6" />
            </div>
            <span style={{ fontWeight: 600, fontSize: '15px', color: '#f3f4f6', letterSpacing: '-0.3px' }}>
              Naghul <span style={{ fontSize: '11px', color: '#a3a3a3', fontWeight: 400 }}>RAG</span>
            </span>
          </div>
        )}

        <button
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            padding: '6px',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      {/* New Chat Button */}
      <div style={{ padding: '0 12px 10px' }}>
        <button
          onClick={onNewChat}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            gap: '10px',
            padding: collapsed ? '10px 0' : '10px 14px',
            backgroundColor: 'transparent',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-pill)',
            color: 'var(--text-primary)',
            fontSize: '14px',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
            e.currentTarget.style.borderColor = 'var(--border-focus)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.borderColor = 'var(--border-subtle)';
          }}
        >
          <MessageSquarePlus size={18} />
          {!collapsed && <span>New chat</span>}
        </button>
      </div>

      {/* Navigation Links */}
      {!collapsed && (
        <div style={{ padding: '0 8px 12px', borderBottom: '1px solid var(--border-subtle)' }}>
          {/* Documents Viewer */}
          <div
            onClick={onOpenDocuments}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '8px 12px',
              borderRadius: '8px',
              fontSize: '13px',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'background-color 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <Library size={16} />
            <span>Documents Library</span>
          </div>

          {/* Admin Upload Trigger (Admin Only) */}
          {isAdmin && (
            <div
              onClick={onOpenUpload}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '8px 12px',
                borderRadius: '8px',
                fontSize: '13px',
                color: 'var(--accent-gold)',
                cursor: 'pointer',
                transition: 'background-color 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <UploadCloud size={16} />
              <span>Admin Ingest Hub</span>
            </div>
          )}

          {/* Admin Console Link (Admin Only) */}
          {isAdmin && (
            <div
              onClick={onOpenAdmin}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '8px 12px',
                borderRadius: '8px',
                fontSize: '13px',
                color: '#60a5fa',
                cursor: 'pointer',
                transition: 'background-color 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <ShieldAlert size={16} />
              <span>Admin Dashboard</span>
            </div>
          )}
        </div>
      )}

      {/* Recents Chat Sessions Header */}
      {!collapsed && (
        <div style={{ padding: '14px 18px 6px', fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Recents
        </div>
      )}

      {/* Recents Chat Sessions List */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '0 8px',
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
        }}
      >
        {sessions.map((session) => {
          const isActive = session._id === currentSessionId;
          return (
            <div
              key={session._id}
              onClick={() => onSelectSession(session._id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: collapsed ? 'center' : 'space-between',
                padding: collapsed ? '10px 0' : '9px 12px',
                borderRadius: '8px',
                backgroundColor: isActive ? 'var(--bg-active)' : 'transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                fontSize: '13px',
                cursor: 'pointer',
                position: 'relative',
                transition: 'background-color 0.12s ease',
              }}
              onMouseEnter={(e) => {
                if (!isActive) e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                const deleteBtn = e.currentTarget.querySelector('.delete-btn');
                if (deleteBtn) deleteBtn.style.opacity = '1';
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                const deleteBtn = e.currentTarget.querySelector('.delete-btn');
                if (deleteBtn) deleteBtn.style.opacity = '0';
              }}
            >
              {collapsed ? (
                <div title={session.title}>
                  <Bot size={16} />
                </div>
              ) : (
                <>
                  <span
                    style={{
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '175px',
                    }}
                  >
                    {session.title || 'New Chat'}
                  </span>
                  <button
                    className="delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSession(session._id);
                    }}
                    title="Delete chat"
                    style={{
                      opacity: 0,
                      transition: 'opacity 0.15s ease',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      padding: '2px 4px',
                      borderRadius: '4px',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                  >
                    <Trash2 size={13} />
                  </button>
                </>
              )}
            </div>
          );
        })}

        {sessions.length === 0 && !collapsed && (
          <div style={{ padding: '16px 12px', color: 'var(--text-muted)', fontSize: '12px', textAlign: 'center' }}>
            No past conversations
          </div>
        )}
      </div>

      {/* User Profile Pill at Bottom (Matching Screenshot NV avatar) */}
      <div
        style={{
          padding: '12px',
          borderTop: '1px solid var(--border-subtle)',
          position: 'relative',
        }}
      >
        {/* Profile Popover Menu */}
        {profileMenuOpen && (
          <div
            style={{
              position: 'absolute',
              bottom: '68px',
              left: '12px',
              right: '12px',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '12px',
              boxShadow: 'var(--shadow-pill)',
              padding: '6px',
              zIndex: 100,
              animation: 'fadeIn 0.15s ease-out',
            }}
          >
            <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-subtle)' }}>
              <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>{user?.name}</div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{user?.email}</div>
            </div>

            {isAdmin && (
              <div
                onClick={() => {
                  setProfileMenuOpen(false);
                  onOpenAdmin();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  fontSize: '13px',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <ShieldAlert size={15} color="#60a5fa" />
                <span>Admin Dashboard</span>
              </div>
            )}

            <div
              onClick={() => {
                setProfileMenuOpen(false);
                onLogout();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 12px',
                borderRadius: '6px',
                fontSize: '13px',
                color: '#ef4444',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <LogOut size={15} />
              <span>Log out</span>
            </div>
          </div>
        )}

        {/* Profile Button */}
        <div
          onClick={() => setProfileMenuOpen(!profileMenuOpen)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
            padding: '8px',
            borderRadius: '8px',
            cursor: 'pointer',
            transition: 'background-color 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* NV Initials in purple circle matching screenshot */}
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: isAdmin ? '#8b5cf6' : '#6366f1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '12px',
                letterSpacing: '0.5px',
              }}
            >
              {getInitials(user?.name)}
            </div>

            {!collapsed && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                  {user?.name || 'User'}
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    color: isAdmin ? 'var(--accent-gold)' : 'var(--text-muted)',
                    fontWeight: 500,
                  }}
                >
                  {isAdmin ? 'Admin' : 'Free (User)'}
                </span>
              </div>
            )}
          </div>

          {!collapsed && <MoreHorizontal size={16} color="var(--text-muted)" />}
        </div>
      </div>
    </aside>
  );
}
