import React, { useState, useEffect } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { Truck, Send, AlertCircle, Loader2 } from 'lucide-react';

export const DispatchSampleModal = ({
  isOpen,
  onClose,
  sample,
  onConfirm
}) => {
  const [courierPartner, setCourierPartner] = useState('DTDC Express');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [dispatchRemarks, setDispatchRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCourierPartner('DTDC Express');
      setTrackingNumber('');
      setDispatchRemarks('Dispatched to customer for trial & technical evaluation');
      setIsSubmitting(false);
    }
  }, [isOpen]);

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
        courierPartner,
        trackingNumber: trackingNumber.trim(),
        remarks: dispatchRemarks.trim()
      });
      onClose();
    } catch (err) {
      console.error('Failed to dispatch sample:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '8px 11px',
    borderRadius: 7,
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    fontSize: 12.5,
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box'
  };

  const labelStyle = {
    display: 'block',
    fontSize: 11,
    fontWeight: 700,
    color: '#475569',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: '0.03em'
  };

  return (
    <CrmModal isOpen={isOpen} onClose={() => !isSubmitting && onClose()} title={`Dispatch Sample — ${sampleNo}`} maxWidth={520}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        
        {/* Banner */}
        <div
          style={{
            backgroundColor: '#eff6ff',
            border: '1px solid #bfdbfe',
            borderRadius: 8,
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }}
        >
          <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1d4ed8', flexShrink: 0 }}>
            <Truck size={18} />
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#1e3a8a' }}>
              Dispatching to: {customerName}
            </div>
            <div style={{ fontSize: 11.5, color: '#2563eb', marginTop: 1 }}>
              Record courier logistics details to track sample delivery milestone.
            </div>
          </div>
        </div>

        {/* Courier Service / Partner */}
        <div>
          <label style={labelStyle}>
            Courier / Dispatch Partner <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <input
            type="text"
            required
            placeholder="e.g. DTDC, Blue Dart, Delivery Boy / By Hand, Speed Post"
            value={courierPartner}
            onChange={(e) => setCourierPartner(e.target.value)}
            style={inputStyle}
          />
        </div>

        {/* Tracking Number / AWB */}
        <div>
          <label style={labelStyle}>
            Tracking Number / AWB No (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. DTDC-928374928 or AWB# 1029384"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            style={inputStyle}
          />
        </div>

        {/* Dispatch Remarks */}
        <div>
          <label style={labelStyle}>
            Dispatch Remarks / Notes
          </label>
          <textarea
            rows={2}
            placeholder="e.g. Shipped via express courier, expected delivery in 2 business days..."
            value={dispatchRemarks}
            onChange={(e) => setDispatchRemarks(e.target.value)}
            style={{ ...inputStyle, resize: 'vertical' }}
          />
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6, borderTop: '1px solid #f1f5f9', paddingTop: 12 }}>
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
              backgroundColor: '#2E6FA0',
              color: '#ffffff',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: isSubmitting ? 'wait' : 'pointer',
              boxShadow: '0 2px 8px rgba(46,111,160,0.25)',
              opacity: isSubmitting ? 0.7 : 1
            }}
          >
            {isSubmitting ? (
              <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <Send size={13} />
            )}
            <span>{isSubmitting ? 'Saving...' : 'Confirm & Mark Dispatched'}</span>
          </button>
        </div>

      </form>
    </CrmModal>
  );
};

export default DispatchSampleModal;
