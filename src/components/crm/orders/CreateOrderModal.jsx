import React, { useState, useEffect, useMemo } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import { quotationApi } from '../../../api/quotationApi.js';
import { AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';

export const CreateOrderModal = ({ isOpen, onClose, defaultQuotation = null }) => {
  const { quotations: contextQuotes = [], createOrder, currentUser, addToast } = useCrm();

  const [liveQuotes, setLiveQuotes] = useState([]);
  const [isLoadingQuotes, setIsLoadingQuotes] = useState(false);

  // Form Fields
  const [quotationId, setQuotationId] = useState('');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(() => {
    const d = new Date(Date.now() + 30 * 86400000);
    return d.toISOString().split('T')[0];
  });
  const [priority, setPriority] = useState('Medium');
  const [paymentTerms, setPaymentTerms] = useState('30% Advance, 70% against Proforma / Dispatch');
  const [customPaymentTerms, setCustomPaymentTerms] = useState('');
  const [advanceRequired, setAdvanceRequired] = useState(true);
  const [advancePercentage, setAdvancePercentage] = useState(30);
  const [customerNameInput, setCustomerNameInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Fetch live quotations when modal opens
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const loadQuotations = async () => {
      setIsLoadingQuotes(true);
      try {
        const res = await quotationApi.getAll({ limit: 100 });
        const list = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
            ? res
            : res?.quotations || [];
        if (isMounted) setLiveQuotes(list);
      } catch (err) {
        console.warn('Could not fetch live quotations for order modal:', err);
      } finally {
        if (isMounted) setIsLoadingQuotes(false);
      }
    };

    loadQuotations();

    // Default dates and fields on open
    const defaultDate = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
    setExpectedDeliveryDate(defaultDate);
    setPriority('Medium');
    setPaymentTerms('30% Advance, 70% against Proforma / Dispatch');
    setCustomPaymentTerms('');
    setAdvanceRequired(true);
    setAdvancePercentage(30);
    setError(null);
    setIsSubmitting(false);

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // Helper to extract clean quotation number without showing raw 24-character hex Mongo IDs
  const resolveQuotationNo = (q) => {
    if (!q) return 'QT';
    if (q.quotationNo && typeof q.quotationNo === 'string' && !q.quotationNo.match(/^[0-9a-fA-F]{24}$/)) {
      return q.quotationNo;
    }
    if (q.quotationNumber && typeof q.quotationNumber === 'string' && !q.quotationNumber.match(/^[0-9a-fA-F]{24}$/)) {
      return q.quotationNumber;
    }
    if (q.quoteNo && typeof q.quoteNo === 'string' && !q.quoteNo.match(/^[0-9a-fA-F]{24}$/)) {
      return q.quoteNo;
    }
    if (q.quotation_no && typeof q.quotation_no === 'string' && !q.quotation_no.match(/^[0-9a-fA-F]{24}$/)) {
      return q.quotation_no;
    }
    if (q.quoteNumber && typeof q.quoteNumber === 'string' && !q.quoteNumber.match(/^[0-9a-fA-F]{24}$/)) {
      return q.quoteNumber;
    }
    if (q.id && typeof q.id === 'string' && !q.id.match(/^[0-9a-fA-F]{24}$/)) {
      return q.id;
    }
    const rawId = String(q._id || q.id || '');
    if (rawId.match(/^[0-9a-fA-F]{24}$/)) {
      return `QT-${rawId.slice(-5).toUpperCase()}`;
    }
    return rawId || 'QT';
  };

  // Helper to extract clean customer name
  const resolveCustomerName = (q) => {
    if (!q) return 'Customer Account';
    const isGeneric = (str) => !str || str === 'Enterprise Client' || str === 'Customer Account';

    if (typeof q.company_name === 'string' && !isGeneric(q.company_name.trim())) {
      return q.company_name.trim();
    }
    if (typeof q.customer_name === 'string' && !isGeneric(q.customer_name.trim())) {
      return q.customer_name.trim();
    }
    if (typeof q.customerName === 'string' && !isGeneric(q.customerName.trim())) {
      return q.customerName.trim();
    }
    if (typeof q.companyName === 'string' && !isGeneric(q.companyName.trim())) {
      return q.companyName.trim();
    }
    if (q.customerId && typeof q.customerId === 'object') {
      const name = q.customerId.customerName || q.customerId.companyName || q.customerId.name || q.customerId.company;
      if (name && !isGeneric(name.trim())) return name.trim();
    }
    if (q.customer_id && typeof q.customer_id === 'object') {
      const name = q.customer_id.customerName || q.customer_id.companyName || q.customer_id.name || q.customer_id.company;
      if (name && !isGeneric(name.trim())) return name.trim();
    }
    if (typeof q.customer === 'string' && !isGeneric(q.customer.trim())) {
      return q.customer.trim();
    }
    if (typeof q.company === 'string' && !isGeneric(q.company.trim())) {
      return q.company.trim();
    }
    return q.company_name || q.customer_name || q.customerName || q.companyName || q.customer || q.company || 'Customer Account';
  };

  // Combine and deduplicate quotations from context and live API
  const allQuotations = useMemo(() => {
    const map = new Map();

    // 1. Context quotes (excluding dummy Enterprise Client)
    (contextQuotes || []).forEach(q => {
      const qId = String(q._id || q.id || '');
      if (qId && q.customer !== 'Enterprise Client' && q.company !== 'Enterprise Client' && !q.isDeleted) {
        map.set(qId, q);
      }
    });

    // 2. Fresh live server quotes (takes priority and overwrites)
    (liveQuotes || []).forEach(q => {
      const qId = String(q._id || q.id || '');
      if (qId && q.customerName !== 'Enterprise Client' && q.customer !== 'Enterprise Client' && !q.isDeleted) {
        map.set(qId, q);
      }
    });

    // 3. Explicit default quotation
    if (defaultQuotation) {
      const dId = String(defaultQuotation._id || defaultQuotation.id || '');
      if (dId) map.set(dId, defaultQuotation);
    }

    return Array.from(map.values());
  }, [contextQuotes, liveQuotes, defaultQuotation]);

  // Filter and prioritize APPROVED / ACCEPTED quotations, while including all active quotations
  const approvedQuotations = useMemo(() => {
    return allQuotations
      .filter((q) => {
        if (defaultQuotation && String(q.id || q._id) === String(defaultQuotation.id || defaultQuotation._id)) {
          return true;
        }
        if (q.isDeleted === true) return false;
        if (q.customer === 'Enterprise Client' || q.company === 'Enterprise Client' || q.customerName === 'Enterprise Client') {
          return false;
        }
        const st = String(q.status || q.quotationStatus || q.approvalStatus || q.stage || '').trim().toUpperCase();
        if (['CANCELLED', 'REJECTED', 'EXPIRED'].includes(st)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const isAppA = ['APPROVED', 'ACCEPTED', 'CONFIRMED', 'WON'].includes(String(a.status || a.stage || '').toUpperCase());
        const isAppB = ['APPROVED', 'ACCEPTED', 'CONFIRMED', 'WON'].includes(String(b.status || b.stage || '').toUpperCase());
        if (isAppA && !isAppB) return -1;
        if (!isAppA && isAppB) return 1;
        return 0;
      });
  }, [allQuotations, defaultQuotation]);

  // Pre-select quotationId when list loads or defaultQuotation provided
  useEffect(() => {
    if (defaultQuotation) {
      setQuotationId(String(defaultQuotation.id || defaultQuotation._id || ''));
    } else if (approvedQuotations.length > 0) {
      const exists = approvedQuotations.some(q => String(q.id || q._id) === String(quotationId));
      if (!exists) {
        setQuotationId(String(approvedQuotations[0].id || approvedQuotations[0]._id || ''));
      }
    } else {
      setQuotationId('');
    }
  }, [defaultQuotation, approvedQuotations, quotationId]);

  // Selected Quotation object (from approved list)
  const selectedQuote = approvedQuotations.find(
    q => String(q.id || q._id) === String(quotationId)
  ) || defaultQuotation;

  // Sync customer name when quotation changes
  useEffect(() => {
    if (selectedQuote) {
      setCustomerNameInput(resolveCustomerName(selectedQuote));
    }
  }, [selectedQuote]);

  if (!isOpen) return null;

  const quoteCustomer = selectedQuote ? resolveCustomerName(selectedQuote) : '';
  const quoteNumber = selectedQuote ? resolveQuotationNo(selectedQuote) : '';

  const orderTotal = selectedQuote
    ? Number(selectedQuote.grandTotal || selectedQuote.totalAmount || selectedQuote.finalAmount || selectedQuote.amount || 0)
    : 0;

  // Calculated advance and balance amounts
  const effectiveAdvancePercent = advanceRequired ? (Number(advancePercentage) || 0) : 0;
  const advanceAmount = Math.round((orderTotal * effectiveAdvancePercent) / 100);
  const balanceRemaining = Math.max(0, orderTotal - advanceAmount);

  // Handle Advance Required switch
  const handleAdvanceRequiredChange = (e) => {
    const val = e.target.value === 'yes';
    setAdvanceRequired(val);
    if (!val) {
      setAdvancePercentage(0);
    } else if (advancePercentage === 0) {
      setAdvancePercentage(30);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!quotationId && approvedQuotations.length > 0) {
      setError('Please select an approved Quotation.');
      return;
    }
    if (!expectedDeliveryDate) {
      setError('Expected Delivery Date is required.');
      return;
    }

    const finalPaymentTerms = paymentTerms === 'Custom'
      ? customPaymentTerms.trim() || 'Custom Terms'
      : paymentTerms;

    setIsSubmitting(true);
    setError(null);

    try {
      const finalCustomerName = customerNameInput.trim() || quoteCustomer || 'Customer Account';
      const finalCustomerId = selectedQuote?.customerId?._id || selectedQuote?.customerId || selectedQuote?.customer_id || selectedQuote?.leadId || null;

      await createOrder({
        customer: finalCustomerName,
        company: finalCustomerName,
        customerName: finalCustomerName,
        customer_name: finalCustomerName,
        customerId: finalCustomerId,
        customer_id: finalCustomerId,
        leadId: finalCustomerId,
        lead_id: finalCustomerId,
        quotationId: quotationId || null,
        converted_from_quotation_id: quotationId || null,
        quotationNumber: quoteNumber,
        amount: orderTotal,
        totalAmount: orderTotal,
        expectedDeliveryDate,
        expected_delivery_date: expectedDeliveryDate,
        deliveryDate: expectedDeliveryDate,
        priority,
        paymentTerms: finalPaymentTerms,
        payment_terms: finalPaymentTerms,
        advanceRequired,
        advance_required: advanceRequired,
        advancePercentage: effectiveAdvancePercent,
        advance_percentage: effectiveAdvancePercent,
        advancePaid: advanceAmount,
        advance_paid: advanceAmount,
        pendingBalance: balanceRemaining,
        responsibleEmployee: currentUser?.name || 'Sales Desk',
        products: (selectedQuote?.items || selectedQuote?.lineItems || selectedQuote?.products || []).map((it, idx) => {
          const q = Number(it?.quantity || it?.qty || 1);
          const r = Number(it?.rate || it?.unitPrice || it?.price || 0);
          const d = Number(it?.discount || 0);
          const tax = Number(it?.taxPercent ?? it?.tax ?? 18);
          const net = Math.max(0, (q * r) - d);
          const computedAmt = Math.round((net + (net * tax / 100)) * 100) / 100;

          const calcMm = (ft, inches) => {
            const safeFt = Number(ft) || 0;
            const safeIn = Number(inches) || 0;
            if (!safeFt && !safeIn) return 0;
            return Math.round(((safeFt * 304.8) + (safeIn * 25.4)) * 10) / 10;
          };
          const lMm = Number(it?.lengthMm) || calcMm(it?.lengthFt, it?.lengthIn);
          const wMm = Number(it?.widthMm) || calcMm(it?.widthFt, it?.widthIn);
          const hMm = Number(it?.heightMm) || calcMm(it?.heightFt, it?.heightIn);
          const resolvedSizeMm = it?.sizeMm || it?.sizeMM || (lMm && wMm && hMm ? `${lMm}x${wMm}x${hMm} mm` : lMm && wMm ? `${lMm}x${wMm} mm` : lMm ? `${lMm} mm` : '');

          return {
            product: it?.name || it?.product || it?.productOrService || `Product ${idx + 1}`,
            name: it?.name || it?.product || it?.productOrService || `Product ${idx + 1}`,
            description: it?.description || '',
            quantity: q,
            rate: r,
            price: r,
            discount: d,
            taxPercent: tax,
            tax: tax,
            amount: Number(it?.amount || it?.total || computedAmt),
            uom: (it?.uom || it?.unit || 'PCS').toUpperCase(),
            unit: (it?.unit || it?.uom || 'PCS').toUpperCase(),
            customerColourCode: it?.customerColourCode || '',
            niltoneColourCode: it?.niltoneColourCode || it?.colourCode || '',
            colourCode: it?.colourCode || it?.niltoneColourCode || '',
            lengthFt: it?.lengthFt ?? '',
            lengthIn: it?.lengthIn ?? '',
            widthFt: it?.widthFt ?? '',
            widthIn: it?.widthIn ?? '',
            heightFt: it?.heightFt ?? '',
            heightIn: it?.heightIn ?? '',
            lengthMm: lMm || 0,
            widthMm: wMm || 0,
            heightMm: hMm || 0,
            sizeMm: resolvedSizeMm,
            sizeMM: resolvedSizeMm
          };
        }),
        items: (selectedQuote?.items || selectedQuote?.lineItems || selectedQuote?.products || []).map((it, idx) => {
          const q = Number(it?.quantity || it?.qty || 1);
          const r = Number(it?.rate || it?.unitPrice || it?.price || 0);
          const d = Number(it?.discount || 0);
          const tax = Number(it?.taxPercent ?? it?.tax ?? 18);
          const net = Math.max(0, (q * r) - d);
          const computedAmt = Math.round((net + (net * tax / 100)) * 100) / 100;

          const calcMm = (ft, inches) => {
            const safeFt = Number(ft) || 0;
            const safeIn = Number(inches) || 0;
            if (!safeFt && !safeIn) return 0;
            return Math.round(((safeFt * 304.8) + (safeIn * 25.4)) * 10) / 10;
          };
          const lMm = Number(it?.lengthMm) || calcMm(it?.lengthFt, it?.lengthIn);
          const wMm = Number(it?.widthMm) || calcMm(it?.widthFt, it?.widthIn);
          const hMm = Number(it?.heightMm) || calcMm(it?.heightFt, it?.heightIn);
          const resolvedSizeMm = it?.sizeMm || it?.sizeMM || (lMm && wMm && hMm ? `${lMm}x${wMm}x${hMm} mm` : lMm && wMm ? `${lMm}x${wMm} mm` : lMm ? `${lMm} mm` : '');

          return {
            product: it?.name || it?.product || it?.productOrService || `Product ${idx + 1}`,
            name: it?.name || it?.product || it?.productOrService || `Product ${idx + 1}`,
            description: it?.description || '',
            quantity: q,
            rate: r,
            price: r,
            discount: d,
            taxPercent: tax,
            tax: tax,
            amount: Number(it?.amount || it?.total || computedAmt),
            uom: (it?.uom || it?.unit || 'PCS').toUpperCase(),
            unit: (it?.unit || it?.uom || 'PCS').toUpperCase(),
            customerColourCode: it?.customerColourCode || '',
            niltoneColourCode: it?.niltoneColourCode || it?.colourCode || '',
            colourCode: it?.colourCode || it?.niltoneColourCode || '',
            lengthFt: it?.lengthFt ?? '',
            lengthIn: it?.lengthIn ?? '',
            widthFt: it?.widthFt ?? '',
            widthIn: it?.widthIn ?? '',
            heightFt: it?.heightFt ?? '',
            heightIn: it?.heightIn ?? '',
            lengthMm: lMm || 0,
            widthMm: wMm || 0,
            heightMm: hMm || 0,
            sizeMm: resolvedSizeMm,
            sizeMM: resolvedSizeMm
          };
        }),
        lineItems: selectedQuote?.lineItems || selectedQuote?.items || []
      });

      addToast?.(`Customer Order confirmed successfully for ${finalCustomerName}!`, 'success');
      onClose();
    } catch (err) {
      console.error('Failed to create customer order:', err);
      const msg = err?.message || err?.error || 'Failed to create customer order.';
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
    <CrmModal isOpen={isOpen} onClose={() => !isSubmitting && onClose()} title="Create Customer Order" maxWidth={580}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

        {/* Error alert if any */}
        {error && (
          <div style={{ padding: '9px 12px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: 7, display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626', fontSize: 12 }}>
            <AlertCircle size={14} />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Quotation — select quotation */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <label style={labelStyle}>
              Quotation — Select Quotation <span style={{ color: '#dc2626' }}>*</span>
            </label>
            {isLoadingQuotes && (
              <span style={{ fontSize: 11, color: '#2E6FA0', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Loader2 size={11} style={{ animation: 'spin 1s linear infinite' }} />
                <span>Loading quotes...</span>
              </span>
            )}
          </div>

          <select
            required
            value={quotationId}
            onChange={(e) => setQuotationId(e.target.value)}
            style={{ ...inputStyle, cursor: 'pointer', fontWeight: 600 }}
          >
            {approvedQuotations.length === 0 ? (
              <option value="">-- Direct Order (No Saved Quotations) --</option>
            ) : (
              <option value="">-- Select Quotation ({approvedQuotations.length} Available) --</option>
            )}
            {approvedQuotations.map((q) => {
              const qId = String(q.id || q._id);
              const qNo = resolveQuotationNo(q);
              const qCust = resolveCustomerName(q);
              const qAmt = Number(q.grandTotal || q.totalAmount || q.finalAmount || q.amount || (q.subtotal ? q.subtotal + (q.taxTotal || 0) : 0));
              const st = String(q.status || q.stage || 'Draft');

              return (
                <option key={qId} value={qId}>
                  {qNo} — {qCust} [{st}] {qAmt > 0 ? `(₹${Math.round(qAmt).toLocaleString('en-IN')})` : ''}
                </option>
              );
            })}
          </select>
        </div>

        {/* 2. Customer Name Field */}
        <div>
          <label style={labelStyle}>
            Customer Name <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <input
            type="text"
            required
            value={customerNameInput || quoteCustomer || ''}
            onChange={(e) => setCustomerNameInput(e.target.value)}
            placeholder="Customer Company / Account Name"
            style={{
              ...inputStyle,
              backgroundColor: quotationId ? '#f8fafc' : '#ffffff',
              fontWeight: 600,
              color: '#0f172a'
            }}
          />
        </div>

        {/* Selected Quotation Summary Preview Card */}
        {selectedQuote && (
          <div
            style={{
              padding: '10px 14px',
              backgroundColor: '#f8fafc',
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12
            }}
          >
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                Customer Account
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a', marginTop: 1 }}>
                {quoteCustomer}
              </div>
              <div style={{ fontSize: 11.5, color: '#2E6FA0', fontWeight: 600 }}>
                Ref: {quoteNumber}
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                Total Order Value
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#059669', marginTop: 1 }}>
                ₹{orderTotal.toLocaleString('en-IN')}
              </div>
            </div>
          </div>
        )}

        {/* Selected Quote Items & Colour Specs Preview */}
        {selectedQuote && Array.isArray(selectedQuote.items || selectedQuote.products) && (selectedQuote.items || selectedQuote.products).length > 0 && (
          <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 12px' }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Quotation Items & Colour Specs</span>
              <span style={{ color: '#64748b', fontSize: 11 }}>{(selectedQuote.items || selectedQuote.products).length} items</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {(selectedQuote.items || selectedQuote.products).map((it, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, backgroundColor: '#ffffff', padding: '6px 10px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                  <div style={{ fontWeight: 600, color: '#0f172a' }}>
                    {it.product || it.name || it.productName || 'Industrial Component'}
                    <span style={{ fontWeight: 400, color: '#64748b', marginLeft: 6 }}>({it.quantity || it.qty || 1} {it.uom || it.unit || 'PCS'})</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    {it.customerColourCode ? (
                      <span style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '2px 7px', borderRadius: 4, border: '1px solid #bfdbfe', fontSize: 11, fontWeight: 600 }}>
                        Cust: {it.customerColourCode}
                      </span>
                    ) : (
                      <span style={{ color: '#94a3b8', fontSize: 11 }}>Cust: —</span>
                    )}
                    {(it.niltoneColourCode || it.colourCode) ? (
                      <span style={{ backgroundColor: '#ecfdf5', color: '#047857', padding: '2px 7px', borderRadius: 4, border: '1px solid #a7f3d0', fontSize: 11, fontWeight: 600 }}>
                        Niltone: {it.niltoneColourCode || it.colourCode}
                      </span>
                    ) : (
                      <span style={{ color: '#94a3b8', fontSize: 11 }}>Niltone: —</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2 & 3: Expected Delivery Date & Priority (2 Columns) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {/* Expected Delivery Date */}
          <div>
            <label style={labelStyle}>
              Expected Delivery Date <span style={{ color: '#dc2626' }}>*</span>
            </label>
            <input
              type="date"
              required
              value={expectedDeliveryDate}
              onChange={(e) => setExpectedDeliveryDate(e.target.value)}
              style={inputStyle}
            />
          </div>

          {/* Priority */}
          <div>
            <label style={labelStyle}>
              Priority <span style={{ color: '#dc2626' }}>*</span>
            </label>
            <select
              required
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              style={{ ...inputStyle, cursor: 'pointer', fontWeight: 600 }}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>
        </div>

        {/* 4. Payment Terms */}
        <div>
          <label style={labelStyle}>
            Payment Terms <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <select
            required
            value={paymentTerms}
            onChange={(e) => setPaymentTerms(e.target.value)}
            style={{ ...inputStyle, cursor: 'pointer' }}
          >
            <option value="30% Advance, 70% against Proforma / Dispatch">30% Advance, 70% against Proforma / Dispatch</option>
            <option value="50% Advance, 50% on Delivery">50% Advance, 50% on Delivery</option>
            <option value="100% Advance Payment">100% Advance Payment</option>
            <option value="30 Days Net from Invoice Date">30 Days Net from Invoice Date</option>
            <option value="60 Days LC at Sight">60 Days LC at Sight</option>
            <option value="Payment on Delivery (COD)">Payment on Delivery (COD)</option>
            <option value="Custom">Custom Terms (Type below)</option>
          </select>

          {paymentTerms === 'Custom' && (
            <input
              type="text"
              required
              placeholder="e.g. 20% Booking, 40% Mid-production, 40% on dispatch"
              value={customPaymentTerms}
              onChange={(e) => setCustomPaymentTerms(e.target.value)}
              style={{ ...inputStyle, marginTop: 6 }}
            />
          )}
        </div>

        {/* 5 & 6: Advance Required & Advance % (2 Columns) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 12 }}>
          {/* Advance Required */}
          <div>
            <label style={labelStyle}>
              Advance Required <span style={{ color: '#dc2626' }}>*</span>
            </label>
            <select
              value={advanceRequired ? 'yes' : 'no'}
              onChange={handleAdvanceRequiredChange}
              style={{ ...inputStyle, cursor: 'pointer', fontWeight: 600 }}
            >
              <option value="yes">Yes (Advance Required)</option>
              <option value="no">No (Zero Advance / Credit)</option>
            </select>
          </div>

          {/* Advance % */}
          <div>
            <label style={labelStyle}>
              Advance % {advanceRequired && <span style={{ color: '#dc2626' }}>*</span>}
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                required={advanceRequired}
                disabled={!advanceRequired}
                placeholder="30"
                value={advanceRequired ? advancePercentage : 0}
                onChange={(e) => setAdvancePercentage(Math.max(0, Math.min(100, Number(e.target.value))))}
                style={{
                  ...inputStyle,
                  paddingRight: 28,
                  backgroundColor: advanceRequired ? '#ffffff' : '#f1f5f9',
                  color: advanceRequired ? '#0f172a' : '#94a3b8',
                  fontWeight: 700
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  fontSize: 12,
                  fontWeight: 700,
                  color: advanceRequired ? '#2E6FA0' : '#94a3b8',
                  pointerEvents: 'none'
                }}
              >
                %
              </span>
            </div>
          </div>
        </div>

        {/* Live Advance Calculation Breakdown Banner */}
        {orderTotal > 0 && (
          <div
            style={{
              padding: '10px 12px',
              backgroundColor: advanceRequired ? '#edf5fb' : '#f8fafc',
              border: `1px solid ${advanceRequired ? '#c0d8ec' : '#e2e8f0'}`,
              borderRadius: 7,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12,
              lineHeight: 1.4
            }}
          >
            <div>
              <span style={{ color: '#64748b' }}>Advance Amount: </span>
              <b style={{ color: advanceRequired ? '#2E6FA0' : '#64748b' }}>
                ₹{advanceAmount.toLocaleString('en-IN')} {advanceRequired ? `(${effectiveAdvancePercent}%)` : '(0%)'}
              </b>
            </div>
            <div>
              <span style={{ color: '#64748b' }}>Pending Balance: </span>
              <b style={{ color: '#0f172a' }}>₹{balanceRemaining.toLocaleString('en-IN')}</b>
            </div>
          </div>
        )}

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
              padding: '8px 20px',
              borderRadius: 7,
              border: 'none',
              backgroundColor: '#2E6FA0',
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 8px rgba(46,111,160,0.25)',
              opacity: isSubmitting ? 0.65 : 1,
              transition: 'all 0.15s ease'
            }}
          >
            {isSubmitting ? (
              <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <CheckCircle2 size={14} />
            )}
            <span>{isSubmitting ? 'Placing Order...' : 'Confirm & Place Order'}</span>
          </button>
        </div>

      </form>
    </CrmModal>
  );
};

export default CreateOrderModal;