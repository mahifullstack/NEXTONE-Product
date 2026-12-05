import React, { useState, useEffect } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { CheckCircle2, XCircle, FileText, AlertCircle, Loader2 } from 'lucide-react';

export const SampleTestResultModal = ({
  isOpen,
  onClose,
  sample,
  mode = 'Done', // 'Done' (SUCCESS) or 'Rejected' (FAIL)
  onConfirm
}) => {
  const isSuccess = mode === 'Done';
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFeedback(
        isSuccess
          ? 'Customer tested sample — successfully approved for color shade, quality, and finish.'
          : 'Customer tested sample — rejected due to test specifications mismatch.'
      );
      setIsSubmitting(false);
    }
  }, [isOpen, isSuccess]);

  if (!isOpen || !sample) return null;

  const sampleNo = sample.sample_no || sample.sampleNo || sample.id || (sample._id ? `SMP-${String(sample._id).slice(-4).toUpperCase()}` : 'SMP');
  const customerName =
    sample.customer_name ||
    sample.company_name ||
    (sample.customer_id && typeof sample.customer_id === 'object'
      ? (sample.customer_id.companyName || sample.customer_id.company || sample.customer_id.customerName || sample.customer_id.name)
      : '') ||
    (sample.customerId && typeof sample.customerId === 'object'
      ? (sample.customerId.companyName || sample.customerId.company || sample.customerId.customerName || sample.customerId.name)
      : '') ||
    sample.customerName ||
    sample.companyName ||
    sample.company ||
    (typeof sample.customer === 'string' && sample.customer.trim().toLowerCase() !== 'account' ? sample.customer : '') ||
    'Customer Account';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onConfirm({
        sample,
        status: isSuccess ? 'Done' : 'Rejected',
        feedback: feedback.trim()
      });
      onClose();
    } catch (err) {
      console.error('Failed to submit sample test result:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <CrmModal
      isOpen={isOpen}
      onClose={() => !isSubmitting && onClose()}
      title={isSuccess ? `Customer Test Result: SUCCESS (Done)` : `Customer Test Result: FAIL (Rejected)`}
      maxWidth={520}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        
        {/* Banner */}
        <div
          style={{
            backgroundColor: isSuccess ? '#ecfdf5' : '#fef2f2',
            border: `1px solid ${isSuccess ? '#a7f3d0' : '#fecaca'}`,
            borderRadius: 8,
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 12
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              backgroundColor: isSuccess ? '#d1fae5' : '#fee2e2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: isSuccess ? '#047857' : '#dc2626',
              flexShrink: 0
            }}
          >
            {isSuccess ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: isSuccess ? '#065f46' : '#991b1b' }}>
              {isSuccess ? 'Sample Test: PASSED (SUCCESS)' : 'Sample Test: FAILED (REJECTED)'}
            </div>
            <div style={{ fontSize: 12, color: isSuccess ? '#047857' : '#b91c1c', marginTop: 2 }}>
              Customer: <b>{customerName}</b> ({sampleNo})
            </div>
          </div>
        </div>

        {/* Feedback / Reason text */}
        <div>
          <label
            style={{
              display: 'block',
              fontSize: 11,
              fontWeight: 700,
              color: '#475569',
              marginBottom: 5,
              textTransform: 'uppercase',
              letterSpacing: '0.03em'
            }}
          >
            {isSuccess ? 'Customer Feedback & Trial Results' : 'Rejection Reason / Test Failure Remarks'} <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <textarea
            rows={3}
            required
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder={
              isSuccess
                ? 'e.g. Color shade RAL 7035 verified and approved. Gloss level passed standard.'
                : 'e.g. Color was slightly yellowish / Gloss level was lower than 70% requirement.'
            }
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 12.5,
              color: '#0f172a',
              outline: 'none',
              resize: 'vertical',
              boxSizing: 'border-box'
            }}
          />
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4, borderTop: '1px solid #f1f5f9', paddingTop: 12 }}>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              padding: '8px 16px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 12.5,
              fontWeight: 600,
              color: '#64748b',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 18px',
              borderRadius: 7,
              border: 'none',
              backgroundColor: isSuccess ? '#059669' : '#dc2626',
              color: '#ffffff',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: isSubmitting ? 'wait' : 'pointer',
              boxShadow: isSuccess ? '0 2px 6px rgba(5,150,105,0.25)' : '0 2px 6px rgba(220,38,38,0.25)',
              opacity: isSubmitting ? 0.7 : 1
            }}
          >
            {isSubmitting ? (
              <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
            ) : isSuccess ? (
              <CheckCircle2 size={14} />
            ) : (
              <XCircle size={14} />
            )}
            <span>{isSubmitting ? 'Saving...' : isSuccess ? 'Confirm Done (Success)' : 'Confirm Reject (Fail)'}</span>
          </button>
        </div>

      </form>
    </CrmModal>
  );
};

export default SampleTestResultModal;
