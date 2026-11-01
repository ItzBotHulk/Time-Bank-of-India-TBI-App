import React, { useState, useMemo } from 'react';

interface ReportRow {
  id: string;
  senior: string;
  volunteer: string;
  service: string;
  hours: number;
  durationFormatted: string;
  date: string;
  rating: number;
  status: 'Verified' | 'Audit Cleared' | 'Pending Review';
  notes: string;
}

const INITIAL_REPORT_DATA: ReportRow[] = [
  {
    id: 'VIS-4821',
    senior: 'Asha Devi',
    volunteer: 'Riya Sharma',
    service: 'Company Visit',
    hours: 2.0,
    durationFormatted: '+2h 00m',
    date: '27 Oct 2026',
    rating: 5,
    status: 'Verified',
    notes: 'Home visit completed with code 4817 verified. Full 2 hours served.',
  },
  {
    id: 'VIS-4819',
    senior: 'Asha Devi',
    volunteer: 'Riya Sharma',
    service: 'Company Visit',
    hours: 2.0,
    durationFormatted: '+2h 00m',
    date: '12 Oct 2026',
    rating: 5,
    status: 'Audit Cleared',
    notes: 'Signed off by Senior via phone confirmation.',
  },
  {
    id: 'VIS-4815',
    senior: 'R. Kumar',
    volunteer: 'Riya Sharma',
    service: 'Hospital Accompaniment',
    hours: 3.0,
    durationFormatted: '+3h 00m',
    date: '08 Oct 2026',
    rating: 5,
    status: 'Audit Cleared',
    notes: 'SMS Hospital OPD visit. Prescription and queue assistance.',
  },
  {
    id: 'VIS-4809',
    senior: 'M. Sharma',
    volunteer: 'Amit Patel',
    service: 'Tech Support',
    hours: 1.25,
    durationFormatted: '+1h 15m',
    date: '02 Oct 2026',
    rating: 5,
    status: 'Audit Cleared',
    notes: 'Smartphone banking security setup and emergency speed dials.',
  },
  {
    id: 'VIS-4798',
    senior: 'Devendra Verma',
    volunteer: 'Kavita Joshi',
    service: 'Grocery & Medicine',
    hours: 1.5,
    durationFormatted: '+1h 30m',
    date: '28 Sep 2026',
    rating: 5,
    status: 'Audit Cleared',
    notes: 'Monthly ration pickup from Malviya Nagar cooperative store.',
  },
  {
    id: 'VIS-4782',
    senior: 'Sita Ram Ji',
    volunteer: 'Vikas Meena',
    service: 'Hospital Accompaniment',
    hours: 2.5,
    durationFormatted: '+2h 30m',
    date: '22 Sep 2026',
    rating: 4,
    status: 'Audit Cleared',
    notes: 'Eye clinic checkup and drops collection.',
  },
  {
    id: 'VIS-4775',
    senior: 'Kamla Bai',
    volunteer: 'Ananya Gupta',
    service: 'Company Visit',
    hours: 1.75,
    durationFormatted: '+1h 45m',
    date: '17 Sep 2026',
    rating: 5,
    status: 'Audit Cleared',
    notes: 'Evening reading session and garden walk.',
  },
  {
    id: 'VIS-4761',
    senior: 'B. L. Agarwal',
    volunteer: 'Riya Sharma',
    service: 'Tech Support',
    hours: 1.0,
    durationFormatted: '+1h 00m',
    date: '11 Sep 2026',
    rating: 5,
    status: 'Audit Cleared',
    notes: 'Jeevan Pramaan digital life certificate biometric scan.',
  },
];

