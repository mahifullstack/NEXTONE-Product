import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCrm } from '../../context/CrmContext.jsx';
import { quotationApi } from '../../api/quotationApi.js';
import { QuotationStatusBadge } from '../../components/crm/quotations/QuotationStatusBadge.jsx';
import { QuotationStatusDropdown } from '../../components/crm/quotations/QuotationStatusDropdown.jsx';
import { RevisionLinkBadge } from '../../components/crm/quotations/RevisionLinkBadge.jsx';
import { QuotationActionMenu } from '../../components/crm/quotations/QuotationActionMenu.jsx';
import { QuotationRejectModal } from '../../components/crm/quotations/QuotationRejectModal.jsx';
import { QuotationReviseModal } from '../../components/crm/quotations/QuotationReviseModal.jsx';
import { CrmConfirmDialog } from '../../components/crm/common/CrmConfirmDialog.jsx';
import {
  Plus, Search, RefreshCw, Filter,
  FileText, Calendar, IndianRupee, AlertCircle, ChevronLeft, ChevronRight
} from 'lucide-react';

const STATUS_FILTERS = [
  { key: 'ALL', label: 'All Quotations' },
  { key: 'DRAFT', label: 'Draft' },
  { key: 'PENDING_APPROVAL', label: 'Pending Approval' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'SENT', label: 'Sent' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'EXPIRED', label: 'Expired' },
  { key: 'CANCELLED', label: 'Cancelled' }
];

