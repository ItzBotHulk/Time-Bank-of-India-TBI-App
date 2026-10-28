import React, { useState, useMemo } from 'react';
import type { Visit } from '../types';

export interface VisitsPageProps {
  searchQuery?: string;
}

const INITIAL_VISITS: Visit[] = [
  {
    id: 'VIS-4821',
    requestId: 'req-1',
    seniorId: 'u-sen-1',
    seniorName: 'Asha Devi',
    volunteerId: 'u-vol-1',
    volunteerName: 'Riya Sharma',
    service: 'Company Visit',
    time: '4:02 PM',
    duration: '01:24:10',
    durationMinutes: 84,
    code: '4817',
    status: 'in_progress',
    notes: 'Checked in at 4:02 PM · In progress',
  },
  {
    id: 'VIS-4819',
    requestId: 'req-hist-1',
    seniorId: 'u-sen-1',
    seniorName: 'Asha Devi',
    volunteerId: 'u-vol-1',
    volunteerName: 'Riya Sharma',
    service: 'Company Visit',
    time: '12 Oct, 4:00 PM',
    duration: '2h 00m',
    durationMinutes: 120,
    rating: 5,
    status: 'completed',
    notes: 'Lovely conversation and tea.',
  },
  {
    id: 'VIS-4815',
    requestId: 'req-hist-2',
    seniorId: 'u-sen-2',
    seniorName: 'R. Kumar',
    volunteerId: 'u-vol-1',
    volunteerName: 'Riya Sharma',
    service: 'Hospital Accompaniment',
    time: '8 Oct, 9:30 AM',
    duration: '3h 00m',
    durationMinutes: 180,
    rating: 5,
    status: 'completed',
    notes: 'Routine checkup assistance at SMS Hospital.',
  },
  {
    id: 'VIS-4809',
    requestId: 'req-hist-3',
    seniorId: 'u-sen-3',
    seniorName: 'M. Sharma',
    volunteerId: 'u-vol-2',
    volunteerName: 'Amit Patel',
    service: 'Tech & Smartphone Help',
    time: '2 Oct, 11:00 AM',
    duration: '1h 00m',
    durationMinutes: 60,
    rating: 5,
    status: 'completed',
    notes: 'WhatsApp messaging and UPI security tutorial.',
  },
];

