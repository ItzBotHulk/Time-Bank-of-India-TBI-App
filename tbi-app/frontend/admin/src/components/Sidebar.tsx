import React from 'react';
import tbiLogo from '../assets/tbi_trust_logo.png';

export type AdminTab = 'dashboard' | 'members' | 'requests' | 'visits' | 'reports' | 'donations';

export interface SidebarProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  isAdminTrustView: boolean;
  onToggleTrustView: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  isAdminTrustView,
  onToggleTrustView,
}) => {
  const operationsNav: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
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

  const financialNav: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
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
            {isAdminTrustView ? 'National Trust Admin' : 'Jaipur Operations Unit'}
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
                <span>{tab.label}</span>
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
                <span>{tab.label}</span>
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