export interface ReportsPageProps {
  searchQuery?: string;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({ searchQuery: propSearchQuery = '' }) => {
  const [reportData] = useState<ReportRow[]>(INITIAL_REPORT_DATA);
  const [localSearch, setLocalSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const effectiveSearch = propSearchQuery || localSearch;

  const filteredData = useMemo(() => {
    return reportData.filter((r) => {
      const matchSearch =
        r.id.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
        r.senior.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
        r.volunteer.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
        r.service.toLowerCase().includes(effectiveSearch.toLowerCase());

      const matchService = serviceFilter === 'ALL' || r.service === serviceFilter;
      const matchStatus = statusFilter === 'ALL' || r.status === statusFilter;

      return matchSearch && matchService && matchStatus;
    });
  }, [reportData, effectiveSearch, serviceFilter, statusFilter]);

  const totalHours = useMemo(() => {
    return reportData.reduce((acc, curr) => acc + curr.hours, 0);
  }, [reportData]);

  const handleDownloadCsv = () => {
    const headers = [
      'Visit ID',
      'Senior Citizen',
      'Volunteer',
      'Service Type',
      'Duration (Hours)',
      'Time Credit Formatted',
      'Date of Visit',
      'Rating (out of 5)',
      'Audit Status',
      'Auditor Notes',
    ];
    const rows = filteredData.map((r) => [
      r.id,
      `"${r.senior}"`,
      `"${r.volunteer}"`,
      `"${r.service}"`,
      r.hours.toFixed(2),
      `"${r.durationFormatted}"`,
      `"${r.date}"`,
      r.rating,
      `"${r.status}"`,
      `"${r.notes}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `tbi_jaipur_unit_audit_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="page-container">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Unit Audit & Service Reports</h1>
          <p className="page-description">
            Jaipur Unit 1 · Statutory audit logs, verified time credits ledger, and compliance exports
          </p>
        </div>
        <button className="btn-primary" onClick={handleDownloadCsv}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Download CSV Report ({filteredData.length})
        </button>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Audited Service Visits</span>
          <div className="kpi-number-row">
            <span className="kpi-number">{reportData.length}</span>
            <span className="kpi-delta positive">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="18 15 12 9 6 15" />
              </svg>
              +12.5%
            </span>
          </div>
          <span className="kpi-caption">100% code-verified completion</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">Total Hours Audited</span>
          <div className="kpi-number-row">
            <span className="kpi-number">{totalHours.toFixed(1)}h</span>
            <span className="kpi-delta positive">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="18 15 12 9 6 15" />
              </svg>
              +18.4%
            </span>
          </div>
          <span className="kpi-caption">Minted into volunteer wallets</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">Average Satisfaction</span>
          <div className="kpi-number-row">
            <span className="kpi-number">4.9</span>
            <span className="kpi-delta positive">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="18 15 12 9 6 15" />
              </svg>
              +0.1
            </span>
          </div>
          <span className="kpi-caption">Based on 8 post-visit reviews</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">Audit Compliance</span>
          <div className="kpi-number-row">
            <span className="kpi-number">100%</span>
            <span className="kpi-delta positive">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Clear
            </span>
          </div>
          <span className="kpi-caption">Zero discrepancies flagged</span>
        </div>
      </div>

      {/* Analytics Breakdown Split */}
      <div className="dashboard-grid-split">
        {/* Monthly Service Trend Chart */}
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Audited Service Hours Trend</h2>
              <span className="panel-meta">July – October 2026 (Monthly Aggregate)</span>
            </div>
            <div style={{ display: 'flex', gap: '12px', fontSize: '11px', color: 'var(--color-text-secondary)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '10px', height: '10px', backgroundColor: 'var(--color-primary)', borderRadius: '2px' }} />
                Delivered Hours
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '10px', height: '10px', backgroundColor: 'var(--color-accent)', borderRadius: '2px' }} />
                Target Hours
              </span>
            </div>
          </div>

          <div style={{ height: '180px', width: '100%', position: 'relative' }}>
            <svg viewBox="0 0 500 160" width="100%" height="100%" preserveAspectRatio="none" style={{ overflow: 'visible' }}>
              {/* Gridlines */}
              <line x1="40" y1="20" x2="480" y2="20" stroke="var(--color-border-subtle)" strokeDasharray="3 3" />
              <line x1="40" y1="60" x2="480" y2="60" stroke="var(--color-border-subtle)" strokeDasharray="3 3" />
              <line x1="40" y1="100" x2="480" y2="100" stroke="var(--color-border-subtle)" strokeDasharray="3 3" />
              <line x1="40" y1="140" x2="480" y2="140" stroke="var(--color-border)" />

              {/* Y Axis labels */}
              <text x="32" y="24" textAnchor="end" fontSize="10" fill="var(--color-text-muted)" fontFamily="var(--font-sans)">20h</text>
              <text x="32" y="64" textAnchor="end" fontSize="10" fill="var(--color-text-muted)" fontFamily="var(--font-sans)">15h</text>
              <text x="32" y="104" textAnchor="end" fontSize="10" fill="var(--color-text-muted)" fontFamily="var(--font-sans)">10h</text>
              <text x="32" y="144" textAnchor="end" fontSize="10" fill="var(--color-text-muted)" fontFamily="var(--font-sans)">0h</text>

              {/* Target Line */}
              <polyline
                fill="none"
                stroke="var(--color-accent)"
                strokeWidth="2"
                strokeDasharray="4 4"
                points="95,95 205,75 315,55 425,35"
              />

              {/* Bars: July */}
              <rect x="75" y="88" width="40" height="52" rx="4" fill="var(--color-primary)" opacity="0.85" />
              <text x="95" y="80" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--color-text-primary)">7.5h</text>
              <text x="95" y="156" textAnchor="middle" fontSize="11" fill="var(--color-text-secondary)">July</text>

              {/* Bars: August */}
              <rect x="185" y="72" width="40" height="68" rx="4" fill="var(--color-primary)" opacity="0.85" />
              <text x="205" y="64" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--color-text-primary)">9.8h</text>
              <text x="205" y="156" textAnchor="middle" fontSize="11" fill="var(--color-text-secondary)">August</text>

              {/* Bars: September */}
              <rect x="295" y="52" width="40" height="88" rx="4" fill="var(--color-primary)" opacity="0.85" />
              <text x="315" y="44" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--color-text-primary)">12.2h</text>
              <text x="315" y="156" textAnchor="middle" fontSize="11" fill="var(--color-text-secondary)">September</text>

              {/* Bars: October */}
              <rect x="405" y="32" width="40" height="108" rx="4" fill="var(--color-primary)" />
              <text x="425" y="24" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-primary)">15.5h</text>
              <text x="425" y="156" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--color-text-primary)">October</text>
            </svg>
          </div>
        </div>

