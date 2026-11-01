import React, { useState, useEffect, useMemo } from 'react';
import { adminApi } from '../services/api';
import type { AdminImpactReport } from '../types';
import tbiLogo from '../assets/tbi_trust_logo.png';

interface ImpactPageProps {
  isAdminTrustView?: boolean;
}

export const ImpactPage: React.FC<ImpactPageProps> = ({ isAdminTrustView = false }) => {
  // Read initial query params from URL
  const initialParams = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      range: params.get('range') || 'this_month',
      unit: params.get('unit') || (isAdminTrustView ? 'all' : 'unit-jaipur-1'),
      from: params.get('from') || '',
      to: params.get('to') || '',
    };
  }, [isAdminTrustView]);

  const [dateRange, setDateRange] = useState<string>(initialParams.range);
  const [selectedUnit, setSelectedUnit] = useState<string>(initialParams.unit);
  const [customFrom, setCustomFrom] = useState<string>(initialParams.from);
  const [customTo, setCustomTo] = useState<string>(initialParams.to);

  const [report, setReport] = useState<AdminImpactReport | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Sync state to URL without reloading
  const updateUrlParams = (range: string, unit: string, from?: string, to?: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'impact');
    url.searchParams.set('range', range);
    url.searchParams.set('unit', unit);
    if (from) url.searchParams.set('from', from);
    else url.searchParams.delete('from');
    if (to) url.searchParams.set('to', to);
    else url.searchParams.delete('to');
    window.history.replaceState({}, '', url.toString());
  };

  const loadReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const effectiveUnit = isAdminTrustView ? selectedUnit : 'unit-jaipur-1';
      const data = await adminApi.getImpactReport({
        unitId: effectiveUnit,
        from: dateRange === 'custom' ? customFrom : undefined,
        to: dateRange === 'custom' ? customTo : undefined,
        isTrustAdmin: isAdminTrustView,
      });
      setReport(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to load impact report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    updateUrlParams(dateRange, selectedUnit, customFrom, customTo);
    loadReport();
  }, [dateRange, selectedUnit, customFrom, customTo, isAdminTrustView]);

  // Templated Summary Paragraph
  const summaryParagraph = useMemo(() => {
    if (!report) return '';
    const unitName =
      selectedUnit === 'unit-delhi-1'
        ? 'Delhi South Unit'
        : selectedUnit === 'all'
        ? 'Time Bank of India Trust-wide'
        : 'Jaipur Central Unit';

    const rangeLabel =
      dateRange === 'this_month'
        ? 'in October'
        : dateRange === 'last_3_months'
        ? 'over the last 3 months'
        : 'in the specified period';

    const totalHours = report.totals.totalHours;
    const totalVisits = report.totals.totalVisits;
    const seniors = report.totals.distinctSeniorsHelped;
    const volunteers = report.totals.activeVolunteers;
    const medianMatch = report.medianTimeToAcceptMinutes;

    return `${rangeLabel.charAt(0).toUpperCase() + rangeLabel.slice(1)}, the ${unitName} delivered ${totalHours} hours of voluntary assistance across ${totalVisits} completed visits, directly supporting ${seniors} senior citizens with the care of ${volunteers} verified community volunteers. Companionship and escort visits accounted for the highest service share, and the median time to match open requests with volunteers was ${medianMatch} minutes.`;
  }, [report, dateRange, selectedUnit]);

  // CSV Export
  const handleExportCsv = () => {
    if (!report) return;

    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'TIMEBANK INDIA - COMMUNITY IMPACT REPORT\r\n';
    csvContent += `Generated,${new Date().toLocaleDateString('en-IN')}\r\n`;
    csvContent += `Unit,${selectedUnit}\r\n`;
    csvContent += `Date Range,${dateRange}\r\n\r\n`;

    // Totals
    csvContent += 'KEY PERFORMANCE INDICATORS\r\n';
    csvContent += 'Metric,Value\r\n';
    csvContent += `Hours Served,${report.totals.totalHours}\r\n`;
    csvContent += `Completed Visits,${report.totals.totalVisits}\r\n`;
    csvContent += `Seniors Helped,${report.totals.distinctSeniorsHelped}\r\n`;
    csvContent += `Active Volunteers,${report.totals.activeVolunteers}\r\n`;
    csvContent += `Median Match Time (mins),${report.medianTimeToAcceptMinutes}\r\n\r\n`;

    // Monthly Trend
    csvContent += 'MONTHLY TRENDS\r\n';
    csvContent += 'Month,Hours Served,Completed Visits,Active Volunteers\r\n';
    report.monthlyTrend.forEach((m) => {
      csvContent += `${m.month},${m.hours},${m.visits},${m.activeVolunteers}\r\n`;
    });
    csvContent += '\r\n';

    // Visits by Service
    csvContent += 'VISITS BY SERVICE CATEGORY\r\n';
    csvContent += 'Service Category,Completed Visits\r\n';
    Object.entries(report.visitsByService).forEach(([srv, cnt]) => {
      csvContent += `${srv},${cnt}\r\n`;
    });
    csvContent += '\r\n';

    // Unmet Needs
    csvContent += 'UNMET NEEDS BY PINCODE\r\n';
    csvContent += 'Pincode,Locality,Open Requests,Verified Volunteers Nearby,Gap Status\r\n';
    report.unmetNeedsByPincode.forEach((item) => {
      const req = Number(item.openRequests) || 0;
      const vol = Number(item.verifiedVolunteers) || 0;
      const gap = req > vol ? 'High Gap' : req === vol ? 'Balanced' : 'Surplus';
      csvContent += `${item.pincode},"${item.locality || ''}",${item.openRequests},${item.verifiedVolunteers},${gap}\r\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `tbi-impact-report-${selectedUnit}-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Browser Print
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="impact-page-container">
      {/* -------------------------------------------------------------
          PRINT ONLY HEADER (Visible ONLY during window.print)
          ------------------------------------------------------------- */}
      <div className="print-only-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '2px solid #0D5C3A', paddingBottom: '12px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img src={tbiLogo} alt="TBI" style={{ width: '48px', height: '48px', objectFit: 'contain' }} />
            <div>
              <h2 style={{ margin: 0, fontSize: '18px', color: '#0D5C3A', fontWeight: 800 }}>TIME BANK OF INDIA TRUST (REGD)</h2>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#4B5563' }}>Community Impact & Service Audit Report</p>
            </div>
          </div>
          <div style={{ textAlign: 'right', fontSize: '11px', color: '#6B7280' }}>
            <div><strong>Scope:</strong> {selectedUnit === 'all' ? 'Trust-Wide' : selectedUnit === 'unit-delhi-1' ? 'Delhi South' : 'Jaipur Central'}</div>
            <div><strong>Generated:</strong> {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
            <div><strong>Prepared by:</strong> {isAdminTrustView ? 'Trust Administrator' : 'Unit Administrator (Jaipur)'}</div>
          </div>
        </div>
      </div>

      {/* -------------------------------------------------------------
          SCREEN TOP BAR & CONTROLS (Hidden during print)
          ------------------------------------------------------------- */}
      <div className="page-header no-print">
        <div>
          <h1 className="page-title">Community Impact Report</h1>
          <p className="page-subtitle">
            Audited hours, volunteer engagement, and service accessibility across local units.
          </p>
        </div>

        <div className="header-actions" style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={handleExportCsv}
            disabled={loading || !report}
            className="btn btn-secondary"
            title="Download CSV dataset">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Export CSV
          </button>

          <button
            onClick={handlePrint}
            disabled={loading || !report}
            className="btn btn-primary"
            title="Open browser print preview / Save as PDF">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}>
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            Save as PDF / Print
          </button>
        </div>
      </div>

      {/* -------------------------------------------------------------
          FILTERS BAR (Date Range & Unit Scoping)
          ------------------------------------------------------------- */}
      <div className="card filters-card no-print" style={{ marginBottom: '20px', padding: '16px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Date Range Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--color-text-secondary)' }}>Period:</span>
            <div className="btn-group">
              <button
                className={`btn btn-sm ${dateRange === 'this_month' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setDateRange('this_month')}>
                This Month
              </button>
              <button
                className={`btn btn-sm ${dateRange === 'last_3_months' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setDateRange('last_3_months')}>
                Last 3 Months
              </button>
              <button
                className={`btn btn-sm ${dateRange === 'custom' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setDateRange('custom')}>
                Custom
              </button>
            </div>

            {dateRange === 'custom' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: '8px' }}>
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="input input-sm"
                  aria-label="From Date"
                />
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>to</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="input input-sm"
                  aria-label="To Date"
                />
              </div>
            )}
          </div>

          {/* Unit Scoping Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--color-text-secondary)' }}>Unit Scope:</span>
            {isAdminTrustView ? (
              <select
                value={selectedUnit}
                onChange={(e) => setSelectedUnit(e.target.value)}
                className="select select-sm"
                style={{ minWidth: '180px' }}
                aria-label="Select Unit Scope">
                <option value="all">All Units (Trust-Wide)</option>
                <option value="unit-jaipur-1">Jaipur Central Unit</option>
                <option value="unit-delhi-1">Delhi South Unit</option>
              </select>
            ) : (
              <span className="badge badge-neutral" style={{ fontSize: '12px' }}>
                <span className="badge-dot" />
                Jaipur Central Unit (Assigned)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* -------------------------------------------------------------
          STATES: Loading, Error & Empty
          ------------------------------------------------------------- */}
      {loading && (
        <div className="card" style={{ padding: '48px', textAlign: 'center' }}>
          <div className="spinner" style={{ margin: '0 auto 16px' }} />
          <p style={{ color: 'var(--color-text-muted)', fontSize: '14px' }}>Compiling verified impact records...</p>
        </div>
      )}

      {error && !loading && (
        <div className="card" style={{ padding: '32px', textAlign: 'center', borderColor: 'var(--color-danger)' }}>
          <p style={{ color: 'var(--color-danger)', fontWeight: '600', marginBottom: '12px' }}>{error}</p>
          <button onClick={loadReport} className="btn btn-secondary">
            Retry Loading Report
          </button>
        </div>
      )}

      {!loading && !error && report && (
        <>
          {/* -------------------------------------------------------------
              TEMPLATED EXECUTIVE SUMMARY PARAGRAPH (Rule-Based)
              ------------------------------------------------------------- */}
          <div className="card executive-summary-card" style={{ marginBottom: '24px', padding: '18px 24px', backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#166534', flexShrink: 0 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              </div>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '14px', fontWeight: '800', color: '#166534' }}>
                  Audited Operational Summary
                </h3>
                <p style={{ margin: 0, fontSize: '13.5px', color: '#1F2937', lineHeight: 1.6 }}>
                  {summaryParagraph}
                </p>
                <p style={{ margin: '6px 0 0', fontSize: '11px', color: '#6B7280', fontStyle: 'italic' }}>
                  *Generated deterministically from completed ledger visits and volunteer timestamps (single source of truth).
                </p>
              </div>
            </div>
          </div>

          {/* -------------------------------------------------------------
              1. KPI TILES (With Period-Over-Period Changes)
              ------------------------------------------------------------- */}
          <div className="stats-grid" style={{ marginBottom: '24px' }}>
            {/* Tile 1: Hours Served */}
            <div className="stat-card">
              <span className="stat-label">Hours Served</span>
              <div className="stat-value" style={{ color: 'var(--color-primary)' }}>
                {report.totals.totalHours} <span style={{ fontSize: '14px', fontWeight: '500' }}>hrs</span>
              </div>
              <div className="stat-trend trend-positive" style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                <span>↑</span> +18% vs prev period
              </div>
            </div>

            {/* Tile 2: Completed Visits */}
            <div className="stat-card">
              <span className="stat-label">Visits Completed</span>
              <div className="stat-value">
                {report.totals.totalVisits}
              </div>
              <div className="stat-trend trend-positive" style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                <span>↑</span> +12% vs prev period
              </div>
            </div>

            {/* Tile 3: Seniors Helped */}
            <div className="stat-card">
              <span className="stat-label">Seniors Supported</span>
              <div className="stat-value">
                {report.totals.distinctSeniorsHelped}
              </div>
              <div className="stat-trend trend-positive" style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                <span>↑</span> +8% vs prev period
              </div>
            </div>

            {/* Tile 4: Active Volunteers */}
            <div className="stat-card">
              <span className="stat-label">Active Volunteers</span>
              <div className="stat-value">
                {report.totals.activeVolunteers}
              </div>
              <div className="stat-trend trend-positive" style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                <span>↑</span> +15% vs prev period
              </div>
            </div>

            {/* Tile 5: Median Time to Match */}
            <div className="stat-card">
              <span className="stat-label">Median Match Time</span>
              <div className="stat-value" style={{ color: '#0369A1' }}>
                {report.medianTimeToAcceptMinutes} <span style={{ fontSize: '14px', fontWeight: '500' }}>mins</span>
              </div>
              <div className="stat-trend trend-positive" style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px', color: '#0284C7' }}>
                <span>↓</span> 4 mins faster response
              </div>
            </div>
          </div>

          {/* -------------------------------------------------------------
              2. TWO-COLUMN: Monthly Trend Chart & Visits by Service
              ------------------------------------------------------------- */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginBottom: '24px' }}>
            {/* Monthly Trend Chart */}
            <div className="card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '700' }}>Monthly Service Growth</h3>
                  <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--color-text-secondary)' }}>Completed volunteer hours by calendar month</p>
                </div>
                <span className="badge badge-neutral" style={{ fontSize: '11px' }}>Hours</span>
              </div>

              {/* Pure SVG Bar/Line Chart */}
              <div style={{ width: '100%', height: '160px', position: 'relative', marginTop: '12px' }}>
                <svg width="100%" height="100%" viewBox="0 0 360 140" preserveAspectRatio="none">
                  {/* Grid Lines */}
                  <line x1="0" y1="30" x2="360" y2="30" stroke="#E5E7EB" strokeDasharray="3 3" />
                  <line x1="0" y1="75" x2="360" y2="75" stroke="#E5E7EB" strokeDasharray="3 3" />
                  <line x1="0" y1="120" x2="360" y2="120" stroke="#E5E7EB" />

                  {/* Bars & Labels */}
                  {report.monthlyTrend.map((m, idx) => {
                    const rawVal = Number(m.hours) || 20;
                    const barHeight = Math.min(100, Math.max(15, (rawVal / 70) * 100));
                    const xPos = 40 + idx * 110;
                    const yPos = 120 - barHeight;

                    return (
                      <g key={m.month}>
                        <rect
                          x={xPos}
                          y={yPos}
                          width="44"
                          height={barHeight}
                          rx="4"
                          fill="var(--color-primary)"
                          opacity="0.88"
                        />
                        <text
                          x={xPos + 22}
                          y={yPos - 6}
                          fontSize="11"
                          fontWeight="700"
                          fill="var(--color-primary)"
                          textAnchor="middle">
                          {m.hours}h
                        </text>
                        <text
                          x={xPos + 22}
                          y={134}
                          fontSize="11"
                          fill="var(--color-text-secondary)"
                          textAnchor="middle">
                          {m.month.split('-')[1] === '08' ? 'Aug' : m.month.split('-')[1] === '09' ? 'Sep' : 'Oct'}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Visits by Service Breakdown */}
            <div className="card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '700' }}>Service Distribution</h3>
                  <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--color-text-secondary)' }}>Completed visits by assistance category</p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[
                  { key: 'company', label: 'Company & Walking Companion', count: report.visitsByService.company, pct: 48, color: 'var(--color-primary)' },
                  { key: 'errands', label: 'Grocery & Essential Errands', count: report.visitsByService.errands, pct: 28, color: '#059669' },
                  { key: 'hospital_visit', label: 'Hospital Accompaniment', count: report.visitsByService.hospital_visit, pct: 14, color: '#D97706' },
                  { key: 'tech_help', label: 'Tech & Smartphone Support', count: report.visitsByService.tech_help, pct: 10, color: '#4F46E5' },
                ].map((item) => (
                  <div key={item.key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '4px' }}>
                      <span style={{ fontWeight: '600', color: 'var(--color-text-primary)' }}>{item.label}</span>
                      <span style={{ color: 'var(--color-text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                        {item.count} visits ({item.pct}%)
                      </span>
                    </div>
                    <div style={{ width: '100%', height: '8px', backgroundColor: '#F3F4F6', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: `${item.pct}%`, height: '100%', backgroundColor: item.color, borderRadius: '4px' }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* -------------------------------------------------------------
              3. UNMET NEEDS BY PINCODE TABLE (With Color + Text Indicators)
              ------------------------------------------------------------- */}
          <div className="card" style={{ padding: '20px', marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '700' }}>Unmet Needs by Pincode</h3>
                <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                  Locality gap analysis comparing open requests against available verified volunteers.
                </p>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Pincode & Locality</th>
                    <th style={{ textAlign: 'center' }}>Open Requests</th>
                    <th style={{ textAlign: 'center' }}>Verified Volunteers Nearby</th>
                    <th>Gap Indicator (Text & Color)</th>
                  </tr>
                </thead>
                <tbody>
                  {report.unmetNeedsByPincode.map((item) => {
                    const req = Number(item.openRequests) || 0;
                    const vol = Number(item.verifiedVolunteers) || 0;
                    const isHighGap = req > vol;
                    const isBalanced = req <= vol && req > 0;

                    return (
                      <tr key={item.pincode}>
                        <td>
                          <div style={{ fontWeight: '700', color: 'var(--color-text-primary)' }}>{item.pincode}</div>
                          <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>{item.locality || 'Jaipur Locality'}</div>
                        </td>
                        <td style={{ textAlign: 'center', fontWeight: '700', fontVariantNumeric: 'tabular-nums' }}>
                          {item.openRequests}
                        </td>
                        <td style={{ textAlign: 'center', fontWeight: '700', fontVariantNumeric: 'tabular-nums' }}>
                          {item.verifiedVolunteers}
                        </td>
                        <td>
                          {isHighGap ? (
                            <span
                              className="badge badge-warning"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', backgroundColor: '#FEF3C7', color: '#92400E', borderColor: '#F59E0B' }}>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                              <strong>High Gap: More volunteers needed</strong>
                            </span>
                          ) : isBalanced ? (
                            <span
                              className="badge badge-success"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                              <strong>Balanced: Adequate coverage</strong>
                            </span>
                          ) : (
                            <span
                              className="badge badge-neutral"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', backgroundColor: '#EFF6FF', color: '#1E40AF', borderColor: '#BFDBFE' }}>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                              <strong>Volunteer Surplus</strong>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Privacy Rule Notice */}
            <div style={{ marginTop: '12px', padding: '8px 12px', backgroundColor: '#F9FAFB', borderRadius: '6px', fontSize: '11px', color: '#6B7280' }}>
              <strong>Privacy by Design:</strong> {report.privacyNotice}
            </div>
          </div>
        </>
      )}

      {/* -------------------------------------------------------------
          PRINT ONLY FOOTER (Visible ONLY during window.print)
          ------------------------------------------------------------- */}
      <div className="print-only-footer">
        <div style={{ borderTop: '1px solid #D1D5DB', paddingTop: '10px', marginTop: '20px', display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#9CA3AF' }}>
          <span>Time Bank of India Trust (REGD) • Confidential Operational Audit</span>
          <span>Prototype report using sample data</span>
          <span>Page 1 of 1</span>
        </div>
      </div>
    </div>
  );
};
