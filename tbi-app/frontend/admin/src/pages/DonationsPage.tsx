import React, { useState, useMemo } from 'react';
import type { Donation } from '../types';

export interface DonationsPageProps {
  searchQuery?: string;
}

const INITIAL_DONATIONS: Donation[] = [
  {
    id: 'don-1',
    donorName: 'Sunil Verma',
    amount: 1100,
    amountWords: 'Rupees One Thousand One Hundred Only',
    method: 'UPI (PhonePe)',
    receiptNo: 'TBI-80G-2026-0104',
    date: '20 Oct 2026',
    panMasked: '••••••4821A',
    taxRegistration80G: '[to be added by TBI]',
    createdAt: '2026-10-20T10:15:00.000Z',
  },
  {
    id: 'don-2',
    donorName: 'Dr. Anita Mehta',
    amount: 5100,
    amountWords: 'Rupees Five Thousand One Hundred Only',
    method: 'Card / Net Banking',
    receiptNo: 'TBI-80G-2026-0105',
    date: '24 Oct 2026',
    panMasked: '••••••9182K',
    taxRegistration80G: '[to be added by TBI]',
    createdAt: '2026-10-24T14:30:00.000Z',
  },
  {
    id: 'don-3',
    donorName: 'Vikram Devi',
    amount: 2500,
    amountWords: 'Rupees Two Thousand Five Hundred Only',
    method: 'UPI (Google Pay)',
    receiptNo: 'TBI-80G-2026-0106',
    date: '27 Oct 2026',
    panMasked: '••••••3301F',
    taxRegistration80G: '[to be added by TBI]',
    createdAt: '2026-10-27T16:45:00.000Z',
  },
  {
    id: 'don-4',
    donorName: 'Rajesh Khanna',
    amount: 11000,
    amountWords: 'Rupees Eleven Thousand Only',
    method: 'Net Banking (NEFT)',
    receiptNo: 'TBI-80G-2026-0107',
    date: '28 Oct 2026',
    panMasked: '••••••7744M',
    taxRegistration80G: '[to be added by TBI]',
    createdAt: '2026-10-28T09:20:00.000Z',
  },
];

