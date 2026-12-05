import React, { useState, useEffect } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { orderApi } from '../../../api/orderApi.js';
import { useCrm } from '../../../context/CrmContext.jsx';
import { Truck, Send, AlertCircle, Loader2 } from 'lucide-react';

export const DispatchOrderModal = ({ isOpen, onClose, order, onDispatchSuccess, onDispatched }) => {
  const { addToast } = useCrm();

  const [courierPartner, setCourierPartner] = useState('DTDC Express');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [dispatchDate, setDispatchDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [remarks, setRemarks] = useState('Material dispatched per customer delivery schedule');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setCourierPartner('DTDC Express');
      setTrackingNumber('');
      setDispatchDate(new Date().toISOString().split('T')[0]);
      setRemarks('Material dispatched per customer delivery schedule');
      setIsSubmitting(false);
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen || !order) return null;

  const orderId = order.id || order._id;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const payload = {
      status: 'Dispatched',
      dispatchDate,
      courierPartner: courierPartner.trim(),
      courier: courierPartner.trim(),
      transport: courierPartner.trim(),
      trackingNumber: trackingNumber.trim(),
      trackingNo: trackingNumber.trim(),
      lrNumber: trackingNumber.trim(),
      remarks: remarks.trim(),
      notes: remarks.trim()
    };

    try {
      await orderApi.dispatch(orderId, payload);
      addToast?.(`Order ${orderId} marked as Dispatched! Invoice generation unlocked.`, 'success');
      (onDispatchSuccess || onDispatched)?.();
      onClose();
    } catch (err) {
      console.error('Failed to dispatch order:', err);
      const msg = err?.message || err?.error || 'Failed to dispatch order.';
      setError(msg);
      addToast?.(msg, 'error');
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
    fontSize: 13,
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box'
  };

  const labelStyle = {
    display: 'block',
    fontSize: 11.5,
    fontWeight: 700,
    color: '#475569',
    marginBottom: 5,
    textTransform: 'uppercase',
    letterSpacing: '0.03em'
  };

  return (
    <CrmModal isOpen={isOpen} onClose={() => !isSubmitting && onClose()} title={`Dispatch Order — ${orderId}`} maxWidth={520}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

        {/* Error alert */}
        {error && (
          <div style={{ padding: '9px 12px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: 7, display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626', fontSize: 12 }}>
            <AlertCircle size={14} />
            <span>{error}</span>
          </div>
        )}

        {/* Banner */}
        <div style={{ padding: '12px 14px', backgroundColor: '#eff6ff', borderRadius: 8, border: '1px solid #bfdbfe', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1d4ed8', flexShrink: 0 }}>
            <Truck size={18} />
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#1e3a8a' }}>
              Dispatching Order for {order.customer || order.company}
            </div>
            <div style={{ fontSize: 11.5, color: '#2563eb' }}>
              Recording material dispatch unlocks final tax invoice generation.
            </div>
          </div>
        </div>

        {/* Courier / Transporter */}
        <div>
          <label style={labelStyle}>
            Transport / Courier Partner <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <input
            type="text"
            required
            placeholder="e.g. DTDC, Blue Dart, Dedicated Vehicle / By Hand"
            value={courierPartner}
            onChange={(e) => setCourierPartner(e.target.value)}
            style={inputStyle}
          />
        </div>

        {/* Tracking No / LR No & Dispatch Date */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 12 }}>
          <div>
            <label style={labelStyle}>AWB / LR / Challan No</label>
            <input
              type="text"
              placeholder="e.g. LR-98729182 or AWB# 1029384"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Dispatch Date</label>
            <input
              type="date"
              required
              value={dispatchDate}
              onChange={(e) => setDispatchDate(e.target.value)}
              style={inputStyle}
            />
          </div>
        </div>

        {/* Remarks */}
        <div>
          <label style={labelStyle}>Dispatch Remarks / Notes</label>
          <textarea
            rows={2}
            placeholder="e.g. Packaged in wooden crates, delivered to transporter..."
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            style={{ ...inputStyle, resize: 'vertical' }}
          />
        </div>

        {/* Footer actions */}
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
            <span>{isSubmitting ? 'Confirming...' : 'Mark Dispatched'}</span>
          </button>
        </div>

      </form>
    </CrmModal>
  );
};

export default DispatchOrderModal;