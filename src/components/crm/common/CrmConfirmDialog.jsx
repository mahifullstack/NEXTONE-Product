import React from 'react';
import { CrmModal } from './CrmModal.jsx';
import { AlertTriangle, Trash2, Building2, AlertCircle } from 'lucide-react';

export const CrmConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Delete Confirmation',
  message = 'Are you sure you want to proceed with this deletion?',
  itemName = '',
  confirmText = 'Delete Permanently',
  cancelText = 'Cancel',
  type = 'danger',
  isLoading = false,
  children
}) => {
  const isDanger = type === 'danger';

  return (
    <CrmModal isOpen={isOpen} onClose={onClose} title="" maxWidth={460}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        
        {/* Header with Icon Badge */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              backgroundColor: isDanger ? '#fef2f2' : '#fffbeb',
              border: `1.5px solid ${isDanger ? '#fee2e2' : '#fef3c7'}`,
              color: isDanger ? '#dc2626' : '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: isDanger ? '0 2px 8px rgba(220,38,38,0.12)' : '0 2px 8px rgba(217,119,6,0.12)'
            }}
          >
            {isDanger ? <Trash2 size={22} strokeWidth={2.2} /> : <AlertTriangle size={22} strokeWidth={2.2} />}
          </div>

          <div style={{ flex: 1 }}>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
              {title}
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b', lineHeight: 1.45 }}>
              {message}
            </p>
          </div>
        </div>

        {/* Highlighted Item Badge (if provided) */}
        {itemName && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 14px',
              backgroundColor: '#f8fafc',
              borderRadius: 8,
              border: '1px solid #e2e8f0'
            }}
          >
            <Building2 size={16} color="#64748b" />
            <span style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a', wordBreak: 'break-word' }}>
              {itemName}
            </span>
          </div>
        )}

        {/* Custom dialog body content (e.g. cascade delete checkboxes) */}
        {children}

        {/* Live Backend Warning Notice */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '9px 12px',
            backgroundColor: isDanger ? '#fff1f2' : '#fffbeb',
            borderRadius: 7,
            border: `1px solid ${isDanger ? '#ffe4e6' : '#fef3c7'}`,
            fontSize: 12,
            color: isDanger ? '#be123c' : '#b45309'
          }}
        >
          <AlertCircle size={14} style={{ flexShrink: 0 }} />
          <span>This will permanently delete the record and its history from the live server.</span>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10, marginTop: 4, paddingTop: 12, borderTop: '1px solid #f1f5f9' }}>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            style={{
              padding: '8px 18px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#475569',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
          >
            {cancelText}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            style={{
              padding: '8px 20px',
              borderRadius: 8,
              border: 'none',
              backgroundColor: isDanger ? '#dc2626' : '#2E6FA0',
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: isDanger ? '0 2px 8px rgba(220,38,38,0.28)' : '0 2px 8px rgba(46,111,160,0.28)',
              opacity: isLoading ? 0.7 : 1,
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = isDanger ? '#b91c1c' : '#245a84'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = isDanger ? '#dc2626' : '#2E6FA0'; }}
          >
            {isDanger && <Trash2 size={14} strokeWidth={2.4} />}
            <span>{isLoading ? 'Deleting...' : confirmText}</span>
          </button>
        </div>

      </div>
    </CrmModal>
  );
};

export default CrmConfirmDialog;
