import React, { useState, useEffect, useMemo } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import { CreditCard, Calculator, CheckCircle, Building2, FileText, AlertCircle } from 'lucide-react';

export const RecordPaymentModal = ({ isOpen, onClose, defaultOrder = null }) => {
  const { orders = [], leads = [], customers = [], recordPayment, addToast } = useCrm();

  // Combine customers and leads for unified customer list
  const customerList = useMemo(() => {
    const map = new Map();
    [...customers, ...leads].forEach(c => {
      const name = c.companyName || c.company || c.displayName || c.customerName;
      const id = c._id || c.id || c.customerId;
      if (name && !map.has(name.toLowerCase())) {
        map.set(name.toLowerCase(), {
          id: c.customerId || id,
          _id: c._id || id,
          name: name,
          paymentTerms: c.paymentTerms || c.payment_terms || 'Standard 30 Days / As Agreed',
          mobile: c.mobile || c.phone || '',
          city: c.city || '',
        });
      }
    });
    return Array.from(map.values());
  }, [customers, leads]);

  // Initial customer determination
  const initialCustomerName = defaultOrder ? (defaultOrder.customer || defaultOrder.company || '') : (customerList[0]?.name || '');
  const [selectedCustomerName, setSelectedCustomerName] = useState(initialCustomerName);

  // Filter orders for the selected customer
  const customerOrders = useMemo(() => {
    if (!selectedCustomerName) return orders;
    return orders.filter(o => {
      const oCust = (o.customer || o.company || o.customerName || '').toLowerCase().trim();
      return oCust === selectedCustomerName.toLowerCase().trim() || oCust.includes(selectedCustomerName.toLowerCase().trim());
    });
  }, [orders, selectedCustomerName]);

  const activeOrders = customerOrders.length > 0 ? customerOrders : orders;

  const [orderId, setOrderId] = useState(() => {
    if (defaultOrder) return defaultOrder.id || defaultOrder.order_id;
    return activeOrders[0]?.id || activeOrders[0]?.order_id || '';
  });

  const [amountPaid, setAmountPaid] = useState('');
  const [paymentMode, setPaymentMode] = useState('NEFT / RTGS');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split('T')[0]);

  // When selectedCustomerName changes, reset orderId if necessary
  useEffect(() => {
    if (customerOrders.length > 0 && !customerOrders.some(o => (o.id || o.order_id) === orderId)) {
      setOrderId(customerOrders[0].id || customerOrders[0].order_id);
    }
  }, [selectedCustomerName, customerOrders, orderId]);

  const selectedCustomerObj = customerList.find(c => c.name.toLowerCase() === (selectedCustomerName || '').toLowerCase());
  const selectedOrder = orders.find(o => (o.id || o.order_id) === orderId) || customerOrders[0] || defaultOrder;

  const totalAmount = selectedOrder ? Number(selectedOrder.amount || selectedOrder.totalAmount || 0) : 0;
  const paidVal = Number(amountPaid || 0);
  const calculatedPending = Math.max(0, totalAmount - paidVal);

  const agreedPaymentTerms = selectedOrder?.paymentTerms || selectedCustomerObj?.paymentTerms || '50% advance, balance on dispatch';

  useEffect(() => {
    if (selectedOrder && !amountPaid) {
      setAmountPaid(String(Math.round(totalAmount > 0 ? totalAmount : 50000)));
    }
  }, [selectedOrder, totalAmount]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!orderId) {
      addToast('Please select a valid order.', 'error');
      return;
    }
    if (paidVal <= 0) {
      addToast('Paid amount must be greater than 0.', 'error');
      return;
    }

    recordPayment({
      invoiceId: selectedOrder?.invoiceId || selectedOrder?.invoice_no || selectedOrder?.id,
      orderId,
      customerId: selectedCustomerObj?.id || selectedOrder?.customerId || 'CUST-ACC',
      customer: selectedOrder?.customer || selectedCustomerName || 'Customer Account',
      totalAmount,
      amountPaid: paidVal,
      paidAmount: paidVal,
      pendingAmount: calculatedPending,
      paymentTerms: agreedPaymentTerms,
      paymentMode,
      referenceNumber,
      paymentDate,
      remarks: `Payment recorded via ${paymentMode}. Ref: ${referenceNumber || 'N/A'}. Terms applied: ${agreedPaymentTerms}`
    });

    addToast(`Payment of ₹${paidVal.toLocaleString('en-IN')} recorded successfully for ${selectedCustomerName}!`, 'success');
    onClose();
  };

  const inputStyle = {
    width: '100%',
    padding: '8px 12px',
    borderRadius: 8,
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
    <CrmModal isOpen={isOpen} onClose={onClose} title="Payment Collection & Terms Verification" maxWidth={580}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

        {/* 1. Customer Selector (Step 1: Customer Select) */}
        <div>
          <label style={labelStyle}>Select Customer Account *</label>
          <select
            value={selectedCustomerName}
            onChange={e => setSelectedCustomerName(e.target.value)}
            style={{ ...inputStyle, cursor: 'pointer', fontWeight: 700, borderColor: '#2E6FA0' }}
          >
            {customerList.map(c => (
              <option key={c.id || c.name} value={c.name}>
                {c.name} — ({c.id}) {c.city ? `• ${c.city}` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* 2. Customer Profile & Previous Payment Terms Display */}
        <div
          style={{
            padding: '12px 14px',
            backgroundColor: '#f8fafc',
            borderRadius: 8,
            border: '1.5px solid #e2e8f0',
            display: 'flex',
            flexDirection: 'column',
            gap: 7
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
              Customer ID & Agreed Payment Terms
            </span>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#2E6FA0', backgroundColor: '#eff6ff', padding: '2px 8px', borderRadius: 6 }}>
              {selectedCustomerObj?.id || selectedOrder?.customerId || 'CUST-ACTIVE'}
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: '#475569' }}>Agreed Payment Terms:</span>
            <span style={{ fontWeight: 800, color: '#0f172a' }}>{agreedPaymentTerms}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: '#475569' }}>Total Orders for Customer:</span>
            <span style={{ fontWeight: 700, color: '#0284c7' }}>{customerOrders.length} Order(s) recorded</span>
          </div>
        </div>

        {/* 3. Linked Order Selector */}
        <div>
          <label style={labelStyle}>Select Order for Collection *</label>
          <select
            value={orderId}
            onChange={e => setOrderId(e.target.value)}
            style={{ ...inputStyle, cursor: 'pointer', fontWeight: 600 }}
          >
            {activeOrders.map(o => (
              <option key={o.id || o.order_id} value={o.id || o.order_id}>
                {o.id || o.order_id} — Total: ₹{Number(o.amount || o.totalAmount || 0).toLocaleString('en-IN')} [{o.productionStatus || o.status || 'Active'}]
              </option>
            ))}
          </select>
        </div>

        {/* 4. Payment Amount & Auto-Calculated Pending */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={labelStyle}>Amount Paid (₹) *</label>
            <input
              type="number"
              required
              min={1}
              value={amountPaid}
              onChange={e => setAmountPaid(e.target.value)}
              style={{ ...inputStyle, fontWeight: 700 }}
            />
          </div>

          <div>
            <label style={labelStyle}>Calculated Pending Balance (₹)</label>
            <input
              type="text"
              readOnly
              value={`₹${calculatedPending.toLocaleString('en-IN')}`}
              style={{ ...inputStyle, backgroundColor: '#f1f5f9', fontWeight: 800, color: calculatedPending > 0 ? '#b45309' : '#059669' }}
            />
          </div>
        </div>

        {/* 5. Payment Mode & Bank Reference */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={labelStyle}>Payment Mode</label>
            <select
              value={paymentMode}
              onChange={e => setPaymentMode(e.target.value)}
              style={{ ...inputStyle, cursor: 'pointer' }}
            >
              <option value="NEFT / RTGS">NEFT / RTGS</option>
              <option value="UPI / Online Transfer">UPI / Online Transfer</option>
              <option value="Cheque / DD">Cheque / DD</option>
              <option value="Cash Receipt">Cash Receipt</option>
              <option value="Letter of Credit (LC)">Letter of Credit (LC)</option>
            </select>
          </div>

          <div>
            <label style={labelStyle}>Reference / UTR / Cheque No</label>
            <input
              type="text"
              placeholder="e.g. UTR-998822441"
              value={referenceNumber}
              onChange={e => setReferenceNumber(e.target.value)}
              style={inputStyle}
            />
          </div>
        </div>

        {/* 6. Payment Receipt Date */}
        <div>
          <label style={labelStyle}>Payment Collection Date</label>
          <input
            type="date"
            value={paymentDate}
            onChange={e => setPaymentDate(e.target.value)}
            style={inputStyle}
          />
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#475569',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            style={{
              padding: '8px 22px',
              borderRadius: 8,
              border: 'none',
              backgroundColor: '#2E6FA0',
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(46,111,160,0.25)'
            }}
          >
            Capture Payment Receipt
          </button>
        </div>
      </form>
    </CrmModal>
  );
};

export default RecordPaymentModal;