export const VisitsPage: React.FC<VisitsPageProps> = ({
  searchQuery = '',
}) => {
  const [visits] = useState<Visit[]>(INITIAL_VISITS);
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_progress' | 'completed'>('all');
  const [sortField, setSortField] = useState<'id' | 'seniorName' | 'volunteerName' | 'durationMinutes'>('id');
  const [sortAsc, setSortAsc] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);
  const pageSize = 6;

  const filteredVisits = useMemo(() => {
    return visits.filter((v) => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          (v.seniorName && v.seniorName.toLowerCase().includes(q)) ||
          (v.volunteerName && v.volunteerName.toLowerCase().includes(q)) ||
          (v.service && v.service.toLowerCase().includes(q)) ||
          v.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [visits, statusFilter, searchQuery]);

  const sortedVisits = useMemo(() => {
    return [...filteredVisits].sort((a, b) => {
      let valA = (a[sortField] || '').toString();
      let valB = (b[sortField] || '').toString();
      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [filteredVisits, sortField, sortAsc]);

  const totalPages = Math.ceil(sortedVisits.length / pageSize) || 1;
  const paginatedVisits = sortedVisits.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleSort = (field: 'id' | 'seniorName' | 'volunteerName' | 'durationMinutes') => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Service Visit Audit & Real-Time Monitoring</h1>
          <p className="page-description">
            Live volunteer service delivery, check-in code verification, and completed visit logs
          </p>
        </div>
      </div>

      <div className="table-panel">
        {/* Table Toolbar */}
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--color-text-muted)' }}>
              Status Filter:
            </span>
            <select
              className="table-filter-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as any);
                setCurrentPage(1);
              }}>
              <option value="all">All Visits</option>
              <option value="in_progress">In Progress (Live)</option>
              <option value="completed">Completed & Audited</option>
            </select>
          </div>

          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
            Showing <strong>{sortedVisits.length}</strong> visits
          </div>
        </div>

        {/* Data Table */}
        <div className="table-scroll">
          <table className="dense-table">
            <thead>
              <tr>
                <th onClick={() => handleSort('id')}>
                  VISIT ID {sortField === 'id' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('seniorName')}>
                  SENIOR CITIZEN {sortField === 'seniorName' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('volunteerName')}>
                  VOLUNTEER {sortField === 'volunteerName' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th>SERVICE TYPE</th>
                <th>CHECK-IN CODE</th>
                <th onClick={() => handleSort('durationMinutes')}>
                  DURATION {sortField === 'durationMinutes' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th>STATUS</th>
                <th style={{ textAlign: 'right' }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {paginatedVisits.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '32px', color: 'var(--color-text-muted)' }}>
                    No visits found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedVisits.map((v) => (
                  <tr key={v.id} tabIndex={0} onClick={() => setSelectedVisit(v)} style={{ cursor: 'pointer' }}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                      {v.id}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--color-primary-light)',
                            color: 'var(--color-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '11px',
                            fontWeight: '700',
                          }}>
                          {v.seniorName ? v.seniorName.charAt(0) : 'S'}
                        </div>
                        <span style={{ fontWeight: '600' }}>{v.seniorName}</span>
                      </div>
                    </td>
                    <td>
                      <span style={{ fontWeight: '500' }}>{v.volunteerName}</span>
                    </td>
                    <td>{v.service}</td>
                    <td>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontWeight: '800',
                          color: 'var(--color-primary)',
                          backgroundColor: 'var(--color-primary-light)',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          fontSize: '12px',
                        }}>
                        {v.code || '4817'}
                      </span>
                    </td>
                    <td style={{ fontVariantNumeric: 'tabular-nums', fontWeight: '600' }}>
                      {v.duration || `${v.durationMinutes}m`}
                    </td>
                    <td>
                      <span className={`badge-status ${v.status}`}>
                        {v.status === 'in_progress' ? 'IN PROGRESS' : 'COMPLETED'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn-secondary btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedVisit(v);
                        }}>
                        Details →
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

      {/* Visit Details Modal Dialog */}
      {selectedVisit && (
        <div className="modal-overlay" onClick={() => setSelectedVisit(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: '800' }}>
                  Visit Record: {selectedVisit.id}
                </h3>
                <p style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                  {selectedVisit.service} · {selectedVisit.time}
                </p>
              </div>
              <button
                className="drawer-close-btn"
                onClick={() => setSelectedVisit(null)}
                aria-label="Close modal">
                ✕
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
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
                  <span className="receipt-item-label">Senior Citizen</span>
                  <div style={{ fontWeight: '700' }}>{selectedVisit.seniorName}</div>
                </div>
                <div>
                  <span className="receipt-item-label">Assigned Volunteer</span>
                  <div style={{ fontWeight: '700' }}>{selectedVisit.volunteerName}</div>
                </div>
                <div>
                  <span className="receipt-item-label">Single Visit Code</span>
                  <div style={{ fontFamily: 'var(--font-mono)', fontWeight: '800', color: 'var(--color-primary)' }}>
                    {selectedVisit.code || '4817'}
                  </div>
                </div>
                <div>
                  <span className="receipt-item-label">Visit Duration</span>
                  <div style={{ fontWeight: '700', fontVariantNumeric: 'tabular-nums' }}>
                    {selectedVisit.duration || `${selectedVisit.durationMinutes}m`}
                  </div>
                </div>
                <div style={{ gridColumn: 'span 2' }}>
                  <span className="receipt-item-label">Coordinator Notes</span>
                  <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                    {selectedVisit.notes || 'Normal visit check-in without concerns.'}
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setSelectedVisit(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
