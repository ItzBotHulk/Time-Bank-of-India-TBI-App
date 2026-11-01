import React, { useState, useMemo, useEffect } from 'react';
import type { User, UserRole, UserStatus, BackgroundCheckStatus, ActivityLogItem } from '../types';
import { adminApi } from '../services/api';

export interface MembersPageProps {
  searchQuery?: string;
  isAdminTrustView?: boolean;
}

const INITIAL_MEMBERS: User[] = [
  {
    id: 'u-vol-1',
    name: 'Riya Sharma',
    phone: '+91 98765 43210',
    role: 'volunteer',
    verificationStatus: 'verified',
    language: 'en',
    unitId: 'unit-jaipur-1',
    status: 'active',
    joinedDate: '12 Aug 2026',
    address: 'Sector 4, Malviya Nagar, Jaipur',
    rating: 5.0,
    reviewsCount: 18,
    emergencyContact: {
      name: 'Sanjay Sharma',
      relation: 'Father',
      phone: '+91 98765 00001',
    },
    linkedMembers: [
      { name: 'Asha Devi', role: 'Senior Citizen', relation: 'Care Partner' },
    ],
    visitHistory: [
      { id: 'v-101', date: '28 Oct 2026', service: 'Company Visit', partnerName: 'Asha Devi', durationHours: 2, rating: 5 },
      { id: 'v-102', date: '24 Oct 2026', service: 'Hospital Visit', partnerName: 'R. Kumar', durationHours: 3, rating: 5 },
      { id: 'v-103', date: '18 Oct 2026', service: 'Company Visit', partnerName: 'Asha Devi', durationHours: 2, rating: 5 },
    ],
    verification: {
      phoneVerified: true,
      idProofVerified: true,
      idProofDocType: 'Aadhaar Card (Copy on File)',
      addressVerified: true,
      backgroundCheckStatus: 'cleared',
      backgroundCheckNotes: 'Local unit verified; prototype background check cleared.',
    },
    activityLog: [
      {
        id: 'act-1',
        timestamp: '14 Aug 2026, 11:30 AM',
        adminName: 'Sunil Verma',
        action: 'Member Approved',
        notes: 'Document verification and phone interview completed.',
      },
      {
        id: 'act-2',
        timestamp: '16 Aug 2026, 04:15 PM',
        adminName: 'Sunil Verma',
        action: 'Background Check Cleared',
        notes: 'Prototype verification verified with local references.',
      },
    ],
  },
  {
    id: 'u-sen-1',
    name: 'Asha Devi',
    phone: '+91 98290 12345',
    role: 'senior',
    language: 'hi',
    unitId: 'unit-jaipur-1',
    status: 'active',
    joinedDate: '04 Jul 2026',
    address: '14-B, Doctors Colony, Bapu Nagar, Jaipur',
    emergencyContact: {
      name: 'Vikram Devi',
      relation: 'Son',
      phone: '+91 98111 22334',
    },
    linkedMembers: [
      { name: 'Vikram Devi', role: 'Family Member', relation: 'Son (Delhi)' },
      { name: 'Riya Sharma', role: 'Volunteer', relation: 'Companion Volunteer' },
    ],
    visitHistory: [
      { id: 'v-104', date: '28 Oct 2026', service: 'Company Visit', partnerName: 'Riya Sharma', durationHours: 2, rating: 5 },
      { id: 'v-105', date: '12 Oct 2026', service: 'Company Visit', partnerName: 'Riya Sharma', durationHours: 2, rating: 5 },
    ],
    verification: {
      phoneVerified: true,
      idProofVerified: true,
      idProofDocType: 'Voter ID (Senior Citizen Card)',
      addressVerified: true,
      backgroundCheckStatus: 'cleared',
    },
    activityLog: [
      {
        id: 'act-3',
        timestamp: '05 Jul 2026, 10:00 AM',
        adminName: 'Sunil Verma',
        action: 'Senior Enrolled',
        notes: 'Enrolled via family request with explicit DPDP consent.',
      },
    ],
  },
  {
    id: 'u-vol-2',
    name: 'Amit Patel',
    phone: '+91 98290 44556',
    role: 'volunteer',
    language: 'hi',
    unitId: 'unit-jaipur-1',
    status: 'active',
    joinedDate: '01 Sep 2026',
    address: '22 Godam, Jaipur',
    rating: 4.9,
    reviewsCount: 12,
    emergencyContact: {
      name: 'Meena Patel',
      relation: 'Spouse',
      phone: '+91 98290 99999',
    },
    verification: {
      phoneVerified: true,
      idProofVerified: true,
      idProofDocType: 'Driving License',
      addressVerified: true,
      backgroundCheckStatus: 'cleared',
    },
    activityLog: [
      {
        id: 'act-4',
        timestamp: '02 Sep 2026, 03:00 PM',
        adminName: 'Sunil Verma',
        action: 'Volunteer Approved',
        notes: 'Orientation attended.',
      },
    ],
  },
  {
    id: 'u-vol-3',
    name: 'Pooja Sen',
    phone: '+91 98765 88990',
    role: 'volunteer',
    language: 'en',
    unitId: 'unit-jaipur-1',
    status: 'pending',
    joinedDate: '27 Oct 2026',
    address: 'Vaishali Nagar, Jaipur',
    emergencyContact: {
      name: 'Karan Sen',
      relation: 'Brother',
      phone: '+91 98765 77777',
    },
    verification: {
      phoneVerified: true,
      idProofVerified: false,
      idProofDocType: 'Pending Upload',
      addressVerified: true,
      backgroundCheckStatus: 'in_progress',
      backgroundCheckNotes: 'Application received; ID proof verification requested.',
    },
    activityLog: [
      {
        id: 'act-5',
        timestamp: '27 Oct 2026, 06:12 PM',
        adminName: 'Sunil Verma',
        action: 'Application Submitted',
        notes: 'Online onboarding submitted by volunteer.',
      },
      {
        id: 'act-6',
        timestamp: '28 Oct 2026, 09:30 AM',
        adminName: 'Sunil Verma',
        action: 'Background Check Requested',
        notes: 'Prototype verification workflow initiated.',
      },
    ],
  },
  {
    id: 'u-sen-2',
    name: 'Rajesh Kumar',
    phone: '+91 98290 99887',
    role: 'senior',
    language: 'hi',
    unitId: 'unit-jaipur-1',
    status: 'active',
    joinedDate: '15 Aug 2026',
    address: 'Plot 18, JLN Marg, Jaipur',
    emergencyContact: {
      name: 'Sunita Kumar',
      relation: 'Daughter',
      phone: '+91 98290 88888',
    },
    verification: {
      phoneVerified: true,
      idProofVerified: true,
      idProofDocType: 'Pension Passbook',
      addressVerified: true,
      backgroundCheckStatus: 'cleared',
    },
  },
  {
    id: 'u-fam-1',
    name: 'Vikram Devi',
    phone: '+91 98111 22334',
    role: 'family',
    language: 'en',
    unitId: 'unit-jaipur-1',
    status: 'active',
    joinedDate: '04 Jul 2026',
    address: 'GK-2, New Delhi (Managing for Jaipur Unit)',
    linkedMembers: [
      { name: 'Asha Devi', role: 'Senior Citizen', relation: 'Mother' },
    ],
    verification: {
      phoneVerified: true,
      idProofVerified: true,
      idProofDocType: 'Aadhaar Card',
      addressVerified: true,
      backgroundCheckStatus: 'cleared',
    },
  },
  {
    id: 'u-vol-4',
    name: 'Dr. Ramesh Meena',
    phone: '+91 98290 11447',
    role: 'volunteer',
    language: 'hi',
    unitId: 'unit-jaipur-1',
    status: 'pending',
    joinedDate: '28 Oct 2026',
    address: 'C-Scheme, Jaipur',
    verification: {
      phoneVerified: true,
      idProofVerified: true,
      idProofDocType: 'Medical Council ID',
      addressVerified: true,
      backgroundCheckStatus: 'not_started',
    },
  },
  {
    id: 'u-vol-delhi-1',
    name: 'Nitin Kapoor',
    phone: '+91 98101 22334',
    role: 'volunteer',
    verificationStatus: 'verified',
    language: 'en',
    unitId: 'unit-delhi-1',
    status: 'active',
    joinedDate: '10 Sep 2026',
    address: 'Connaught Place, New Delhi',
    verification: {
      phoneVerified: true,
      idProofVerified: true,
      idProofDocType: 'Aadhaar Card',
      addressVerified: true,
      backgroundCheckStatus: 'cleared',
    },
  },
  {
    id: 'u-vol-ravi',
    name: 'Ravi Kumar',
    phone: '+91 98290 88771',
    role: 'volunteer',
    roles: ['volunteer'],
    activeRole: 'volunteer',
    verificationStatus: 'needs_resubmission',
    language: 'en',
    unitId: 'unit-jaipur-1',
    locality: 'Malviya Nagar',
    pincode: '302017',
    status: 'pending',
    joinedDate: '26 Oct 2026',
    address: 'Sector 4, Malviya Nagar, Jaipur',
    verification: {
      phoneVerified: true,
      idProofVerified: false,
      idProofDocType: 'Driving Licence',
      addressVerified: true,
      backgroundCheckStatus: 'in_progress',
    },
  },
  {
    id: 'u-sen-meena',
    name: 'Meena Patel',
    phone: '+91 98290 55442',
    role: 'senior',
    roles: ['senior'],
    activeRole: 'senior',
    verificationStatus: 'in_review',
    language: 'hi',
    unitId: 'unit-jaipur-1',
    locality: 'Bapu Nagar',
    pincode: '302015',
    status: 'pending',
    joinedDate: '27 Oct 2026',
    address: 'Bapu Nagar, Jaipur',
    verification: {
      phoneVerified: true,
      idProofVerified: false,
      idProofDocType: 'Voter ID',
      addressVerified: true,
      backgroundCheckStatus: 'in_progress',
    },
  },
  {
    id: 'u-vol-sen-dual',
    name: 'Kailash Sharma',
    phone: '+91 98290 33221',
    role: 'volunteer',
    roles: ['senior', 'volunteer'],
    activeRole: 'volunteer',
    verificationStatus: 'verified',
    language: 'hi',
    unitId: 'unit-jaipur-1',
    locality: 'Vaishali Nagar',
    pincode: '302021',
    status: 'active',
    joinedDate: '10 Aug 2026',
    address: 'Block C, Vaishali Nagar, Jaipur',
    verification: {
      phoneVerified: true,
      idProofVerified: true,
      idProofDocType: 'Aadhaar Card',
      addressVerified: true,
      backgroundCheckStatus: 'cleared',
    },
  },
];

