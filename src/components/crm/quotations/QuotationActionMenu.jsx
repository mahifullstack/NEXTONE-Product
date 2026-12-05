import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  MoreVertical, Eye, Download, Edit3, Trash2,
  Loader2, Send, CheckCircle2, Clock, CheckCheck, XCircle, AlertTriangle, RotateCcw
} from 'lucide-react';
import { useCrm } from '../../../context/CrmContext.jsx';
import { quotationApi } from '../../../api/quotationApi.js';
import { QuotationStatusBadge } from './QuotationStatusBadge.jsx';

export const QuotationActionMenu = ({
  quotation,
  isOpen,
  onToggle,
  onClose,
  onDelete,
  onStatusChange,
  onRejectRequest,
  onRevise
}) => {
  const navigate = useNavigate();
  const { hasPermission, addToast } = useCrm();

  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const [coords, setCoords] = useState({ top: 0, left: 0, openUpward: false });
  const [isDownloading, setIsDownloading] = useState(false);

  const qId = quotation?._id || quotation?.id;
  const qNo = quotation?.quotationNo || quotation?.quotation_no || `QT-${qId}`;
  const status = (quotation?.status || 'DRAFT').toUpperCase();

  // Calculate coordinates relative to viewport for portal
  const updatePosition = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuHeight = 260;
    const menuWidth = 215;

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < menuHeight && spaceAbove > spaceBelow;

    setCoords({
      top: openUpward ? rect.top - 6 : rect.bottom + 6,
      left: Math.max(12, rect.right - menuWidth),
      openUpward
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleScrollOrResize = () => {
      updatePosition();
    };

    const handleMouseDown = (e) => {
      if (
        menuRef.current && !menuRef.current.contains(e.target) &&
        buttonRef.current && !buttonRef.current.contains(e.target)
      ) {
        onClose();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const cleanErrorMessage = (err) => {
    let errMsg = err?.message || 'Unable to load PDF for this quotation.';
    try {
      if (typeof errMsg === 'string' && errMsg.startsWith('{')) {
        const parsed = JSON.parse(errMsg);
        errMsg = parsed.message || errMsg;
      }
    } catch {}
    return errMsg;
  };

  const handleViewDetails = (e) => {
    e.stopPropagation();
    onClose();
    navigate(`/crm/quotations/${qId}`);
  };

  const handleEdit = (e) => {
    e.stopPropagation();
    onClose();
    navigate(`/crm/quotations/${qId}/edit`);
  };

  const handleDownloadPdf = async (e) => {
    e.stopPropagation();
    if (!qId || isDownloading) return;

    setIsDownloading(true);
    try {
      const blob = await quotationApi.getPdfBlob(qId);
      const fileUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = fileUrl;
      link.download = `${qNo || 'Quotation'}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(fileUrl), 2000);
      addToast?.(`Quotation ${qNo} downloaded successfully.`, 'success');
      onClose();
    } catch (err) {
      console.error('Failed to download quotation PDF:', err);
      alert(cleanErrorMessage(err));
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    onClose();
    onDelete?.(e, quotation);
  };

  const handleStatusClick = (newStatus) => {
    onClose();
    if (newStatus === 'REJECTED') {
      onRejectRequest?.(quotation);
    } else {
      onStatusChange?.(quotation, newStatus);
    }
  };

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      {/* 3-Dots Trigger Button */}
      <button
        ref={buttonRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle(!isOpen);
        }}
        style={{
          width: 30,
          height: 30,
          borderRadius: 6,
          border: isOpen ? '1px solid #2E6FA0' : '1px solid #e2e8f0',
          backgroundColor: isOpen ? '#edf5fb' : '#ffffff',
          color: isOpen ? '#2E6FA0' : '#64748b',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          padding: 0,
          transition: 'all 0.15s ease',
          boxShadow: isOpen ? '0 0 0 2px rgba(46,111,160,0.15)' : 'none'
        }}
        onMouseEnter={(e) => {
          if (!isOpen) {
            e.currentTarget.style.backgroundColor = '#f8fafc';
            e.currentTarget.style.borderColor = '#cbd5e1';
            e.currentTarget.style.color = '#0f172a';
          }
        }}
        onMouseLeave={(e) => {
          if (!isOpen) {
            e.currentTarget.style.backgroundColor = '#ffffff';
            e.currentTarget.style.borderColor = '#e2e8f0';
            e.currentTarget.style.color = '#64748b';
          }
        }}
        title="More Actions"
        aria-label="Actions"
      >
        <MoreVertical size={16} />
      </button>

      {/* Floating Action Menu rendered in Portal (guarantees zero clipping by table overflow) */}
      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: coords.openUpward ? 'auto' : coords.top,
              bottom: coords.openUpward ? window.innerHeight - coords.top : 'auto',
              left: coords.left,
              width: 215,
              backgroundColor: '#ffffff',
              borderRadius: 9,
              border: '1px solid #e2e8f0',
              boxShadow: '0 12px 28px -4px rgba(15, 23, 42, 0.16), 0 4px 10px -2px rgba(15, 23, 42, 0.08)',
              padding: '4px',
              zIndex: 99999,
              textAlign: 'left',
              animation: 'fadeInDown 0.15s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          >
            {/* Context Header */}
            <div
              style={{
                padding: '6px 10px 7px',
                borderBottom: '1px solid #f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 4
              }}
            >
              <div style={{ fontSize: 11.5, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}>
                {qNo}
              </div>
              <QuotationStatusBadge status={quotation?.status} />
            </div>

            {/* Menu Items */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {/* 1. View Details */}
              <button
                type="button"
                onClick={handleViewDetails}
                style={itemStyle}
                onMouseEnter={handleItemHover}
                onMouseLeave={handleItemLeave}
              >
                <Eye size={13.5} color="#2E6FA0" />
                <span style={{ flex: 1 }}>View Details</span>
              </button>

              {/* 2. Edit Quotation */}
              {hasPermission('quotations', 'edit') && (
                <button
                  type="button"
                  onClick={handleEdit}
                  style={itemStyle}
                  onMouseEnter={handleItemHover}
                  onMouseLeave={handleItemLeave}
                >
                  <Edit3 size={13.5} color="#2563eb" />
                  <span style={{ flex: 1, color: '#1e40af', fontWeight: 600 }}>Edit Quotation</span>
                </button>
              )}

              {/* 3. Revise Quotation */}
              {onRevise && (hasPermission('quotations', 'edit') || hasPermission('quotations', 'create')) && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClose();
                    onRevise(quotation);
                  }}
                  style={itemStyle}
                  onMouseEnter={handleItemHover}
                  onMouseLeave={handleItemLeave}
                >
                  <RotateCcw size={13.5} color="#7c3aed" />
                  <span style={{ flex: 1, color: '#6d28d9', fontWeight: 600 }}>Revise Quotation</span>
                </button>
              )}

              {/* 4. Download PDF */}
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isDownloading}
                style={{
                  ...itemStyle,
                  cursor: isDownloading ? 'wait' : 'pointer',
                  opacity: isDownloading ? 0.7 : 1
                }}
                onMouseEnter={handleItemHover}
                onMouseLeave={handleItemLeave}
              >
                {isDownloading ? (
                  <Loader2 size={13.5} color="#16a34a" style={{ animation: 'spin 1s linear infinite' }} />
                ) : (
                  <Download size={13.5} color="#16a34a" />
                )}
                <span style={{ flex: 1 }}>{isDownloading ? 'Downloading...' : 'Download PDF'}</span>
              </button>

              {/* 4. Status Transitions & Actions */}
              {onStatusChange && (
                <>
                  <div style={{ height: 1, backgroundColor: '#f1f5f9', margin: '3px 0' }} />
                  {status === 'DRAFT' && hasPermission('quotations', 'edit') && (
                    <button
                      type="button"
                      onClick={() => handleStatusClick('PENDING_APPROVAL')}
                      style={itemStyle}
                      onMouseEnter={handleItemHover}
                      onMouseLeave={handleItemLeave}
                    >
                      <Clock size={13.5} color="#d97706" />
                      <span style={{ flex: 1 }}>Submit for Approval</span>
                    </button>
                  )}

                  {status === 'PENDING_APPROVAL' && hasPermission('quotations', 'approve') && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleStatusClick('APPROVED')}
                        style={itemStyle}
                        onMouseEnter={handleItemHover}
                        onMouseLeave={handleItemLeave}
                      >
                        <CheckCircle2 size={13.5} color="#0284c7" />
                        <span style={{ flex: 1 }}>Approve Quotation</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusClick('REJECTED')}
                        style={itemStyle}
                        onMouseEnter={handleItemHover}
                        onMouseLeave={handleItemLeave}
                      >
                        <XCircle size={13.5} color="#dc2626" />
                        <span style={{ flex: 1 }}>Reject Quotation</span>
                      </button>
                    </>
                  )}

                  {status === 'APPROVED' && hasPermission('quotations', 'edit') && (
                    <button
                      type="button"
                      onClick={() => handleStatusClick('SENT')}
                      style={itemStyle}
                      onMouseEnter={handleItemHover}
                      onMouseLeave={handleItemLeave}
                    >
                      <Send size={13.5} color="#4f46e5" />
                      <span style={{ flex: 1 }}>Mark as Sent</span>
                    </button>
                  )}

                  {status === 'SENT' && hasPermission('quotations', 'edit') && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleStatusClick('ACCEPTED')}
                        style={itemStyle}
                        onMouseEnter={handleItemHover}
                        onMouseLeave={handleItemLeave}
                      >
                        <CheckCheck size={13.5} color="#059669" />
                        <span style={{ flex: 1 }}>Mark as Accepted</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusClick('EXPIRED')}
                        style={itemStyle}
                        onMouseEnter={handleItemHover}
                        onMouseLeave={handleItemLeave}
                      >
                        <AlertTriangle size={13.5} color="#ea580c" />
                        <span style={{ flex: 1 }}>Mark as Expired</span>
                      </button>
                    </>
                  )}

                  {status === 'ACCEPTED' && hasPermission('quotations', 'edit') && (
                    <button
                      type="button"
                      onClick={() => handleStatusClick('CANCELLED')}
                      style={itemStyle}
                      onMouseEnter={handleItemHover}
                      onMouseLeave={handleItemLeave}
                    >
                      <AlertTriangle size={13.5} color="#64748b" />
                      <span style={{ flex: 1 }}>Mark as Cancelled</span>
                    </button>
                  )}

                  {(status === 'REJECTED' || status === 'EXPIRED' || status === 'CANCELLED') && hasPermission('quotations', 'edit') && (
                    <button
                      type="button"
                      onClick={() => handleStatusClick('DRAFT')}
                      style={itemStyle}
                      onMouseEnter={handleItemHover}
                      onMouseLeave={handleItemLeave}
                    >
                      <Clock size={13.5} color="#2E6FA0" />
                      <span style={{ flex: 1 }}>Reset to Draft</span>
                    </button>
                  )}
                </>
              )}

              {/* 5. Delete Action (Divider + Red Button) */}
              {hasPermission('quotations', 'delete') && (
                <>
                  <div style={{ height: 1, backgroundColor: '#f1f5f9', margin: '3px 0' }} />
                  <button
                    type="button"
                    onClick={handleDelete}
                    style={{
                      ...itemStyle,
                      color: '#dc2626'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#fef2f2';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <Trash2 size={13.5} color="#dc2626" />
                    <span style={{ flex: 1, fontWeight: 700 }}>Delete Quotation</span>
                  </button>
                </>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

const itemStyle = {
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '7px 10px',
  borderRadius: 6,
  border: 'none',
  backgroundColor: 'transparent',
  fontSize: 12,
  fontWeight: 500,
  color: '#334155',
  cursor: 'pointer',
  textAlign: 'left',
  transition: 'background-color 0.12s ease',
  boxSizing: 'border-box'
};

const handleItemHover = (e) => {
  e.currentTarget.style.backgroundColor = '#f8fafc';
};

const handleItemLeave = (e) => {
  e.currentTarget.style.backgroundColor = 'transparent';
};

export default QuotationActionMenu;