export const CrmQuotations = () => {
  const navigate = useNavigate();
  const { hasPermission, addToast } = useCrm();

  const [quotations, setQuotations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Dropdown & Dialog state
  const [openActionId, setOpenActionId] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({
    isOpen: false,
    quotation: null,
    isLoading: false
  });
  const [rejectModal, setRejectModal] = useState({
    isOpen: false,
    quotation: null,
    isLoading: false
  });
  const [reviseModal, setReviseModal] = useState({
    isOpen: false,
    quotation: null
  });

  const handleOpenReviseModal = (q) => {
    setReviseModal({
      isOpen: true,
      quotation: q
    });
  };

  // Handle status update (from Status Dropdown or Action Menu)
  const handleStatusChange = async (q, newStatus, reason = '') => {
    const qId = q._id || q.id;
    const qNo = q.quotationNo || `QT-${qId}`;

    // Optimistic local state update
    setQuotations(prev =>
      prev.map(item => ((item._id || item.id) === qId ? { ...item, status: newStatus } : item))
    );

    try {
      await quotationApi.updateStatus(qId, newStatus, reason);
      const friendlyName = newStatus.replace(/_/g, ' ');
      addToast?.(`Quotation ${qNo} status updated to ${friendlyName}!`, 'success');
      await fetchQuotations();
    } catch (err) {
      console.error('Status update failed:', err);
      alert(err?.message || 'Failed to update quotation status.');
      await fetchQuotations();
    }
  };

  const handleOpenRejectModal = (q) => {
    setRejectModal({
      isOpen: true,
      quotation: q,
      isLoading: false
    });
  };

  const handleConfirmReject = async (reason) => {
    if (!rejectModal.quotation) return;
    const q = rejectModal.quotation;
    setRejectModal(prev => ({ ...prev, isLoading: true }));
    try {
      await handleStatusChange(q, 'REJECTED', reason);
      setRejectModal({ isOpen: false, quotation: null, isLoading: false });
    } catch {
      setRejectModal(prev => ({ ...prev, isLoading: false }));
    }
  };

  const handleDeleteClick = (e, q) => {
    e.stopPropagation();
    setDeleteDialog({
      isOpen: true,
      quotation: q,
      isLoading: false
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteDialog.quotation) return;
    const q = deleteDialog.quotation;
    const qId = q._id || q.id;
    setDeleteDialog(prev => ({ ...prev, isLoading: true }));
    try {
      await quotationApi.delete(qId);
      addToast?.(`Quotation ${q.quotationNo || ''} deleted successfully.`, 'info');
      setDeleteDialog({ isOpen: false, quotation: null, isLoading: false });
      await fetchQuotations();
    } catch (err) {
      alert(err.message || 'Failed to delete quotation.');
      setDeleteDialog(prev => ({ ...prev, isLoading: false }));
    }
  };

  const fetchQuotations = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit,
        ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {})
      };

      const res = await quotationApi.getAll(params);
      const rawList = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : (res?.quotations || []));

      setQuotations(rawList);
      if (res?.pagination) {
        setTotalPages(res.pagination.pages || Math.ceil((res.pagination.total || 0) / limit) || 1);
        setTotalCount(res.pagination.total || rawList.length);
      } else {
        setTotalPages(1);
        setTotalCount(rawList.length);
      }
    } catch (err) {
      console.error('Failed to fetch quotations:', err);
      setError(err.message || 'Failed to load quotations from server.');
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, searchQuery, statusFilter]);

  useEffect(() => {
    fetchQuotations();
  }, [fetchQuotations]);

  const handleRowClick = (q) => {
    const qId = q._id || q.id || q.quotationNo;
    navigate(`/crm/quotations/${qId}`);
  };

  const formatDate = (d) => {
    if (!d) return '—';
    try {
      return new Date(d).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return String(d);
    }
  };

  return (    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <style>{`
        @media (max-width: 640px) {
          .crm-quotes-header-actions {
            width: 100% !important;
            display: flex !important;
            gap: 8px !important;
          }
          .crm-quotes-header-actions button {
            flex: 1 !important;
            justify-content: center !important;
            padding: 8px 10px !important;
            font-size: 12px !important;
          }
          .crm-quotes-filter-bar {
            flex-direction: column !important;
            align-items: stretch !important;
            padding: 10px 12px !important;
            gap: 8px !important;
          }
          .crm-quotes-search-box {
            width: 100% !important;
            min-width: 100% !important;
            max-width: 100% !important;
          }
          .crm-quotes-status-box {
            width: 100% !important;
            justify-content: space-between !important;
          }
          .crm-quotes-status-box select {
            flex: 1 !important;
          }
        }
      `}</style>

      {/* ── 1. Top Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
              Quotation Management
            </h1>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#2E6FA0', backgroundColor: '#edf5fb', padding: '2px 8px', borderRadius: 12, border: '1px solid #c0d8ec' }}>
              {totalCount} Total
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#64748b' }}>
            Production-ready quotation lifecycle: DRAFT → PENDING_APPROVAL → APPROVED → SENT → ACCEPTED
          </p>
        </div>

        <div className="crm-quotes-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={fetchQuotations}
            disabled={isLoading}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 12px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontSize: 12,
              fontWeight: 600,
              cursor: isLoading ? 'not-allowed' : 'pointer'
            }}
            title="Refresh quotations"
          >
            <RefreshCw size={13} style={{ animation: isLoading ? 'spin 1s linear infinite' : 'none' }} />
            <span>Refresh</span>
          </button>

          {hasPermission('quotations', 'create') && (
            <button
              type="button"
              onClick={() => navigate('/crm/quotations/new')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 16px',
                borderRadius: 7,
                backgroundColor: '#2E6FA0',
                color: '#ffffff',
                border: 'none',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(46,111,160,0.25)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#245a84'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#2E6FA0'; }}
            >
              <Plus size={14} strokeWidth={2.4} />
              <span>New Quotation</span>
            </button>
          )}
        </div>
      </div>

      {/* ── 2. Filter & Search Bar ── */}
      <div
        className="crm-quotes-filter-bar"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          backgroundColor: '#ffffff',
          padding: '10px 14px',
          borderRadius: 8,
          border: '1px solid #e2e8f0'
        }}
      >
        {/* Search */}
        <div className="crm-quotes-search-box" style={{ position: 'relative', minWidth: 260, flex: 1, maxWidth: 360 }}>
          <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search quotation no, customer..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            style={{
              width: '100%',
              padding: '6px 10px 6px 30px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              fontSize: 12,
              color: '#0f172a',
              outline: 'none',
              boxSizing: 'border-box'
            }}
          />
        </div>

        {/* Status Dropdown Filter */}
        <div className="crm-quotes-status-box" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Filter size={13} color="#64748b" />
          <span style={{ fontSize: 11.5, fontWeight: 700, color: '#475569' }}>Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            style={{
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 12,
              fontWeight: 600,
              color: '#0f172a',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            {STATUS_FILTERS.map(sf => (
              <option key={sf.key} value={sf.key}>{sf.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── 3. Quotation Data Table ── */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 8,
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
        }}
      >
        {error && (
          <div style={{ padding: '12px 16px', backgroundColor: '#fef2f2', borderBottom: '1px solid #fecaca', display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626', fontSize: 12.5 }}>
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
        )}

        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', width: '100%' }}>
          <table style={{ minWidth: 740, width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 12 }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <th style={{ padding: '10px 14px', width: '22%', whiteSpace: 'nowrap' }}>Quotation No</th>
                <th style={{ padding: '10px 14px', minWidth: 160 }}>Customer Name</th>
                <th style={{ padding: '10px 14px', width: '14%', whiteSpace: 'nowrap' }}>Status</th>
                <th style={{ padding: '10px 14px', width: '15%', textAlign: 'right', whiteSpace: 'nowrap' }}>Grand Total</th>
                <th style={{ padding: '10px 14px', width: '14%', whiteSpace: 'nowrap' }}>Valid Until</th>
                <th style={{ padding: '10px 14px', width: '10%', minWidth: 64, textAlign: 'center', whiteSpace: 'nowrap' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                // Skeleton Rows
                [...Array(5)].map((_, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ height: 14, width: '70%', backgroundColor: '#f1f5f9', borderRadius: 4 }} />
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ height: 14, width: '80%', backgroundColor: '#f1f5f9', borderRadius: 4 }} />
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ height: 20, width: 90, backgroundColor: '#f1f5f9', borderRadius: 10 }} />
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <div style={{ height: 14, width: '50%', backgroundColor: '#f1f5f9', borderRadius: 4, marginLeft: 'auto' }} />
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ height: 14, width: '60%', backgroundColor: '#f1f5f9', borderRadius: 4 }} />
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                      <div style={{ height: 26, width: 26, backgroundColor: '#f1f5f9', borderRadius: 6, margin: '0 auto' }} />
                    </td>
                  </tr>
                ))
              ) : quotations.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '40px 16px', textAlign: 'center', color: '#64748b' }}>
                    <FileText size={32} color="#cbd5e1" style={{ margin: '0 auto 8px' }} />
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>No Quotations Found</div>
                    <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                      {searchQuery || statusFilter !== 'ALL'
                        ? 'No quotations match the active search or status filter.'
                        : 'Get started by creating your first sales quotation proposal.'}
                    </div>
                    {hasPermission('quotations', 'create') && (
                      <button
                        type="button"
                        onClick={() => navigate('/crm/quotations/new')}
                        style={{
                          marginTop: 12,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '6px 14px',
                          borderRadius: 6,
                          backgroundColor: '#2E6FA0',
                          color: '#ffffff',
                          border: 'none',
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        <Plus size={13} />
                        <span>Create Quotation</span>
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                quotations.map((q) => {
                  const qId = q._id || q.id;
                  const qNo = q.quotationNo || q.quotation_no || `QT-${qId}`;
                  const isDraft = q.status === 'DRAFT';

                  return (
                    <tr
                      key={qId}
                      onClick={() => handleRowClick(q)}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        cursor: 'pointer',
                        transition: 'background-color 0.12s ease'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                      onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      {/* Quotation No & Revision indicator */}
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 12.5 }}>
                          {qNo}
                        </div>
                        <div style={{ marginTop: 2 }}>
                          <RevisionLinkBadge
                            quotationNo={qNo}
                            parentQuotationId={q.parentQuotationId}
                            parentQuotationNo={q.parentQuotationNo}
                          />
                        </div>
                      </td>

                      {/* Customer / Company */}
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>
                          {typeof (q.companyName || q.customerName || q.customer) === 'object' && (q.companyName || q.customerName || q.customer) !== null
                            ? ((q.companyName || q.customerName || q.customer).companyName || (q.companyName || q.customerName || q.customer).name || 'Enterprise Customer')
                            : String(q.companyName || q.customerName || q.customer || 'Enterprise Customer')}
                        </div>
                        {q.contactPerson && (
                          <div style={{ fontSize: 11, color: '#64748b', marginTop: 1 }}>
                            Contact: {typeof q.contactPerson === 'object' && q.contactPerson !== null
                              ? (q.contactPerson.name || q.contactPerson.contactPerson || 'Key Contact')
                              : String(q.contactPerson)}
                          </div>
                        )}
                      </td>

                      {/* Status (Interactive Quick Status Selector) */}
                      <td
                        style={{ padding: '10px 14px' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <QuotationStatusDropdown
                          quotation={q}
                          currentStatus={q.status}
                          onStatusChange={handleStatusChange}
                          onRejectRequest={handleOpenRejectModal}
                        />
                      </td>

                      {/* Grand Total */}
                      <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                        <div style={{ fontWeight: 800, color: '#059669', fontSize: 13 }}>
                          ₹{Number(q.grandTotal ?? q.finalAmount ?? 0).toLocaleString('en-IN')}
                        </div>
                        <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 1 }}>
                          {(q.lineItems?.length || q.items?.length || 1)} items
                        </div>
                      </td>

                      {/* Valid Until */}
                      <td style={{ padding: '10px 14px', color: '#475569' }}>
                        {formatDate(q.validUntil)}
                      </td>

                      {/* Actions (3-Dots Menu) */}
                      <td
                        style={{ padding: '8px 14px', textAlign: 'center', whiteSpace: 'nowrap' }}
                        onClick={e => e.stopPropagation()}
                      >
                        <div style={{ display: 'inline-flex', justifyContent: 'center' }}>
                          <QuotationActionMenu
                            quotation={q}
                            isOpen={openActionId === qId}
                            onToggle={(open) => setOpenActionId(open ? qId : null)}
                            onClose={() => setOpenActionId(null)}
                            onDelete={(e, quotation) => handleDeleteClick(e, quotation)}
                            onStatusChange={handleStatusChange}
                            onRejectRequest={handleOpenRejectModal}
                            onRevise={handleOpenReviseModal}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div
            style={{
              padding: '10px 14px',
              backgroundColor: '#f8fafc',
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12,
              color: '#64748b'
            }}
          >
            <span>Page {page} of {totalPages} ({totalCount} total)</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
                style={{
                  padding: '4px 8px',
                  borderRadius: 5,
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: page <= 1 ? '#cbd5e1' : '#334155',
                  cursor: page <= 1 ? 'not-allowed' : 'pointer'
                }}
              >
                <ChevronLeft size={13} />
              </button>
              <button
                type="button"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                style={{
                  padding: '4px 8px',
                  borderRadius: 5,
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: page >= totalPages ? '#cbd5e1' : '#334155',
                  cursor: page >= totalPages ? 'not-allowed' : 'pointer'
                }}
              >
                <ChevronRight size={13} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <CrmConfirmDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => !deleteDialog.isLoading && setDeleteDialog({ isOpen: false, quotation: null, isLoading: false })}
        onConfirm={handleConfirmDelete}
        title="Delete Quotation"
        itemName={deleteDialog.quotation?.quotationNo || 'this quotation'}
        message={`Are you sure you want to delete quotation ${deleteDialog.quotation?.quotationNo || ''}? This action cannot be undone.`}
        confirmText="Delete Quotation"
        cancelText="Cancel"
        type="danger"
        isLoading={deleteDialog.isLoading}
      />

      {/* Reject Quotation Reason Modal */}
      <QuotationRejectModal
        isOpen={rejectModal.isOpen}
        onClose={() => !rejectModal.isLoading && setRejectModal({ isOpen: false, quotation: null, isLoading: false })}
        onConfirm={handleConfirmReject}
        quotationNo={rejectModal.quotation?.quotationNo}
        isLoading={rejectModal.isLoading}
      />

      {/* Revise Quotation Modal */}
      <QuotationReviseModal
        isOpen={reviseModal.isOpen}
        quotation={reviseModal.quotation}
        onClose={() => setReviseModal({ isOpen: false, quotation: null })}
        onSuccess={async () => {
          await fetchQuotations();
        }}
      />
    </div>
  );
};

export default CrmQuotations;