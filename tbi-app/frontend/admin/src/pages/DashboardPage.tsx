import React, { useState, useEffect } from 'react';
import type { AdminSummary, HelpRequest } from '../types';
import { adminApi } from '../services/api';

export interface DashboardPageProps {
  isAdminTrustView: boolean;
  onNavigateToRequests: () => void;
  onNavigateToMembers: () => void;
  onNavigateToVerification?: () => void;
  onNavigateToCertificates?: () => void;
  onNavigateToLiveVisits?: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  isAdminTrustView,
  onNavigateToRequests,
  onNavigateToMembers,
  onNavigateToVerification,
  onNavigateToCertificates,
  onNavigateToLiveVisits,
}) => {
  const [summary, setSummary] = useState<AdminSummary>({
    unitId: 'unit-jaipur-1',
    unitName: 'Jaipur Unit',
    pendingApprovals: 12,
    openRequests: 8,
    visitsThisMonth: 64,
    hoursServed: 140,
  });

  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [liveVisitsCount, setLiveVisitsCount] = useState<number>(3);
  const [hoveredDataPoint, setHoveredDataPoint] = useState<{ date: string; count: number; x: number; y: number } | null>(null);

  useEffect(() => {
    adminApi.getSummary(isAdminTrustView).then(setSummary);
    adminApi.getRequests().then(setRequests);
    adminApi.getLiveVisits(isAdminTrustView).then((data) => setLiveVisitsCount(data.visits.length)).catch(() => {});
  }, [isAdminTrustView]);

  // Realistic uneven time series data for 7-day request trend
  const trendData = [
    { date: '22 Oct', count: 14 },
    { date: '23 Oct', count: 19 },
    { date: '24 Oct', count: 16 },
    { date: '25 Oct', count: 28 },
    { date: '26 Oct', count: 23 },
    { date: '27 Oct', count: 32 },
    { date: '28 Oct', count: 27 },
  ];

  const maxCount = 40;
  const chartHeight = 160;
  const chartWidth = 520;
  const xStep = chartWidth / (trendData.length - 1);

  const points = trendData.map((d, i) => {
    const x = i * xStep;
    const y = chartHeight - (d.count / maxCount) * chartHeight;
    return { ...d, x, y };
  });

  const pathD = points.reduce((acc, p, i) => {
    return i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
  }, '');

  const areaD = `${pathD} L ${chartWidth} ${chartHeight} L 0 ${chartHeight} Z`;

  // Visits by Service Breakdown
  const serviceBreakdown = [
    { service: 'Company Visit', count: 41, pct: 45, color: 'var(--chart-primary)' },
    { service: 'Hospital Visit', count: 25, pct: 28, color: 'var(--chart-teal-light)' },
    { service: 'Errands & Groceries', count: 14, pct: 15, color: 'var(--chart-teal-muted)' },
    { service: 'Tech & Phone Help', count: 11, pct: 12, color: 'var(--chart-accent)' },
  ];

  // Needs Attention Items
  const pendingApprovalsList = [
    { name: 'Pooja Sen', role: 'Volunteer', date: '27 Oct', note: 'Awaiting ID proof verification' },
    { name: 'Kavita Rathore', role: 'Senior', date: '28 Oct', note: 'New enrollment in Malviya Nagar' },
    { name: 'Dr. Ramesh Meena', role: 'Volunteer', date: '28 Oct', note: 'Background review in progress' },
  ];

  const unassignedRequests = requests.filter((r) => r.status === 'pending');

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isAdminTrustView
              ? 'TBI National Trust: Operational Overview'
              : 'Jaipur Unit: Live Console'}
          </h1>
          <p className="page-description">
            {isAdminTrustView
              ? 'All 116 local units · Real-time ledger balances and service audits'
              : 'Active volunteer matching, visit tracking, and community time credits'}
          </p>
        </div>
      </div>

      {/* 7 Compact KPI Cards including Verification Queue, SLA & Pending Certificates */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
        <div className="kpi-card">
          <span className="kpi-label">Pending Approvals</span>
          <div className="kpi-number-row">
            <span className="kpi-number">{isAdminTrustView ? '142' : summary.pendingApprovals}</span>
            <span className="kpi-delta positive">↑ +3 today</span>
          </div>
          <span className="kpi-caption">8 volunteers · 4 seniors</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">Open Requests</span>
          <div className="kpi-number-row">
            <span className="kpi-number">{isAdminTrustView ? '86' : summary.openRequests}</span>
            <span className="kpi-delta negative">↓ 4 unassigned</span>
          </div>
          <span className="kpi-caption">Avg response time: 24m</span>
        </div>

        <div
          className="kpi-card"
          onClick={onNavigateToLiveVisits}
          style={{ cursor: onNavigateToLiveVisits ? 'pointer' : undefined, borderLeft: '3px solid #1D7373' }}>
          <span className="kpi-label">Active Live Visits</span>
          <div className="kpi-number-row">
            <span className="kpi-number">{liveVisitsCount}</span>
            <span className="kpi-delta positive" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#1D7373' }} /> Live Map
            </span>
          </div>
          <span className="kpi-caption">Volunteer radar & safety</span>
        </div>

        <div
          className="kpi-card"
          onClick={onNavigateToVerification}
          style={{ cursor: onNavigateToVerification ? 'pointer' : undefined }}>
          <span className="kpi-label">Pending Verifications</span>
          <div className="kpi-number-row">
            <span className="kpi-number">
              {summary.pendingVerifications ?? (isAdminTrustView ? '18' : '2')}
            </span>
            <span className="kpi-delta negative">Queue active</span>
          </div>
          <span className="kpi-caption">Awaiting document check</span>
        </div>

        <div
          className="kpi-card"
          onClick={onNavigateToVerification}
          style={{ cursor: onNavigateToVerification ? 'pointer' : undefined }}>
          <span className="kpi-label">Average Wait</span>
          <div className="kpi-number-row">
            <span className="kpi-number">
              {summary.avgWaitDisplay || (isAdminTrustView ? '38 hrs' : '32 hrs')}
            </span>
            <span className="kpi-delta positive">SLA &lt; 48h</span>
          </div>
          <span className="kpi-caption">Identity verification queue</span>
        </div>

        <div
          className="kpi-card"
          onClick={onNavigateToCertificates}
          style={{ cursor: onNavigateToCertificates ? 'pointer' : undefined }}>
          <span className="kpi-label">Pending Certificates</span>
          <div className="kpi-number-row">
            <span className="kpi-number">
              {summary.pendingCertificates ?? (isAdminTrustView ? '3' : '1')}
            </span>
            <span className="kpi-delta warning">Review req.</span>
          </div>
          <span className="kpi-caption">Service claim approval</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">Visits This Month</span>
          <div className="kpi-number-row">
            <span className="kpi-number">{isAdminTrustView ? '4,030' : summary.visitsThisMonth}</span>
            <span className="kpi-delta positive">↑ +14.2% vs Sep</span>
          </div>
          <span className="kpi-caption">99.2% satisfaction rating</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">Hours Served</span>
          <div className="kpi-number-row">
            <span className="kpi-number">{isAdminTrustView ? '8,420' : summary.hoursServed}</span>
            <span className="kpi-delta positive">↑ +18.5% vs Sep</span>
          </div>
          <span className="kpi-caption">Time credits transacted</span>
        </div>
      </div>

      {/* Two-Column Grid: Trend Chart & Service Breakdown */}
      <div className="dashboard-grid-split">
        {/* Real SVG Line Chart with Axes & Palette */}
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Requests Volume Over Time</h2>
              <span className="panel-meta">Daily request requests submitted across unit</span>
            </div>
            <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--color-primary)' }}>
              7-Day Trend
            </span>
          </div>

          <div style={{ position: 'relative', marginTop: '12px' }}>
            <svg
              viewBox={`-40 -10 ${chartWidth + 60} ${chartHeight + 35}`}
              style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
              {/* Y-Axis Gridlines & Ticks */}
              {[0, 10, 20, 30, 40].map((val) => {
                const y = chartHeight - (val / maxCount) * chartHeight;
                return (
                  <g key={val}>
                    <line
                      x1="0"
                      y1={y}
                      x2={chartWidth}
                      y2={y}
                      stroke="var(--color-border-subtle)"
                      strokeWidth="1"
                      strokeDasharray={val === 0 ? 'none' : '3 3'}
                    />
                    <text
                      x="-10"
                      y={y + 4}
                      fontSize="10"
                      fill="var(--color-text-muted)"
                      textAnchor="end"
                      fontFamily="var(--font-sans)">
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Shaded Area */}
              <path d={areaD} fill="rgba(13, 92, 58, 0.08)" />

              {/* Main Line */}
              <path d={pathD} fill="none" stroke="var(--color-primary)" strokeWidth="2.5" />

              {/* X-Axis Ticks & Data Points */}
              {points.map((p, idx) => (
                <g key={idx}>
                  <line
                    x1={p.x}
                    y1={chartHeight}
                    x2={p.x}
                    y2={chartHeight + 4}
                    stroke="var(--color-border)"
                    strokeWidth="1"
                  />
                  <text
                    x={p.x}
                    y={chartHeight + 18}
                    fontSize="10"
                    fill="var(--color-text-muted)"
                    textAnchor="middle"
                    fontFamily="var(--font-sans)">
                    {p.date}
                  </text>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="4"
                    fill="var(--color-surface)"
                    stroke="var(--color-primary)"
                    strokeWidth="2"
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() => setHoveredDataPoint(p)}
                    onMouseLeave={() => setHoveredDataPoint(null)}
                  />
                </g>
              ))}
            </svg>

            {/* Hover Tooltip */}
            {hoveredDataPoint && (
              <div
                style={{
                  position: 'absolute',
                  left: `${(hoveredDataPoint.x / chartWidth) * 80 + 5}%`,
                  top: '10px',
                  backgroundColor: 'var(--color-text-primary)',
                  color: 'white',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  pointerEvents: 'none',
                  whiteSpace: 'nowrap',
                }}>
                <strong>{hoveredDataPoint.date}:</strong> {hoveredDataPoint.count} requests
              </div>
            )}
          </div>
        </div>

        {/* Visits by Service Breakdown */}
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Visits by Service</h2>
              <span className="panel-meta">Share of completed care visits</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '12px' }}>
            {serviceBreakdown.map((item) => (
              <div key={item.service}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                  <span style={{ fontWeight: '600', color: 'var(--color-text-primary)' }}>{item.service}</span>
                  <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--color-text-muted)' }}>
                    <strong>{item.count}</strong> ({item.pct}%)
                  </span>
                </div>
                <div
                  style={{
                    width: '100%',
                    height: '6px',
                    backgroundColor: 'var(--color-border-subtle)',
                    borderRadius: '3px',
                    overflow: 'hidden',
                  }}>
                  <div
                    style={{
                      width: `${item.pct}%`,
                      height: '100%',
                      backgroundColor: 'var(--color-primary)',
                      borderRadius: '3px',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Needs Attention Panel (Approvals & Unassigned Requests) */}
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Needs Attention</h2>
            <span className="panel-meta">Pending verifications and unassigned community requests</span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          {/* Pending Approvals Section */}
          <div>
            <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--color-text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Pending Member Approvals ({pendingApprovalsList.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {pendingApprovalsList.map((item, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-background)',
                  }}>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '13px' }}>{item.name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                      {item.role} • {item.note}
                    </div>
                  </div>
                  <button
                    className="btn-secondary btn-sm"
                    onClick={onNavigateToMembers}
                    style={{ fontSize: '11px' }}>
                    Review →
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Unassigned Requests Section */}
          <div>
            <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--color-text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Unassigned Help Requests ({unassignedRequests.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {unassignedRequests.map((req) => (
                <div
                  key={req.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-background)',
                  }}>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '13px' }}>{req.seniorName}</div>
                    <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                      {req.service} • {req.location} • {req.date}
                    </div>
                  </div>
                  <button
                    className="btn-primary btn-sm"
                    onClick={onNavigateToRequests}
                    style={{ fontSize: '11px' }}>
                    Assign
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
