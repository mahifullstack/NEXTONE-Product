import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useCrm } from '../../context/CrmContext.jsx';
import { quotationApi } from '../../api/quotationApi.js';
import { QuotationDetailHeader } from '../../components/crm/quotations/QuotationDetailHeader.jsx';
import { ApprovalMetaBlock } from '../../components/crm/quotations/ApprovalMetaBlock.jsx';
import { PdfViewButton } from '../../components/crm/quotations/PdfViewButton.jsx';
import { ConvertToOrderButton } from '../../components/crm/quotations/ConvertToOrderButton.jsx';
import { QuotationRejectModal } from '../../components/crm/quotations/QuotationRejectModal.jsx';
import { QuotationReviseModal } from '../../components/crm/quotations/QuotationReviseModal.jsx';
import { CrmConfirmDialog } from '../../components/crm/common/CrmConfirmDialog.jsx';
import {
  Edit3, Send, CheckCircle2, XCircle, Trash2, GitBranch,
  Layers, FileText, IndianRupee, Clock, ArrowRight, Loader2,
  AlertCircle, ChevronDown, ChevronUp, ExternalLink, CornerDownRight, RotateCcw
} from 'lucide-react';

const safeStr = (val, fallback = '') => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed ? trimmed : fallback;
  }
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (Array.isArray(val)) return val.map(v => safeStr(v)).filter(Boolean).join(', ') || fallback;
  if (typeof val === 'object') {
    return val.name || val.title || val.description || val.code || val.label || fallback;
  }
  return String(val);
};

