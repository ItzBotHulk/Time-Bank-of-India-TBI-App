import { useState, useEffect } from 'react';
import { Sidebar, type AdminTab } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardPage } from './pages/DashboardPage';
import { MembersPage } from './pages/MembersPage';
import { VerificationPage } from './pages/VerificationPage';
import { RequestsPage } from './pages/RequestsPage';
import { VisitsPage } from './pages/VisitsPage';
import { ReportsPage } from './pages/ReportsPage';
import { DonationsPage } from './pages/DonationsPage';
import { ImpactPage } from './pages/ImpactPage';
import { CertificatesPage } from './pages/CertificatesPage';
import { LiveVisitsPage } from './pages/LiveVisitsPage';
import { adminApi } from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState<AdminTab>(() => {
    const tabParam = new URLSearchParams(window.location.search).get('tab');
    if (tabParam === 'impact' || tabParam === 'members' || tabParam === 'verification' ||
        tabParam === 'requests' || tabParam === 'visits' || tabParam === 'reports' ||
        tabParam === 'donations' || tabParam === 'certificates' || tabParam === 'live-visits') {
      return tabParam as AdminTab;
    }
    return 'dashboard';
  });
  const [isAdminTrustView, setIsAdminTrustView] = useState(false);
  const [isBackendLive, setIsBackendLive] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshCounter, setRefreshCounter] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSystemModal, setShowSystemModal] = useState(false);
  const [pendingVerifCount, setPendingVerifCount] = useState(0);
  const [pendingCertCount, setPendingCertCount] = useState(0);
  const [liveVisitsCount, setLiveVisitsCount] = useState(0);

  useEffect(() => {
    fetch('http://localhost:4000/health')
      .then((res) => res.json())
      .then((data) => {
        if (data.status === 'ok') setIsBackendLive(true);
      })
      .catch(() => setIsBackendLive(false));
  }, []);

  useEffect(() => {
    adminApi.getVerificationQueue(isAdminTrustView)
      .then((queue) => {
        const pending = queue.filter(
          (item) => item.status === 'in_review' || item.status === 'needs_resubmission'
        ).length;
        setPendingVerifCount(pending);
      })
      .catch(() => setPendingVerifCount(0));

    adminApi.getCertificates({ status: 'requested' }, isAdminTrustView)
      .then((items) => {
        setPendingCertCount(items.length);
      })
      .catch(() => setPendingCertCount(0));

    adminApi.getLiveVisits(isAdminTrustView)
      .then((data) => {
        setLiveVisitsCount(data.visits.length);
      })
      .catch(() => setLiveVisitsCount(0));
  }, [isAdminTrustView, refreshCounter]);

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
      case 'verification':
        return 'Identity Verification';
      case 'requests':
        return 'Help Requests';
      case 'visits':
        return 'Visit Logs';
      case 'reports':
        return 'Audit & Reports';
      case 'impact':
        return 'Community Impact Report';
      case 'certificates':
        return 'Certificates of Service';
      case 'live-visits':
        return 'Live Visits & Volunteer Safety';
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
      case 'verification':
        return (
          <VerificationPage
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
      case 'impact':
        return (
          <ImpactPage
            key={refreshCounter}
            isAdminTrustView={isAdminTrustView}
          />
        );
      case 'certificates':
        return (
          <CertificatesPage
            key={refreshCounter}
            searchQuery={searchQuery}
            isAdminTrustView={isAdminTrustView}
          />
        );
      case 'live-visits':
        return (
          <LiveVisitsPage
            key={refreshCounter}
            isAdminTrustView={isAdminTrustView}
            onNavigateToVisits={() => setActiveTab('visits')}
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
            onNavigateToVerification={() => setActiveTab('verification')}
            onNavigateToCertificates={() => setActiveTab('certificates')}
            onNavigateToLiveVisits={() => setActiveTab('live-visits')}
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
          const url = new URL(window.location.href);
          url.searchParams.set('tab', tab);
          window.history.replaceState({}, '', url.toString());
        }}
        isAdminTrustView={isAdminTrustView}
        onToggleTrustView={() => setIsAdminTrustView((prev) => !prev)}
        pendingVerificationCount={pendingVerifCount}
        pendingCertificatesCount={pendingCertCount}
        liveVisitsCount={liveVisitsCount}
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
                <div style={{ fontSize: '13px', color: 'var(--color-success)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  <span>In-memory synthetic data only · No PII, OTP or coordinates stored</span>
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
