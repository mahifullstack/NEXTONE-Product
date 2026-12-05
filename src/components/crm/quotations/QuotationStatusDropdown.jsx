import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  FileText, Clock, CheckCircle2, Send, CheckCheck,
  XCircle, AlertTriangle, Ban, ChevronDown, Check, Loader2
} from 'lucide-react';

export const ALL_QUOTATION_STATUSES = [
  {
    key: 'DRAFT',
    label: 'Draft',
    bg: '#f1f5f9',
    color: '#475569',
    border: '#cbd5e1',
    icon: FileText
  },
  {
    key: 'PENDING_APPROVAL',
    label: 'Pending Approval',
    bg: '#fffbeb',
    color: '#d97706',
    border: '#fde68a',
    icon: Clock
  },
  {
    key: 'APPROVED',
    label: 'Approved',
    bg: '#f0f9ff',
    color: '#0284c7',
    border: '#bae6fd',
    icon: CheckCircle2
  },
  {
    key: 'SENT',
    label: 'Sent',
    bg: '#eef2ff',
    color: '#4f46e5',
    border: '#c7d2fe',
    icon: Send
  },
  {
    key: 'ACCEPTED',
    label: 'Accepted',
    bg: '#ecfdf5',
    color: '#059669',
    border: '#a7f3d0',
    icon: CheckCheck
  },
  {
    key: 'REJECTED',
    label: 'Rejected',
    bg: '#fef2f2',
    color: '#dc2626',
    border: '#fecaca',
    icon: XCircle
  },
  {
    key: 'EXPIRED',
    label: 'Expired',
    bg: '#fff7ed',
    color: '#ea580c',
    border: '#fed7aa',
    icon: AlertTriangle
  },
  {
    key: 'CANCELLED',
    label: 'Cancelled',
    bg: '#f8fafc',
    color: '#94a3b8',
    border: '#e2e8f0',
    icon: Ban
  }
];

export const QuotationStatusDropdown = ({
  quotation,
  currentStatus,
  onStatusChange,
  onRejectRequest,
  disabled = false,
  size = 'normal'
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, openUpward: false });

  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const statusKey = (currentStatus || quotation?.status || 'DRAFT')
    .toUpperCase()
    .trim()
    .replace(/\s+/g, '_');

  const currentConfig = ALL_QUOTATION_STATUSES.find(s => s.key === statusKey) || ALL_QUOTATION_STATUSES[0];
  const Icon = currentConfig.icon;
  const isSmall = size === 'small';

  const updatePosition = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuHeight = 250;
    const menuWidth = 175;

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < menuHeight && spaceAbove > spaceBelow;

    setCoords({
      top: openUpward ? rect.top - 4 : rect.bottom + 4,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - menuWidth - 12)),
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

  const handleSelectStatus = async (item) => {
    setIsOpen(false);
    if (item.key === statusKey) return;

    if (item.key === 'REJECTED') {
      if (onRejectRequest) {
        onRejectRequest(quotation);
      } else if (onStatusChange) {
        onStatusChange(quotation, 'REJECTED');
      }
      return;
    }

    if (onStatusChange) {
      setIsUpdating(true);
      try {
        await onStatusChange(quotation, item.key);
      } finally {
        setIsUpdating(false);
      }
    }
  };

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      {/* Interactive Status Badge Button */}
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled || isUpdating}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled && !isUpdating) {
            setIsOpen(!isOpen);
          }
        }}
        title="Click to change status"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: isSmall ? 4 : 5,
          padding: isSmall ? '2px 7px' : '3px 9px',
          borderRadius: 20,
          backgroundColor: currentConfig.bg,
          color: currentConfig.color,
          border: `1px solid ${currentConfig.border}`,
          fontSize: isSmall ? 10.5 : 11.5,
          fontWeight: 700,
          letterSpacing: '0.01em',
          whiteSpace: 'nowrap',
          userSelect: 'none',
          cursor: disabled || isUpdating ? 'not-allowed' : 'pointer',
          outline: 'none',
          transition: 'all 0.12s ease',
          boxShadow: isOpen
            ? `0 0 0 2px ${currentConfig.border}`
            : '0 1px 2px rgba(0,0,0,0.02)'
        }}
        onMouseEnter={(e) => {
          if (!disabled && !isUpdating) {
            e.currentTarget.style.filter = 'brightness(0.96)';
          }
        }}
        onMouseLeave={(e) => {
          if (!isOpen) {
            e.currentTarget.style.filter = 'none';
          }
        }}
      >
        {isUpdating ? (
          <Loader2 size={isSmall ? 11 : 12} style={{ animation: 'spin 1s linear infinite' }} />
        ) : (
          <Icon size={isSmall ? 11 : 12} strokeWidth={2.4} />
        )}
        <span>{currentConfig.label}</span>
        <ChevronDown
          size={isSmall ? 9 : 10}
          style={{
            transform: isOpen ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.15s ease',
            opacity: 0.65,
            marginLeft: -1
          }}
        />
      </button>

      {/* Simple, Compact Dropdown Menu */}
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
              width: 175,
              backgroundColor: '#ffffff',
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              boxShadow: '0 10px 24px -3px rgba(15, 23, 42, 0.14), 0 3px 8px -2px rgba(15, 23, 42, 0.06)',
              padding: '4px',
              zIndex: 99999,
              textAlign: 'left',
              animation: 'fadeInDown 0.12s cubic-bezier(0.16, 1, 0.3, 1)',
              boxSizing: 'border-box'
            }}
          >
            {/* List of Status Options (Simple single line items) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {ALL_QUOTATION_STATUSES.map((item) => {
                const ItemIcon = item.icon;
                const isSelected = item.key === statusKey;

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectStatus(item)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '6px 8px',
                      borderRadius: 5,
                      border: 'none',
                      backgroundColor: isSelected ? item.bg : 'transparent',
                      color: isSelected ? item.color : '#334155',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontSize: 12,
                      fontWeight: isSelected ? 700 : 500,
                      transition: 'background-color 0.1s ease',
                      boxSizing: 'border-box'
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                        e.currentTarget.style.color = '#0f172a';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.color = '#334155';
                      }
                    }}
                  >
                    <ItemIcon size={13} color={item.color} strokeWidth={isSelected ? 2.5 : 2} style={{ flexShrink: 0 }} />
                    <span style={{ flex: 1 }}>{item.label}</span>
                    {isSelected && (
                      <Check size={13} color={item.color} strokeWidth={2.5} style={{ flexShrink: 0 }} />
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

export default QuotationStatusDropdown;