// Mask phone to never expose full number (e.g. +91 98••• ••210)
export const maskPhoneNumber = (phone: string): string => {
  const digits = phone.replace(/\D/g, '');
  if (digits.length >= 10) {
    const last3 = digits.slice(-3);
    const first2 = digits.slice(0, 2);
    return `+91 ${first2}••• ••${last3}`;
  }
  return '+91 98••• ••210';
};

export const MembersPage: React.FC<MembersPageProps> = ({
  searchQuery = '',
  isAdminTrustView = false,
}) => {
  const [members, setMembers] = useState<User[]>(INITIAL_MEMBERS);

  useEffect(() => {
    adminApi.getMembers().then((liveMembers) => {
      if (liveMembers && liveMembers.length > 0) {
        setMembers((prev) => {
          const map = new Map<string, User>();
          prev.forEach((m) => map.set(m.id, m));
          liveMembers.forEach((m) => {
            const existing = map.get(m.id);
            map.set(m.id, { ...existing, ...m });
          });
          return Array.from(map.values());
        });
      }
    }).catch(() => {});
  }, [isAdminTrustView]);
  const [selectedMember, setSelectedMember] = useState<User | null>(null);
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | UserStatus>('all');
  const [sortField, setSortField] = useState<'name' | 'role' | 'joinedDate' | 'status'>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [actionNotes, setActionNotes] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  // Unit scoping: unit admin sees only Jaipur Unit ('unit-jaipur-1').
  // Trust admin view toggles all units.
  const scopedMembers = useMemo(() => {
    return members.filter((m) => {
      if (!isAdminTrustView && m.unitId !== 'unit-jaipur-1') {
        return false;
      }
      if (roleFilter !== 'all' && m.role !== roleFilter) return false;
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          m.name.toLowerCase().includes(q) ||
          m.role.toLowerCase().includes(q) ||
          (m.address && m.address.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [members, isAdminTrustView, roleFilter, statusFilter, searchQuery]);

  // Sorting
  const sortedMembers = useMemo(() => {
    return [...scopedMembers].sort((a, b) => {
      let valA = a[sortField] || '';
      let valB = b[sortField] || '';
      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [scopedMembers, sortField, sortAsc]);

  // Pagination
  const totalPages = Math.ceil(sortedMembers.length / pageSize) || 1;
  const paginatedMembers = sortedMembers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleSort = (field: 'name' | 'role' | 'joinedDate' | 'status') => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  // Admin Drawer Actions
  const handlePerformAction = (
    action: string,
    newStatus?: UserStatus,
    newBgStatus?: BackgroundCheckStatus
  ) => {
    if (!selectedMember) return;

    const logEntry: ActivityLogItem = {
      id: `act-${Date.now()}`,
      timestamp: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      adminName: 'Sunil Verma (Coordinator)',
      action,
      notes: actionNotes.trim() || 'Status updated via operations console.',
    };

    setMembers((prev) =>
      prev.map((m) => {
        if (m.id === selectedMember.id) {
          const updated: User = {
            ...m,
            status: newStatus !== undefined ? newStatus : m.status,
            verification: {
              phoneVerified: m.verification?.phoneVerified ?? true,
              idProofVerified: m.verification?.idProofVerified ?? true,
              idProofDocType: m.verification?.idProofDocType ?? 'Aadhaar Card',
              addressVerified: m.verification?.addressVerified ?? true,
              backgroundCheckStatus:
                newBgStatus !== undefined
                  ? newBgStatus
                  : m.verification?.backgroundCheckStatus ?? 'not_started',
              backgroundCheckNotes:
                actionNotes.trim() || m.verification?.backgroundCheckNotes,
            },
            activityLog: [logEntry, ...(m.activityLog || [])],
          };
          setSelectedMember(updated);
          return updated;
        }
        return m;
      })
    );

    setActionNotes('');
  };

  return (
    <div>
      {/* Header and Filter Toolbar */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Members & Verification Registry</h1>
          <p className="page-description">
            {isAdminTrustView
              ? 'National membership roster across all local units'
              : 'Jaipur Unit volunteer screening, senior enrollments, and background checks'}
          </p>
        </div>
      </div>

      <div className="table-panel">
        {/* Table Filters & Toolbar */}
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--color-text-muted)' }}>
              Filter by Role:
            </span>
            <select
              className="table-filter-select"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as any);
                setCurrentPage(1);
              }}>
              <option value="all">All Roles</option>
              <option value="volunteer">Volunteers</option>
              <option value="senior">Senior Citizens</option>
              <option value="family">Family Members</option>
            </select>

            <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--color-text-muted)', marginLeft: '12px' }}>
              Status:
            </span>
            <select
              className="table-filter-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as any);
                setCurrentPage(1);
              }}>
              <option value="all">All Statuses</option>
              <option value="pending">Pending Approvals</option>
              <option value="active">Active Members</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>

          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
            Showing <strong>{sortedMembers.length}</strong> members
          </div>
        </div>

        {/* Data Table */}
        <div className="table-scroll">
          <table className="dense-table">
            <thead>
              <tr>
                <th onClick={() => handleSort('name')}>
                  MEMBER {sortField === 'name' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('role')}>
                  ROLE {sortField === 'role' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th>MASKED PHONE</th>
                <th>UNIT</th>
                <th onClick={() => handleSort('joinedDate')}>
                  JOINED {sortField === 'joinedDate' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th>BG CHECK</th>
                <th>VERIFICATION</th>
                <th onClick={() => handleSort('status')}>
                  STATUS {sortField === 'status' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th style={{ textAlign: 'right' }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {paginatedMembers.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '32px', color: 'var(--color-text-muted)' }}>
                    No members match your filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedMembers.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => setSelectedMember(m)}
                    style={{ cursor: 'pointer' }}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setSelectedMember(m);
                    }}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--color-primary-light)',
                            color: 'var(--color-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: '700',
                            fontSize: '12px',
                          }}>
                          {m.name.charAt(0)}
                        </div>
                        <div>
                          <div style={{ fontWeight: '600' }}>{m.name}</div>
                          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                            {m.id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span style={{ textTransform: 'capitalize', fontWeight: '500' }}>
                        {m.role}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                      {maskPhoneNumber(m.phone)}
                    </td>
                    <td style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                      {m.unitId === 'unit-jaipur-1' ? 'Jaipur' : m.unitId}
                    </td>
                    <td style={{ fontSize: '12px' }}>{m.joinedDate || 'Aug 2026'}</td>
                    <td>
                      <span
                        className={`badge-status ${
                          m.verification?.backgroundCheckStatus || 'not_started'
                        }`}>
                        {m.verification?.backgroundCheckStatus === 'cleared'
                          ? 'Cleared'
                          : m.verification?.backgroundCheckStatus === 'in_progress'
                          ? 'In Progress'
                          : m.verification?.backgroundCheckStatus === 'flagged'
                          ? 'Flagged'
                          : 'Not Started'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge-status ${
                          m.verificationStatus === 'verified'
                            ? 'active'
                            : m.verificationStatus === 'in_review'
                            ? 'pending'
                            : m.verificationStatus === 'needs_resubmission'
                            ? 'flagged'
                            : m.verificationStatus === 'rejected'
                            ? 'rejected'
                            : 'not_started'
                        }`}>
                        {m.verificationStatus === 'verified'
                          ? 'Verified'
                          : m.verificationStatus === 'in_review'
                          ? 'In Review'
                          : m.verificationStatus === 'needs_resubmission'
                          ? 'Resubmit'
                          : m.verificationStatus === 'rejected'
                          ? 'Rejected'
                          : 'Not Started'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge-status ${m.status}`}>
                        {m.status.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn-secondary btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedMember(m);
                        }}>
                        Profile →
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="table-pagination">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="pagination-controls">
            <button
              className="btn-secondary btn-sm"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}>
              Previous
            </button>
            <button
              className="btn-secondary btn-sm"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}>
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Slide-over Profile Drawer (Figma / WP3 Spec) */}
      {selectedMember && (
        <div className="drawer-backdrop" onClick={() => setSelectedMember(null)}>
          <div className="profile-drawer" onClick={(e) => e.stopPropagation()}>
            {/* Drawer Header */}
            <div className="drawer-header">
              <div className="drawer-header-left">
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--color-primary-light)',
                    color: 'var(--color-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: '800',
                    fontSize: '16px',
                  }}>
                  {selectedMember.name.charAt(0)}
                </div>
                <div>
                  <h3 style={{ fontSize: '15px', fontWeight: '800' }}>
                    {selectedMember.name}
                  </h3>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <span className={`badge-status ${selectedMember.status}`}>
                      {selectedMember.status.toUpperCase()}
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                      • {selectedMember.role.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
              <button
                className="drawer-close-btn"
                onClick={() => setSelectedMember(null)}
                aria-label="Close drawer">
                ✕
              </button>
            </div>

            {/* Drawer Scrollable Content */}
            <div className="drawer-content">
              {/* Member Basic Profile & Masked Contact */}
              <div>
                <div className="drawer-section-title">Identity & Membership</div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '12px',
                    padding: '12px',
                    backgroundColor: 'var(--color-background)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-border)',
                  }}>
                  <div>
                    <span className="receipt-item-label">Joined Date</span>
                    <div style={{ fontWeight: '600' }}>{selectedMember.joinedDate || 'Aug 2026'}</div>
                  </div>
                  <div>
                    <span className="receipt-item-label">Operational Unit</span>
                    <div style={{ fontWeight: '600' }}>
                      {selectedMember.unitId === 'unit-jaipur-1' ? 'Jaipur Operations Unit' : selectedMember.unitId}
                    </div>
                  </div>
                  <div>
                    <span className="receipt-item-label">Masked Phone</span>
                    <div style={{ fontFamily: 'var(--font-mono)', fontWeight: '700' }}>
                      {maskPhoneNumber(selectedMember.phone)}
                    </div>
                  </div>
                  <div>
                    <span className="receipt-item-label">Service Rating</span>
                    <div style={{ fontWeight: '700', color: 'var(--color-accent-dark)' }}>
                      {selectedMember.rating ? `${selectedMember.rating} / 5.0 (${selectedMember.reviewsCount} reviews)` : '5.0 / 5.0 (New)'}
                    </div>
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <span className="receipt-item-label">Registered Address</span>
                    <div style={{ fontWeight: '500', color: 'var(--color-text-secondary)' }}>
                      {selectedMember.address || 'Jaipur, Rajasthan'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Trusted Circle (Privacy by design: Count only, never contact details) */}
              <div>
                <div className="drawer-section-title">Trusted Circle</div>
                <div
                  style={{
                    padding: '10px 14px',
                    backgroundColor: 'var(--color-background)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--color-primary)' }}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                    <div>
                      <div style={{ fontWeight: '700', fontSize: '13px' }}>
                        {selectedMember.trustedCircleCount ?? (selectedMember.emergencyContact ? 1 : 0)} Contacts Registered
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                        Configured to receive emergency SOS alerts
                      </div>
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: '11px',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      backgroundColor: '#eff6ff',
                      color: '#1d4ed8',
                      fontWeight: 600,
                    }}>
                    Active Circle
                  </span>
                </div>
                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px', lineHeight: 1.4 }}>
                  Privacy by Design: Contact details are strictly private to the member and are never visible to admins.
                </div>
              </div>

              {/* Linked Members */}
              {selectedMember.linkedMembers && selectedMember.linkedMembers.length > 0 && (
                <div>
                  <div className="drawer-section-title">Linked Family / Senior Citizen</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {selectedMember.linkedMembers.map((lm, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '10px 12px',
                          backgroundColor: 'var(--color-background)',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--color-border)',
                          display: 'flex',
                          justifyContent: 'space-between',
                        }}>
                        <div>
                          <div style={{ fontWeight: '700' }}>{lm.name}</div>
                          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{lm.role}</div>
                        </div>
                        <span style={{ fontSize: '12px', color: 'var(--color-primary)', fontWeight: '600' }}>
                          {lm.relation}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Verification Checklist */}
              <div>
                <div className="drawer-section-title">Verification Checklist</div>
                <div className="checklist-group">
                  <div className="checklist-row">
                    <div>
                      <div style={{ fontWeight: '600' }}>Mobile Phone Verification</div>
                      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                        Direct OTP authentication during registration
                      </div>
                    </div>
                    <span style={{ color: 'var(--color-success)', fontWeight: '700', fontSize: '12px' }}>
                      Phone Verified
                    </span>
                  </div>

                  <div className="checklist-row">
                    <div>
                      <div style={{ fontWeight: '600' }}>Government ID Document</div>
                      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                        {selectedMember.verification?.idProofDocType || 'Aadhaar Card (Placeholder)'}
                      </div>
                    </div>
                    <span style={{ color: selectedMember.verification?.idProofVerified ? 'var(--color-success)' : 'var(--color-warning)', fontWeight: '700', fontSize: '12px' }}>
                      {selectedMember.verification?.idProofVerified ? 'Verified on File' : 'Pending Review'}
                    </span>
                  </div>

                  <div className="checklist-row">
                    <div>
                      <div style={{ fontWeight: '600' }}>Residential Address Proof</div>
                      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                        Geographic alignment within Jaipur Unit
                      </div>
                    </div>
                    <span style={{ color: 'var(--color-success)', fontWeight: '700', fontSize: '12px' }}>
                      Address Confirmed
                    </span>
                  </div>

                  <div className="checklist-row">
                    <div>
                      <div style={{ fontWeight: '600' }}>Background Verification</div>
                      <div className="prototype-notice-pill">
                        Prototype verification workflow · Police check is simulated
                      </div>
                    </div>
                    <span
                      className={`badge-status ${
                        selectedMember.verification?.backgroundCheckStatus || 'not_started'
                      }`}>
                      {selectedMember.verification?.backgroundCheckStatus?.toUpperCase() || 'NOT STARTED'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Recent Visit Logs */}
              {selectedMember.visitHistory && selectedMember.visitHistory.length > 0 && (
                <div>
                  <div className="drawer-section-title">Service Visit History</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {selectedMember.visitHistory.map((vh) => (
                      <div
                        key={vh.id}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--color-border)',
                          backgroundColor: 'var(--color-background)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: '12px',
                        }}>
                        <div>
                          <div style={{ fontWeight: '700' }}>
                            {vh.service} with {vh.partnerName}
                          </div>
                          <div style={{ color: 'var(--color-text-muted)', fontSize: '11px' }}>{vh.date}</div>
                        </div>
                        <span style={{ fontWeight: '700', color: 'var(--color-primary)' }}>
                          +{vh.durationHours} hrs
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Activity Log */}
              <div>
                <div className="drawer-section-title">Audit Activity Log</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {(selectedMember.activityLog || []).map((log) => (
                    <div
                      key={log.id}
                      style={{
                        padding: '8px 10px',
                        backgroundColor: '#FAFBFB',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--color-border)',
                        fontSize: '12px',
                      }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                        <strong style={{ color: 'var(--color-text-primary)' }}>{log.action}</strong>
                        <span style={{ color: 'var(--color-text-muted)', fontSize: '11px' }}>
                          {log.timestamp}
                        </span>
                      </div>
                      <div style={{ color: 'var(--color-text-secondary)', fontSize: '11px' }}>
                        Admin: {log.adminName}
                      </div>
                      {log.notes && (
                        <div style={{ marginTop: '4px', fontStyle: 'italic', color: 'var(--color-text-secondary)' }}>
                          "{log.notes}"
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions Panel with Notes Field */}
            <div className="drawer-actions-panel">
              <input
                type="text"
                placeholder="Admin reasoning / notes..."
                value={actionNotes}
                onChange={(e) => setActionNotes(e.target.value)}
                style={{
                  width: '100%',
                  height: '32px',
                  padding: '0 10px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--color-border)',
                  fontSize: '12px',
                  outline: 'none',
                }}
              />
              <div className="action-buttons-wrap">
                {selectedMember.status === 'pending' ? (
                  <>
                    <button
                      className="btn-primary btn-sm"
                      onClick={() => handlePerformAction('Approved Member', 'active')}>
                      Approve
                    </button>
                    <button
                      className="btn-secondary btn-sm"
                      onClick={() => handlePerformAction('Rejected Member', 'suspended')}>
                      Reject
                    </button>
                  </>
                ) : selectedMember.status === 'active' ? (
                  <button
                    className="btn-secondary btn-sm"
                    style={{ color: 'var(--color-danger)' }}
                    onClick={() => handlePerformAction('Suspended Member', 'suspended')}>
                    Suspend Member
                  </button>
                ) : (
                  <button
                    className="btn-primary btn-sm"
                    onClick={() => handlePerformAction('Re-activated Member', 'active')}>
                    Re-activate
                  </button>
                )}

                <button
                  className="btn-secondary btn-sm"
                  onClick={() => handlePerformAction('Requested More Information')}>
                  Request Info
                </button>
                <button
                  className="btn-secondary btn-sm"
                  onClick={() =>
                    handlePerformAction('Background Check Initiated', undefined, 'in_progress')
                  }>
                  Start BG Check
                </button>
                <button
                  className="btn-secondary btn-sm"
                  onClick={() =>
                    handlePerformAction('Background Check Cleared', undefined, 'cleared')
                  }>
                  Mark Cleared
                </button>
                <button
                  className="btn-secondary btn-sm"
                  style={{ color: 'var(--color-danger)' }}
                  onClick={() =>
                    handlePerformAction('Background Check Flagged', undefined, 'flagged')
                  }>
                  Flag
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
