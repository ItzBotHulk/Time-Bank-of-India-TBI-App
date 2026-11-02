import React from 'react';
import tbiLogo from '../assets/tbi_trust_logo.png';
import type { AdminTab } from '../types';

export { type AdminTab };

export interface SidebarProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  isAdminTrustView: boolean;
  onToggleTrustView: () => void;
  pendingVerificationCount?: number;
  pendingCertificatesCount?: number;
  liveVisitsCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  isAdminTrustView,
  onToggleTrustView,
  pendingVerificationCount = 0,
  pendingCertificatesCount = 0,
  liveVisitsCount = 0,
}) => {
  const operationsNav: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="9" />
          <rect x="14" y="3" width="7" height="5" />
          <rect x="14" y="12" width="7" height="9" />
          <rect x="3" y="16" width="7" height="5" />
        </svg>
      ),
    },
    {
      id: 'live-visits',
      label: 'Live visits',
      badge: liveVisitsCount,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <polygon points="12 8 8 12 12 16 16 12 12 8" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      ),
    },
    {
      id: 'certificates',
      label: 'Certificates',
      badge: pendingCertificatesCount,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="6" />
          <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
        </svg>
      ),
    },
    {
      id: 'members',
      label: 'Members & Approvals',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
    },
    {
      id: 'verification',
      label: 'Verification',
      badge: pendingVerificationCount,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      ),
    },
    {
      id: 'requests',
      label: 'Help Requests',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
          <path d="M9 12h6" />
          <path d="M9 16h6" />
        </svg>
      ),
    },
    {
      id: 'visits',
      label: 'Visit Logs',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
          <path d="m9 16 2 2 4-4" />
        </svg>
      ),
    },
  ];

  const financialNav: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    {
      id: 'donations',
      label: 'Donations & 80G',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </svg>
      ),
    },
    {
      id: 'reports',
      label: 'Audit & Reports',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <polyline points="10 9 9 9 8 9" />
        </svg>
      ),
    },
    {
      id: 'impact',
      label: 'Impact Report',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 20v-6M6 20V10M18 20V4" />
        </svg>
      ),
    },
  ];

  return (
    <aside className="sidebar">
      {/* Brand & Unit Scope */}
      <div className="sidebar-header">
        <img
          src={tbiLogo}
          alt="Time Bank of India Trust (REGD)"
          className="sidebar-logo"
        />
        <div className="sidebar-title-group">
          <h2 className="sidebar-brand-name">Time Bank of India</h2>
          <p className="sidebar-brand-unit">
            {isAdminTrustView ? 'National Trust Admin' : 'Jaipur Unit'}
          </p>
        </div>
      </div>

      {/* Grouped Nav */}
      <div className="sidebar-nav-container">
        <div className="sidebar-nav-group-title">Operations</div>
        <ul className="sidebar-nav">
          {operationsNav.map((tab) => (
            <li key={tab.id}>
              <button
                className={`nav-item ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => onTabChange(tab.id)}
                title={tab.label}>
                <span className="nav-icon">{tab.icon}</span>
                <span style={{ flex: 1, textAlign: 'left' }}>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span
                    className="nav-badge"
                    style={{
                      background: '#DC2626',
                      color: '#FFFFFF',
                      fontSize: '11px',
                      fontWeight: 700,
                      lineHeight: '1',
                      padding: '2px 7px',
                      borderRadius: '10px',
                    }}>
                    {tab.badge}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>

        <div className="sidebar-nav-group-title" style={{ marginTop: '16px' }}>Governance & Audit</div>
        <ul className="sidebar-nav">
          {financialNav.map((tab) => (
            <li key={tab.id}>
              <button
                className={`nav-item ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => onTabChange(tab.id)}
                title={tab.label}>
                <span className="nav-icon">{tab.icon}</span>
                <span style={{ flex: 1, textAlign: 'left' }}>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span
                    className="nav-badge"
                    style={{
                      background: '#DC2626',
                      color: '#FFFFFF',
                      fontSize: '11px',
                      fontWeight: 700,
                      lineHeight: '1',
                      padding: '2px 7px',
                      borderRadius: '10px',
                    }}>
                    {tab.badge}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Unit Switch Control at Bottom - Arrow removed per strict specification */}
      <div className="sidebar-footer">
        <button className="view-toggle-btn" onClick={onToggleTrustView}>
          {isAdminTrustView ? 'Switch to Jaipur Unit' : 'Switch to Trust Admin (All Units)'}
        </button>
      </div>
    </aside>
  );
};
