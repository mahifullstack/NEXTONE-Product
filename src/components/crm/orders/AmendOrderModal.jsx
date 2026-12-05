import React, { useState, useEffect } from 'react';
import { orderApi } from '../../../api/orderApi.js';
import { useCrm } from '../../../context/CrmContext.jsx';
import { CrmModal } from '../common/CrmModal.jsx';
import { FileEdit, AlertTriangle, Check, X } from 'lucide-react';

export const AmendOrderModal = ({ isOpen, onClose, order, onSuccess }) => {
  const { addToast } = useCrm();

  const [reason, setReason] = useState('');
  const [qty, setQty] = useState('');
  const [rate, setRate] = useState('');
  const [customerColourCode, setCustomerColourCode] = useState('');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!order) return;
    setReason('');
    setFormError('');

    // Prepopulate from order
    const firstItem = Array.isArray(order.items) && order.items.length > 0 ? order.items[0] : (order.products?.[0] || {});
    setQty(firstItem.quantity || firstItem.qty || order.total_quantity || 100);
    setRate(firstItem.rate || '');
    setCustomerColourCode(firstItem.customerColourCode || order.customerColourCode || '');
    setExpectedDeliveryDate(order.expected_delivery_date || order.expectedDeliveryDate ? new Date(order.expected_delivery_date || order.expectedDeliveryDate).toISOString().split('T')[0] : '');
    setPriority(order.priority || 'Medium');
    setRemarks(order.notes || '');
  }, [order, isOpen]);

  if (!isOpen || !order) return null;

  const orderId = order.order_id || order.orderNumber || order.id || (order._id ? `SO-${String(order._id).slice(-5).toUpperCase()}` : 'SO');

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setFormError('');

    if (!reason.trim()) {
      setFormError('Formal amendment reason is required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const oId = order._id || order.id || order.order_id;
      const changedFields = {
        qty: Number(qty) || 1,
        quantity: Number(qty) || 1,
        rate: Number(rate) || 0,
        customerColourCode: customerColourCode.trim(),
        expectedDeliveryDate: expectedDeliveryDate || null,
        priority: priority.toUpperCase(),
        remarks: remarks.trim()
      };

      await orderApi.amend(oId, {
        reason: reason.trim(),
        changedFields
      });

      addToast(`Formal Amendment raised for Order #${orderId}`, 'success');
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error('Failed to amend sales order:', err);
      setFormError(err?.message || 'Failed to submit amendment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <CrmModal isOpen={isOpen} onClose={onClose} title="" maxWidth={600}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 8, backgroundColor: '#fef3c7', color: '#b45309', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileEdit size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
                Raise Formal Amendment
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                Sales Order #{orderId} &bull; Customer: {order.customerName || order.company || 'Customer'}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
            <X size={18} color="#64748b" />
          </button>
        </div>

        {formError && (
          <div style={{ padding: '8px 12px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={15} color="#ef4444" />
            <span style={{ fontSize: 12, color: '#b91c1c', fontWeight: 600 }}>{formError}</span>
          </div>
        )}

        {/* Reason for Amendment */}
        <div>
          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
            Amendment Reason (Audit Logged) <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <textarea
            rows={2}
            placeholder="Specify reason: Customer requested quantity revision / colour code change / delivery date extension..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5, outline: 'none', boxSizing: 'border-box' }}
            required
          />
        </div>

        {/* Grid for Editable Parameters */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>
              Revised Quantity
            </label>
            <input
              type="number"
              min="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              style={{ width: '100%', padding: '7px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5, boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>
              Revised Rate (₹)
            </label>
            <input
              type="number"
              step="0.01"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              style={{ width: '100%', padding: '7px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5, boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>
              Customer Colour / RAL Code
            </label>
            <input
              type="text"
              value={customerColourCode}
              onChange={(e) => setCustomerColourCode(e.target.value)}
              style={{ width: '100%', padding: '7px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5, boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>
              Expected Delivery Date
            </label>
            <input
              type="date"
              value={expectedDeliveryDate}
              onChange={(e) => setExpectedDeliveryDate(e.target.value)}
              style={{ width: '100%', padding: '7px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5, boxSizing: 'border-box' }}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid #e2e8f0', paddingTop: 12, marginTop: 4 }}>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            style={{ padding: '7px 14px', borderRadius: 6, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            style={{ padding: '7px 18px', borderRadius: 6, border: 'none', backgroundColor: '#b45309', color: '#ffffff', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <Check size={14} />
            {isSubmitting ? 'Submitting...' : 'Submit Amendment'}
          </button>
        </div>
      </form>
    </CrmModal>
  );
};

export default AmendOrderModal;
