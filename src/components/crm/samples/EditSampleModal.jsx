import React, { useState, useEffect } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import { sampleApi } from '../../../api/sampleApi.js';
import {
  Save, Plus, Trash2, Package, Truck, CheckCircle2,
  Clock, AlertCircle, Loader2, Building2
} from 'lucide-react';

const createEmptyProduct = () => ({
  product: '',
  quantity: 1,
  specification: '',
  notes: ''
});

export const EditSampleModal = ({
  isOpen,
  onClose,
  sample,
  onSaveSuccess
}) => {
  const { leads, addToast } = useCrm();

  const [customer, setCustomer] = useState('');
  const [leadId, setLeadId] = useState('');
  const [status, setStatus] = useState('Requested');
  const [items, setItems] = useState([createEmptyProduct()]);
  const [courierPartner, setCourierPartner] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Pre-fill form when sample changes or modal opens
  useEffect(() => {
    if (isOpen && sample) {
      const rawCustomer =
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
        '';

      const rawLeadId = String(
        (typeof sample.customer_id === 'object' ? sample.customer_id?._id : sample.customer_id) ||
        (typeof sample.customerId === 'object' ? sample.customerId?._id : sample.customerId) ||
        sample.leadId ||
        ''
      );

      setCustomer(rawCustomer);
      setLeadId(rawLeadId);
      setStatus(sample.status || 'Requested');

      const rawItems = Array.isArray(sample.items) && sample.items.length > 0
        ? sample.items.map(it => ({
          product: it.product || it.name || it.item || '',
          quantity: Number(it.quantity ?? it.qty ?? 1),
          specification: it.specification || '',
          notes: it.notes || it.remarks || ''
        }))
        : [{
          product: sample.product || sample.item || sample.name || '',
          quantity: Number(sample.quantity ?? sample.qty ?? 1),
          specification: sample.specification || '',
          notes: sample.notes || ''
        }];

      setItems(rawItems);
      setCourierPartner(sample.courierDetails || sample.courierPartner || '');
      setTrackingNumber(sample.trackingNumber || sample.trackingNo || '');
      setNotes(sample.notes || sample.remarks || '');
      setIsSubmitting(false);
    }
  }, [isOpen, sample]);

  if (!isOpen || !sample) return null;

  const sampleNo = sample.sample_no || sample.sampleNo || sample.id || (sample._id ? `SMP-${String(sample._id).slice(-4).toUpperCase()}` : 'SMP');
  const sampleId = sample.id || sample._id || sample.sample_no;

  const handleAddProduct = () => {
    setItems(prev => [...prev, createEmptyProduct()]);
  };

  const handleRemoveProduct = (index) => {
    if (items.length <= 1) return;
    setItems(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleProductChange = (index, field, value) => {
    setItems(prev => prev.map((it, idx) => (idx === index ? { ...it, [field]: value } : it)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customer.trim()) {
      setError('Customer / Lead Account is required.');
      return;
    }

    const validItems = items.filter(it => it.product && it.product.trim());
    if (validItems.length === 0) {
      setError('Please add at least one sample product.');
      return;
    }

    const formattedItems = validItems.map(it => ({
      product: it.product.trim(),
      quantity: Number(it.quantity) || 1,
      specification: (it.specification || '').trim(),
      notes: (it.notes || '').trim()
    }));

    const totalQty = formattedItems.reduce((sum, it) => sum + it.quantity, 0);
    const primaryProduct = formattedItems[0].product;

    setIsSubmitting(true);
    setError(null);

    const updatePayload = {
      customer: customer.trim(),
      customerName: customer.trim(),
      companyName: customer.trim(),
      customerId: leadId || undefined,
      customer_id: leadId || undefined,
      leadId: leadId || undefined,
      status,
      items: formattedItems,
      product: formattedItems.length > 1 ? `${primaryProduct} (+${formattedItems.length - 1} more)` : primaryProduct,
      quantity: totalQty,
      specification: formattedItems.map(it => it.specification).filter(Boolean).join(' | '),
      notes: notes.trim(),
      remarks: notes.trim(),
      courierDetails: courierPartner.trim() || undefined,
      courierPartner: courierPartner.trim() || undefined,
      trackingNumber: trackingNumber.trim() || undefined
    };

    try {
      await sampleApi.update(sampleId, updatePayload);
      addToast?.(`Sample request ${sampleNo} updated successfully!`, 'success');
      onSaveSuccess?.();
      onClose();
    } catch (err) {
      console.error('Failed to update sample request:', err);
      const msg = err?.message || err?.error || 'Failed to update sample request.';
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
    <CrmModal isOpen={isOpen} onClose={() => !isSubmitting && onClose()} title={`Edit Sample Request — ${sampleNo}`} maxWidth={640}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

        {/* Error message if any */}
        {error && (
          <div style={{ padding: '9px 12px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: 7, display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626', fontSize: 12 }}>
            <AlertCircle size={14} />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Customer and Status in a 2-column grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 12 }}>
          {/* Customer / Lead Account */}
          <div>
            <label style={labelStyle}>
              Customer / Lead Account <span style={{ color: '#dc2626' }}>*</span>
            </label>
            {leads && leads.length > 0 ? (
              <select
                required
                value={customer}
                onChange={(e) => {
                  const selectedVal = e.target.value;
                  const selectedLead = leads.find((l) => (l.company || l.companyName) === selectedVal || String(l.id || l._id) === selectedVal);
                  const cName = selectedLead ? (selectedLead.company || selectedLead.companyName || selectedVal) : selectedVal;
                  setCustomer(cName);
                  setLeadId(selectedLead ? String(selectedLead.id || selectedLead._id || '') : '');
                }}
                style={{ ...inputStyle, cursor: 'pointer' }}
              >
                {customer && !leads.some(l => (l.company || l.companyName) === customer) && (
                  <option value={customer}>{customer} (Current)</option>
                )}
                {leads.map((l) => {
                  const compName = l.company || l.companyName || 'Unnamed Client';
                  return (
                    <option key={l.id || l._id} value={compName}>
                      {compName} {l.area ? `(${l.area})` : ''}
                    </option>
                  );
                })}
              </select>
            ) : (
              <input
                type="text"
                required
                placeholder="e.g. Acme Industrial Corp Pvt Ltd"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                style={inputStyle}
              />
            )}
          </div>

          {/* Sample Status */}
          <div>
            <label style={labelStyle}>
              Sample Status <span style={{ color: '#dc2626' }}>*</span>
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              style={{ ...inputStyle, cursor: 'pointer', fontWeight: 600 }}
            >
              <option value="Requested">Requested</option>
              <option value="Dispatched">Dispatched</option>
              <option value="Delivered">Delivered</option>
              <option value="Done">Done (Success)</option>
              <option value="Rejected">Rejected (Fail)</option>
            </select>
          </div>
        </div>

        {/* 2. Products and Quantities */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Package size={14} color="#2E6FA0" />
              <span style={{ fontSize: 12, fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                Sample Products ({items.length})
              </span>
            </div>

            <button
              type="button"
              onClick={handleAddProduct}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '4px 10px',
                borderRadius: 5,
                border: '1px solid #c0d8ec',
                backgroundColor: '#edf5fb',
                color: '#2E6FA0',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.12s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#dbeafe'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#edf5fb'; }}
            >
              <Plus size={13} strokeWidth={2.4} />
              <span>Add Product</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 280, overflowY: 'auto', paddingRight: 2 }}>
            {items.map((it, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#2E6FA0' }}>
                    Product #{idx + 1}
                  </span>

                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveProduct(idx)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        padding: '2px 6px',
                        borderRadius: 4,
                        border: '1px solid #fecaca',
                        backgroundColor: '#fef2f2',
                        color: '#dc2626',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                      title="Remove this product"
                    >
                      <Trash2 size={11} />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '2.5fr 1fr', gap: 10 }}>
                  <div>
                    <label style={labelStyle}>
                      Product Name <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sample Bolt & Fastener M12"
                      value={it.product}
                      onChange={(e) => handleProductChange(idx, 'product', e.target.value)}
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>Quantity</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      placeholder="1"
                      value={it.quantity}
                      onChange={(e) => handleProductChange(idx, 'quantity', e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div>
                  <label style={labelStyle}>Specification / Trial Specs</label>
                  <input
                    type="text"
                    placeholder="e.g. CNC speed testing, 150mm cut, High Tolerance"
                    value={it.specification}
                    onChange={(e) => handleProductChange(idx, 'specification', e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Dispatch & Logistics Details (Active if Dispatched or Approved) */}
        {(status === 'Dispatched' || status === 'Approved') && (
          <div
            style={{
              backgroundColor: '#f5f3ff',
              border: '1px solid #ddd6fe',
              borderRadius: 8,
              padding: '10px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Truck size={13} color="#6d28d9" />
              <span style={{ fontSize: 11.5, fontWeight: 800, color: '#4c1d95', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                Logistics & Dispatch Information
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ ...labelStyle, color: '#5b21b6' }}>Courier / Transport</label>
                <input
                  type="text"
                  placeholder="e.g. DTDC, Blue Dart, Speed Post, By Hand"
                  value={courierPartner}
                  onChange={(e) => setCourierPartner(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ ...labelStyle, color: '#5b21b6' }}>AWB / Tracking Number</label>
                <input
                  type="text"
                  placeholder="e.g. DTDC-928374928"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  style={inputStyle}
                />
              </div>
            </div>
          </div>
        )}

        {/* 4. Notes & Remarks */}
        <div>
          <label style={labelStyle}>Notes & Instructions</label>
          <textarea
            rows={2}
            placeholder="e.g. Urgent trial for upcoming project, test scratch resistance..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{ ...inputStyle, resize: 'vertical' }}
          />
        </div>

        {/* Modal Footer Actions */}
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
              <Save size={13} />
            )}
            <span>{isSubmitting ? 'Saving Changes...' : 'Save Changes'}</span>
          </button>
        </div>

      </form>
    </CrmModal>
  );
};

export default EditSampleModal;