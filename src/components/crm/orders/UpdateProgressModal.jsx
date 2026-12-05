import React, { useState, useEffect } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { orderApi } from '../../../api/orderApi.js';
import { useCrm } from '../../../context/CrmContext.jsx';
import {
  Layers,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  ShieldCheck,
  PackageCheck,
  Truck
} from 'lucide-react';

export const UpdateProgressModal = ({ isOpen, onClose, order, onUpdateSuccess, onProgressUpdated }) => {
  const { addToast } = useCrm();

  const [productionStatus, setProductionStatus] = useState('In Production');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen && order) {
      setProductionStatus(order.production_status || order.progressStatus || 'In Production');
      setNotes('');
      setError(null);
      setIsSubmitting(false);
    }
  }, [isOpen, order]);

  if (!isOpen || !order) return null;

  const orderId = order.order_id || order.orderNumber || order.id || (order._id ? `ORD-${String(order._id).slice(-6).toUpperCase()}` : 'ORD');
  const custName = (typeof order.customer_id === 'object' && order.customer_id !== null)
    ? (order.customer_id.companyName || order.customer_id.customerName || order.customer_id.name || 'Customer Account')
    : (typeof order.customer === 'object' && order.customer !== null)
      ? (order.customer.companyName || order.customer.customerName || order.customer.name || 'Customer Account')
      : (typeof order.customerName === 'string' ? order.customerName : typeof order.customer === 'string' ? order.customer : typeof order.company === 'string' ? order.company : 'Customer Account');

  const STAGES = [
    { value: 'Pending', label: 'Pending', desc: 'Order received, awaiting line allocation', icon: Clock, color: '#f59e0b', bg: '#fef3c7' },
    { value: 'In Production', label: 'In Production', desc: 'Surface pre-treatment & powder coating in progress', icon: Layers, color: '#2E6FA0', bg: '#eff6ff' },
    { value: 'Quality Check', label: 'Quality Check', desc: 'Micron thickness, cross-hatch adhesion & gloss inspection', icon: ShieldCheck, color: '#7c3aed', bg: '#f5f3ff' },
    { value: 'Ready for Dispatch', label: 'Ready for Dispatch', desc: 'Final inspection passed, stretch-wrapped and staged in warehouse', icon: PackageCheck, color: '#059669', bg: '#ecfdf5' },
    { value: 'Dispatched', label: 'Dispatched', desc: 'Loaded on vehicle / transporter with challan and e-way bill', icon: Truck, color: '#1d4ed8', bg: '#eff6ff' }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const targetId = order._id || order.id || order.order_id;
      await orderApi.updateProgress(targetId, {
        production_status: productionStatus,
        notes: notes.trim()
      });
      addToast?.(`Order ${orderId} stage updated to "${productionStatus}"!`, 'success');
      (onUpdateSuccess || onProgressUpdated)?.();
      onClose();
    } catch (err) {
      console.error('Failed to update order progress:', err);
      const msg = err?.response?.data?.message || err?.message || 'Failed to update progress.';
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

  return (
    <CrmModal
      isOpen={isOpen}
      onClose={() => !isSubmitting && onClose()}
      title={`Update Order Stage — ${orderId}`}
      maxWidth={540}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        
        {/* Error Alert */}
        {error && (
          <div style={{ padding: '9px 12px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: 7, display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626', fontSize: 12 }}>
            <AlertCircle size={14} />
            <span>{error}</span>
          </div>
        )}

        {/* Customer Header */}
        <div style={{ padding: '10px 14px', backgroundColor: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>CUSTOMER</div>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a' }}>{custName}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>CURRENT STAGE</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#2E6FA0' }}>
              {order.production_status || 'Pending'}
            </div>
          </div>
        </div>

        {/* Stage Selection Cards */}
        <div>
          <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 6, textTransform: 'uppercase' }}>
            Select New Production Stage <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {STAGES.map(stage => {
              const Icon = stage.icon;
              const isSelected = productionStatus === stage.value;
              return (
                <div
                  key={stage.value}
                  onClick={() => setProductionStatus(stage.value)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 12px',
                    borderRadius: 7,
                    border: `1.5px solid ${isSelected ? '#2E6FA0' : '#e2e8f0'}`,
                    backgroundColor: isSelected ? '#edf5fb' : '#ffffff',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: stage.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: stage.color, flexShrink: 0 }}>
                    <Icon size={16} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: isSelected ? 800 : 700, color: isSelected ? '#2E6FA0' : '#0f172a' }}>
                      {stage.label}
                    </div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      {stage.desc}
                    </div>
                  </div>
                  <div style={{ width: 16, height: 16, borderRadius: '50%', border: `2px solid ${isSelected ? '#2E6FA0' : '#cbd5e1'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {isSelected && <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#2E6FA0' }} />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Remarks / Inspection notes */}
        <div>
          <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 5, textTransform: 'uppercase' }}>
            Stage Transition Notes / Remarks
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{ ...inputStyle, resize: 'vertical' }}
            placeholder="e.g. Pretreatment chemical bath test completed, gloss level recorded at 85 GU..."
          />
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid #e2e8f0', paddingTop: 12 }}>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              padding: '7px 16px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: isSubmitting ? 'not-allowed' : 'pointer'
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
              padding: '7px 20px',
              borderRadius: 6,
              backgroundColor: '#2E6FA0',
              color: '#ffffff',
              border: 'none',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 6px rgba(46,111,160,0.25)'
            }}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
                <span>Updating...</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={13} />
                <span>Update Stage</span>
              </>
            )}
          </button>
        </div>

      </form>
    </CrmModal>
  );
};

export default UpdateProgressModal;
