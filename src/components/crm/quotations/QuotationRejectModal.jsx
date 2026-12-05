import React, { useState } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { XCircle, AlertCircle, Loader2 } from 'lucide-react';

export const QuotationRejectModal = ({
  isOpen,
  onClose,
  onConfirm,
  quotationNo,
  isLoading = false
}) => {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Please provide a specific rejection reason.');
      return;
    }
    setError('');
    onConfirm(reason.trim());
  };

  return (
    <CrmModal isOpen={isOpen} onClose={onClose} title={`Reject Quotation ${quotationNo || ''}`} maxWidth={500}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 12px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8 }}>
          <AlertCircle size={16} color="#dc2626" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 12, color: '#991b1b', lineHeight: 1.4 }}>
            Rejecting this quotation will mark its status as <b>REJECTED</b>. A detailed reason is required for sales audit and commercial records.
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
            Rejection Reason <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <textarea
            rows={4}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g. Rate higher than competitor, client revised powder specs, terms unaccepted..."
            style={{
              width: '100%',
              padding: '8px 10px',
              borderRadius: 7,
              border: error ? '1.5px solid #dc2626' : '1px solid #cbd5e1',
              fontSize: 12.5,
              color: '#0f172a',
              outline: 'none',
              resize: 'vertical',
              boxSizing: 'border-box'
            }}
          />
          {error && (
            <div style={{ fontSize: 11, color: '#dc2626', marginTop: 4, fontWeight: 600 }}>
              {error}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            style={{
              padding: '7px 14px',
              borderRadius: 7,
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              color: '#64748b',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isLoading || !reason.trim()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 16px',
              borderRadius: 7,
              backgroundColor: '#dc2626',
              color: '#ffffff',
              border: 'none',
              fontSize: 12,
              fontWeight: 700,
              cursor: isLoading || !reason.trim() ? 'not-allowed' : 'pointer',
              opacity: isLoading || !reason.trim() ? 0.6 : 1,
              boxShadow: '0 2px 6px rgba(220,38,38,0.25)'
            }}
          >
            {isLoading ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <XCircle size={13} />}
            <span>{isLoading ? 'Rejecting...' : 'Confirm Rejection'}</span>
          </button>
        </div>
      </form>
    </CrmModal>
  );
};

export default QuotationRejectModal;
