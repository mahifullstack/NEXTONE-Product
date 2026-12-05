import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown, Check, Loader2, FileText, Clock, CheckCircle2,
  Send, CheckCheck, XCircle, AlertTriangle, Ban
} from 'lucide-react';

const STATUS_LIST = [
  { key: 'DRAFT', label: 'Draft', bg: '#f1f5f9', color: '#475569', border: '#cbd5e1', icon: FileText, desc: 'Initial proposal' },
  { key: 'PENDING_APPROVAL', label: 'Pending Approval', bg: '#fffbeb', color: '#d97706', border: '#fde68a', icon: Clock, desc: 'Awaiting manager approval' },
  { key: 'APPROVED', label: 'Approved', bg: '#f0f9ff', color: '#0284c7', border: '#bae6fd', icon: CheckCircle2, desc: 'Ready to send to client' },
  { key: 'SENT', label: 'Sent', bg: '#eef2ff', color: '#4f46e5', border: '#c7d2fe', icon: Send, desc: 'Delivered to customer' },
  { key: 'ACCEPTED', label: 'Accepted', bg: '#ecfdf5', color: '#059669', border: '#a7f3d0', icon: CheckCheck, desc: 'Customer agreed terms' },
  { key: 'REJECTED', label: 'Rejected', bg: '#fef2f2', color: '#dc2626', border: '#fecaca', icon: XCircle, desc: 'Declined proposal' },
  { key: 'EXPIRED', label: 'Expired', bg: '#fff7ed', color: '#ea580c', border: '#fed7aa', icon: AlertTriangle, desc: 'Validity elapsed' },
  { key: 'CANCELLED', label: 'Cancelled', bg: '#f8fafc', color: '#94a3b8', border: '#e2e8f0', icon: Ban, desc: 'Voided quotation' }
];

export const QuotationStatusChanger = ({
  status,
  quotation,
  onStatusChange,
  onRejectRequest,
  isLoading = false,
  disabled = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, openUpward: false });
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const normalizedKey = (status || 'DRAFT')
    .toUpperCase()
    .trim()
    .replace(/\s+/g, '_');

  const currentConfig = STATUS_LIST.find(s => s.key === normalizedKey) || STATUS_LIST[0];
  const CurrentIcon = currentConfig.icon;

  const updatePosition = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuHeight = 310;
    const menuWidth = 230;

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < menuHeight && spaceAbove > spaceBelow;

    setCoords({
      top: openUpward ? rect.top - 6 : rect.bottom + 6,
      left: Math.min(window.innerWidth - menuWidth - 16, Math.max(12, rect.left)),
      openUpward
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleScrollOrResize = () => updatePosition();
    const handleMouseDown = (e) => {
      if (
        menuRef.current && !menuRef.current.contains(e.target) &&
        buttonRef.current && !buttonRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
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
  }, [isOpen]);

  const handleSelectStatus = (targetKey) => {
    setIsOpen(false);
    if (targetKey === normalizedKey) return;

    if (targetKey === 'REJECTED') {
      onRejectRequest?.(quotation);
    } else {
      onStatusChange?.(quotation, targetKey);
    }
  };

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }} onClick={e => e.stopPropagation()}>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled || isLoading}
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '3px 8px 3px 10px',
          borderRadius: 20,
          backgroundColor: currentConfig.bg,
          color: currentConfig.color,
          border: `1px solid ${isOpen ? currentConfig.color : currentConfig.border}`,
          fontSize: 11.5,
          fontWeight: 700,
          letterSpacing: '0.01em',
          whiteSpace: 'nowrap',
          cursor: disabled || isLoading ? 'not-allowed' : 'pointer',
          outline: 'none',
          boxShadow: isOpen ? '0 0 0 2px rgba(46, 111, 160, 0.2)' : '0 1px 2px rgba(0,0,0,0.03)',
          transition: 'all 0.15s ease'
        }}
        onMouseEnter={(e) => {
          if (!disabled && !isLoading) {
            e.currentTarget.style.filter = 'brightness(0.96)';
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.filter = 'none';
        }}
        title="Click to change quotation status"
      >
        {isLoading ? (
          <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />
        ) : (
          <CurrentIcon size={12} strokeWidth={2.4} />
        )}
        <span>{currentConfig.label}</span>
        <ChevronDown size={11} strokeWidth={2.5} style={{ opacity: 0.7, transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
      </button>

      {/* Dropdown Portal */}
      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: 230,
              backgroundColor: '#ffffff',
              borderRadius: 9,
              boxShadow: '0 12px 28px -4px rgba(0, 0, 0, 0.14), 0 8px 12px -6px rgba(0, 0, 0, 0.08)',
              border: '1px solid #e2e8f0',
              padding: 6,
              zIndex: 99999,
              animation: 'fadeIn 0.12s ease-out'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '4px 8px 6px 8px', borderBottom: '1px solid #f1f5f9', marginBottom: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 10.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Change Status
              </span>
              <span style={{ fontSize: 10, color: '#94a3b8' }}>
                {quotation?.quotationNo || ''}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, maxHeight: 270, overflowY: 'auto' }}>
              {STATUS_LIST.map((item) => {
                const isSelected = item.key === normalizedKey;
                const Icon = item.icon;

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectStatus(item.key)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      width: '100%',
                      padding: '6px 8px',
                      borderRadius: 6,
                      border: 'none',
                      backgroundColor: isSelected ? '#edf5fb' : 'transparent',
                      color: isSelected ? '#2E6FA0' : '#1e293b',
                      fontSize: 12,
                      fontWeight: isSelected ? 700 : 500,
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.12s ease'
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 22,
                        height: 22,
                        borderRadius: 11,
                        backgroundColor: item.bg,
                        color: item.color,
                        border: `1px solid ${item.border}`,
                        flexShrink: 0
                      }}
                    >
                      <Icon size={12} strokeWidth={2.4} />
                    </span>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 11.5, fontWeight: isSelected ? 700 : 600, color: item.color }}>
                        {item.label}
                      </div>
                      <div style={{ fontSize: 9.5, color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.desc}
                      </div>
                    </div>

                    {isSelected && (
                      <Check size={14} color="#2E6FA0" strokeWidth={2.6} style={{ flexShrink: 0 }} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default QuotationStatusChanger;
