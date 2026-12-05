import React, { useState, useEffect } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import { Send, Plus, Trash2, Package } from 'lucide-react';

const createEmptyProduct = () => ({
  product: '',
  quantity: 1,
  specification: '',
  notes: ''
});

export const RequestSampleModal = ({ isOpen, onClose, defaultLead = null }) => {
  const { leads, createSampleRequest, addToast } = useCrm();

  const [customer, setCustomer] = useState('');
  const [leadId, setLeadId] = useState('');
  const [items, setItems] = useState([createEmptyProduct()]);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (isOpen) {
      const initialCompany = defaultLead?.company || defaultLead?.customerName || (leads.length > 0 ? leads[0].company : '');
      const initialLeadId = defaultLead?.id || defaultLead?._id || (leads.length > 0 ? leads[0].id : '');
      setCustomer(initialCompany);
      setLeadId(initialLeadId);
      setItems([
        {
          product: defaultLead?.productRequirement || defaultLead?.product || defaultLead?.item || '',
          quantity: 1,
          specification: '',
          notes: ''
        }
      ]);
      setNotes('');
    }
  }, [isOpen, defaultLead, leads]);

  if (!isOpen) return null;

  const handleAddProduct = () => {
    setItems(prev => [...prev, createEmptyProduct()]);
  };

  const handleRemoveProduct = (index) => {
    if (items.length <= 1) return;
    setItems(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleProductChange = (index, field, value) => {
    setItems(prev =>
      prev.map((it, idx) => (idx === index ? { ...it, [field]: value } : it))
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!customer.trim()) {
      addToast('Customer / Lead Account is required.', 'error');
      return;
    }

    const validItems = items.filter(it => it.product && it.product.trim());
    if (validItems.length === 0) {
      addToast('Please enter at least one sample product.', 'error');
      return;
    }

    const formattedItems = validItems.map(it => ({
      product: it.product.trim(),
      quantity: Number(it.quantity) || 1,
      specification: (it.specification || '').trim(),
      notes: (it.notes || '').trim()
    }));

    const primaryProduct = formattedItems[0].product;
    const totalQty = formattedItems.reduce((sum, it) => sum + it.quantity, 0);

    createSampleRequest({
      customer: customer.trim(),
      customerId: leadId,
      customer_id: leadId,
      leadId,
      items: formattedItems,
      product: formattedItems.length > 1 ? `${primaryProduct} (+${formattedItems.length - 1} more)` : primaryProduct,
      quantity: totalQty,
      specification: formattedItems.map(it => it.specification).filter(Boolean).join(' | '),
      notes: notes.trim(),
      remarks: notes.trim(),
      status: 'Requested'
    });

    onClose();
  };

  const inputStyle = {
    width: '100%',
    padding: '7px 11px',
    borderRadius: 6,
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
    <CrmModal isOpen={isOpen} onClose={onClose} title="Request Product Sample" maxWidth={620}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* 1. Customer / Lead Account * */}
        <div>
          <label style={labelStyle}>
            Customer / Lead Account <span style={{ color: '#dc2626' }}>*</span>
          </label>
          {leads && leads.length > 0 ? (
            <select
              required
              value={customer}
              onChange={(e) => {
                const selectedCompany = e.target.value;
                const lead = leads.find((l) => l.company === selectedCompany);
                setCustomer(selectedCompany);
                setLeadId(lead?.id || lead?._id || '');
              }}
              style={{ ...inputStyle, cursor: 'pointer', padding: '8px 11px' }}
            >
              <option value="">-- Select Customer / Lead Account --</option>
              {leads.map((l) => (
                <option key={l.id || l._id} value={l.company}>
                  {l.company} {l.area ? `(${l.area})` : ''}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              required
              placeholder="e.g. Acme Textiles Pvt Ltd"
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              style={inputStyle}
            />
          )}
        </div>

        {/* 2. Multiple Sample Products */}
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

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 300, overflowY: 'auto', paddingRight: 2 }}>
            {items.map((it, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 7,
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  position: 'relative'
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
                      placeholder="e.g. Sample Fastener Bolt & Nut M12"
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
                  <label style={labelStyle}>Specification</label>
                  <input
                    type="text"
                    placeholder="e.g. Zinc plated, 150mm cut, High tensile Grade 8.8"
                    value={it.specification}
                    onChange={(e) => handleProductChange(idx, 'specification', e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Notes */}
        <div>
          <label style={labelStyle}>Notes</label>
          <textarea
            rows={2}
            placeholder="e.g. Urgent trial for upcoming project, test scratch resistance..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{ ...inputStyle, resize: 'vertical' }}
          />
        </div>

        {/* Form Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#64748b',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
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
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(46,111,160,0.25)'
            }}
          >
            <Send size={13} />
            <span>Submit Sample Request</span>
          </button>
        </div>
      </form>
    </CrmModal>
  );
};

export default RequestSampleModal;