export const CrmQuotationDetail = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { currentUser, hasPermission, addToast } = useCrm();

  const [quotation, setQuotation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Action states & modals
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [isReviseModalOpen, setIsReviseModalOpen] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    action: null,
    type: 'primary',
    confirmText: 'Confirm'
  });

  const fetchQuotation = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await quotationApi.getById(id);
      if (!data) {
        setError(`Quotation not found.`);
      } else {
        setQuotation(data);
      }
    } catch (err) {
      console.error('Failed to fetch quotation:', err);
      setError(err.message || 'Error loading quotation.');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchQuotation();
  }, [fetchQuotation]);

  // RBAC Permission Check (Section 14: approve_quotation)
  const canApprove = Boolean(hasPermission('quotations', 'approve'));
  const canEditQuote = Boolean(hasPermission('quotations', 'edit'));
  const canCreateQuote = Boolean(hasPermission('quotations', 'create'));
  const canDeleteQuote = Boolean(hasPermission('quotations', 'delete'));

  // Action Handlers
  const handleSubmitForApproval = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Submit Quotation for Approval',
      message: 'This will move the quotation to PENDING_APPROVAL status for managerial review. You will no longer be able to edit this draft directly.',
      type: 'primary',
      confirmText: 'Submit for Approval',
      action: async () => {
        setIsActionLoading(true);
        try {
          await quotationApi.submitApproval(quotation._id || quotation.id);
          addToast?.('Quotation submitted for approval!', 'success');
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
          await fetchQuotation();
        } catch (err) {
          alert(err.message || 'Failed to submit for approval.');
        } finally {
          setIsActionLoading(false);
        }
      }
    });
  };

  const handleApprove = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Approve Quotation',
      message: 'Approve this proposal? Once approved, it can be formally sent to the client.',
      type: 'success',
      confirmText: 'Approve Proposal',
      action: async () => {
        setIsActionLoading(true);
        try {
          await quotationApi.approve(quotation._id || quotation.id);
          addToast?.('Quotation approved successfully!', 'success');
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
          await fetchQuotation();
        } catch (err) {
          alert(err.message || 'Failed to approve quotation.');
        } finally {
          setIsActionLoading(false);
        }
      }
    });
  };

  const handleRejectConfirm = async (reason) => {
    setIsActionLoading(true);
    try {
      await quotationApi.reject(quotation._id || quotation.id, reason);
      addToast?.('Quotation rejected with reason recorded.', 'warning');
      setIsRejectModalOpen(false);
      await fetchQuotation();
    } catch (err) {
      alert(err.message || 'Failed to reject quotation.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleSend = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Mark Quotation as Sent',
      message: 'Mark this proposal as SENT to client? This activates the validity period and enables client acceptance tracking.',
      type: 'primary',
      confirmText: 'Mark Sent',
      action: async () => {
        setIsActionLoading(true);
        try {
          await quotationApi.send(quotation._id || quotation.id);
          addToast?.('Quotation marked as SENT!', 'success');
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
          await fetchQuotation();
        } catch (err) {
          alert(err.message || 'Failed to mark as sent.');
        } finally {
          setIsActionLoading(false);
        }
      }
    });
  };

  const handleAccept = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Record Client Acceptance',
      message: 'Confirm that client has formally accepted this quotation? Once accepted, it can be converted to a Customer Order.',
      type: 'success',
      confirmText: 'Mark Accepted',
      action: async () => {
        setIsActionLoading(true);
        try {
          await quotationApi.accept(quotation._id || quotation.id);
          addToast?.('Quotation marked as ACCEPTED by client!', 'success');
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
          await fetchQuotation();
        } catch (err) {
          alert(err.message || 'Failed to record acceptance.');
        } finally {
          setIsActionLoading(false);
        }
      }
    });
  };

  const handleExpire = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Mark Quotation as Expired',
      message: 'Mark this proposal as EXPIRED? A revision will be required if the client wishes to proceed later.',
      type: 'danger',
      confirmText: 'Mark Expired',
      action: async () => {
        setIsActionLoading(true);
        try {
          await quotationApi.expire(quotation._id || quotation.id);
          addToast?.('Quotation marked as EXPIRED.', 'info');
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
          await fetchQuotation();
        } catch (err) {
          alert(err.message || 'Failed to mark as expired.');
        } finally {
          setIsActionLoading(false);
        }
      }
    });
  };

  // Section 10: Revision UI (QT-00001 -> QT-00001-R1)
  const handleCreateRevision = () => {
    setIsReviseModalOpen(true);
  };

  const handleDelete = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Quotation',
      message: `Are you sure you want to delete ${quotation.quotationNo || 'this quotation'}? This action is permanent.`,
      type: 'danger',
      confirmText: 'Delete Permanently',
      action: async () => {
        setIsActionLoading(true);
        try {
          await quotationApi.delete(quotation._id || quotation.id);
          addToast?.('Quotation deleted.', 'info');
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
          navigate('/crm/quotations');
        } catch (err) {
          alert(err.message || 'Failed to delete quotation.');
        } finally {
          setIsActionLoading(false);
        }
      }
    });
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 60, gap: 12 }}>
        <Loader2 size={30} style={{ animation: 'spin 1s linear infinite' }} color="#2E6FA0" />
        <span style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>Loading quotation details...</span>
      </div>
    );
  }

  if (error || !quotation) {
    return (
      <div style={{ padding: 30, textAlign: 'center', backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0' }}>
        <AlertCircle size={36} color="#dc2626" style={{ margin: '0 auto 10px' }} />
        <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>Unable to Load Quotation</div>
        <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>{error || 'The requested quotation could not be found.'}</div>
        <button
          type="button"
          onClick={() => navigate('/crm/quotations')}
          style={{
            marginTop: 16,
            padding: '7px 16px',
            borderRadius: 6,
            backgroundColor: '#2E6FA0',
            color: '#ffffff',
            border: 'none',
            fontSize: 12.5,
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          Back to Quotations
        </button>
      </div>
    );
  }

  const status = (quotation.status || 'DRAFT').toUpperCase();
  const qId = quotation._id || quotation.id;
  const qNo = quotation.quotationNo || `QT-${qId}`;
  const items = quotation.lineItems || quotation.items || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 1100, margin: '0 auto' }}>
      {/* ── 1. Top Header with Customer Snapshot ── */}
      <QuotationDetailHeader quotation={quotation} />

      {/* ── 2. Status Milestones & Rejection Blocks ── */}
      <ApprovalMetaBlock quotation={quotation} />

      {/* ── 3. Status-Driven Actions Bar (Strictly Section 11 State Machine) ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          backgroundColor: '#ffffff',
          padding: '12px 16px',
          borderRadius: 8,
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Actions:
          </span>

          {/* Edit Quotation: Available for ALL statuses */}
          {hasPermission('quotations', 'edit') && (
            <button
              type="button"
              onClick={() => navigate(`/crm/quotations/${qId}/edit`)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 12px',
                borderRadius: 7,
                border: '1px solid #c0d8ec',
                backgroundColor: '#edf5fb',
                color: '#2E6FA0',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer'
              }}
              title="Edit Quotation"
            >
              <Edit3 size={13} />
              <span>Edit Quotation</span>
            </button>
          )}

          {/* Revise Quotation: Available for ALL statuses */}
          {(canEditQuote || canCreateQuote) && (
            <button
              type="button"
              onClick={handleCreateRevision}
              disabled={isActionLoading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 12px',
                borderRadius: 7,
                border: '1px solid #ddd6fe',
                backgroundColor: '#ede9fe',
                color: '#7c3aed',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer'
              }}
              title="Create a new revision of this quotation"
            >
              <RotateCcw size={13} />
              <span>Revise Quotation</span>
            </button>
          )}

          {/* DRAFT: Submit for Approval, Delete */}
          {status === 'DRAFT' && (
            <>
              {(canEditQuote || canCreateQuote) && (
                <button
                  type="button"
                  onClick={handleSubmitForApproval}
                  disabled={isActionLoading}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '6px 14px',
                    borderRadius: 7,
                    backgroundColor: '#2E6FA0',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(46,111,160,0.25)'
                  }}
                >
                  <Send size={13} />
                  <span>Submit for Approval</span>
                </button>
              )}

              {canDeleteQuote && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isActionLoading}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '6px 10px',
                    borderRadius: 7,
                    border: '1px solid #fecaca',
                    backgroundColor: '#fef2f2',
                    color: '#dc2626',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <Trash2 size={13} />
                  <span>Delete</span>
                </button>
              )}
            </>
          )}

          {/* PENDING_APPROVAL: Approve* (RBAC), Reject* (RBAC) — NO edit */}
          {status === 'PENDING_APPROVAL' && canApprove && (
            <>
              <button
                type="button"
                onClick={handleApprove}
                disabled={isActionLoading}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '6px 14px',
                  borderRadius: 7,
                  backgroundColor: '#059669',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(5,150,105,0.25)'
                }}
              >
                <CheckCircle2 size={13} />
                <span>Approve Proposal</span>
              </button>

              <button
                type="button"
                onClick={() => setIsRejectModalOpen(true)}
                disabled={isActionLoading}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '6px 12px',
                  borderRadius: 7,
                  border: '1px solid #fecaca',
                  backgroundColor: '#fef2f2',
                  color: '#dc2626',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <XCircle size={13} />
                <span>Reject...</span>
              </button>
            </>
          )}

          {/* APPROVED: Send, Create Revision */}
          {status === 'APPROVED' && (
            <>
              <button
                type="button"
                onClick={handleSend}
                disabled={isActionLoading}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '6px 14px',
                  borderRadius: 7,
                  backgroundColor: '#4f46e5',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(79,70,229,0.25)'
                }}
              >
                <Send size={13} />
                <span>Send to Customer</span>
              </button>
            </>
          )}

          {/* SENT: Mark Accepted, Mark Expired, Create Revision */}
          {status === 'SENT' && (
            <>
              <button
                type="button"
                onClick={handleAccept}
                disabled={isActionLoading}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '6px 14px',
                  borderRadius: 7,
                  backgroundColor: '#059669',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(5,150,105,0.25)'
                }}
              >
                <CheckCircle2 size={13} />
                <span>Mark Accepted</span>
              </button>

              <button
                type="button"
                onClick={handleExpire}
                disabled={isActionLoading}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '6px 12px',
                  borderRadius: 7,
                  border: '1px solid #fed7aa',
                  backgroundColor: '#fff7ed',
                  color: '#ea580c',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <Clock size={13} />
                <span>Mark Expired</span>
              </button>
            </>
          )}

          {/* ACCEPTED: Convert to Sales Order */}
          {status === 'ACCEPTED' && (
            <ConvertToOrderButton quotation={quotation} onConverted={fetchQuotation} />
          )}


          {status !== 'DRAFT' && status !== 'ACCEPTED' && status !== 'CANCELLED' && canDeleteQuote && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isActionLoading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 10px',
                borderRadius: 7,
                border: '1px solid #fecaca',
                backgroundColor: '#fef2f2',
                color: '#dc2626',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer'
              }}
              title="Cancel / Delete quotation"
            >
              <Trash2 size={13} />
              <span>Delete</span>
            </button>
          )}

          {status === 'CANCELLED' && (
            <span style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }}>
              This quotation is cancelled (read-only).
            </span>
          )}
        </div>

        {/* View / Download PDF Button (Available on all statuses once created) */}
        <PdfViewButton quotationId={qId} quotationNo={qNo} />
      </div>

      {/* ── 4. Line Items Table (with Feet/Inches + MM Display) ── */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Layers size={14} color="#2E6FA0" />
            <span style={{ fontSize: 12, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Quotation Line Items ({items.length})
            </span>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 12 }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <th style={{ padding: '10px 14px', width: 40 }}>#</th>
                <th style={{ padding: '10px 14px' }}>Description & Product Details</th>
                <th style={{ padding: '10px 14px', width: 90 }}>Unit</th>
                <th style={{ padding: '10px 14px', width: 70, textAlign: 'right' }}>Qty</th>
                <th style={{ padding: '10px 14px', width: 100, textAlign: 'right' }}>Rate (₹)</th>
                <th style={{ padding: '10px 14px', width: 90, textAlign: 'right' }}>Discount</th>
                <th style={{ padding: '10px 14px', width: 70, textAlign: 'right' }}>Tax %</th>
                <th style={{ padding: '10px 14px', width: 110, textAlign: 'right' }}>Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => {
                const isUnit = item.unit === 'UNIT';
                const hasEnteredDims = isUnit && (item.lengthFt || item.widthFt || item.heightFt || item.lengthIn || item.widthIn || item.heightIn);
                const hasMm = isUnit && (item.lengthMm || item.widthMm || item.heightMm || item.sizeMm);

                return (
                  <React.Fragment key={idx}>
                    <tr style={{ borderBottom: hasEnteredDims || hasMm ? 'none' : '1px solid #f1f5f9' }}>
                      <td style={{ padding: '10px 14px', color: '#94a3b8', fontWeight: 600 }}>{idx + 1}</td>
                      <td style={{ padding: '10px 14px' }}>
                        {(() => {
                          const pTitle = safeStr(
                            item.productOrService ||
                            item.name ||
                            item.productName ||
                            item.product_name ||
                            item.product ||
                            item.item ||
                            item.description,
                            'Powder Coating Item'
                          );
                          const pDesc = safeStr(item.description, '');
                          const showDesc = pDesc && pDesc.trim().toLowerCase() !== pTitle.trim().toLowerCase();

                          return (
                            <>
                              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>
                                {pTitle}
                              </div>
                              {showDesc && (
                                <div style={{ fontSize: 11.5, color: '#475569', marginTop: 2, lineHeight: 1.35 }}>
                                  {pDesc}
                                </div>
                              )}
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, fontSize: 11, color: '#64748b' }}>
                                {item.productCode && <span>Code: <b>{safeStr(item.productCode)}</b></span>}
                                {item.customerColourCode && (
                                  <span>Cust Color: <b style={{ color: '#1e293b' }}>{safeStr(item.customerColourCode)}</b></span>
                                )}
                                {(item.niltoneColourCode || item.colourCode) && (
                                  <span>Niltone Color: <b style={{ color: '#059669' }}>{safeStr(item.niltoneColourCode || item.colourCode)}</b></span>
                                )}
                              </div>
                            </>
                          );
                        })()}
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{ fontSize: 11, fontWeight: 700, backgroundColor: '#f1f5f9', color: '#475569', padding: '2px 6px', borderRadius: 4 }}>
                          {safeStr(item.unit, 'PCS')}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>
                        {item.quantity || item.qty || 1}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 600, color: '#475569' }}>
                        ₹{Number(item.rate || item.unitPrice || 0).toLocaleString('en-IN')}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', color: item.discount ? '#dc2626' : '#94a3b8' }}>
                        {item.discount ? `-₹${Number(item.discount).toLocaleString('en-IN')}` : '—'}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', color: '#475569' }}>
                        {item.taxPercent ?? item.tax ?? 18}%
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 800, color: '#059669' }}>
                        ₹{Number(item.amount ?? (item.quantity * item.rate) ?? 0).toLocaleString('en-IN')}
                      </td>
                    </tr>

                    {/* Section 8: Feet/Inches -> MM Conversion display */}
                    {(hasEnteredDims || hasMm) && (
                      <tr style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: '#f8fafc' }}>
                        <td />
                        <td colSpan={7} style={{ padding: '6px 14px 10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', fontSize: 11.5 }}>
                            <span style={{ fontWeight: 700, color: '#2E6FA0' }}>Dimensions:</span>

                            {/* Length */}
                            {(item.lengthFt !== undefined || item.lengthMm !== undefined) && (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, backgroundColor: '#ffffff', padding: '2px 8px', borderRadius: 4, border: '1px solid #e2e8f0' }}>
                                <span style={{ color: '#64748b' }}>L:</span>
                                <b>{item.lengthFt || 0} ft {item.lengthIn || 0} in</b>
                                {item.lengthMm && <span style={{ color: '#0284c7', fontWeight: 700 }}>→ {item.lengthMm} mm</span>}
                              </div>
                            )}

                            {/* Width */}
                            {(item.widthFt !== undefined || item.widthMm !== undefined) && (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, backgroundColor: '#ffffff', padding: '2px 8px', borderRadius: 4, border: '1px solid #e2e8f0' }}>
                                <span style={{ color: '#64748b' }}>W:</span>
                                <b>{item.widthFt || 0} ft {item.widthIn || 0} in</b>
                                {item.widthMm && <span style={{ color: '#0284c7', fontWeight: 700 }}>→ {item.widthMm} mm</span>}
                              </div>
                            )}

                            {/* Height */}
                            {(item.heightFt !== undefined || item.heightMm !== undefined) && (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, backgroundColor: '#ffffff', padding: '2px 8px', borderRadius: 4, border: '1px solid #e2e8f0' }}>
                                <span style={{ color: '#64748b' }}>H:</span>
                                <b>{item.heightFt || 0} ft {item.heightIn || 0} in</b>
                                {item.heightMm && <span style={{ color: '#0284c7', fontWeight: 700 }}>→ {item.heightMm} mm</span>}
                              </div>
                            )}

                            {/* Total Size in MM */}
                            {item.sizeMm && (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#059669', fontWeight: 700 }}>
                                <span>Size: {item.sizeMm}</span>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── 5. Financial Totals (Strictly Server-Calculated, Section 9) ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 14 }}>
        {/* Left: Commercial Terms & Notes */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#2E6FA0', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Commercial Terms
          </div>

          <div style={{ fontSize: 12, color: '#475569', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>Payment Terms: </span>
              <span>{safeStr(quotation.paymentTerms, 'Standard Payment Terms')}</span>
            </div>
            <div>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>Delivery Terms: </span>
              <span>{safeStr(quotation.deliveryTerms, 'Standard Delivery Terms')}</span>
            </div>
            {quotation.termsAndConditions && (
              <div style={{ marginTop: 4, whiteSpace: 'pre-wrap', backgroundColor: '#f8fafc', padding: 8, borderRadius: 6, border: '1px solid #eef2f6', fontSize: 11.5, color: '#64748b' }}>
                {safeStr(quotation.termsAndConditions)}
              </div>
            )}
            {quotation.notes && (
              <div style={{ fontStyle: 'italic', color: '#64748b', fontSize: 11.5 }}>
                <b>Notes:</b> {safeStr(quotation.notes)}
              </div>
            )}
          </div>
        </div>

        {/* Right: Server Totals Block */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#2E6FA0', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1px solid #f1f5f9', paddingBottom: 6 }}>
            Server-Calculated Financial Summary
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5 }}>
            <span style={{ color: '#64748b' }}>Subtotal:</span>
            <b style={{ color: '#0f172a' }}>
              ₹{Number(quotation.subtotal ?? quotation.totalAmount ?? 0).toLocaleString('en-IN')}
            </b>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5 }}>
            <span style={{ color: '#64748b' }}>Discount Total:</span>
            <span style={{ color: quotation.discountTotal ? '#dc2626' : '#94a3b8', fontWeight: 600 }}>
              {quotation.discountTotal ? `-₹${Number(quotation.discountTotal).toLocaleString('en-IN')}` : '₹0'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5 }}>
            <span style={{ color: '#64748b' }}>Taxable Amount:</span>
            <span style={{ color: '#0f172a', fontWeight: 600 }}>
              ₹{Number(quotation.taxableAmount ?? (quotation.subtotal - (quotation.discountTotal || 0)) ?? 0).toLocaleString('en-IN')}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5 }}>
            <span style={{ color: '#64748b' }}>GST / Tax Total:</span>
            <b style={{ color: '#0f172a' }}>
              ₹{Number(quotation.taxTotal ?? quotation.taxAmount ?? quotation.tax_amount ?? 0).toLocaleString('en-IN')}
            </b>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: 6,
              paddingTop: 8,
              borderTop: '1px solid #e2e8f0',
              fontSize: 14
            }}
          >
            <span style={{ fontWeight: 800, color: '#0f172a' }}>Grand Total:</span>
            <span style={{ fontSize: 18, fontWeight: 800, color: '#059669' }}>
              ₹{Number(quotation.grandTotal ?? quotation.finalAmount ?? quotation.total_amount ?? 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* ── 6. Rejection Modal (Required Reason) ── */}
      <QuotationRejectModal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        onConfirm={handleRejectConfirm}
        quotationNo={qNo}
        isLoading={isActionLoading}
      />

      {/* Revise Quotation Modal */}
      <QuotationReviseModal
        isOpen={isReviseModalOpen}
        quotation={quotation}
        onClose={() => setIsReviseModalOpen(false)}
        onSuccess={async (newQuote, shouldOpenEditor) => {
          if (!shouldOpenEditor) {
            await fetchQuotation();
          }
        }}
      />

      {/* ── 7. Reusable Consequential Action Confirm Dialog ── */}
      <CrmConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => !isActionLoading && setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDialog.action}
        title={confirmDialog.title}
        itemName={qNo}
        message={confirmDialog.message}
        confirmText={confirmDialog.confirmText}
        cancelText="Cancel"
        type={confirmDialog.type}
        isLoading={isActionLoading}
      />
    </div>
  );
};

export default CrmQuotationDetail;
