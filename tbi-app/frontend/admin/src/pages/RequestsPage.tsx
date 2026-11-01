import React, { useState, useEffect, useMemo } from 'react';
import type { HelpRequest } from '../types';
import { adminApi } from '../services/api';

export interface RequestsPageProps {
  searchQuery?: string;
}

export const RequestsPage: React.FC<RequestsPageProps> = ({
  searchQuery = '',
}) => {
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'matched' | 'completed'>('all');
  const [sortField, setSortField] = useState<'id' | 'seniorName' | 'service' | 'date' | 'status'>('date');
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedReq, setSelectedReq] = useState<HelpRequest | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  useEffect(() => {
    adminApi.getRequests().then((data) => {
      setRequests(data);
    });
  }, []);

  const handleAssignVolunteer = async (volunteerId: string, volunteerName: string) => {
    if (!selectedReq) return;
    await adminApi.assignVolunteer(selectedReq.id, volunteerId);
    setRequests((prev) =>
      prev.map((r) =>
        r.id === selectedReq.id
          ? { ...r, status: 'matched', volunteerId, volunteerName }
          : r
      )
    );
    setSelectedReq(null);
  };

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          (r.seniorName && r.seniorName.toLowerCase().includes(q)) ||
          r.service.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q) ||
          (r.volunteerName && r.volunteerName.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [requests, statusFilter, searchQuery]);

  const sortedRequests = useMemo(() => {
    return [...filteredRequests].sort((a, b) => {
      let valA = (a[sortField] || '').toString();
      let valB = (b[sortField] || '').toString();
      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [filteredRequests, sortField, sortAsc]);

  const totalPages = Math.ceil(sortedRequests.length / pageSize) || 1;
  const paginatedRequests = sortedRequests.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleSort = (field: 'id' | 'seniorName' | 'service' | 'date' | 'status') => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <div>
      {/* Page Header: Note that "Refresh requests" button is strictly REMOVED per WP3 requirement 4 */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Help Requests & Dispatch</h1>
          <p className="page-description">
            Match senior citizen support requests with verified volunteers across Jaipur Unit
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
              <option value="all">All Statuses</option>
              <option value="pending">Pending (Unassigned)</option>
              <option value="matched">Matched (Assigned)</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
            Showing <strong>{sortedRequests.length}</strong> requests
          </div>
        </div>

        {/* Data Table with Sticky Header */}
        <div className="table-scroll">
          <table className="dense-table">
            <thead>
              <tr>
                <th onClick={() => handleSort('id')}>
                  REQ ID {sortField === 'id' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('seniorName')}>
                  SENIOR CITIZEN {sortField === 'seniorName' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('service')}>
                  SERVICE TYPE {sortField === 'service' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('date')}>
                  DATE & TIME {sortField === 'date' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th>LOCATION</th>
                <th>ASSIGNED VOLUNTEER</th>
                <th onClick={() => handleSort('status')}>
                  STATUS {sortField === 'status' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th style={{ textAlign: 'right' }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRequests.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '32px', color: 'var(--color-text-muted)' }}>
                    No requests found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedRequests.map((req) => (
                  <tr key={req.id} tabIndex={0}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                      {req.id}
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
                          {req.seniorName ? req.seniorName.charAt(0) : 'S'}
                        </div>
                        <span style={{ fontWeight: '600' }}>{req.seniorName}</span>
                      </div>
                    </td>
                    <td>{req.service}</td>
                    <td style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
                      {req.date}, {req.time}
                    </td>
                    <td style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                      {req.location}
                    </td>
                    <td>
                      {req.volunteerName ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--color-primary)' }} />
                          <span style={{ fontWeight: '500' }}>{req.volunteerName}</span>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--color-accent-dark)', fontStyle: 'italic', fontSize: '12px' }}>
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`badge-status ${req.status}`}>
                        {req.status === 'matched' ? 'MATCHED' : req.status === 'completed' ? 'COMPLETED' : 'PENDING'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {req.status === 'pending' ? (
                        <button
                          onClick={() => setSelectedReq(req)}
                          className="btn-primary btn-sm">
                          Assign Volunteer
                        </button>
                      ) : (
                        <button
                          onClick={() => setSelectedReq(req)}
                          className="btn-secondary btn-sm"
                          title="Reassign or edit volunteer">
                          Reassign
                        </button>
                      )}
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

      {/* Volunteer Assignment Modal Dialog */}
      {selectedReq && (
        <div className="modal-overlay" onClick={() => setSelectedReq(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: '800' }}>
                  Assign Volunteer to {selectedReq.seniorName}
                </h3>
                <p style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                  {selectedReq.service} • {selectedReq.location} ({selectedReq.date}, {selectedReq.time})
                </p>
              </div>
              <button
                className="drawer-close-btn"
                onClick={() => setSelectedReq(null)}
                aria-label="Close modal">
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--color-text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>
                Verified Volunteers Nearby:
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div
                  onClick={() => handleAssignVolunteer('u-vol-1', 'Riya Sharma')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-background)',
                    cursor: 'pointer',
                  }}>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '13px' }}>Riya Sharma</div>
                    <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                      1.2 km away · 12 Credits · Rating 5.0/5.0
                    </div>
                  </div>
                  <button className="btn-primary btn-sm">Assign →</button>
                </div>

                <div
                  onClick={() => handleAssignVolunteer('u-vol-2', 'Amit Patel')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-background)',
                    cursor: 'pointer',
                  }}>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '13px' }}>Amit Patel</div>
                    <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                      2.5 km away · 8 Credits · Rating 4.9/5.0
                    </div>
                  </div>
                  <button className="btn-primary btn-sm">Assign →</button>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setSelectedReq(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
