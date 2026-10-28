import { useState, useEffect } from 'react';
import { Sidebar, type AdminTab } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardPage } from './pages/DashboardPage';
import { MembersPage } from './pages/MembersPage';
import { RequestsPage } from './pages/RequestsPage';
import { VisitsPage } from './pages/VisitsPage';
import { ReportsPage } from './pages/ReportsPage';
import { DonationsPage } from './pages/DonationsPage';

export default function App() {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [isAdminTrustView, setIsAdminTrustView] = useState(false);
  const [isBackendLive, setIsBackendLive] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshCounter, setRefreshCounter] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSystemModal, setShowSystemModal] = useState(false);

  useEffect(() => {
    fetch('http://localhost:4000/health')
      .then((res) => res.json())
      .then((data) => {
        if (data.status === 'ok') setIsBackendLive(true);
      })
      .catch(() => setIsBackendLive(false));
  }, []);

  const handleGlobalRefresh = () => {
    setIsRefreshing(true);
    setRefreshCounter((prev) => prev + 1);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  const getPageTitle = (tab: AdminTab): string => {
    switch (tab) {
      case 'members':
        return 'Members & Approvals';
      case 'requests':
        return 'Help Requests';
      case 'visits':
        return 'Visit Logs';
      case 'reports':
        return 'Audit & Reports';
      case 'donations':
        return 'Donations & 80G Receipts';
      case 'dashboard':
      default:
        return 'Operations Dashboard';
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'members':
        return (
          <MembersPage
            key={refreshCounter}
            searchQuery={searchQuery}
            isAdminTrustView={isAdminTrustView}
          />
        );
      case 'requests':
        return (
          <RequestsPage
            key={refreshCounter}
            searchQuery={searchQuery}
          />
        );
      case 'visits':
        return (
          <VisitsPage
            key={refreshCounter}
            searchQuery={searchQuery}
          />
        );
      case 'reports':
        return (
          <ReportsPage
            key={refreshCounter}
            searchQuery={searchQuery}
          />
        );
      case 'donations':
        return (
          <DonationsPage
            key={refreshCounter}
            searchQuery={searchQuery}
          />
        );
      case 'dashboard':
      default:
        return (
          <DashboardPage
            key={refreshCounter}
            isAdminTrustView={isAdminTrustView}
            onNavigateToRequests={() => setActiveTab('requests')}
            onNavigateToMembers={() => setActiveTab('members')}
          />
        );
    }
  };

  return (
    <div className="admin-layout">
      <Sidebar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setSearchQuery('');
        }}
        isAdminTrustView={isAdminTrustView}
        onToggleTrustView={() => setIsAdminTrustView((prev) => !prev)}
      />

      <div className="main-wrapper">
        <TopBar
          pageTitle={getPageTitle(activeTab)}
          unitName={isAdminTrustView ? 'National Trust' : 'Jaipur Unit'}
          onRefresh={handleGlobalRefresh}
          isRefreshing={isRefreshing}
          onOpenSystemInfo={() => setShowSystemModal(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <main className="page-container">
          {renderContent()}
        </main>
      </div>

      {/* Settings / System Info Modal: Shows Data Source as plain line without port number */}
      {showSystemModal && (
        <div className="modal-overlay" onClick={() => setShowSystemModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '15px', fontWeight: '700' }}>Settings & System Information</h3>
              <button
                className="drawer-close-btn"
                onClick={() => setShowSystemModal(false)}
                aria-label="Close modal">
                ✕
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span className="receipt-item-label">System Data Source</span>
                {/* Clean plain line with NO port number per strict WP3 requirement */}
                <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--color-text-primary)' }}>
                  Data source: {isBackendLive ? 'Backend API (Connected)' : 'Local Mock Data Store (Demo Mode)'}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span className="receipt-item-label">Active Administrative Scope</span>
                <div style={{ fontSize: '13px', fontWeight: '600' }}>
                  {isAdminTrustView ? 'National Trust Admin (All Units)' : 'Jaipur Operations Unit (Unit ID: unit-jaipur-1)'}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span className="receipt-item-label">DPDP Act 2023 Compliance Status</span>
                <div style={{ fontSize: '13px', color: 'var(--color-success)', fontWeight: '600' }}>
                  ✓ In-memory synthetic data only · No PII, OTP or coordinates stored
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span className="receipt-item-label">Environment</span>
                <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                  Time Bank of India Prototype v0.9.4
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setShowSystemModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
