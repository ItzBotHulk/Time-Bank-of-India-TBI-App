import React, { useState, useEffect, useMemo } from 'react';
import type {
  CertificateRequest,
  CertificateVerificationResult,
} from '../types';
import { adminApi } from '../services/api';

export interface CertificatesPageProps {
  isAdminTrustView?: boolean;
  searchQuery?: string;
}

export const CertificatesPage: React.FC<CertificatesPageProps> = ({
  isAdminTrustView = false,
  searchQuery = '',
}) => {
  // Tab state: requests | issued | closed
  const [activeSubTab, setActiveSubTab] = useState<'requests' | 'issued' | 'closed'>('requests');

  // Data state
  const [certificates, setCertificates] = useState<CertificateRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Search
  const [localSearch, setLocalSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState<'all' | 'unit-jaipur-1' | 'unit-delhi-1'>('all');
  const [closedStatusFilter, setClosedStatusFilter] = useState<'all' | 'rejected' | 'revoked'>('all');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'hours_desc' | 'name_asc'>('date_desc');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Selected item for Detail Drawer
  const [selectedCert, setSelectedCert] = useState<CertificateRequest | null>(null);

  // Drawer action states
  const [overrideNote, setOverrideNote] = useState('');
  const [overrideError, setOverrideError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modals
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showRevokeModal, setShowRevokeModal] = useState(false);

  // Reason forms for Reject / Revoke
  const [rejectReasonChip, setRejectReasonChip] = useState('Insufficient verified hours');
  const [rejectCustomReason, setRejectCustomReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);

  const [revokeReasonChip, setRevokeReasonChip] = useState('Policy violation');
  const [revokeCustomReason, setRevokeCustomReason] = useState('');
  const [revokeError, setRevokeError] = useState<string | null>(null);

  // Verify Certificate Widget
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyResult, setVerifyResult] = useState<CertificateVerificationResult | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  // Load certificates
  const fetchCertificates = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const items = await adminApi.getCertificates(undefined, isAdminTrustView);
      setCertificates(items);
      // If a cert was open in drawer, refresh its data
      if (selectedCert) {
        const updated = items.find((c) => c.id === selectedCert.id);
        if (updated) setSelectedCert(updated);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load certificate requests.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCertificates();
  }, [isAdminTrustView]);

  // Tab Counts
  const requestCount = useMemo(
    () => certificates.filter((c) => c.status === 'requested').length,
    [certificates]
  );
  const issuedCount = useMemo(
    () => certificates.filter((c) => c.status === 'approved').length,
    [certificates]
  );
  const closedCount = useMemo(
    () => certificates.filter((c) => c.status === 'rejected' || c.status === 'revoked').length,
    [certificates]
  );

  // Filtering per tab
  const filteredList = useMemo(() => {
    const effectiveSearch = (searchQuery || localSearch).trim().toLowerCase();

    return certificates.filter((c) => {
      // Unit scoping
      if (!isAdminTrustView && c.unitId !== 'unit-jaipur-1') return false;
      if (unitFilter !== 'all' && c.unitId !== unitFilter) return false;

      // Tab scoping
      if (activeSubTab === 'requests') {
        if (c.status !== 'requested') return false;
      } else if (activeSubTab === 'issued') {
        if (c.status !== 'approved') return false;
      } else if (activeSubTab === 'closed') {
        if (c.status !== 'rejected' && c.status !== 'revoked') return false;
        if (closedStatusFilter !== 'all' && c.status !== closedStatusFilter) return false;
      }

      // Search match
      if (effectiveSearch) {
        const name = (c.volunteerName || '').toLowerCase();
        const num = (c.certificateNumber || '').toLowerCase();
        const reason = (c.decisionReason || '').toLowerCase();
        const volId = c.volunteerId.toLowerCase();
        if (
          !name.includes(effectiveSearch) &&
          !num.includes(effectiveSearch) &&
          !reason.includes(effectiveSearch) &&
          !volId.includes(effectiveSearch)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [certificates, activeSubTab, unitFilter, closedStatusFilter, searchQuery, localSearch, isAdminTrustView]);

  // Sorting
  const sortedList = useMemo(() => {
    return [...filteredList].sort((a, b) => {
      if (sortBy === 'hours_desc') {
        return (b.issuedMinutesSnapshot || b.hoursAtRequest) - (a.issuedMinutesSnapshot || a.hoursAtRequest);
      }
      if (sortBy === 'name_asc') {
        return (a.volunteerName || '').localeCompare(b.volunteerName || '');
      }
      if (sortBy === 'date_asc') {
        const da = new Date(a.decidedAt || a.requestedAt).getTime();
        const db = new Date(b.decidedAt || b.requestedAt).getTime();
        return da - db;
      }
      // default: date_desc
      const da = new Date(a.decidedAt || a.requestedAt).getTime();
      const db = new Date(b.decidedAt || b.requestedAt).getTime();
      return db - da;
    });
  }, [filteredList, sortBy]);

  // Pagination
  const totalPages = Math.ceil(sortedList.length / pageSize) || 1;
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedList.slice(start, start + pageSize);
  }, [sortedList, currentPage, pageSize]);

  // Format Helper: Minutes to hours formatted
  const formatHours = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (m === 0) return `${h}h 00m`;
    return `${h}h ${m < 10 ? '0' : ''}${m}m`;
  };

  // Format Helper: Calculate waiting days / text
  const getWaitingDisplay = (requestedAt: string) => {
    const diffMs = Date.now() - new Date(requestedAt).getTime();
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (days <= 0) return 'Wait: Today';
    if (days === 1) return 'Wait: 1 day';
    return `Wait: ${days} days`;
  };

  // Action: Open Review / View Drawer
  const handleOpenDrawer = (cert: CertificateRequest) => {
    setSelectedCert(cert);
    setOverrideNote(cert.overrideNote || '');
    setOverrideError(null);
  };

  // Action: Verify Certificate
  const handleRunVerification = async () => {
    if (!verifyInput.trim()) return;
    setIsVerifying(true);
    setVerifyResult(null);
    try {
      const res = await adminApi.verifyCertificate(verifyInput.trim());
      setVerifyResult(res);
    } catch (err: any) {
      setVerifyResult({
        status: 'not_found',
        message: err?.message || 'Verification service unreachable.',
      });
    } finally {
      setIsVerifying(false);
    }
  };

  // Action: Approve
  const handleApproveSubmit = async () => {
    if (!selectedCert || isSubmitting) return;

    // Checklist check: if any checklist item failed, require non-empty override note
    const checklist = selectedCert.adminChecklist;
    const hasFailedCheck =
      !checklist.hoursMatchLedger ||
      !checklist.identityVerified ||
      !checklist.noOpenConcern ||
      !checklist.notSuspended;

    if (hasFailedCheck && !overrideNote.trim()) {
      setOverrideError('An override note is strictly required because one or more checks failed.');
      setShowApproveModal(false);
      return;
    }

    setIsSubmitting(true);
    setOverrideError(null);
    try {
      await adminApi.decideCertificate(
        selectedCert.id,
        'approved',
        { overrideNote: overrideNote.trim() || undefined },
        isAdminTrustView
      );
      setShowApproveModal(false);
      await fetchCertificates();
    } catch (err: any) {
      alert(err?.message || 'Failed to approve certificate.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Action: Reject
  const handleRejectSubmit = async () => {
    if (!selectedCert || isSubmitting) return;
    const finalReason = rejectCustomReason.trim() || rejectReasonChip;
    if (!finalReason) {
      setRejectError('Please provide a reason for rejection.');
      return;
    }

    setIsSubmitting(true);
    setRejectError(null);
    try {
      await adminApi.decideCertificate(
        selectedCert.id,
        'rejected',
        { decisionReason: finalReason },
        isAdminTrustView
      );
      setShowRejectModal(false);
      setRejectCustomReason('');
      await fetchCertificates();
    } catch (err: any) {
      alert(err?.message || 'Failed to reject certificate.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Action: Revoke
  const handleRevokeSubmit = async () => {
    if (!selectedCert || isSubmitting) return;
    const finalReason = revokeCustomReason.trim() || revokeReasonChip;
    if (!finalReason) {
      setRevokeError('Please provide a reason for revocation.');
      return;
    }

    setIsSubmitting(true);
    setRevokeError(null);
    try {
      await adminApi.revokeCertificate(selectedCert.id, finalReason, isAdminTrustView);
      setShowRevokeModal(false);
      setRevokeCustomReason('');
      await fetchCertificates();
    } catch (err: any) {
      alert(err?.message || 'Failed to revoke certificate.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Action: Export CSV of Issued Certificates
  const handleExportIssuedCsv = () => {
    const issuedCerts = certificates.filter((c) => c.status === 'approved');
    const headers = [
      'Certificate Number',
      'Volunteer Name',
      'Unit',
      'Hours Transacted',
      'Visits Completed',
      'Issue Date',
      'Issued By',
      'Service Period',
    ];

    const rows = issuedCerts.map((c) => [
      `"${c.certificateNumber || 'TBI-CERT-PENDING'}"`,
      `"${c.volunteerName || 'Volunteer'}"`,
      `"${c.unitId === 'unit-jaipur-1' ? 'Jaipur Central Unit' : 'Delhi South Unit'}"`,
      `"${formatHours(c.issuedMinutesSnapshot || c.hoursAtRequest)}"`,
      c.visitsAtRequest,
      `"${c.decidedAt ? new Date(c.decidedAt).toLocaleDateString('en-IN') : '21 Oct 2026'}"`,
      `"${c.decidedBy || 'Admin'}"`,
      `"${new Date(c.periodFrom).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })} – ${new Date(c.periodTo).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tbi_issued_certificates_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Action: Print Certificate Preview
  const handlePrintCertificate = (cert: CertificateRequest) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const hours = Math.round((cert.issuedMinutesSnapshot || cert.hoursAtRequest) / 60);
    const issueDate = cert.decidedAt
      ? new Date(cert.decidedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
      : '21 Oct 2026';
    const period = `${new Date(cert.periodFrom).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })} – ${new Date(cert.periodTo).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Certificate of Service - ${cert.certificateNumber || 'Sample'}</title>
        <style>
          @page { size: A4 portrait; margin: 20mm; }
          body { font-family: 'Times New Roman', serif; margin: 0; padding: 24px; color: #111827; }
          .cert-container { border: 4px double #0D5C3A; padding: 36px; text-align: center; position: relative; }
          .ribbon { background: #FEF3C7; color: #92400E; border: 1px dashed #F59E0B; padding: 6px 16px; font-family: sans-serif; font-size: 11px; font-weight: 700; display: inline-block; margin-bottom: 24px; text-transform: uppercase; letter-spacing: 1px; }
          h1 { color: #0D5C3A; font-size: 28px; margin: 0 0 8px 0; letter-spacing: 1px; }
          h2 { font-size: 18px; font-weight: normal; margin: 0 0 24px 0; color: #4B5563; font-style: italic; }
          .volunteer-name { font-size: 26px; font-weight: bold; color: #111827; border-bottom: 2px solid #0D5C3A; display: inline-block; padding: 0 32px 4px 32px; margin: 16px 0; }
          .cert-body { font-size: 15px; line-height: 1.8; max-width: 600px; margin: 20px auto; color: #374151; }
          .details-table { margin: 30px auto; width: 80%; border-collapse: collapse; text-align: left; font-family: sans-serif; font-size: 12px; }
          .details-table td { padding: 6px 12px; border-bottom: 1px solid #E5E7EB; }
          .details-table td.label { font-weight: bold; color: #4B5563; width: 40%; }
          .footer { margin-top: 40px; display: flex; justify-content: space-between; align-items: flex-end; font-family: sans-serif; font-size: 12px; }
          .sig-box { border-top: 1px solid #4B5563; width: 220px; text-align: center; padding-top: 6px; font-style: italic; color: #6B7280; }
        </style>
      </head>
      <body>
        <div class="cert-container">
          <div class="ribbon">Sample certificate: not official until approved by TBI</div>
          <h1>TIME BANK OF INDIA</h1>
          <h2>Certificate of Community Service</h2>
          <p style="font-size: 14px; color: #6B7280; text-transform: uppercase; letter-spacing: 1px;">This is proudly presented to</p>
          <div class="volunteer-name">${cert.volunteerName || 'Volunteer'}</div>
          <div class="cert-body">
            In recognition of dedicated civic service, compassionate accompaniment, and contribution of
            <strong>${hours} verified hours</strong> to senior citizens under the Time Bank of India initiative.
          </div>
          <table class="details-table">
            <tr><td class="label">Certificate Number:</td><td><strong>${cert.certificateNumber || 'TBI-CERT-2026-0001'}</strong></td></tr>
            <tr><td class="label">Operational Unit:</td><td>${cert.unitId === 'unit-jaipur-1' ? 'Jaipur Central Operations Unit' : 'Delhi Operations Unit'}</td></tr>
            <tr><td class="label">Service Period:</td><td>${period}</td></tr>
            <tr><td class="label">Date of Issuance:</td><td>${issueDate}</td></tr>
          </table>
          <div class="footer">
            <div>
              <p style="margin: 0; font-size: 11px; color: #6B7280;">Single Source of Truth Verified · TBI Registry</p>
            </div>
            <div class="sig-box">[Authorised signatory: to be added by TBI]</div>
          </div>
        </div>
        <script>
          window.onload = function() { window.print(); }
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Certificates of Service</h1>
          <p className="page-description">
            {isAdminTrustView
              ? 'National Trust: Verification & issuance of volunteer certificates across all operational units'
              : 'Jaipur Operations Unit: Review volunteer service claims, verify ledger hours, and issue accredited certificates'}
          </p>
        </div>
      </div>

      {/* Sub-Tab Navigation Bar */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
          marginBottom: '16px',
          borderBottom: '1px solid var(--color-border)',
          paddingBottom: '8px',
        }}>
        <button
          className={`btn-secondary ${activeSubTab === 'requests' ? 'btn-primary' : ''}`}
          onClick={() => {
            setActiveSubTab('requests');
            setCurrentPage(1);
          }}
          style={{ height: '32px', fontSize: '13px' }}>
          <span>Requests</span>
          <span
            style={{
              marginLeft: '6px',
              padding: '1px 6px',
              borderRadius: '9999px',
              fontSize: '11px',
              fontWeight: 700,
              backgroundColor: activeSubTab === 'requests' ? '#DC2626' : '#E5E7EB',
              color: activeSubTab === 'requests' ? '#FFFFFF' : '#374151',
            }}>
            {requestCount}
          </span>
        </button>

        <button
          className={`btn-secondary ${activeSubTab === 'issued' ? 'btn-primary' : ''}`}
          onClick={() => {
            setActiveSubTab('issued');
            setCurrentPage(1);
          }}
          style={{ height: '32px', fontSize: '13px' }}>
          <span>Issued Certificates</span>
          <span
            style={{
              marginLeft: '6px',
              padding: '1px 6px',
              borderRadius: '9999px',
              fontSize: '11px',
              fontWeight: 700,
              backgroundColor: activeSubTab === 'issued' ? '#0D5C3A' : '#E5E7EB',
              color: activeSubTab === 'issued' ? '#FFFFFF' : '#374151',
            }}>
            {issuedCount}
          </span>
        </button>

        <button
          className={`btn-secondary ${activeSubTab === 'closed' ? 'btn-primary' : ''}`}
          onClick={() => {
            setActiveSubTab('closed');
            setCurrentPage(1);
          }}
          style={{ height: '32px', fontSize: '13px' }}>
          <span>Closed (Rejected & Revoked)</span>
          <span
            style={{
              marginLeft: '6px',
              padding: '1px 6px',
              borderRadius: '9999px',
              fontSize: '11px',
              fontWeight: 700,
              backgroundColor: activeSubTab === 'closed' ? '#4B5563' : '#E5E7EB',
              color: activeSubTab === 'closed' ? '#FFFFFF' : '#374151',
            }}>
            {closedCount}
          </span>
        </button>
      </div>

      {/* Verify Certificate Box (Shown exclusively in the Issued tab) */}
      {activeSubTab === 'issued' && (
        <div
          className="panel-card"
          style={{
            marginBottom: '16px',
            padding: '14px 18px',
            backgroundColor: '#F9FAFB',
            border: '1px solid #E5E7EB',
            borderRadius: 'var(--radius-panel)',
          }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <div>
              <h3 style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>
                Public Certificate Verification Registry
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--color-text-muted)', margin: '2px 0 0 0' }}>
                Verify authenticity against the immutable ledger registry (First name and last initial only for privacy).
              </p>
            </div>
            <button
              className="btn-secondary btn-sm"
              onClick={handleExportIssuedCsv}
              title="Download CSV spreadsheet of all issued certificates">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Export Issued CSV</span>
            </button>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Enter Certificate Number (e.g. TBI-CERT-2026-0001)"
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleRunVerification()}
              style={{
                height: '32px',
                padding: '0 10px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--color-border)',
                fontSize: '12px',
                fontFamily: 'monospace',
                flex: 1,
                maxWidth: '420px',
              }}
            />
            <button
              className="btn-primary btn-sm"
              onClick={handleRunVerification}
              disabled={isVerifying || !verifyInput.trim()}>
              {isVerifying ? 'Checking...' : 'Verify'}
            </button>
          </div>

          {/* Verification Result Banner */}
          {verifyResult && (
            <div
              style={{
                marginTop: '12px',
                padding: '10px 14px',
                borderRadius: 'var(--radius-sm)',
                border: `1px solid ${
                  verifyResult.status === 'valid'
                    ? '#BBF7D0'
                    : verifyResult.status === 'revoked'
                    ? '#FECACA'
                    : '#FDE68A'
                }`,
                backgroundColor:
                  verifyResult.status === 'valid'
                    ? '#F0FDF4'
                    : verifyResult.status === 'revoked'
                    ? '#FEF2F2'
                    : '#FFFBEB',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: '#FFFFFF',
                  backgroundColor:
                    verifyResult.status === 'valid'
                      ? '#15803D'
                      : verifyResult.status === 'revoked'
                      ? '#DC2626'
                      : '#D97706',
                }}>
                {verifyResult.status === 'valid'
                  ? 'Valid Certificate'
                  : verifyResult.status === 'revoked'
                  ? 'Revoked Certificate'
                  : 'Not Found'}
              </span>

              <div style={{ fontSize: '12px', color: '#1F2937' }}>
                {verifyResult.status === 'valid' && (
                  <span>
                    Accredited certificate <strong>{verifyResult.certificateNumber}</strong> issued to{' '}
                    <strong>{verifyResult.volunteerDisplayName}</strong> for{' '}
                    <strong>{verifyResult.hours} verified hours</strong> on {verifyResult.issueDate} (
                    {verifyResult.unit}).
                  </span>
                )}
                {verifyResult.status === 'revoked' && (
                  <span>
                    Certificate <strong>{verifyResult.certificateNumber}</strong> for{' '}
                    <strong>{verifyResult.volunteerDisplayName}</strong> was revoked on{' '}
                    {new Date(verifyResult.revokedAt || '').toLocaleDateString('en-IN')}. Reason:{' '}
                    <em>{verifyResult.reason}</em>
                  </span>
                )}
                {verifyResult.status === 'not_found' && (
                  <span>No active or historical certificate found matching number <em>"{verifyInput}"</em>.</span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Table Panel */}
      <div className="table-panel">
        {/* Table Toolbar & Filters */}
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            {/* Unit Filter (Trust View only) */}
            {isAdminTrustView && (
              <select
                className="table-filter-select"
                value={unitFilter}
                onChange={(e) => {
                  setUnitFilter(e.target.value as any);
                  setCurrentPage(1);
                }}>
                <option value="all">All Operational Units</option>
                <option value="unit-jaipur-1">Jaipur Unit</option>
                <option value="unit-delhi-1">Delhi Unit</option>
              </select>
            )}

            {/* Closed Status Sub-filter */}
            {activeSubTab === 'closed' && (
              <select
                className="table-filter-select"
                value={closedStatusFilter}
                onChange={(e) => {
                  setClosedStatusFilter(e.target.value as any);
                  setCurrentPage(1);
                }}>
                <option value="all">All Closed (Rejected & Revoked)</option>
                <option value="rejected">Rejected Claims Only</option>
                <option value="revoked">Revoked Certificates Only</option>
              </select>
            )}

            {/* Sort Filter */}
            <select
              className="table-filter-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}>
              <option value="date_desc">Newest First</option>
              <option value="date_asc">Oldest First</option>
              <option value="hours_desc">Highest Hours First</option>
              <option value="name_asc">Volunteer Name (A-Z)</option>
            </select>
          </div>

          {/* Quick Search */}
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search volunteer, cert number..."
              value={localSearch}
              onChange={(e) => {
                setLocalSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="table-filter-select"
              style={{ width: '220px' }}
            />
          </div>
        </div>

        {/* Table Scrollable Container */}
        <div className="table-scroll">
          {isLoading ? (
            <div style={{ padding: '32px', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              Loading certificates registry...
            </div>
          ) : error ? (
            <div style={{ padding: '32px', textAlign: 'center', color: 'var(--color-danger)' }}>
              {error}
            </div>
          ) : paginatedList.length === 0 ? (
            <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '4px' }}>
                No certificates in this view
              </p>
              <p style={{ fontSize: '12px' }}>
                {activeSubTab === 'requests'
                  ? 'All pending volunteer requests have been reviewed.'
                  : activeSubTab === 'issued'
                  ? 'No approved certificates issued yet.'
                  : 'No rejected or revoked certificates.'}
              </p>
            </div>
          ) : (
            <table className="dense-table">
              <thead>
                {activeSubTab === 'requests' && (
                  <tr>
                    <th>Volunteer</th>
                    <th>Unit</th>
                    <th>Hours Transacted</th>
                    <th>Visits</th>
                    <th>Verification</th>
                    <th>Requested Date</th>
                    <th>Waiting SLA</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                )}
                {activeSubTab === 'issued' && (
                  <tr>
                    <th>Certificate Number</th>
                    <th>Volunteer</th>
                    <th>Hours Transacted</th>
                    <th>Issue Date</th>
                    <th>Issued By</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                )}
                {activeSubTab === 'closed' && (
                  <tr>
                    <th>Volunteer</th>
                    <th>Decision Status</th>
                    <th>Reason / Ground</th>
                    <th>Decided By</th>
                    <th>Decision Date</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {paginatedList.map((cert) => {
                  const hoursFormatted = formatHours(cert.issuedMinutesSnapshot || cert.hoursAtRequest);
                  const isJaipur = cert.unitId === 'unit-jaipur-1';

                  if (activeSubTab === 'requests') {
                    return (
                      <tr key={cert.id} onClick={() => handleOpenDrawer(cert)} style={{ cursor: 'pointer' }}>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                            {cert.volunteerName || 'Volunteer'}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                            ID: {cert.volunteerId}
                          </div>
                        </td>
                        <td>{isJaipur ? 'Jaipur Unit' : 'Delhi Unit'}</td>
                        <td>
                          <strong style={{ color: 'var(--color-primary)' }}>{hoursFormatted}</strong>
                        </td>
                        <td>{cert.visitsAtRequest} visits</td>
                        <td>
                          <span className="badge-status active">Verified</span>
                        </td>
                        <td>
                          {new Date(cert.requestedAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: 600,
                              backgroundColor: '#FEF3C7',
                              color: '#92400E',
                              border: '1px solid #FDE68A',
                            }}>
                            {getWaitingDisplay(cert.requestedAt)}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            className="btn-primary btn-sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenDrawer(cert);
                            }}>
                            Review
                          </button>
                        </td>
                      </tr>
                    );
                  }

                  if (activeSubTab === 'issued') {
                    return (
                      <tr key={cert.id} onClick={() => handleOpenDrawer(cert)} style={{ cursor: 'pointer' }}>
                        <td>
                          <span
                            style={{
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              color: 'var(--color-text-primary)',
                              fontSize: '12px',
                            }}>
                            {cert.certificateNumber || 'TBI-CERT-2026-0001'}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                            {cert.volunteerName || 'Volunteer'}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                            {isJaipur ? 'Jaipur Unit' : 'Delhi Unit'}
                          </div>
                        </td>
                        <td>
                          <strong style={{ color: 'var(--color-primary)' }}>{hoursFormatted}</strong>
                        </td>
                        <td>
                          {cert.decidedAt
                            ? new Date(cert.decidedAt).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })
                            : '21 Oct 2026'}
                        </td>
                        <td>{cert.decidedBy || 'Admin'}</td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '6px' }}>
                            <button
                              className="btn-secondary btn-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePrintCertificate(cert);
                              }}
                              title="Print / Save PDF">
                              PDF
                            </button>
                            <button
                              className="btn-secondary btn-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenDrawer(cert);
                              }}>
                              View
                            </button>
                            <button
                              className="btn-secondary btn-sm"
                              style={{ color: 'var(--color-danger)' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedCert(cert);
                                setShowRevokeModal(true);
                              }}>
                              Revoke
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  // Closed tab
                  return (
                    <tr key={cert.id} onClick={() => handleOpenDrawer(cert)} style={{ cursor: 'pointer' }}>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                          {cert.volunteerName || 'Volunteer'}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                          {isJaipur ? 'Jaipur Unit' : 'Delhi Unit'}
                        </div>
                      </td>
                      <td>
                        <span className={`badge-status ${cert.status === 'rejected' ? 'rejected' : 'neutral'}`}>
                          {cert.status === 'rejected' ? 'Rejected' : 'Revoked'}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                          {cert.decisionReason || 'Decision recorded'}
                        </span>
                      </td>
                      <td>{cert.decidedBy || 'Admin'}</td>
                      <td>
                        {cert.decidedAt
                          ? new Date(cert.decidedAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : 'Recent'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          className="btn-secondary btn-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenDrawer(cert);
                          }}>
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Table Pagination */}
        <div className="table-pagination">
          <div>
            Showing {sortedList.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} to{' '}
            {Math.min(currentPage * pageSize, sortedList.length)} of {sortedList.length} items
          </div>
          <div className="pagination-controls">
            <button
              className="btn-secondary btn-sm"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}>
              Previous
            </button>
            <span style={{ padding: '0 8px', fontWeight: 600 }}>
              {currentPage} / {totalPages}
            </span>
            <button
              className="btn-secondary btn-sm"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}>
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Slide-over Detail Drawer */}
      {selectedCert && (
        <>
          <div className="drawer-backdrop" onClick={() => setSelectedCert(null)} />
          <div className="profile-drawer" style={{ width: '560px' }}>
            {/* Drawer Header */}
            <div className="drawer-header">
              <div className="drawer-header-left">
                <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>
                  {selectedCert.volunteerName || 'Volunteer Claim'}
                </h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                  <span
                    className={`badge-status ${
                      selectedCert.status === 'approved'
                        ? 'active'
                        : selectedCert.status === 'requested'
                        ? 'pending'
                        : selectedCert.status === 'rejected'
                        ? 'rejected'
                        : 'neutral'
                    }`}>
                    {selectedCert.status.toUpperCase()}
                  </span>
                  <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                    Unit: {selectedCert.unitId === 'unit-jaipur-1' ? 'Jaipur Central Unit' : 'Delhi Unit'}
                  </span>
                </div>
              </div>
              <button
                className="drawer-close-btn"
                onClick={() => setSelectedCert(null)}
                aria-label="Close drawer">
                ✕
              </button>
            </div>

            {/* Drawer Content */}
            <div className="drawer-content">
              {/* Summary Section */}
              <div style={{ marginBottom: '20px' }}>
                <div className="drawer-section-title">Claim Summary</div>
                <div
                  style={{
                    backgroundColor: '#F9FAFB',
                    border: '1px solid #E5E7EB',
                    borderRadius: 'var(--radius-panel)',
                    padding: '12px 16px',
                  }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                        Hours Transacted
                      </div>
                      <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-primary)' }}>
                        {formatHours(selectedCert.issuedMinutesSnapshot || selectedCert.hoursAtRequest)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                        Visits Completed
                      </div>
                      <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                        {selectedCert.visitsAtRequest} visits
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                        Service Period
                      </div>
                      <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>
                        {new Date(selectedCert.periodFrom).toLocaleDateString('en-IN', {
                          month: 'short',
                          year: 'numeric',
                        })}{' '}
                        –{' '}
                        {new Date(selectedCert.periodTo).toLocaleDateString('en-IN', {
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                        Certificate Number
                      </div>
                      <div style={{ fontSize: '12px', fontWeight: 700, fontFamily: 'monospace' }}>
                        {selectedCert.certificateNumber || '[Assigned upon approval]'}
                      </div>
                    </div>
                  </div>

                  {/* Privacy Guard: Recent visit dates without senior names */}
                  <div style={{ marginTop: '14px', paddingTop: '10px', borderTop: '1px solid #E5E7EB' }}>
                    <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                      Recent Completed Visits (Privacy by design: dates & credits only)
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      <span className="badge-status neutral">12 Oct 2026 (+2h 00m)</span>
                      <span className="badge-status neutral">08 Oct 2026 (+3h 00m)</span>
                      <span className="badge-status neutral">02 Oct 2026 (+1h 15m)</span>
                      <span className="badge-status neutral">28 Sep 2026 (+1h 30m)</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* The Checklist Section */}
              <div style={{ marginBottom: '20px' }}>
                <div className="drawer-section-title">Automated Verification Checklist</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {/* Item 1 */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: selectedCert.adminChecklist.hoursMatchLedger ? '#F0FDF4' : '#FEF2F2',
                      border: `1px solid ${
                        selectedCert.adminChecklist.hoursMatchLedger ? '#BBF7D0' : '#FECACA'
                      }`,
                    }}>
                    <span style={{ fontSize: '12px', fontWeight: 600 }}>
                      1. Hours match immutable ledger balance (≥ 10 hrs)
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: selectedCert.adminChecklist.hoursMatchLedger ? '#15803D' : '#DC2626',
                      }}>
                      {selectedCert.adminChecklist.hoursMatchLedger ? 'PASS' : 'FAIL'}
                    </span>
                  </div>

                  {/* Item 2 */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: selectedCert.adminChecklist.identityVerified ? '#F0FDF4' : '#FEF2F2',
                      border: `1px solid ${
                        selectedCert.adminChecklist.identityVerified ? '#BBF7D0' : '#FECACA'
                      }`,
                    }}>
                    <span style={{ fontSize: '12px', fontWeight: 600 }}>
                      2. Volunteer identity document verified
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: selectedCert.adminChecklist.identityVerified ? '#15803D' : '#DC2626',
                      }}>
                      {selectedCert.adminChecklist.identityVerified ? 'PASS' : 'FAIL'}
                    </span>
                  </div>

                  {/* Item 3 */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: selectedCert.adminChecklist.noOpenConcern ? '#F0FDF4' : '#FEF2F2',
                      border: `1px solid ${
                        selectedCert.adminChecklist.noOpenConcern ? '#BBF7D0' : '#FECACA'
                      }`,
                    }}>
                    <span style={{ fontSize: '12px', fontWeight: 600 }}>
                      3. No open safety or harassment concerns
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: selectedCert.adminChecklist.noOpenConcern ? '#15803D' : '#DC2626',
                      }}>
                      {selectedCert.adminChecklist.noOpenConcern ? 'PASS' : 'FAIL'}
                    </span>
                  </div>

                  {/* Item 4 */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: selectedCert.adminChecklist.notSuspended ? '#F0FDF4' : '#FEF2F2',
                      border: `1px solid ${
                        selectedCert.adminChecklist.notSuspended ? '#BBF7D0' : '#FECACA'
                      }`,
                    }}>
                    <span style={{ fontSize: '12px', fontWeight: 600 }}>
                      4. Volunteer account active & not suspended
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: selectedCert.adminChecklist.notSuspended ? '#15803D' : '#DC2626',
                      }}>
                      {selectedCert.adminChecklist.notSuspended ? 'PASS' : 'FAIL'}
                    </span>
                  </div>
                </div>

                {/* Override Note Input (Required if any check failed, optional otherwise) */}
                {selectedCert.status === 'requested' && (
                  <div style={{ marginTop: '12px' }}>
                    <label
                      style={{
                        display: 'block',
                        fontSize: '12px',
                        fontWeight: 600,
                        color: 'var(--color-text-secondary)',
                        marginBottom: '4px',
                      }}>
                      Admin Override Note{' '}
                      {(!selectedCert.adminChecklist.hoursMatchLedger ||
                        !selectedCert.adminChecklist.identityVerified ||
                        !selectedCert.adminChecklist.noOpenConcern ||
                        !selectedCert.adminChecklist.notSuspended) && (
                        <span style={{ color: 'var(--color-danger)' }}>(Required to override failed checks)</span>
                      )}
                    </label>
                    <textarea
                      value={overrideNote}
                      onChange={(e) => {
                        setOverrideNote(e.target.value);
                        setOverrideError(null);
                      }}
                      placeholder="Add justification if approving with flagged items..."
                      rows={2}
                      style={{
                        width: '100%',
                        padding: '8px',
                        borderRadius: 'var(--radius-sm)',
                        border: `1px solid ${overrideError ? 'var(--color-danger)' : 'var(--color-border)'}`,
                        fontSize: '12px',
                        fontFamily: 'inherit',
                      }}
                    />
                    {overrideError && (
                      <div style={{ fontSize: '11px', color: 'var(--color-danger)', marginTop: '2px' }}>
                        {overrideError}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Certificate Template Preview */}
              <div style={{ marginBottom: '20px' }}>
                <div className="drawer-section-title">Certificate Layout Preview</div>
                <div
                  style={{
                    border: '2px double #0D5C3A',
                    backgroundColor: '#FFFFFF',
                    padding: '16px',
                    borderRadius: 'var(--radius-panel)',
                    textAlign: 'center',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  }}>
                  <div
                    style={{
                      backgroundColor: '#FEF3C7',
                      color: '#92400E',
                      fontSize: '10px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      display: 'inline-block',
                      borderRadius: '4px',
                      marginBottom: '10px',
                      border: '1px dashed #F59E0B',
                    }}>
                    Sample certificate: not official until approved by TBI
                  </div>

                  <h4 style={{ color: '#0D5C3A', margin: '0 0 2px 0', fontSize: '14px', letterSpacing: '0.5px' }}>
                    TIME BANK OF INDIA
                  </h4>
                  <div style={{ fontSize: '11px', color: '#6B7280', fontStyle: 'italic', marginBottom: '8px' }}>
                    Certificate of Community Service
                  </div>

                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#111827', margin: '6px 0' }}>
                    {selectedCert.volunteerName || 'Volunteer'}
                  </div>

                  <div style={{ fontSize: '11px', color: '#4B5563', lineHeight: 1.5, margin: '6px 0' }}>
                    Recognized for <strong>{Math.round((selectedCert.issuedMinutesSnapshot || selectedCert.hoursAtRequest) / 60)} verified hours</strong> of voluntary assistance to senior citizens.
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: '12px',
                      paddingTop: '8px',
                      borderTop: '1px solid #E5E7EB',
                      fontSize: '10px',
                      color: '#6B7280',
                    }}>
                    <span>No: {selectedCert.certificateNumber || '[Assigned upon approval]'}</span>
                    <span>[Authorised signatory: to be added by TBI]</span>
                  </div>
                </div>
              </div>

              {/* Activity Log */}
              <div style={{ marginBottom: '20px' }}>
                <div className="drawer-section-title">Audit & Activity Log</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {selectedCert.history && selectedCert.history.length > 0 ? (
                    selectedCert.history.map((h) => (
                      <div
                        key={h.id}
                        style={{
                          fontSize: '12px',
                          padding: '6px 10px',
                          backgroundColor: '#F9FAFB',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid #E5E7EB',
                        }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <strong style={{ textTransform: 'capitalize' }}>{h.action}</strong>
                          <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                            {new Date(h.timestamp).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                          By: {h.performedBy} {h.reason ? `· Reason: "${h.reason}"` : ''} {h.note ? `· Note: "${h.note}"` : ''}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                      No activity logged yet.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Drawer Actions Panel */}
            <div className="drawer-actions-panel">
              {selectedCert.status === 'requested' && (
                <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                  <button
                    className="btn-primary"
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => setShowApproveModal(true)}>
                    Approve Certificate
                  </button>
                  <button
                    className="btn-secondary"
                    style={{ flex: 1, justifyContent: 'center', color: 'var(--color-danger)' }}
                    onClick={() => setShowRejectModal(true)}>
                    Reject Claim
                  </button>
                </div>
              )}

              {selectedCert.status === 'approved' && (
                <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                  <button
                    className="btn-primary"
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => handlePrintCertificate(selectedCert)}>
                    Download / Print PDF
                  </button>
                  <button
                    className="btn-secondary"
                    style={{ flex: 1, justifyContent: 'center', color: 'var(--color-danger)' }}
                    onClick={() => setShowRevokeModal(true)}>
                    Revoke Certificate
                  </button>
                </div>
              )}

              {(selectedCert.status === 'rejected' || selectedCert.status === 'revoked') && (
                <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                  <button
                    className="btn-secondary"
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => setSelectedCert(null)}>
                    Close Drawer
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Confirmation Modal: Approve */}
      {showApproveModal && selectedCert && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>Confirm Certificate Issuance</h3>
              <button
                className="drawer-close-btn"
                onClick={() => setShowApproveModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '13px', lineHeight: 1.5, margin: 0 }}>
                Are you sure you want to approve the certificate of service for{' '}
                <strong>{selectedCert.volunteerName}</strong>?
              </p>
              <div
                style={{
                  marginTop: '12px',
                  padding: '10px 12px',
                  backgroundColor: '#F0FDF4',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid #BBF7D0',
                  fontSize: '12px',
                }}>
                An accredited sequential certificate number (e.g. <code>TBI-CERT-2026-0002</code>) will be issued,
                locking <strong>{formatHours(selectedCert.hoursAtRequest)}</strong> into the registry.
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn-secondary btn-sm"
                onClick={() => setShowApproveModal(false)}
                disabled={isSubmitting}>
                Cancel
              </button>
              <button
                className="btn-primary btn-sm"
                onClick={handleApproveSubmit}
                disabled={isSubmitting}>
                {isSubmitting ? 'Issuing...' : 'Confirm Approval'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Reject */}
      {showRejectModal && selectedCert && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: 'var(--color-danger)' }}>
                Reject Certificate Claim
              </h3>
              <button
                className="drawer-close-btn"
                onClick={() => setShowRejectModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '13px', lineHeight: 1.5, margin: 0 }}>
                Reject certificate claim for <strong>{selectedCert.volunteerName}</strong>. The volunteer will receive
                a notification with this reason and can re-apply once requirements are met.
              </p>

              <div style={{ marginTop: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                  Standard Reason:
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {[
                    'Insufficient verified hours',
                    'Please complete 10 hours first',
                    'Identity verification pending',
                    'Open safety concern',
                    'Other',
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      className={`btn-secondary btn-sm ${rejectReasonChip === chip ? 'btn-primary' : ''}`}
                      onClick={() => setRejectReasonChip(chip)}>
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginTop: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Custom note to volunteer (optional):
                </label>
                <textarea
                  value={rejectCustomReason}
                  onChange={(e) => {
                    setRejectCustomReason(e.target.value);
                    setRejectError(null);
                  }}
                  placeholder="Additional explanation sent to the volunteer..."
                  rows={2}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-border)',
                    fontSize: '12px',
                    fontFamily: 'inherit',
                  }}
                />
                {rejectError && (
                  <div style={{ fontSize: '11px', color: 'var(--color-danger)', marginTop: '2px' }}>
                    {rejectError}
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn-secondary btn-sm"
                onClick={() => setShowRejectModal(false)}
                disabled={isSubmitting}>
                Cancel
              </button>
              <button
                className="btn-primary btn-sm"
                style={{ backgroundColor: 'var(--color-danger)', borderColor: 'var(--color-danger)' }}
                onClick={handleRejectSubmit}
                disabled={isSubmitting}>
                {isSubmitting ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Revoke */}
      {showRevokeModal && selectedCert && (
        <div className="modal-overlay" onClick={() => setShowRevokeModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: 'var(--color-danger)' }}>
                Revoke Certificate {selectedCert.certificateNumber}
              </h3>
              <button
                className="drawer-close-btn"
                onClick={() => setShowRevokeModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '13px', lineHeight: 1.5, margin: 0 }}>
                Revoking certificate <strong>{selectedCert.certificateNumber}</strong> issued to{' '}
                <strong>{selectedCert.volunteerName}</strong> will immediately flag it as{' '}
                <strong style={{ color: 'var(--color-danger)' }}>REVOKED</strong> in the public registry.
              </p>

              <div style={{ marginTop: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                  Grounds for Revocation:
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {['Policy violation', 'Disputed ledger hours', 'Issued in error', 'Other'].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      className={`btn-secondary btn-sm ${revokeReasonChip === chip ? 'btn-primary' : ''}`}
                      onClick={() => setRevokeReasonChip(chip)}>
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginTop: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Mandatory Revocation Reason:
                </label>
                <textarea
                  value={revokeCustomReason}
                  onChange={(e) => {
                    setRevokeCustomReason(e.target.value);
                    setRevokeError(null);
                  }}
                  placeholder="Explain why this certificate is being revoked..."
                  rows={2}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${revokeError ? 'var(--color-danger)' : 'var(--color-border)'}`,
                    fontSize: '12px',
                    fontFamily: 'inherit',
                  }}
                />
                {revokeError && (
                  <div style={{ fontSize: '11px', color: 'var(--color-danger)', marginTop: '2px' }}>
                    {revokeError}
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn-secondary btn-sm"
                onClick={() => setShowRevokeModal(false)}
                disabled={isSubmitting}>
                Cancel
              </button>
              <button
                className="btn-primary btn-sm"
                style={{ backgroundColor: 'var(--color-danger)', borderColor: 'var(--color-danger)' }}
                onClick={handleRevokeSubmit}
                disabled={isSubmitting}>
                {isSubmitting ? 'Revoking...' : 'Confirm Revocation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
