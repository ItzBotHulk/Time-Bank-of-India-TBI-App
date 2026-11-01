import React, { useState, useEffect, useMemo, useRef } from 'react';
import type {
  VerificationQueueItem,
  VerificationStatus,
  VerificationMethod,
  UserRole,
  AdminChecklist,
  DocumentAccessLog,
  VerificationHistoryItem,
  VerificationDocument,
} from '../types';
import { adminApi } from '../services/api';

export interface VerificationPageProps {
  isAdminTrustView?: boolean;
  searchQuery?: string;
}

export const maskPhoneNumber = (phone?: string): string => {
  if (!phone) return '+91 98••• ••210';
  const digits = phone.replace(/\D/g, '');
  if (digits.length >= 10) {
    const last3 = digits.slice(-3);
    const first2 = digits.slice(0, 2);
    return `+91 ${first2}••• ••${last3}`;
  }
  return phone;
};

export const VerificationPage: React.FC<VerificationPageProps> = ({
  isAdminTrustView = false,
  searchQuery = '',
}) => {
  // State
  const [queue, setQueue] = useState<VerificationQueueItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'all' | VerificationStatus>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [methodFilter, setMethodFilter] = useState<'all' | VerificationMethod>('all');
  const [localSearch, setLocalSearch] = useState('');
  const [sortBy, setSortBy] = useState<'waiting_desc' | 'submitted_desc' | 'submitted_asc' | 'name_asc'>('waiting_desc');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Selected item for drawer
  const [selectedItem, setSelectedItem] = useState<VerificationQueueItem | null>(null);

  // Drawer Document Reveal & Zoom State
  const [revealedDocs, setRevealedDocs] = useState<Record<string, { revealed: boolean; doc?: VerificationDocument }>>({});
  const [revealModalDocId, setRevealModalDocId] = useState<string | null>(null);
  const [revealReasonChip, setRevealReasonChip] = useState<'Identity check' | 'Re-check' | 'Dispute' | 'Other'>('Identity check');
  const [revealCustomNote, setRevealCustomNote] = useState('');
  const [revealCountdowns, setRevealCountdowns] = useState<Record<string, number>>({});
  const [docZoom, setDocZoom] = useState<Record<string, number>>({});

  // Checklist & Decisions State
  const [checklist, setChecklist] = useState<AdminChecklist>({
    nameMatches: false,
    photoClear: false,
    notExpired: false,
    detailsLegible: false,
  });
  const [overrideNote, setOverrideNote] = useState('');
  const [decisionMode, setDecisionMode] = useState<'idle' | 'resubmit' | 'reject' | 'assisted'>('idle');
  const [resubmitReasonChips, setResubmitReasonChips] = useState<string[]>([]);
  const [resubmitNote, setResubmitNote] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [assistedMode, setAssistedMode] = useState<'phone' | 'in_person'>('phone');
  const [assistedDate, setAssistedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [assistedNote, setAssistedNote] = useState('');
  const [isSubmittingDecision, setIsSubmittingDecision] = useState(false);
  const [decisionFeedback, setDecisionFeedback] = useState<string | null>(null);

  // Activity Logs for Drawer
  const [activityLogs, setActivityLogs] = useState<{
    accessLogs: DocumentAccessLog[];
    history: VerificationHistoryItem[];
  }>({ accessLogs: [], history: [] });

  // Timers ref for countdown auto-hide
  const countdownIntervalRef = useRef<any>(null);

  // Fetch Queue
  const fetchQueue = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const items = await adminApi.getVerificationQueue(isAdminTrustView);
      setQueue(items);
    } catch (err: any) {
      setError(err?.message || 'Failed to load verification queue.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, [isAdminTrustView]);

  // When drawer item changes, reset sub-states & fetch logs
  useEffect(() => {
    if (selectedItem) {
      // Initialize checklist if previously decided, otherwise default
      if (selectedItem.adminChecklist) {
        setChecklist(selectedItem.adminChecklist);
      } else {
        setChecklist({
          nameMatches: false,
          photoClear: false,
          notExpired: false,
          detailsLegible: false,
        });
      }
      setOverrideNote(selectedItem.decisionReason || '');
      setDecisionMode('idle');
      setResubmitReasonChips([]);
      setResubmitNote('');
      setRejectReason('');
      setAssistedNote(selectedItem.assistedNote || '');
      setDecisionFeedback(null);
      setRevealedDocs({});
      setRevealCountdowns({});
      setDocZoom({});

      // Fetch logs
      adminApi.getVerificationLogs(selectedItem.id, isAdminTrustView).then(setActivityLogs).catch(() => {});
    }
  }, [selectedItem?.id, isAdminTrustView]);

  // Countdown timer effect for revealed documents (60s idle auto-hide)
  useEffect(() => {
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);

    countdownIntervalRef.current = setInterval(() => {
      setRevealCountdowns((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const docId of Object.keys(next)) {
          if (next[docId] > 0) {
            next[docId] -= 1;
            changed = true;
            if (next[docId] === 0) {
              // Hide document automatically
              setRevealedDocs((prevDocs) => ({
                ...prevDocs,
                [docId]: { revealed: false },
              }));
            }
          }
        }
        return changed ? next : prev;
      });
    }, 1000);

    return () => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, []);

  // Filtered & Sorted Queue
  const filteredQueue = useMemo(() => {
    const q = (localSearch || searchQuery).trim().toLowerCase();
    return queue.filter((item) => {
      // Scope filter: if unit admin, show only Jaipur Unit items
      if (!isAdminTrustView && item.user?.unitId && item.user.unitId !== 'unit-jaipur-1') {
        return false;
      }

      // Status filter
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;

      // Role filter
      if (roleFilter !== 'all') {
        const roles = item.user?.roles || [item.user?.role || 'volunteer'];
        if (!roles.includes(roleFilter)) return false;
      }

      // Method filter
      if (methodFilter !== 'all' && item.method !== methodFilter) return false;

      // Text search
      if (q) {
        const name = (item.user?.name || '').toLowerCase();
        const phone = (item.user?.phone || '').toLowerCase();
        const locality = (item.user?.locality || '').toLowerCase();
        const pincode = (item.user?.pincode || '').toLowerCase();
        const unitId = (item.user?.unitId || '').toLowerCase();
        if (
          !name.includes(q) &&
          !phone.includes(q) &&
          !locality.includes(q) &&
          !pincode.includes(q) &&
          !unitId.includes(q)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [queue, isAdminTrustView, statusFilter, roleFilter, methodFilter, localSearch, searchQuery]);

  const sortedQueue = useMemo(() => {
    return [...filteredQueue].sort((a, b) => {
      if (sortBy === 'waiting_desc') {
        return (b.waitingHours || 0) - (a.waitingHours || 0);
      }
      if (sortBy === 'submitted_desc') {
        return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
      }
      if (sortBy === 'submitted_asc') {
        return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
      }
      if (sortBy === 'name_asc') {
        return (a.user?.name || '').localeCompare(b.user?.name || '');
      }
      return 0;
    });
  }, [filteredQueue, sortBy]);

  // Pagination
  const totalPages = Math.ceil(sortedQueue.length / pageSize) || 1;
  const paginatedQueue = sortedQueue.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Statistics
  const pendingCount = queue.filter(
    (item) => item.status === 'in_review' || item.status === 'needs_resubmission'
  ).length;
  const inReviewCount = queue.filter((item) => item.status === 'in_review').length;
  const resubmitCount = queue.filter((item) => item.status === 'needs_resubmission').length;
  const verifiedCount = queue.filter((item) => item.status === 'verified').length;

  // Handle Reveal Action
  const handleConfirmReveal = async () => {
    if (!selectedItem || !revealModalDocId) return;
    const docId = revealModalDocId;
    const finalReason = revealCustomNote.trim()
      ? `${revealReasonChip}: ${revealCustomNote.trim()}`
      : revealReasonChip;

    try {
      const res = await adminApi.revealDocument(selectedItem.id, docId, finalReason, isAdminTrustView);
      setRevealedDocs((prev) => ({
        ...prev,
        [docId]: { revealed: true, doc: res.document },
      }));
      setRevealCountdowns((prev) => ({ ...prev, [docId]: 60 }));
      setDocZoom((prev) => ({ ...prev, [docId]: 1 }));
      setRevealModalDocId(null);
      setRevealCustomNote('');

      // Refresh activity log
      const updatedLogs = await adminApi.getVerificationLogs(selectedItem.id, isAdminTrustView);
      setActivityLogs(updatedLogs);
    } catch (err: any) {
      alert(`Could not reveal document: ${err.message}`);
    }
  };

  const handleHideDocument = (docId: string) => {
    setRevealedDocs((prev) => ({
      ...prev,
      [docId]: { revealed: false },
    }));
    setRevealCountdowns((prev) => ({ ...prev, [docId]: 0 }));
  };

  const handleZoom = (docId: string, delta: number) => {
    setDocZoom((prev) => {
      const current = prev[docId] || 1;
      const next = Math.max(0.6, Math.min(2.5, current + delta));
      return { ...prev, [docId]: Math.round(next * 10) / 10 };
    });
  };

  // Decisions
  const allFourChecked =
    checklist.nameMatches &&
    checklist.photoClear &&
    checklist.notExpired &&
    checklist.detailsLegible;
  const canApprove = allFourChecked || overrideNote.trim().length >= 5;

  const handleDecision = async (decision: 'approve' | 'request_resubmission' | 'reject' | 'record_assisted') => {
    if (!selectedItem) return;
    setIsSubmittingDecision(true);
    setDecisionFeedback(null);

    let payload: any = { decision };

    if (decision === 'approve') {
      payload.adminChecklist = checklist;
      if (!allFourChecked) {
        payload.note = overrideNote.trim();
      }
    } else if (decision === 'request_resubmission') {
      const combinedReason = [
        ...resubmitReasonChips,
        resubmitNote.trim(),
      ]
        .filter(Boolean)
        .join(' · ');
      if (!combinedReason) {
        alert('Please specify at least one reason for resubmission.');
        setIsSubmittingDecision(false);
        return;
      }
      payload.reason = combinedReason;
      payload.note = resubmitNote.trim();
    } else if (decision === 'reject') {
      if (!rejectReason.trim()) {
        alert('Please provide a specific reason for rejection.');
        setIsSubmittingDecision(false);
        return;
      }
      payload.reason = rejectReason.trim();
    } else if (decision === 'record_assisted') {
      payload.assistedDetails = {
        date: assistedDate,
        mode: assistedMode,
        note: assistedNote.trim(),
      };
      payload.note = assistedNote.trim();
    }

    try {
      const updated = await adminApi.makeVerificationDecision(selectedItem.id, payload, isAdminTrustView);
      setDecisionFeedback(`Decision saved successfully: ${decision.replace('_', ' ').toUpperCase()}`);

      // Update in local queue
      setQueue((prev) =>
        prev.map((item) =>
          item.id === selectedItem.id
            ? { ...item, status: updated.status, decidedAt: updated.decidedAt, decidedBy: updated.decidedBy }
            : item
        )
      );

      // Update selected item
      setSelectedItem((prev) => (prev ? { ...prev, ...updated } : null));

      // Refresh activity log
      const updatedLogs = await adminApi.getVerificationLogs(selectedItem.id, isAdminTrustView);
      setActivityLogs(updatedLogs);
      setDecisionMode('idle');
    } catch (err: any) {
      alert(`Decision failed: ${err.message}`);
    } finally {
      setIsSubmittingDecision(false);
    }
  };

  const formatWaitingChip = (hours: number = 0) => {
    const text = `${hours} hours waiting`;
    if (hours >= 48) {
      return (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            backgroundColor: '#FEE2E2',
            color: '#991B1B',
            border: '1px solid #F87171',
            borderRadius: '12px',
            padding: '2px 8px',
            fontSize: '11px',
            fontWeight: 700,
          }}
          title="Over 48 hours waiting (Critical SLA)">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          <span>{text}</span>
        </span>
      );
    }
    if (hours >= 24) {
      return (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            backgroundColor: '#FEF3C7',
            color: '#92400E',
            border: '1px solid #FCD34D',
            borderRadius: '12px',
            padding: '2px 8px',
            fontSize: '11px',
            fontWeight: 700,
          }}
          title="Over 24 hours waiting (Attention needed)">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          <span>{text}</span>
        </span>
      );
    }
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          backgroundColor: '#ECFDF5',
          color: '#065F46',
          border: '1px solid #A7F3D0',
          borderRadius: '12px',
          padding: '2px 8px',
          fontSize: '11px',
          fontWeight: 600,
        }}>
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        <span>{text}</span>
      </span>
    );
  };

  const getMethodBadge = (method: VerificationMethod) => {
    switch (method) {
      case 'digilocker_demo':
        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              backgroundColor: '#EFF6FF',
              color: '#1E40AF',
              border: '1px solid #BFDBFE',
              borderRadius: '4px',
              padding: '2px 6px',
              fontSize: '11px',
              fontWeight: 600,
            }}>
            DigiLocker simulated
          </span>
        );
      case 'assisted_by_admin':
        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              backgroundColor: '#F3E8FF',
              color: '#6B21A8',
              border: '1px solid #E9D5FF',
              borderRadius: '4px',
              padding: '2px 6px',
              fontSize: '11px',
              fontWeight: 600,
            }}>
            Assisted
          </span>
        );
      case 'manual_upload':
      default:
        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              backgroundColor: '#F1F5F9',
              color: '#334155',
              border: '1px solid #CBD5E1',
              borderRadius: '4px',
              padding: '2px 6px',
              fontSize: '11px',
              fontWeight: 600,
            }}>
            Manual upload
          </span>
        );
    }
  };

  const getStatusBadge = (status: VerificationStatus) => {
    switch (status) {
      case 'verified':
        return <span className="badge-status active">VERIFIED</span>;
      case 'in_review':
        return <span className="badge-status pending">IN REVIEW</span>;
      case 'needs_resubmission':
        return <span className="badge-status flagged">RESUBMISSION</span>;
      case 'rejected':
        return <span className="badge-status rejected">REJECTED</span>;
      case 'not_started':
      default:
        return <span className="badge-status not_started">NOT STARTED</span>;
    }
  };

  const formatDate = (isoStr?: string) => {
    if (!isoStr) return '—';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Identity Verification Queue</h1>
          <p className="page-description">
            {isAdminTrustView
              ? 'National Trust: Verification records across all 116 units with privacy-safe document inspection.'
              : 'Jaipur Operations Unit: Verify elder care volunteers and community members per DPDP Act 2023.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span
            style={{
              padding: '4px 10px',
              borderRadius: '12px',
              fontSize: '12px',
              fontWeight: 700,
              backgroundColor: isAdminTrustView ? '#FEF3C7' : '#ECFDF5',
              color: isAdminTrustView ? '#92400E' : '#065F46',
              border: `1px solid ${isAdminTrustView ? '#FCD34D' : '#A7F3D0'}`,
            }}>
            {isAdminTrustView ? 'Scope: National Trust (All Units)' : 'Scope: Jaipur Unit (unit-jaipur-1)'}
          </span>
          <button className="btn-secondary btn-sm" onClick={fetchQueue} disabled={isLoading}>
            {isLoading ? 'Refreshing...' : '↻ Refresh Queue'}
          </button>
        </div>
      </div>

      {/* KPI Stats Strip */}
      <div className="kpi-grid" style={{ marginBottom: '16px' }}>
        <div className="kpi-card">
          <span className="kpi-label">Pending Total</span>
          <div className="kpi-number-row">
            <span className="kpi-number">{pendingCount}</span>
            {pendingCount > 0 && <span className="kpi-delta negative">Action required</span>}
          </div>
          <span className="kpi-caption">{inReviewCount} in review · {resubmitCount} resubmissions</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">In Review</span>
          <div className="kpi-number-row">
            <span className="kpi-number">{inReviewCount}</span>
            <span className="kpi-delta positive">Queue active</span>
          </div>
          <span className="kpi-caption">Ready for checklist check</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">Needs Resubmission</span>
          <div className="kpi-number-row">
            <span className="kpi-number">{resubmitCount}</span>
            <span className="kpi-delta flagged">Applicant notified</span>
          </div>
          <span className="kpi-caption">Awaiting new document upload</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">Verified Members</span>
          <div className="kpi-number-row">
            <span className="kpi-number">{verifiedCount}</span>
            <span className="kpi-delta positive">Active in unit</span>
          </div>
          <span className="kpi-caption">Full community access</span>
        </div>
      </div>

      {/* Main Table Panel */}
      <div className="table-panel">
        {/* Toolbar & Filters */}
        <div className="table-toolbar">
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            {/* Status Filter */}
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as any);
                setCurrentPage(1);
              }}
              aria-label="Filter by verification status">
              <option value="all">All Statuses</option>
              <option value="in_review">In Review</option>
              <option value="needs_resubmission">Needs Resubmission</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>

            {/* Role Filter */}
            <select
              className="filter-select"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as any);
                setCurrentPage(1);
              }}
              aria-label="Filter by member role">
              <option value="all">All Roles</option>
              <option value="volunteer">Volunteer</option>
              <option value="senior">Senior Citizen</option>
              <option value="family">Family Member</option>
            </select>

            {/* Method Filter */}
            <select
              className="filter-select"
              value={methodFilter}
              onChange={(e) => {
                setMethodFilter(e.target.value as any);
                setCurrentPage(1);
              }}
              aria-label="Filter by verification method">
              <option value="all">All Methods</option>
              <option value="digilocker_demo">DigiLocker (Simulated)</option>
              <option value="manual_upload">Manual Upload</option>
              <option value="assisted_by_admin">Assisted Verification</option>
            </select>

            {/* Sort Filter */}
            <select
              className="filter-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Sort queue by">
              <option value="waiting_desc">Longest Waiting First</option>
              <option value="submitted_desc">Newest Submission First</option>
              <option value="submitted_asc">Oldest Submission First</option>
              <option value="name_asc">Applicant Name (A-Z)</option>
            </select>
          </div>

          {/* Quick Search */}
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search person, phone, pincode..."
              value={localSearch}
              onChange={(e) => {
                setLocalSearch(e.target.value);
                setCurrentPage(1);
              }}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                minWidth: '220px',
              }}
            />
          </div>
        </div>

        {/* Queue Table */}
        <div className="table-scroll">
          <table className="dense-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>PERSON</th>
                <th>ROLES</th>
                <th>PINCODE & LOCALITY</th>
                <th>METHOD</th>
                <th>SUBMITTED</th>
                <th>WAITING TIME</th>
                <th>STATUS</th>
                {isAdminTrustView && <th>UNIT</th>}
                <th style={{ textAlign: 'right' }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={isAdminTrustView ? 9 : 8} style={{ textAlign: 'center', padding: '32px' }}>
                    <div style={{ color: 'var(--color-text-secondary)', fontSize: '13px' }}>
                      Loading verification queue...
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={isAdminTrustView ? 9 : 8} style={{ textAlign: 'center', padding: '32px' }}>
                    <div style={{ color: 'var(--color-danger)', fontSize: '13px' }}>
                      Error loading queue: {error}
                    </div>
                  </td>
                </tr>
              ) : paginatedQueue.length === 0 ? (
                <tr>
                  <td colSpan={isAdminTrustView ? 9 : 8} style={{ textAlign: 'center', padding: '40px 16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--color-text-muted)' }}>
                        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
                        <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
                      </svg>
                      <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--color-text-primary)' }}>
                        No verification records found
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', maxWidth: '360px' }}>
                        No applicants match the selected status or role filters.
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedQueue.map((item) => {
                  const roles = item.user?.roles || (item.user?.role ? [item.user.role] : ['volunteer']);
                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedItem(item)}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: selectedItem?.id === item.id ? 'var(--color-primary-light)' : undefined,
                      }}>
                      {/* Person */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              backgroundColor: 'var(--color-primary-light)',
                              color: 'var(--color-primary)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '13px',
                              flexShrink: 0,
                            }}>
                            {(item.user?.name || 'U').charAt(0)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '13px' }}>
                              {item.user?.name || 'Applicant'}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)' }}>
                              {maskPhoneNumber(item.user?.phone)}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Roles */}
                      <td>
                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                          {roles.map((r) => (
                            <span
                              key={r}
                              style={{
                                display: 'inline-block',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                fontSize: '10px',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                backgroundColor:
                                  r === 'senior'
                                    ? '#FEF3C7'
                                    : r === 'volunteer'
                                    ? '#E0F2FE'
                                    : '#F3E8FF',
                                color:
                                  r === 'senior'
                                    ? '#92400E'
                                    : r === 'volunteer'
                                    ? '#0369A1'
                                    : '#7E22CE',
                              }}>
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Pincode & Locality */}
                      <td>
                        <div style={{ fontSize: '12px', fontWeight: 500 }}>
                          {item.user?.locality || 'Jaipur Local'}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                          PIN: {item.user?.pincode || '302017'}
                        </div>
                      </td>

                      {/* Method */}
                      <td>{getMethodBadge(item.method)}</td>

                      {/* Submitted */}
                      <td style={{ fontSize: '12px' }}>{formatDate(item.submittedAt)}</td>

                      {/* Waiting Time */}
                      <td>{formatWaitingChip(item.waitingHours)}</td>

                      {/* Status */}
                      <td>{getStatusBadge(item.status)}</td>

                      {/* Unit (Trust View Only) */}
                      {isAdminTrustView && (
                        <td style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                          {item.user?.unitId === 'unit-jaipur-1'
                            ? 'Jaipur Unit'
                            : item.user?.unitId === 'unit-delhi-1'
                            ? 'Delhi South'
                            : item.user?.unitId || 'Jaipur Unit'}
                        </td>
                      )}

                      {/* Action */}
                      <td style={{ textAlign: 'right' }}>
                        <button
                          className="btn-secondary btn-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedItem(item);
                          }}>
                          Review →
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="table-pagination">
          <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
            Showing {sortedQueue.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{' '}
            {Math.min(currentPage * pageSize, sortedQueue.length)} of {sortedQueue.length} applicants
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              className="btn-secondary btn-sm"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}>
              Previous
            </button>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '0 8px',
                fontSize: '12px',
                fontWeight: 600,
              }}>
              Page {currentPage} of {totalPages}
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

      {/* DETAIL DRAWER */}
      {selectedItem && (
        <div className="drawer-backdrop" onClick={() => setSelectedItem(null)}>
          <div className="profile-drawer" onClick={(e) => e.stopPropagation()} style={{ width: '580px', maxWidth: '95vw' }}>
            {/* Drawer Header */}
            <div className="drawer-header">
              <div className="drawer-header-left">
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--color-primary-light)',
                    color: 'var(--color-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '16px',
                  }}>
                  {(selectedItem.user?.name || 'A').charAt(0)}
                </div>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>
                    {selectedItem.user?.name || 'Applicant'}
                  </h3>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                    ID: {selectedItem.id} · User: {selectedItem.userId}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {getStatusBadge(selectedItem.status)}
                <button
                  className="drawer-close-btn"
                  onClick={() => setSelectedItem(null)}
                  aria-label="Close drawer">
                  ✕
                </button>
              </div>
            </div>

            {/* Drawer Scrollable Content */}
            <div className="drawer-content">
              {decisionFeedback && (
                <div
                  style={{
                    backgroundColor: '#ECFDF5',
                    color: '#065F46',
                    border: '1px solid #A7F3D0',
                    padding: '10px 14px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    marginBottom: '16px',
                  }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  <span>{decisionFeedback}</span>
                </div>
              )}

              {/* 1. Profile Summary Card */}
              <div className="panel-card" style={{ marginBottom: '16px' }}>
                <span className="drawer-section-title">Applicant Profile & Unit Context</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginTop: '10px' }}>
                  <div>
                    <span className="profile-field-label">Masked Phone</span>
                    <div style={{ fontSize: '13px', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                      {maskPhoneNumber(selectedItem.user?.phone)}
                    </div>
                  </div>
                  <div>
                    <span className="profile-field-label">Active Role</span>
                    <div style={{ fontSize: '13px', fontWeight: 600, textTransform: 'capitalize' }}>
                      {selectedItem.user?.activeRole || selectedItem.user?.role || 'volunteer'}
                    </div>
                  </div>
                  <div>
                    <span className="profile-field-label">Locality & Pincode</span>
                    <div style={{ fontSize: '13px' }}>
                      {selectedItem.user?.locality || 'Jaipur Local'}, {selectedItem.user?.pincode || '302017'}
                    </div>
                  </div>
                  <div>
                    <span className="profile-field-label">Assigned Unit</span>
                    <div style={{ fontSize: '13px' }}>
                      {selectedItem.user?.unitId === 'unit-jaipur-1'
                        ? 'Jaipur Unit (unit-jaipur-1)'
                        : selectedItem.user?.unitId || 'Jaipur Unit'}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Method, ID Details & Timeline */}
              <div className="panel-card" style={{ marginBottom: '16px' }}>
                <span className="drawer-section-title">Submission & ID Proof</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginTop: '10px' }}>
                  <div>
                    <span className="profile-field-label">Verification Method</span>
                    <div style={{ marginTop: '4px' }}>{getMethodBadge(selectedItem.method)}</div>
                  </div>
                  <div>
                    <span className="profile-field-label">ID Document Type</span>
                    <div style={{ fontSize: '13px', fontWeight: 600, textTransform: 'capitalize' }}>
                      {(selectedItem.idType || 'driving_licence').replace('_', ' ')}
                    </div>
                  </div>
                  <div>
                    <span className="profile-field-label">Masked Number (Last 4)</span>
                    <div style={{ fontSize: '13px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--color-primary)' }}>
                      ••••-••••-{selectedItem.idLast4 || '5566'}
                    </div>
                  </div>
                  <div>
                    <span className="profile-field-label">Waiting Duration</span>
                    <div style={{ marginTop: '4px' }}>{formatWaitingChip(selectedItem.waitingHours)}</div>
                  </div>
                </div>
                <div style={{ marginTop: '10px', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                  Submitted on {formatDate(selectedItem.submittedAt)} · Privacy: Only last 4 digits stored under DPDP Act 2023.
                </div>
              </div>

              {/* 3. Documents Area */}
              <div className="panel-card" style={{ marginBottom: '16px' }}>
                <span className="drawer-section-title">Document Inspection</span>

                {/* Case A: DigiLocker Simulated */}
                {selectedItem.method === 'digilocker_demo' ? (
                  <div
                    style={{
                      marginTop: '12px',
                      backgroundColor: '#EFF6FF',
                      border: '1px solid #BFDBFE',
                      borderRadius: '8px',
                      padding: '14px',
                    }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                      </svg>
                      <strong style={{ fontSize: '13px', color: '#1E40AF' }}>
                        Document received via DigiLocker (simulated)
                      </strong>
                    </div>
                    <p style={{ fontSize: '12px', color: '#1E3A8A', margin: '0 0 10px 0', lineHeight: '1.4' }}>
                      Consent payload verified by mock gateway. Synthetic attributes confirmed by user:
                    </p>
                    <div
                      style={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #DBEAFE',
                        borderRadius: '6px',
                        padding: '10px',
                        fontSize: '12px',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(2, 1fr)',
                        gap: '8px',
                      }}>
                      <div>
                        <span style={{ color: '#64748B', fontSize: '11px' }}>Full Name</span>
                        <div style={{ fontWeight: 600 }}>
                          {selectedItem.digilockerVerifiedPayload?.name || selectedItem.user?.name || 'Applicant'}
                        </div>
                      </div>
                      <div>
                        <span style={{ color: '#64748B', fontSize: '11px' }}>Date of Birth</span>
                        <div style={{ fontWeight: 600 }}>
                          {selectedItem.digilockerVerifiedPayload?.dob || '01-Jan-1980'}
                        </div>
                      </div>
                      <div>
                        <span style={{ color: '#64748B', fontSize: '11px' }}>Document Type</span>
                        <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>
                          {selectedItem.idType.replace('_', ' ')}
                        </div>
                      </div>
                      <div>
                        <span style={{ color: '#64748B', fontSize: '11px' }}>Masked Number</span>
                        <div style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                          XXXX-XXXX-{selectedItem.idLast4}
                        </div>
                      </div>
                    </div>
                    <div style={{ marginTop: '8px', fontSize: '11px', color: '#64748B' }}>
                      Purpose: Time Bank elder care volunteering · Validity: Until revoked
                    </div>
                  </div>
                ) : selectedItem.method === 'assisted_by_admin' ? (
                  /* Case B: Assisted Verification */
                  <div
                    style={{
                      marginTop: '12px',
                      backgroundColor: '#FAF5FF',
                      border: '1px solid #E9D5FF',
                      borderRadius: '8px',
                      padding: '14px',
                    }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                        <circle cx="9" cy="7" r="4"></circle>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                      </svg>
                      <strong style={{ fontSize: '13px', color: '#6B21A8' }}>
                        Assisted Verification Request
                      </strong>
                    </div>
                    <p style={{ fontSize: '12px', color: '#581C87', margin: '0 0 10px 0' }}>
                      Applicant requested assistance from unit coordinator (phone call or home visit).
                    </p>
                    <div style={{ fontSize: '12px', color: '#374151' }}>
                      <strong>Applicant Note:</strong> {selectedItem.assistedNote || 'Requested phone verification assistance.'}
                    </div>
                  </div>
                ) : (
                  /* Case C: Manual Upload with Privacy Blur & Watermarked Reveal */
                  <div style={{ marginTop: '12px' }}>
                    <div
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-text-secondary)',
                        backgroundColor: '#F8FAFC',
                        border: '1px solid var(--color-border)',
                        borderRadius: '6px',
                        padding: '8px 10px',
                        marginBottom: '12px',
                      }}>
                      <strong>Privacy Protection Active:</strong> Document images are blurred by default. Revealing a document requires an explicit reason and is permanently recorded in the access log.
                    </div>

                    {selectedItem.documents && selectedItem.documents.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {selectedItem.documents.map((doc) => {
                          const isRevealed = revealedDocs[doc.id]?.revealed;
                          const activeDoc = revealedDocs[doc.id]?.doc || doc;
                          const countdown = revealCountdowns[doc.id] || 0;
                          const currentZoom = docZoom[doc.id] || 1;

                          return (
                            <div
                              key={doc.id}
                              style={{
                                border: '1px solid var(--color-border)',
                                borderRadius: '8px',
                                padding: '12px',
                                backgroundColor: '#FFFFFF',
                              }}>
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  marginBottom: '8px',
                                }}>
                                <div>
                                  <span style={{ fontWeight: 600, fontSize: '13px', textTransform: 'capitalize' }}>
                                    {doc.side} Side · {doc.fileName}
                                  </span>
                                  <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginLeft: '8px' }}>
                                    ({Math.round((doc.sizeBytes || 102400) / 1024)} KB)
                                  </span>
                                </div>
                                <div>
                                  {isRevealed ? (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                      <span
                                        style={{
                                          fontSize: '11px',
                                          fontWeight: 700,
                                          color: '#DC2626',
                                          backgroundColor: '#FEE2E2',
                                          padding: '2px 6px',
                                          borderRadius: '4px',
                                        }}>
                                        Auto-hide in {countdown}s
                                      </span>
                                      <button
                                        className="btn-secondary btn-sm"
                                        style={{ fontSize: '11px', padding: '2px 6px' }}
                                        onClick={() => handleHideDocument(doc.id)}>
                                        Hide Now
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      className="btn-primary btn-sm"
                                      style={{ fontSize: '11px', padding: '4px 8px' }}
                                      onClick={() => setRevealModalDocId(doc.id)}>
                                      Reveal Document
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Document View Canvas */}
                              <div
                                style={{
                                  position: 'relative',
                                  height: '240px',
                                  backgroundColor: '#0F172A',
                                  borderRadius: '6px',
                                  overflow: 'hidden',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}>
                                {/* Zoom controls (revealed only) */}
                                {isRevealed && (
                                  <div
                                    style={{
                                      position: 'absolute',
                                      top: '8px',
                                      right: '8px',
                                      zIndex: 20,
                                      display: 'flex',
                                      gap: '4px',
                                      backgroundColor: 'rgba(0,0,0,0.6)',
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                    }}>
                                    <button
                                      style={{ color: '#FFF', background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}
                                      onClick={() => handleZoom(doc.id, -0.2)}
                                      title="Zoom Out">
                                      -
                                    </button>
                                    <span style={{ color: '#FFF', fontSize: '11px', minWidth: '32px', textAlign: 'center' }}>
                                      {Math.round(currentZoom * 100)}%
                                    </span>
                                    <button
                                      style={{ color: '#FFF', background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}
                                      onClick={() => handleZoom(doc.id, 0.2)}
                                      title="Zoom In">
                                      +
                                    </button>
                                    <button
                                      style={{ color: '#FFF', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '10px', marginLeft: '4px' }}
                                      onClick={() => setDocZoom((prev) => ({ ...prev, [doc.id]: 1 }))}
                                      title="Reset Zoom">
                                      100%
                                    </button>
                                  </div>
                                )}

                                {/* Image or Simulated Preview */}
                                <div
                                  style={{
                                    transform: isRevealed ? `scale(${currentZoom})` : 'none',
                                    transition: 'transform 0.15s ease',
                                    filter: isRevealed ? 'none' : 'blur(10px)',
                                    userSelect: 'none',
                                    pointerEvents: isRevealed ? 'auto' : 'none',
                                    width: '100%',
                                    height: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}>
                                  {activeDoc.fileData ? (
                                    <img
                                      src={activeDoc.fileData}
                                      alt="ID Document"
                                      style={{ maxWidth: '90%', maxHeight: '90%', objectFit: 'contain' }}
                                    />
                                  ) : (
                                    <div
                                      style={{
                                        width: '320px',
                                        height: '190px',
                                        backgroundColor: '#1E293B',
                                        border: '2px dashed #475569',
                                        borderRadius: '8px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: '#94A3B8',
                                        padding: '16px',
                                        textAlign: 'center',
                                      }}>
                                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '6px' }}>
                                        <rect x="3" y="4" width="18" height="16" rx="2"></rect>
                                        <circle cx="9" cy="10" r="2"></circle>
                                        <line x1="15" y1="8" x2="17" y2="8"></line>
                                        <line x1="15" y1="12" x2="17" y2="12"></line>
                                        <line x1="7" y1="16" x2="17" y2="16"></line>
                                      </svg>
                                      <strong style={{ color: '#F1F5F9', fontSize: '13px' }}>
                                        SAMPLE GOVERNMENT ID: NOT REAL
                                      </strong>
                                      <span style={{ fontSize: '11px', marginTop: '4px' }}>
                                        {selectedItem.idType.toUpperCase()} · XXXX-XXXX-{selectedItem.idLast4}
                                      </span>
                                      <span style={{ fontSize: '10px', marginTop: '6px', color: '#64748B' }}>
                                        Synthetic test asset · Stored in ephemeral mock memory
                                      </span>
                                    </div>
                                  )}
                                </div>

                                {/* Watermark Overlay (Only when revealed) */}
                                {isRevealed && (
                                  <div
                                    style={{
                                      position: 'absolute',
                                      inset: 0,
                                      pointerEvents: 'none',
                                      zIndex: 10,
                                      display: 'flex',
                                      flexDirection: 'column',
                                      justifyContent: 'space-around',
                                      alignItems: 'center',
                                      overflow: 'hidden',
                                      opacity: 0.35,
                                    }}>
                                    {[0, 1, 2].map((i) => (
                                      <div
                                        key={i}
                                        style={{
                                          color: '#EF4444',
                                          fontSize: '12px',
                                          fontWeight: 800,
                                          transform: 'rotate(-25deg)',
                                          whiteSpace: 'nowrap',
                                          textTransform: 'uppercase',
                                          letterSpacing: '1px',
                                        }}>
                                        {isAdminTrustView ? 'TRUST ADMIN AUDIT' : 'JAIPUR UNIT COORDINATOR'} · {formatDate(new Date().toISOString())} · CONFIDENTIAL
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {/* Overlay prompt when blurred */}
                                {!isRevealed && (
                                  <div
                                    style={{
                                      position: 'absolute',
                                      inset: 0,
                                      display: 'flex',
                                      flexDirection: 'column',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      backgroundColor: 'rgba(15, 23, 42, 0.45)',
                                      zIndex: 15,
                                    }}>
                                    <button
                                      className="btn-primary"
                                      style={{ padding: '8px 16px', fontSize: '12px' }}
                                      onClick={() => setRevealModalDocId(doc.id)}>
                                      Click to Reveal & Log Access
                                    </button>
                                    <span style={{ color: '#E2E8F0', fontSize: '11px', marginTop: '8px' }}>
                                      Requires verified reason
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div style={{ marginTop: '8px', fontSize: '11px', color: '#64748B', display: 'flex', justifyContent: 'space-between' }}>
                                <span>Note: Web browsers cannot fully prevent screenshots. All views are logged.</span>
                                <span>No download permitted</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', padding: '12px', backgroundColor: '#F8FAFC', borderRadius: '6px' }}>
                        No document images attached to this record.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 4. Verification Checklist (Only for In Review / Resubmission) */}
              <div className="panel-card" style={{ marginBottom: '16px' }}>
                <span className="drawer-section-title">Verification Checklist</span>
                <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: '4px 0 12px 0' }}>
                  All four criteria must be satisfied to approve, or an explicit admin override note is required.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checklist.nameMatches}
                      onChange={(e) => setChecklist((prev) => ({ ...prev, nameMatches: e.target.checked }))}
                    />
                    <span>Name matches applicant profile exactly ({selectedItem.user?.name})</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checklist.photoClear}
                      onChange={(e) => setChecklist((prev) => ({ ...prev, photoClear: e.target.checked }))}
                    />
                    <span>Photo is clear, unaltered, and face is clearly visible</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checklist.notExpired}
                      onChange={(e) => setChecklist((prev) => ({ ...prev, notExpired: e.target.checked }))}
                    />
                    <span>ID proof is currently valid and not expired</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checklist.detailsLegible}
                      onChange={(e) => setChecklist((prev) => ({ ...prev, detailsLegible: e.target.checked }))}
                    />
                    <span>ID number and address details are clearly legible</span>
                  </label>
                </div>

                {/* Override Note (if any item unchecked) */}
                {!allFourChecked && (
                  <div style={{ marginTop: '12px' }}>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#B45309', marginBottom: '4px' }}>
                      Admin Override Note (Required to approve without all 4 checks)
                    </label>
                    <input
                      type="text"
                      placeholder="Explain why verification is approved despite unchecked items..."
                      value={overrideNote}
                      onChange={(e) => setOverrideNote(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '6px 10px',
                        fontSize: '12px',
                        border: '1px solid #FCD34D',
                        borderRadius: '4px',
                        backgroundColor: '#FFFBEB',
                      }}
                    />
                  </div>
                )}
              </div>

              {/* 5. Sub-Forms for Resubmission, Rejection, Assisted */}
              {decisionMode === 'resubmit' && (
                <div
                  style={{
                    backgroundColor: '#FFFBEB',
                    border: '1px solid #FCD34D',
                    borderRadius: '8px',
                    padding: '14px',
                    marginBottom: '16px',
                  }}>
                  <strong style={{ fontSize: '13px', color: '#92400E' }}>Request Document Resubmission</strong>
                  <p style={{ fontSize: '12px', color: '#B45309', margin: '4px 0 10px 0' }}>
                    Select reasons for resubmission. The applicant will be notified on their mobile app:
                  </p>

                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
                    {[
                      'Photo blurry',
                      'Name mismatch',
                      'Expired ID',
                      'Wrong document side',
                      'Cut off edges',
                      'Glare on number',
                    ].map((chip) => {
                      const selected = resubmitReasonChips.includes(chip);
                      return (
                        <button
                          key={chip}
                          type="button"
                          style={{
                            padding: '4px 8px',
                            borderRadius: '12px',
                            fontSize: '11px',
                            fontWeight: 600,
                            border: '1px solid',
                            borderColor: selected ? '#B45309' : '#FCD34D',
                            backgroundColor: selected ? '#FEF3C7' : '#FFFFFF',
                            color: selected ? '#92400E' : '#78350F',
                            cursor: 'pointer',
                          }}
                          onClick={() => {
                            setResubmitReasonChips((prev) =>
                              selected ? prev.filter((c) => c !== chip) : [...prev, chip]
                            );
                          }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            {selected ? (
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <polyline points="20 6 9 17 4 12"></polyline>
                              </svg>
                            ) : (
                              <span>+</span>
                            )}
                            {chip}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Instructions / Guidance for Applicant
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Please capture the front side of your driving licence in good lighting without flash reflection."
                    value={resubmitNote}
                    onChange={(e) => setResubmitNote(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      fontSize: '12px',
                      border: '1px solid #FCD34D',
                      borderRadius: '4px',
                      marginBottom: '10px',
                    }}
                  />

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="btn-primary"
                      style={{ backgroundColor: '#D97706', borderColor: '#B45309', fontSize: '12px' }}
                      disabled={isSubmittingDecision}
                      onClick={() => handleDecision('request_resubmission')}>
                      {isSubmittingDecision ? 'Sending...' : 'Confirm Resubmission Request'}
                    </button>
                    <button className="btn-secondary btn-sm" onClick={() => setDecisionMode('idle')}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {decisionMode === 'reject' && (
                <div
                  style={{
                    backgroundColor: '#FEF2F2',
                    border: '1px solid #FCA5A5',
                    borderRadius: '8px',
                    padding: '14px',
                    marginBottom: '16px',
                  }}>
                  <strong style={{ fontSize: '13px', color: '#991B1B' }}>Reject Verification Record</strong>
                  <p style={{ fontSize: '12px', color: '#B91C1C', margin: '4px 0 10px 0' }}>
                    Rejection permanently disallows volunteering access for this document. Reason is mandatory:
                  </p>

                  <textarea
                    rows={2}
                    placeholder="Enter explicit reason for rejection (e.g. Ineligible jurisdiction, identity mismatch, forged documentation)..."
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      fontSize: '12px',
                      border: '1px solid #F87171',
                      borderRadius: '4px',
                      marginBottom: '10px',
                    }}
                  />

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="btn-danger btn-sm"
                      disabled={isSubmittingDecision || !rejectReason.trim()}
                      onClick={() => handleDecision('reject')}>
                      {isSubmittingDecision ? 'Rejecting...' : 'Confirm Rejection'}
                    </button>
                    <button className="btn-secondary btn-sm" onClick={() => setDecisionMode('idle')}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {decisionMode === 'assisted' && (
                <div
                  style={{
                    backgroundColor: '#FAF5FF',
                    border: '1px solid #D8B4FE',
                    borderRadius: '8px',
                    padding: '14px',
                    marginBottom: '16px',
                  }}>
                  <strong style={{ fontSize: '13px', color: '#6B21A8' }}>Record Assisted Verification</strong>
                  <p style={{ fontSize: '12px', color: '#7E22CE', margin: '4px 0 10px 0' }}>
                    Record verification completed by coordinator via phone call or direct community visit:
                  </p>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginBottom: '10px' }}>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>
                        Verification Date
                      </label>
                      <input
                        type="date"
                        value={assistedDate}
                        onChange={(e) => setAssistedDate(e.target.value)}
                        style={{ width: '100%', padding: '6px', fontSize: '12px', border: '1px solid #D8B4FE', borderRadius: '4px' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>
                        Verification Mode
                      </label>
                      <select
                        value={assistedMode}
                        onChange={(e) => setAssistedMode(e.target.value as any)}
                        style={{ width: '100%', padding: '6px', fontSize: '12px', border: '1px solid #D8B4FE', borderRadius: '4px' }}>
                        <option value="phone">Phone interview & reference check</option>
                        <option value="in_person">In-person home visit by coordinator</option>
                      </select>
                    </div>
                  </div>

                  <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>
                    Coordinator Verification Notes
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Conducted phone interview; confirmed residence in Sector 4 and cross-referenced Aadhaar last 4 digits."
                    value={assistedNote}
                    onChange={(e) => setAssistedNote(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      fontSize: '12px',
                      border: '1px solid #D8B4FE',
                      borderRadius: '4px',
                      marginBottom: '10px',
                    }}
                  />

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="btn-primary"
                      style={{ backgroundColor: '#7C3AED', borderColor: '#6D28D9', fontSize: '12px' }}
                      disabled={isSubmittingDecision}
                      onClick={() => handleDecision('record_assisted')}>
                      {isSubmittingDecision ? 'Saving...' : 'Save & Verify Applicant'}
                    </button>
                    <button className="btn-secondary btn-sm" onClick={() => setDecisionMode('idle')}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* 6. Activity & Audit Trail */}
              <div className="panel-card">
                <span className="drawer-section-title">Audit Trail & Access History</span>

                {/* Access Logs (Reveals) */}
                <div style={{ marginTop: '10px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                    DOCUMENT ACCESS LOG (WHO, WHEN, REASON)
                  </span>
                  {activityLogs.accessLogs.length === 0 ? (
                    <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                      No documents have been unblurred or revealed yet.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                      {activityLogs.accessLogs.map((log) => (
                        <div
                          key={log.id}
                          style={{
                            padding: '6px 10px',
                            backgroundColor: '#F8FAFC',
                            border: '1px solid var(--color-border)',
                            borderRadius: '4px',
                            fontSize: '11px',
                          }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                <circle cx="12" cy="12" r="3"></circle>
                              </svg>
                              {log.adminName || log.adminId} viewed doc
                            </span>
                            <span style={{ color: 'var(--color-text-muted)' }}>{formatDate(log.viewedAt)}</span>
                          </div>
                          <div style={{ color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                            <strong>Reason:</strong> {log.reason}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Status Transitions */}
                <div style={{ marginTop: '14px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                    STATUS TRANSITIONS & DECISION LOG
                  </span>
                  {activityLogs.history.length === 0 ? (
                    <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                      Initial submission pending review.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                      {activityLogs.history.map((hist) => (
                        <div
                          key={hist.id}
                          style={{
                            padding: '6px 10px',
                            backgroundColor: '#FFFFFF',
                            border: '1px solid var(--color-border)',
                            borderRadius: '4px',
                            fontSize: '11px',
                          }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                            <span style={{ textTransform: 'capitalize' }}>
                              {hist.action.replace('_', ' ')}: {hist.fromStatus || 'start'} → {hist.toStatus}
                            </span>
                            <span style={{ color: 'var(--color-text-muted)' }}>{formatDate(hist.timestamp)}</span>
                          </div>
                          <div style={{ color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                            By: {hist.performedBy}
                            {hist.reason && <span> · Reason: {hist.reason}</span>}
                            {hist.note && <span> · Note: {hist.note}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Drawer Actions Panel */}
            <div className="drawer-actions-panel">
              {decisionMode === 'idle' ? (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', width: '100%', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {/* Approve Button */}
                    <button
                      className="btn-primary"
                      disabled={!canApprove || selectedItem.status === 'verified' || isSubmittingDecision}
                      title={
                        !canApprove
                          ? 'Check all 4 checklist items or provide an override note to approve'
                          : undefined
                      }
                      onClick={() => handleDecision('approve')}>
                      {isSubmittingDecision ? 'Saving...' : 'Approve Verification'}
                    </button>

                    {/* Resubmit Button */}
                    <button
                      className="btn-secondary"
                      onClick={() => setDecisionMode('resubmit')}
                      disabled={isSubmittingDecision}>
                      Request Resubmission
                    </button>

                    {/* Assisted Button */}
                    <button
                      className="btn-secondary"
                      onClick={() => setDecisionMode('assisted')}
                      disabled={isSubmittingDecision}>
                      Record Assisted
                    </button>
                  </div>

                  {/* Reject Button */}
                  <button
                    className="btn-danger btn-sm"
                    onClick={() => setDecisionMode('reject')}
                    disabled={isSubmittingDecision || selectedItem.status === 'rejected'}>
                    Reject
                  </button>
                </div>
              ) : (
                <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                  Action sub-form active above. Complete or cancel the form to proceed.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* REVEAL CONFIRMATION MODAL */}
      {revealModalDocId && selectedItem && (
        <div className="modal-overlay" onClick={() => setRevealModalDocId(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '460px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>
                Audit Required: Reveal Document
              </h3>
              <button
                className="drawer-close-btn"
                onClick={() => setRevealModalDocId(null)}
                aria-label="Close modal">
                ✕
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: 0, lineHeight: '1.4' }}>
                Per DPDP Act 2023 compliance, all document reveals are immutably logged with your administrative identity, timestamp, and purpose.
              </p>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                  Select Audit Reason:
                </label>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {(['Identity check', 'Re-check', 'Dispute', 'Other'] as const).map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      style={{
                        padding: '4px 10px',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: 600,
                        border: '1px solid',
                        borderColor: revealReasonChip === chip ? 'var(--color-primary)' : 'var(--color-border)',
                        backgroundColor:
                          revealReasonChip === chip ? 'var(--color-primary-light)' : '#FFFFFF',
                        color:
                          revealReasonChip === chip ? 'var(--color-primary)' : 'var(--color-text-primary)',
                        cursor: 'pointer',
                      }}
                      onClick={() => setRevealReasonChip(chip)}>
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Additional Audit Note (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Cross-checking driving licence number with name record"
                  value={revealCustomNote}
                  onChange={(e) => setRevealCustomNote(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 10px',
                    fontSize: '12px',
                    border: '1px solid var(--color-border)',
                    borderRadius: '4px',
                  }}
                />
              </div>

              <div
                style={{
                  fontSize: '11px',
                  color: '#92400E',
                  backgroundColor: '#FEF3C7',
                  border: '1px solid #FCD34D',
                  padding: '8px',
                  borderRadius: '4px',
                }}>
                <strong>Notice:</strong> Document viewer will automatically re-hide after 60 seconds of idle time. Direct file download is disabled.
              </div>
            </div>
            <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button className="btn-secondary" onClick={() => setRevealModalDocId(null)}>
                Cancel
              </button>
              <button className="btn-primary" onClick={handleConfirmReveal}>
                Confirm & Log Reveal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
