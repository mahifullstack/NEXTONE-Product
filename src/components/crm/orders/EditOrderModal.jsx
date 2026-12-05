import React, { useState, useEffect, useMemo } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { orderApi } from '../../../api/orderApi.js';
import { quotationApi } from '../../../api/quotationApi.js';
import { useCrm } from '../../../context/CrmContext.jsx';
import {
  AlertCircle,
  Loader2,
  Save,
  Plus,
  Trash2,
  Calendar,
  CreditCard,
  Layers,
  CheckCircle2
} from 'lucide-react';
import { NiltoneColourSelect } from '../../common/NiltoneColourSelect.jsx';

export const EditOrderModal = ({ isOpen, onClose, order, onSaveSuccess }) => {
  const { addToast, users = [], quotations = [] } = useCrm();

  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [paymentTerms, setPaymentTerms] = useState('30% Advance, 70% against Proforma / Dispatch');
  const [advanceRequired, setAdvanceRequired] = useState(true);
  const [advancePercentage, setAdvancePercentage] = useState(30);
  const [status, setStatus] = useState('Draft');
  const [productionStatus, setProductionStatus] = useState('Pending');
  const [notes, setNotes] = useState('');
  const [responsibleEmployeeId, setResponsibleEmployeeId] = useState('');

  // Editable Products list
  const [products, setProducts] = useState([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen || !order) return;
    let isMounted = true;
    setError(null);
    setIsSubmitting(false);

    // Expected Delivery Date
    const rawDate = order.expected_delivery_date || order.expectedDeliveryDate || order.deliveryDate || '';
    if (rawDate) {
      setExpectedDeliveryDate(new Date(rawDate).toISOString().split('T')[0]);
    } else {
      setExpectedDeliveryDate(new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]);
    }

    setPriority(order.priority || 'Medium');
    setPaymentTerms(order.payment_terms || order.paymentTerms || 'Standard Terms');

    const hasAdv = order.advanceRequired !== undefined
      ? Boolean(order.advanceRequired)
      : Number(order.advancePercentage || 0) > 0;
    setAdvanceRequired(hasAdv);
    setAdvancePercentage(Number(order.advancePercentage || (hasAdv ? 30 : 0)));

    setStatus(order.status || 'Draft');
    setProductionStatus(order.production_status || order.progressStatus || 'Pending');
    setNotes(order.notes || order.remarks || '');

    const empId = typeof order.responsible_employee === 'object'
      ? order.responsible_employee?._id
      : order.responsible_employee;
    setResponsibleEmployeeId(empId || '');

    // Helper to calculate dimensions in MM from FT and Inches
    const calcMm = (ft, inches) => {
      const safeFt = Number(ft) || 0;
      const safeIn = Number(inches) || 0;
      if (!safeFt && !safeIn) return 0;
      return Math.round(((safeFt * 304.8) + (safeIn * 25.4)) * 10) / 10;
    };

    const populateProducts = async () => {
      let linkedQuote = null;
      const rawQuoteId = (typeof order.converted_from_quotation_id === 'object' ? order.converted_from_quotation_id?._id : order.converted_from_quotation_id)
        || (typeof order.quotationId === 'object' ? order.quotationId?._id : order.quotationId)
        || order.quotation_id
        || order.quotationNumber
        || order.quotationNo;

      if (rawQuoteId) {
        linkedQuote = Array.isArray(quotations)
          ? quotations.find(q => String(q._id) === String(rawQuoteId) || String(q.id) === String(rawQuoteId) || q.quotationNo === rawQuoteId || q.quotationNumber === rawQuoteId)
          : null;

        if (!linkedQuote && typeof rawQuoteId === 'string' && /^[0-9a-fA-F]{24}$/.test(rawQuoteId)) {
          try {
            linkedQuote = await quotationApi.getById(rawQuoteId);
          } catch (e) {
            console.warn('Could not fetch linked quotation for edit:', e);
          }
        }
      }

      if (!isMounted) return;

      const rawItems = (Array.isArray(order.products) && order.products.length > 0)
        ? order.products
        : (Array.isArray(order.items) && order.items.length > 0)
          ? order.items
          : (Array.isArray(linkedQuote?.items) && linkedQuote.items.length > 0)
            ? linkedQuote.items
            : (Array.isArray(linkedQuote?.lineItems) && linkedQuote.lineItems.length > 0)
              ? linkedQuote.lineItems
              : (Array.isArray(linkedQuote?.products) && linkedQuote.products.length > 0)
                ? linkedQuote.products
                : [];

      if (rawItems.length > 0) {
        setProducts(rawItems.map((it, idx) => {
          const matchQ = linkedQuote?.items?.[idx] ||
            linkedQuote?.lineItems?.[idx] ||
            linkedQuote?.products?.[idx] ||
            (Array.isArray(linkedQuote?.items) ? linkedQuote.items.find(q => (q.product || q.productOrService || q.name) === (it.product || it.productOrService || it.name)) : null);

          let custColor = (it.customerColourCode || it.customerColorCode || matchQ?.customerColourCode || matchQ?.customerColorCode || '').trim();
          let nilColor = (it.niltoneColourCode || it.niltoneColorCode || matchQ?.niltoneColourCode || matchQ?.niltoneColorCode || matchQ?.colourCode || matchQ?.colorCode || it.colourCode || order.niltoneColourCode || '').trim();
          const rawCode = (it.colourCode || matchQ?.colourCode || '').trim();

          if (!custColor && rawCode) {
            if (rawCode.toUpperCase().startsWith('NIC.') || /^\d+$/.test(rawCode)) {
              custColor = rawCode.startsWith('NIC.') ? rawCode : `NIC.${rawCode}`;
            } else if (!nilColor) {
              nilColor = rawCode;
            }
          }

          if (nilColor && nilColor.toUpperCase().startsWith('NIC.')) {
            if (!custColor) custColor = nilColor;
            nilColor = '';
          }

          // Fallback only if nilColor is completely empty
          if (!nilColor && custColor) {
            const matchCust = custColor.match(/NIC\.?(\d+)/i);
            if (matchCust && matchCust[1]) {
              const parsed = parseInt(matchCust[1], 10);
              const num = parsed >= 1000 ? parsed - 1000 : parsed;
              nilColor = `NILTONE${num}`;
            }
          }

          // Fallback only if custColor is completely empty
          if (!custColor && nilColor) {
            const matchNil = nilColor.match(/NILTONE?(\d+)/i);
            if (matchNil && matchNil[1]) {
              const num = parseInt(matchNil[1], 10);
              custColor = `NIC.${1000 + num}`;
            }
          }

          const lMm = Number(it.lengthMm || matchQ?.lengthMm) || calcMm(it.lengthFt ?? matchQ?.lengthFt, it.lengthIn ?? matchQ?.lengthIn);
          const wMm = Number(it.widthMm || matchQ?.widthMm) || calcMm(it.widthFt ?? matchQ?.widthFt, it.widthIn ?? matchQ?.widthIn);
          const hMm = Number(it.heightMm || matchQ?.heightMm) || calcMm(it.heightFt ?? matchQ?.heightFt, it.heightIn ?? matchQ?.heightIn);
          const itemSizeMm = it.sizeMm || it.sizeMM || matchQ?.sizeMm || matchQ?.sizeMM || (lMm && wMm && hMm ? `${lMm}x${wMm}x${hMm} mm` : lMm && wMm ? `${lMm}x${wMm} mm` : lMm ? `${lMm} mm` : order.sizeMM ? `${order.sizeMM} mm` : '');

          const rawProductName = it.product || it.productOrService || it.productName || it.name || matchQ?.product || matchQ?.productOrService || matchQ?.productName || matchQ?.name || order.item || `Item ${idx + 1}`;
          const finalProductName = (rawProductName.toLowerCase().includes('powder coating service') && matchQ?.product && !matchQ.product.toLowerCase().includes('powder coating service'))
            ? matchQ.product
            : rawProductName;

          return {
            product: finalProductName,
            description: it.description || matchQ?.description || '',
            customerColourCode: custColor,
            niltoneColourCode: nilColor,
            sizeMm: itemSizeMm,
            uom: (it.uom || it.unit || matchQ?.uom || matchQ?.unit || 'PCS').toUpperCase(),
            quantity: Math.max(0.0001, Number(it.quantity || it.qty || matchQ?.quantity || matchQ?.qty || 1)),
            rate: Math.max(0, Number(it.rate || it.unitPrice || matchQ?.rate || matchQ?.unitPrice || 0)),
            discount: Math.max(0, Number(it.discount || matchQ?.discount || 0)),
            taxPercent: Number(it.taxPercent ?? it.tax ?? matchQ?.taxPercent ?? matchQ?.tax ?? 18),
            amount: Number(it.amount || it.total || matchQ?.amount || matchQ?.total || ((it.quantity || 1) * (it.rate || 0)))
          };
        }));
      } else {
        const itemQ = linkedQuote?.items?.[0] || linkedQuote?.lineItems?.[0] || linkedQuote?.products?.[0];
        const orderAmt = Number(order.amount || order.totalAmount || linkedQuote?.grandTotal || 0);
        setProducts([
          {
            product: itemQ?.product || itemQ?.productOrService || itemQ?.name || order.item || 'Precision Component',
            description: order.description || itemQ?.description || '',
            customerColourCode: order.customerColourCode || itemQ?.customerColourCode || '',
            niltoneColourCode: order.niltoneColourCode || order.colourCode || itemQ?.niltoneColourCode || '',
            sizeMm: order.sizeMM ? `${order.sizeMM} mm` : (itemQ?.sizeMm || ''),
            uom: (order.uom || itemQ?.uom || itemQ?.unit || 'PCS').toUpperCase(),
            quantity: Number(order.qty || itemQ?.quantity || itemQ?.qty || 1),
            rate: Number(order.rate || itemQ?.rate || itemQ?.unitPrice || orderAmt),
            discount: 0,
            taxPercent: 18,
            amount: orderAmt
          }
        ]);
      }
    };

    populateProducts();

    return () => {
      isMounted = false;
    };
  }, [isOpen, order, quotations]);

  if (!isOpen || !order) return null;

  const orderId = order.order_id || order.orderNumber || order.id || (order._id ? `ORD-${String(order._id).slice(-6).toUpperCase()}` : 'ORD');
  const custName =
    order.company_name ||
    order.customer_name ||
    order.companyName ||
    order.customerName ||
    order.company ||
    (typeof order.customer_id === 'object' && order.customer_id !== null
      ? (order.customer_id.companyName || order.customer_id.customerName || order.customer_id.displayName || order.customer_id.name || 'Customer Account')
      : (typeof order.customer === 'object' && order.customer !== null
        ? (order.customer.companyName || order.customer.customerName || order.customer.displayName || order.customer.name || 'Customer Account')
        : (typeof order.customer === 'string' && !order.customer.match(/^[0-9a-fA-F]{24}$/) ? order.customer : 'Customer Account')));

  // Product table handlers
  const handleProductChange = (index, field, value) => {
    setProducts(prev => {
      const updated = [...prev];
      const item = { ...updated[index], [field]: value };
      if (field === 'quantity' || field === 'rate') {
        const q = Number(field === 'quantity' ? value : item.quantity) || 0;
        const r = Number(field === 'rate' ? value : item.rate) || 0;
        item.amount = Math.round(q * r * 100) / 100;
      }
      updated[index] = item;
      return updated;
    });
  };

  const handleAddProduct = () => {
    setProducts(prev => [
      ...prev,
      {
        product: '',
        description: '',
        customerColourCode: '',
        niltoneColourCode: '',
        uom: 'PCS',
        quantity: 1,
        rate: 0,
        amount: 0
      }
    ]);
  };

  const handleRemoveProduct = (index) => {
    if (products.length <= 1) {
      addToast?.('Order must have at least one product item.', 'warning');
      return;
    }
    setProducts(prev => prev.filter((_, idx) => idx !== index));
  };

  // Totals calculations
  const totalQuantity = products.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
  const totalAmount = products.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
  const effectiveAdvPercent = advanceRequired ? (Number(advancePercentage) || 0) : 0;
  const advanceAmount = Math.round((totalAmount * effectiveAdvPercent) / 100);
  const balanceRemaining = Math.max(0, totalAmount - advanceAmount);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!expectedDeliveryDate) {
      setError('Expected Delivery Date is required.');
      return;
    }

    if (!paymentTerms.trim()) {
      setError('Payment terms are required.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const updatePayload = {
      expectedDeliveryDate,
      expected_delivery_date: expectedDeliveryDate,
      deliveryDate: expectedDeliveryDate,
      priority,
      paymentTerms: paymentTerms.trim(),
      payment_terms: paymentTerms.trim(),
      advanceRequired,
      advance_required: advanceRequired,
      advancePercentage: effectiveAdvPercent,
      advance_percentage: effectiveAdvPercent,
      advancePaid: advanceAmount,
      advance_paid: advanceAmount,
      pendingBalance: balanceRemaining,
      status,
      production_status: productionStatus,
      amount: totalAmount,
      totalAmount,
      responsible_employee: (responsibleEmployeeId && /^[0-9a-fA-F]{24}$/.test(responsibleEmployeeId)) ? responsibleEmployeeId : undefined,
      notes: notes.trim(),
      products: products.map(p => ({
        product: p.product.trim() || 'Powder Coating Service',
        description: p.description.trim(),
        customerColourCode: (p.customerColourCode || '').trim(),
        niltoneColourCode: (p.niltoneColourCode || '').trim(),
        colourCode: (p.niltoneColourCode || p.customerColourCode || '').trim(),
        uom: p.uom || 'PCS',
        unit: p.uom || 'PCS',
        quantity: Math.max(0.0001, Number(p.quantity) || 1),
        rate: Math.max(0, Number(p.rate) || 0),
        discount: Math.max(0, Number(p.discount) || 0),
        taxPercent: Number(p.taxPercent ?? 18),
        tax: Number(p.taxPercent ?? 18),
        sizeMm: p.sizeMm || p.sizeMM || '',
        sizeMM: p.sizeMm || p.sizeMM || '',
        lengthMm: p.lengthMm || 0,
        widthMm: p.widthMm || 0,
        heightMm: p.heightMm || 0,
        amount: Number(p.amount) || 0
      }))
    };

    try {
      const targetId = order._id || order.id || order.order_id;
      await orderApi.updateCrmOrder(targetId, updatePayload);
      addToast?.(`Customer Order ${orderId} updated successfully!`, 'success');
      onSaveSuccess?.();
      onClose();
    } catch (err) {
      console.error('Failed to update order:', err);
      const msg = err?.response?.data?.message || err?.message || 'Failed to update order.';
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
    <CrmModal
      isOpen={isOpen}
      onClose={() => !isSubmitting && onClose()}
      title=""
      maxWidth={780}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
              Edit Customer Order — {orderId}
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
              Customer: <b style={{ color: '#0f172a' }}>{custName}</b>
            </p>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, color: '#64748b' }}>Current Value</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#059669' }}>
              ₹{totalAmount.toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div style={{ padding: '9px 12px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: 7, display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626', fontSize: 12.5 }}>
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Section 1: Dates, Priority, Status */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <div>
            <label style={labelStyle}>
              Expected Delivery Date <span style={{ color: '#dc2626' }}>*</span>
            </label>
            <input
              type="date"
              value={expectedDeliveryDate}
              onChange={(e) => setExpectedDeliveryDate(e.target.value)}
              style={{ ...inputStyle, fontWeight: 700 }}
              required
            />
          </div>

          <div>
            <label style={labelStyle}>Order Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              style={{ ...inputStyle, cursor: 'pointer', fontWeight: 600 }}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium / Standard</option>
              <option value="High">High</option>
            </select>
          </div>

          <div>
            <label style={labelStyle}>CRM Order Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              style={{ ...inputStyle, cursor: 'pointer', fontWeight: 600 }}
            >
              <option value="Draft">Draft</option>
              <option value="Confirmed">Confirmed</option>
              <option value="In Production">In Production</option>
              <option value="Dispatched">Dispatched</option>
              <option value="Delivered">Delivered</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Section 2: Payment Terms & Commercials */}
        <div style={{ backgroundColor: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#2E6FA0' }}>
            PAYMENT TERMS & ADVANCE STRUCTURE
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <div>
              <label style={labelStyle}>Payment Terms <span style={{ color: '#dc2626' }}>*</span></label>
              <input
                type="text"
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                style={inputStyle}
                placeholder="e.g. 50% Advance, 50% on Dispatch"
                required
              />
            </div>

            <div>
              <label style={labelStyle}>Advance Required?</label>
              <div style={{ display: 'flex', gap: 14, alignItems: 'center', height: 38 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer', fontWeight: 600 }}>
                  <input
                    type="radio"
                    name="editAdvReq"
                    checked={advanceRequired}
                    onChange={() => {
                      setAdvanceRequired(true);
                      if (advancePercentage === 0) setAdvancePercentage(30);
                    }}
                  />
                  <span>Yes</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer', fontWeight: 600 }}>
                  <input
                    type="radio"
                    name="editAdvReq"
                    checked={!advanceRequired}
                    onChange={() => {
                      setAdvanceRequired(false);
                      setAdvancePercentage(0);
                    }}
                  />
                  <span>No (Zero Advance)</span>
                </label>
              </div>
            </div>

            {advanceRequired && (
              <div>
                <label style={labelStyle}>Advance Percentage (%)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={advancePercentage}
                    onChange={(e) => setAdvancePercentage(Number(e.target.value))}
                    style={{ ...inputStyle, width: 80, fontWeight: 700 }}
                  />
                  <span style={{ fontSize: 12, color: '#64748b' }}>
                    = <b>₹{advanceAmount.toLocaleString('en-IN')}</b>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section 3: Editable Line Items */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Layers size={14} color="#2E6FA0" />
              <span>ORDER PRODUCTS & SPECIFICATIONS</span>
            </div>

            <button
              type="button"
              onClick={handleAddProduct}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 10px',
                borderRadius: 6,
                backgroundColor: '#edf5fb',
                color: '#2E6FA0',
                border: '1px solid #bfdbfe',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <Plus size={12} />
              <span>Add Item</span>
            </button>
          </div>

          <div style={{ border: '1px solid #cbd5e1', borderRadius: 8, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '1px solid #cbd5e1', color: '#475569', textAlign: 'left' }}>
                    <th style={{ padding: '7px 10px', width: '26%' }}>Product Name</th>
                    <th style={{ padding: '7px 10px', width: '16%' }}>Customer Colour Code</th>
                    <th style={{ padding: '7px 10px', width: '16%' }}>Niltone Colour Code</th>
                    <th style={{ padding: '7px 10px', width: '9%', textAlign: 'center' }}>UOM</th>
                    <th style={{ padding: '7px 10px', width: '10%', textAlign: 'center' }}>Qty</th>
                    <th style={{ padding: '7px 10px', width: '10%', textAlign: 'right' }}>Rate (₹)</th>
                    <th style={{ padding: '7px 10px', width: '10%', textAlign: 'right' }}>Total (₹)</th>
                    <th style={{ padding: '7px 6px', width: '3%' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((item, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '5px 8px' }}>
                        <input
                          type="text"
                          value={item.product}
                          onChange={(e) => handleProductChange(idx, 'product', e.target.value)}
                          style={{ ...inputStyle, padding: '5px 7px', fontSize: 12 }}
                          required
                        />
                      </td>

                      <td style={{ padding: '5px 8px' }}>
                        <input
                          type="text"
                          value={item.customerColourCode || ''}
                          onChange={(e) => handleProductChange(idx, 'customerColourCode', e.target.value)}
                          style={{ ...inputStyle, padding: '5px 7px', fontSize: 11.5 }}
                          placeholder="e.g. NIC.1004"
                        />
                      </td>

                      <td style={{ padding: '5px 8px', minWidth: 150 }}>
                        <NiltoneColourSelect
                          value={item.niltoneColourCode || ''}
                          onChange={(e) => handleProductChange(idx, 'niltoneColourCode', typeof e === 'string' ? e : e.target.value)}
                          placeholder="-- Select Shade --"
                          style={{ ...inputStyle, padding: '5px 6px', fontSize: 11.5, borderColor: '#10b981', minWidth: 140 }}
                        />
                      </td>

                      <td style={{ padding: '5px 8px', textAlign: 'center' }}>
                        <select
                          value={item.uom || 'PCS'}
                          onChange={(e) => handleProductChange(idx, 'uom', e.target.value)}
                          style={{ ...inputStyle, padding: '5px 3px', fontSize: 11.5, textAlign: 'center' }}
                        >
                          <option value="PCS">PCS</option>
                          <option value="KG">KG</option>
                          <option value="UNIT">UNIT</option>
                        </select>
                      </td>

                      <td style={{ padding: '5px 8px' }}>
                        <input
                          type="number"
                          min="0.001"
                          step="any"
                          value={item.quantity}
                          onChange={(e) => handleProductChange(idx, 'quantity', e.target.value)}
                          style={{ ...inputStyle, padding: '5px 6px', fontSize: 12, textAlign: 'center', fontWeight: 600 }}
                          required
                        />
                      </td>

                      <td style={{ padding: '5px 8px' }}>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={item.rate}
                          onChange={(e) => handleProductChange(idx, 'rate', e.target.value)}
                          style={{ ...inputStyle, padding: '5px 6px', fontSize: 12, textAlign: 'right', fontWeight: 600 }}
                          required
                        />
                      </td>

                      <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 700, color: '#059669', fontSize: 12.5 }}>
                        ₹{Number(item.amount || 0).toLocaleString('en-IN')}
                      </td>

                      <td style={{ padding: '5px 4px', textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => handleRemoveProduct(idx)}
                          style={{ border: 'none', backgroundColor: 'transparent', color: '#94a3b8', cursor: 'pointer', padding: 2 }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ backgroundColor: '#f8fafc', padding: '8px 12px', borderTop: '1px solid #cbd5e1', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: '#64748b' }}>
                Total Quantity: <b>{totalQuantity}</b>
              </span>
              <span style={{ fontSize: 13, fontWeight: 800, color: '#059669' }}>
                Grand Total: ₹{totalAmount.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        {/* Section 4: Production Notes */}
        <div>
          <label style={labelStyle}>Production Notes & Special Instructions</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{ ...inputStyle, resize: 'vertical' }}
            placeholder="Special instructions, packaging guidelines, surface finish..."
          />
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid #e2e8f0', paddingTop: 14 }}>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              padding: '8px 18px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontSize: 13,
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
              gap: 7,
              padding: '8px 22px',
              borderRadius: 7,
              backgroundColor: '#2E6FA0',
              color: '#ffffff',
              border: 'none',
              fontSize: 13,
              fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 8px rgba(46,111,160,0.3)'
            }}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                <span>Saving Changes...</span>
              </>
            ) : (
              <>
                <Save size={14} />
                <span>Save Order Details</span>
              </>
            )}
          </button>
        </div>

      </form>
    </CrmModal>
  );
};

export default EditOrderModal;