export const DonationsPage: React.FC<DonationsPageProps> = ({
  searchQuery = '',
}) => {
  const [donations] = useState<Donation[]>(INITIAL_DONATIONS);
  const [selectedReceipt, setSelectedReceipt] = useState<Donation | null>(null);
  const [sortAsc, setSortAsc] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  const filteredDonations = useMemo(() => {
    return donations.filter((d) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          d.donorName.toLowerCase().includes(q) ||
          d.receiptNo.toLowerCase().includes(q) ||
          d.method.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [donations, searchQuery]);

  const sortedDonations = useMemo(() => {
    return [...filteredDonations].sort((a, b) => {
      const amtA = a.amount;
      const amtB = b.amount;
      return sortAsc ? amtA - amtB : amtB - amtA;
    });
  }, [filteredDonations, sortAsc]);

  const totalPages = Math.ceil(sortedDonations.length / pageSize) || 1;
  const paginatedDonations = sortedDonations.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const totalRaised = donations.reduce((sum, d) => sum + d.amount, 0);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Donations & 80G Tax Receipts</h1>
          <p className="page-description">
            Philanthropic contributions supporting Time Bank of India Trust operational infrastructure
          </p>
        </div>
      </div>

      {/* 3 Metric Cards */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="kpi-card">
          <span className="kpi-label">Total Donations Raised</span>
          <div className="kpi-number-row">
            <span className="kpi-number">₹{totalRaised.toLocaleString('en-IN')}</span>
            <span className="kpi-delta positive">↑ +₹10,000 today</span>
          </div>
          <span className="kpi-caption">Jaipur Unit infrastructure fund</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">Active Contributors</span>
          <div className="kpi-number-row">
            <span className="kpi-number">{donations.length}</span>
            <span className="kpi-delta positive">↑ 100% verified</span>
          </div>
          <span className="kpi-caption">Community patrons and family members</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">80G Receipts Generated</span>
          <div className="kpi-number-row">
            <span className="kpi-number">{donations.length}</span>
            <span className="kpi-delta positive">Instant dispatch</span>
          </div>
          <span className="kpi-caption">Audit-ready preview slips</span>
        </div>
      </div>

      <div className="table-panel">
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--color-text-muted)' }}>
              Contributions Registry ({sortedDonations.length})
            </span>
          </div>
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
            Click "View Receipt" for printable audit slip
          </div>
        </div>

        <div className="table-scroll">
          <table className="dense-table">
            <thead>
              <tr>
                <th>RECEIPT NO.</th>
                <th>DONOR NAME</th>
                <th
                  onClick={() => setSortAsc(!sortAsc)}
                  style={{ cursor: 'pointer' }}>
                  AMOUNT (₹) {sortAsc ? '▲' : '▼'}
                </th>
                <th>PAYMENT METHOD</th>
                <th>CONTRIBUTION DATE</th>
                <th>TAX STATUS</th>
                <th style={{ textAlign: 'right' }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {paginatedDonations.map((d) => (
                <tr key={d.id} tabIndex={0} onClick={() => setSelectedReceipt(d)} style={{ cursor: 'pointer' }}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--color-primary)' }}>
                    {d.receiptNo}
                  </td>
                  <td>
                    <span style={{ fontWeight: '600' }}>{d.donorName}</span>
                  </td>
                  <td style={{ fontVariantNumeric: 'tabular-nums', fontWeight: '800' }}>
                    ₹{d.amount.toLocaleString('en-IN')}
                  </td>
                  <td style={{ fontSize: '12px' }}>{d.method}</td>
                  <td style={{ fontSize: '12px' }}>{d.date}</td>
                  <td>
                    <span className="badge-status active">
                      80G PREVIEW
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className="btn-primary btn-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedReceipt(d);
                      }}>
                      View Receipt
                    </button>
                  </td>
                </tr>
              ))}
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

      {/* 80G Tax Receipt Preview Modal with Print / Save as PDF action */}
      {selectedReceipt && (
        <div className="modal-overlay" onClick={() => setSelectedReceipt(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '620px' }}>
            <div className="modal-header no-print">
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: '800' }}>Tax Receipt Preview</h3>
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                  Receipt No: {selectedReceipt.receiptNo}
                </span>
              </div>
              <button
                className="drawer-close-btn"
                onClick={() => setSelectedReceipt(null)}
                aria-label="Close receipt modal">
                ✕
              </button>
            </div>

            <div className="modal-body" style={{ padding: '24px' }}>
              {/* Formal Receipt Sheet */}
              <div className="receipt-sheet" id="receipt-print-area">
                <div className="receipt-header-row">
                  <div>
                    <h2 className="receipt-org-title">Time Bank of India Trust</h2>
                    <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                      Registered Public Charitable Trust · Jaipur Operations Unit
                    </p>
                  </div>
                  <span className="receipt-badge-sample">Sample Preview</span>
                </div>

                <div className="receipt-amount-box">
                  <div className="receipt-amount-digits">
                    ₹{selectedReceipt.amount.toLocaleString('en-IN')}
                  </div>
                  <div className="receipt-amount-words">
                    {selectedReceipt.amountWords}
                  </div>
                </div>

                <div className="receipt-grid">
                  <div>
                    <div className="receipt-item-label">Receipt Number</div>
                    <div className="receipt-item-value" style={{ fontFamily: 'var(--font-mono)' }}>
                      {selectedReceipt.receiptNo}
                    </div>
                  </div>

                  <div>
                    <div className="receipt-item-label">Contribution Date</div>
                    <div className="receipt-item-value">
                      {selectedReceipt.date}
                    </div>
                  </div>

                  <div>
                    <div className="receipt-item-label">Donor Name</div>
                    <div className="receipt-item-value">
                      {selectedReceipt.donorName}
                    </div>
                  </div>

                  <div>
                    <div className="receipt-item-label">Payment Mode</div>
                    <div className="receipt-item-value">
                      {selectedReceipt.method}
                    </div>
                  </div>

                  <div>
                    <div className="receipt-item-label">Donor PAN (Masked)</div>
                    <div className="receipt-item-value" style={{ fontFamily: 'var(--font-mono)' }}>
                      {selectedReceipt.panMasked}
                    </div>
                  </div>

                  <div>
                    <div className="receipt-item-label">80G Registration Number</div>
                    <div className="receipt-item-value" style={{ color: 'var(--color-accent-dark)' }}>
                      {selectedReceipt.taxRegistration80G}
                    </div>
                  </div>
                </div>

                {/* Strict Legal / Honesty Disclaimer per WP3 requirement 6 */}
                <div className="receipt-disclaimer">
                  <strong>Notice:</strong> Sample receipt: not valid for tax claims until TBI's 80G details are added.
                  Formal certificates for income tax deduction under Section 80G of the Income Tax Act, 1961 will be generated upon official registry completion.
                </div>
              </div>
            </div>

            <div className="modal-footer no-print">
              <button className="btn-secondary" onClick={() => setSelectedReceipt(null)}>
                Close
              </button>
              <button className="btn-primary" onClick={handlePrint}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="6 9 6 2 18 2 18 9" />
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                  <rect x="6" y="14" width="12" height="8" />
                </svg>
                <span>Print / Save as PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
