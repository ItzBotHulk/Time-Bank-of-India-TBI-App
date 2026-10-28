import React, { useState } from 'react';

export interface TopBarProps {
  pageTitle: string;
  unitName: string;
  onRefresh: () => void;
  isRefreshing?: boolean;
  onOpenSystemInfo: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  pageTitle,
  unitName,
  onRefresh,
  isRefreshing = false,
  onOpenSystemInfo,
  searchQuery,
  onSearchChange,
}) => {
  const [showAvatarMenu, setShowAvatarMenu] = useState(false);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="breadcrumb">
          <span>Time Bank of India</span>
          <span className="breadcrumb-separator">/</span>
          <span>{unitName}</span>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">{pageTitle}</span>
        </div>
      </div>

      <div className="topbar-right">
        {/* Real-time search */}
        <div className="search-input-wrap">
          <svg
            className="search-icon"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            className="search-input"
            placeholder="Search records..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search records"
          />
        </div>

        {/* Date range indicator */}
        <div className="date-range-badge" title="Active reporting window">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <span>28 Sep – 28 Oct 2026</span>
        </div>

        {/* The Single Consolidated Refresh Button on Page */}
        <button
          className="refresh-btn"
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-label="Refresh data">
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ animation: isRefreshing ? 'spin 1s linear infinite' : 'none' }}>
            <polyline points="23 4 23 10 17 10" />
            <polyline points="1 20 1 14 7 14" />
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
          </svg>
          <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>

        {/* Admin Avatar Pill with System Info Dropdown */}
        <div style={{ position: 'relative' }}>
          <button
            className="avatar-btn"
            onClick={() => setShowAvatarMenu((prev) => !prev)}
            aria-label="Admin user menu">
            <div className="avatar-circle">SV</div>
            <span className="avatar-name">Sunil Verma</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {showAvatarMenu && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: '8px',
                width: '210px',
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                zIndex: 30,
                padding: '4px',
              }}>
              <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--color-border-subtle)' }}>
                <div style={{ fontWeight: '700', fontSize: '13px' }}>Sunil Verma</div>
                <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Jaipur Unit Coordinator</div>
              </div>
              <button
                onClick={() => {
                  setShowAvatarMenu(false);
                  onOpenSystemInfo();
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '8px 10px',
                  background: 'none',
                  border: 'none',
                  fontSize: '12px',
                  color: 'var(--color-text-primary)',
                  cursor: 'pointer',
                  borderRadius: 'var(--radius-sm)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--color-surface-hover)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
                <span>Settings & System Info</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