        {/* Category Distribution */}
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Service Type Mix</h2>
              <span className="panel-meta">Share of total audited hours</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '4px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                <span style={{ fontWeight: '600' }}>Hospital Accompaniment</span>
                <span style={{ color: 'var(--color-text-secondary)', fontVariantNumeric: 'tabular-nums' }}>5.5 hrs (36%)</span>
              </div>
              <div style={{ height: '8px', backgroundColor: 'var(--color-surface-hover)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: '36%', height: '100%', backgroundColor: 'var(--color-primary)', borderRadius: '4px' }} />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                <span style={{ fontWeight: '600' }}>Company & Reading</span>
                <span style={{ color: 'var(--color-text-secondary)', fontVariantNumeric: 'tabular-nums' }}>5.75 hrs (38%)</span>
              </div>
              <div style={{ height: '8px', backgroundColor: 'var(--color-surface-hover)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: '38%', height: '100%', backgroundColor: '#2563EB', borderRadius: '4px' }} />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                <span style={{ fontWeight: '600' }}>Tech Support & Digital Life</span>
                <span style={{ color: 'var(--color-text-secondary)', fontVariantNumeric: 'tabular-nums' }}>2.25 hrs (15%)</span>
              </div>
              <div style={{ height: '8px', backgroundColor: 'var(--color-surface-hover)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: '15%', height: '100%', backgroundColor: 'var(--color-accent)', borderRadius: '4px' }} />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                <span style={{ fontWeight: '600' }}>Grocery & Essentials</span>
                <span style={{ color: 'var(--color-text-secondary)', fontVariantNumeric: 'tabular-nums' }}>1.5 hrs (11%)</span>
              </div>
              <div style={{ height: '8px', backgroundColor: 'var(--color-surface-hover)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: '11%', height: '100%', backgroundColor: '#6B7280', borderRadius: '4px' }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Table Panel */}
      <div className="table-panel">
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <div className="search-input-wrap" style={{ width: '280px' }}>
              <svg className="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                className="search-input"
                placeholder="Search visit ID, senior, volunteer..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
              />
            </div>

            <div className="filter-select-wrap">
              <label className="filter-label">Service:</label>
              <select
                className="filter-select"
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value)}
              >
                <option value="ALL">All Services</option>
                <option value="Company Visit">Company Visit</option>
                <option value="Hospital Accompaniment">Hospital Accompaniment</option>
                <option value="Tech Support">Tech Support</option>
                <option value="Grocery & Medicine">Grocery & Medicine</option>
              </select>
            </div>

            <div className="filter-select-wrap">
              <label className="filter-label">Audit Status:</label>
              <select
                className="filter-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="Verified">Verified</option>
                <option value="Audit Cleared">Audit Cleared</option>
                <option value="Pending Review">Pending Review</option>
              </select>
            </div>
          </div>

          <div className="table-toolbar-right">
            <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
              Showing <strong>{filteredData.length}</strong> of <strong>{reportData.length}</strong> records
            </span>
          </div>
        </div>

        <table className="dense-table">
          <thead>
            <tr>
              <th style={{ width: '100px' }}>VISIT ID</th>
              <th>SENIOR CITIZEN</th>
              <th>VOLUNTEER</th>
              <th>SERVICE CATEGORY</th>
              <th style={{ width: '120px' }}>HOURS CREDITED</th>
              <th style={{ width: '120px' }}>DATE</th>
              <th style={{ width: '90px' }}>RATING</th>
              <th style={{ width: '130px' }}>AUDIT STATUS</th>
              <th>AUDITOR NOTES</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '32px', color: 'var(--color-text-muted)' }}>
                  No service reports match the selected filters.
                </td>
              </tr>
            ) : (
              filteredData.map((row) => (
                <tr key={row.id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                    {row.id}
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="avatar-circle" style={{ width: '22px', height: '22px', fontSize: '10px' }}>
                        {row.senior.charAt(0)}
                      </span>
                      <span style={{ fontWeight: '600', color: 'var(--color-text-primary)' }}>{row.senior}</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="avatar-circle" style={{ width: '22px', height: '22px', fontSize: '10px', backgroundColor: '#E0E7FF', color: '#3730A3' }}>
                        {row.volunteer.charAt(0)}
                      </span>
                      <span style={{ color: 'var(--color-text-secondary)' }}>{row.volunteer}</span>
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-neutral" style={{ fontSize: '11px' }}>
                      {row.service}
                    </span>
                  </td>
                  <td style={{ fontWeight: '700', color: 'var(--color-primary)', fontVariantNumeric: 'tabular-nums' }}>
                    {row.durationFormatted}
                  </td>
                  <td style={{ color: 'var(--color-text-secondary)', fontSize: '12px' }}>
                    {row.date}
                  </td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: '600', fontSize: '12px' }}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--color-accent)" stroke="var(--color-accent)" strokeWidth="1"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                      <span>{row.rating}.0</span>
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${row.status === 'Verified' || row.status === 'Audit Cleared' ? 'badge-success' : 'badge-warning'}`}>
                      <span className="badge-dot" />
                      {row.status}
                    </span>
                  </td>
                  <td style={{ fontSize: '12px', color: 'var(--color-text-muted)', maxWidth: '280px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {row.notes}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
