import React, { useState, useEffect } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { orderApi } from '../../../api/orderApi.js';
import { quotationApi } from '../../../api/quotationApi.js';
import { useCrm } from '../../../context/CrmContext.jsx';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Calendar,
  Layers,
  Wrench,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  FileText,
  Clock,
  Sparkles,
  Sliders,
  Package
} from 'lucide-react';

export const ConfirmHandoverModal = ({
  isOpen,
  onClose,
  order,
  onConfirmed,
  context = 'CRM' // 'CRM' (Confirm & Handover to ERP) or 'ERP' (Confirm Order & Production Parameters)
}) => {
  const { addToast } = useCrm();

  const [isLoadingFullDetails, setIsLoadingFullDetails] = useState(false);

  // Form states
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [priority, setPriority] = useState('NORMAL');
  const [materialCategory, setMaterialCategory] = useState('WITH_PRETREATMENT');
  const [customerPoNumber, setCustomerPoNumber] = useState('');
  const [customerPoDate, setCustomerPoDate] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('Standard Terms');

  // Deliverables / Line items
  const [lineItems, setLineItems] = useState([]);

  // Special Instructions & Requirements
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [customerRequirements, setCustomerRequirements] = useState('');

  // Technical Parameters (10 Specifications)
  const [showTechnicalParams, setShowTechnicalParams] = useState(true);
  const [technicalParams, setTechnicalParams] = useState({
    totalPowderNeeded: '',
    airSpeed: '',
    gunSpeed: '',
    powderSpeed: '',
    conveyorSpeed: '',
    temperature: '',
    holdTime: '',
    totalGuns: '',
    gunsHeightMin: '',
    gunsHeightMax: ''
  });

  // QC Parameters (4 Standards)
  const [showQcParams, setShowQcParams] = useState(true);
  const [qcParams, setQcParams] = useState({
    thickness: '',
    micron: '',
    gloss: '',
    mek: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Fetch full order + linked quotation details on open
  useEffect(() => {
    if (!isOpen || !order) return;

    let isMounted = true;
    setIsLoadingFullDetails(true);
    setError(null);
    setIsSubmitting(false);

    const loadAllDetails = async () => {
      try {
        const targetId = order._id || order.id || order.order_id || order.orderNumber;

        // 1. Fetch fresh order from API
        let freshOrder = null;
        try {
          freshOrder = await orderApi.getById(targetId);
        } catch (e) {
          console.warn('Could not fetch fresh order by ID, falling back to passed row:', e);
        }
        const o = freshOrder || order;

        // 2. Fetch linked quotation if available
        let linkedQuote = null;
        const qId =
          o.converted_from_quotation_id?._id ||
          o.converted_from_quotation_id ||
          o.quotationId?._id ||
          o.quotationId ||
          o.quotationNumber ||
          o.quotationNo ||
          o.quotation;

        if (qId) {
          try {
            const rawId = typeof qId === 'object' ? (qId._id || qId.id) : qId;
            linkedQuote = await quotationApi.getById(rawId);
          } catch (e) {
            console.warn('Could not fetch linked quotation:', e);
          }
        }

        if (!isMounted) return;

        // 3. Line items extraction
        const rawItems = (Array.isArray(o.items) && o.items.length > 0)
          ? o.items
          : (Array.isArray(o.products) && o.products.length > 0)
            ? o.products
            : (Array.isArray(linkedQuote?.lineItems) && linkedQuote.lineItems.length > 0)
              ? linkedQuote.lineItems
              : (Array.isArray(linkedQuote?.products) && linkedQuote.products.length > 0)
                ? linkedQuote.products
                : [];

        const formattedItems = rawItems.map((it, idx) => {
          const matchQ = linkedQuote?.items?.[idx] ||
            linkedQuote?.lineItems?.[idx] ||
            linkedQuote?.products?.[idx] ||
            (Array.isArray(linkedQuote?.items) ? linkedQuote.items.find(q => (q.product || q.productOrService || q.name) === (it.product || it.productOrService || it.name)) : null);
          const q = Number(it.quantity || it.qty || 1);
          const r = Number(it.rate || it.unitPrice || matchQ?.rate || 0);
          const d = Number(it.discount ?? matchQ?.discount ?? 0);
          const tax = Number(it.taxPercent ?? it.tax ?? matchQ?.taxPercent ?? matchQ?.tax ?? 18);
          const net = Math.max(0, (q * r) - d);
          const computedAmt = Math.round((net + (net * tax / 100)) * 100) / 100;

          let custColor = (it.customerColourCode || it.customerColorCode || matchQ?.customerColourCode || matchQ?.customerColorCode || '').trim();
          let niltoneColor = (it.niltoneColourCode || it.niltoneColorCode || matchQ?.niltoneColourCode || matchQ?.niltoneColorCode || matchQ?.colourCode || matchQ?.colorCode || it.colourCode || o.niltoneColourCode || '').trim();
          const rawCode = (it.colourCode || matchQ?.colourCode || '').trim();

          if (!custColor && rawCode) {
            if (rawCode.toUpperCase().startsWith('NIC.') || /^\d+$/.test(rawCode)) {
              custColor = rawCode.startsWith('NIC.') ? rawCode : `NIC.${rawCode}`;
            } else if (!niltoneColor) {
              niltoneColor = rawCode;
            }
          }

          if (niltoneColor && niltoneColor.toUpperCase().startsWith('NIC.')) {
            if (!custColor) custColor = niltoneColor;
            niltoneColor = '';
          }

          // Fallback only if niltoneColor is completely empty
          if (!niltoneColor && custColor) {
            const matchCust = custColor.match(/NIC\.?(\d+)/i);
            if (matchCust && matchCust[1]) {
              const parsed = parseInt(matchCust[1], 10);
              const num = parsed >= 1000 ? parsed - 1000 : parsed;
              niltoneColor = `NILTONE${num}`;
            }
          }

          // Fallback only if custColor is completely empty
          if (!custColor && niltoneColor) {
            const matchNil = niltoneColor.match(/NILTONE?(\d+)/i);
            if (matchNil && matchNil[1]) {
              const num = parseInt(matchNil[1], 10);
              custColor = `NIC.${1000 + num}`;
            }
          }

          const calcMm = (ft, inches) => {
            const safeFt = Number(ft) || 0;
            const safeIn = Number(inches) || 0;
            if (!safeFt && !safeIn) return 0;
            return Math.round(((safeFt * 304.8) + (safeIn * 25.4)) * 10) / 10;
          };
          const lMm = Number(it.lengthMm || matchQ?.lengthMm) || calcMm(it.lengthFt ?? matchQ?.lengthFt, it.lengthIn ?? matchQ?.lengthIn);
          const wMm = Number(it.widthMm || matchQ?.widthMm) || calcMm(it.widthFt ?? matchQ?.widthFt, it.widthIn ?? matchQ?.widthIn);
          const hMm = Number(it.heightMm || matchQ?.heightMm) || calcMm(it.heightFt ?? matchQ?.heightFt, it.heightIn ?? matchQ?.heightIn);
          const itemSizeMm = it.sizeMm || it.sizeMM || matchQ?.sizeMm || matchQ?.sizeMM || (lMm && wMm && hMm ? `${lMm}x${wMm}x${hMm}` : lMm && wMm ? `${lMm}x${wMm}` : lMm ? `${lMm}` : '');

          return {
            product: it.product || it.name || it.productOrService || it.productName || it.item || `Coating Deliverable ${idx + 1}`,
            description: it.description || matchQ?.description || '',
            customerColourCode: custColor,
            niltoneColourCode: niltoneColor,
            uom: (it.uom || it.unit || matchQ?.unit || 'PCS').toUpperCase(),
            quantity: q,
            rate: r,
            discount: d,
            taxPercent: tax,
            sizeMm: itemSizeMm,
            amount: Number(it.amount || it.total || computedAmt)
          };
        });
        setLineItems(formattedItems);

        // 4. Expected Delivery Date
        const dDate = o.expectedDeliveryDate || o.expected_delivery_date || o.deliveryDate || linkedQuote?.validUntil || linkedQuote?.deliveryDate;
        if (dDate) {
          try {
            setExpectedDeliveryDate(new Date(dDate).toISOString().split('T')[0]);
          } catch {
            setExpectedDeliveryDate(new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]);
          }
        } else {
          setExpectedDeliveryDate(new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]);
        }

        // 5. Priority
        const pr = String(o.priority || linkedQuote?.priority || 'NORMAL').toUpperCase();
        setPriority(['LOW', 'NORMAL', 'HIGH', 'URGENT'].includes(pr) ? pr : 'NORMAL');

        // 6. Material Category
        const mc = o.materialCategory || o.material_category || linkedQuote?.materialCategory || linkedQuote?.material_category || 'WITH_PRETREATMENT';
        setMaterialCategory(mc);

        // 7. Customer PO Details
        setCustomerPoNumber(o.customerPoNumber || o.customer_po_number || linkedQuote?.customerPoNumber || linkedQuote?.poNumber || '');
        const rawPoDate = o.customerPoDate || o.customer_po_date || linkedQuote?.customerPoDate || linkedQuote?.poDate;
        if (rawPoDate) {
          try {
            setCustomerPoDate(new Date(rawPoDate).toISOString().split('T')[0]);
          } catch {
            setCustomerPoDate('');
          }
        } else {
          setCustomerPoDate('');
        }

        // 8. Instructions & Requirements
        setSpecialInstructions(o.specialInstructions || o.notes || linkedQuote?.specialInstructions || linkedQuote?.notes || '');
        setCustomerRequirements(o.customerRequirements || o.notes || linkedQuote?.customerRequirements || linkedQuote?.remarks || '');

        // 9. Payment Terms
        const pt = o.paymentTerms || o.payment_terms || linkedQuote?.paymentTerms || 'Standard Terms';
        setPaymentTerms(pt);

        // 10. Technical Parameters (10 specs) - merged from order and linked quote
        const tp = o.technicalParams || o.technical_params || linkedQuote?.technicalParams || {};
        setTechnicalParams({
          totalPowderNeeded: tp.totalPowderNeeded !== undefined && tp.totalPowderNeeded !== null ? String(tp.totalPowderNeeded) : '',
          airSpeed: tp.airSpeed !== undefined && tp.airSpeed !== null ? String(tp.airSpeed) : '',
          gunSpeed: tp.gunSpeed !== undefined && tp.gunSpeed !== null ? String(tp.gunSpeed) : '',
          powderSpeed: tp.powderSpeed !== undefined && tp.powderSpeed !== null ? String(tp.powderSpeed) : '',
          conveyorSpeed: tp.conveyorSpeed !== undefined && tp.conveyorSpeed !== null ? String(tp.conveyorSpeed) : '',
          temperature: tp.temperature !== undefined && tp.temperature !== null ? String(tp.temperature) : '',
          holdTime: tp.holdTime !== undefined && tp.holdTime !== null ? String(tp.holdTime) : '',
          totalGuns: tp.totalGuns !== undefined && tp.totalGuns !== null ? String(tp.totalGuns) : '',
          gunsHeightMin: tp.gunsHeightMin !== undefined && tp.gunsHeightMin !== null ? String(tp.gunsHeightMin) : '',
          gunsHeightMax: tp.gunsHeightMax !== undefined && tp.gunsHeightMax !== null ? String(tp.gunsHeightMax) : ''
        });

        // 11. QC Parameters (4 standards) - merged from order and linked quote
        const qp = o.qcParams || o.qc_params || linkedQuote?.qcParams || {};
        setQcParams({
          thickness: qp.thickness !== undefined && qp.thickness !== null ? String(qp.thickness) : '',
          micron: qp.micron !== undefined && qp.micron !== null ? String(qp.micron) : '',
          gloss: qp.gloss !== undefined && qp.gloss !== null ? String(qp.gloss) : '',
          mek: qp.mek !== undefined && qp.mek !== null ? String(qp.mek) : ''
        });

      } catch (err) {
        console.error('Error fetching full order specs:', err);
      } finally {
        if (isMounted) setIsLoadingFullDetails(false);
      }
    };

    loadAllDetails();

    return () => {
      isMounted = false;
    };
  }, [isOpen, order]);

  if (!isOpen || !order) return null;

  const orderId = order.order_id || order.orderNumber || order.id || (order._id ? `ORD-${String(order._id).slice(-6).toUpperCase()}` : 'ORD');
  const isValidStr = (str) => typeof str === 'string' && str.trim() && str.trim() !== 'Customer Account';
  const extractCust = (obj) => {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    if (typeof obj === 'object') return obj.companyName || obj.customerName || obj.name || obj.company || '';
    return '';
  };

  const custName = (isValidStr(order.company_name) ? order.company_name : null) ||
    (isValidStr(order.customer_name) ? order.customer_name : null) ||
    (isValidStr(order.companyName) ? order.companyName : null) ||
    (isValidStr(order.customerName) ? order.customerName : null) ||
    (isValidStr(extractCust(order.customer_id)) ? extractCust(order.customer_id) : null) ||
    (isValidStr(extractCust(order.customer)) ? extractCust(order.customer) : null) ||
    (isValidStr(order.company) ? order.company : null) ||
    (order.quotation && typeof order.quotation === 'object' && isValidStr(order.quotation.customerName || order.quotation.companyName || order.quotation.customer) ? (order.quotation.customerName || order.quotation.companyName || order.quotation.customer) : null) ||
    'Customer Account';

  const quoteRef = typeof order.converted_from_quotation_id === 'object'
    ? (order.converted_from_quotation_id?.quotation_no || 'Quote Conversion')
    : typeof order.quotationId === 'object'
      ? (order.quotationId?.quotation_no || 'Quote Conversion')
      : (order.quotationNumber || order.quotationNo || order.quotationId || 'Direct Order');

  const totalAmount = Number(order.amount || order.totalAmount || order.totalOrderValue || order.grandTotal || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const payload = {
        expectedDeliveryDate: expectedDeliveryDate || null,
        priority,
        materialCategory,
        customerPoNumber: customerPoNumber.trim(),
        customerPoDate: customerPoDate || null,
        specialInstructions: specialInstructions.trim(),
        customerRequirements: customerRequirements.trim(),
        technicalParams: {},
        qcParams: {},
        remark: context === 'CRM'
          ? `Order #${orderId} confirmed and handed over to ERP Production`
          : `Order #${orderId} confirmed with production specifications in Sales Management`
      };

      const targetId = order._id || order.id || order.order_id || order.orderNumber;
      if (context === 'CRM') {
        await orderApi.confirmCrmOrder(targetId, payload);
      } else {
        await orderApi.confirmSalesOrder(targetId, payload);
      }

      addToast?.(
        context === 'CRM'
          ? `Order #${orderId} confirmed & handed over to ERP Production successfully!`
          : `Order #${orderId} confirmed with Technical & QC Parameters!`,
        'success'
      );

      onConfirmed?.();
      onClose();
    } catch (err) {
      console.error('Failed to confirm order with specs:', err);
      const msg = err?.response?.data?.message || err?.message || 'Failed to confirm order. Please try again.';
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
      maxWidth={850}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* Header Title */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                backgroundColor: '#ecfdf5',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <CheckCircle2 size={22} strokeWidth={2.4} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}>
                {context === 'CRM' ? `Confirm & Handover to ERP — ${orderId}` : `Confirm Order & Technical Parameters — ${orderId}`}
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
                Customer: <b style={{ color: '#0f172a' }}>{custName}</b>
                {quoteRef && quoteRef !== 'Direct Order' && ` • Ref: ${quoteRef}`}
              </p>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Order Value</div>
            <div style={{ fontSize: 19, fontWeight: 800, color: '#059669' }}>₹{totalAmount.toLocaleString('en-IN')}</div>
          </div>
        </div>

        {/* Loading details notification */}
        {isLoadingFullDetails && (
          <div style={{ padding: '8px 14px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8, color: '#1d4ed8', fontSize: 12.5 }}>
            <Loader2 size={15} className="animate-spin" />
            <span>Fetching complete order specifications and quotation parameters...</span>
          </div>
        )}

        {/* Notice Banner */}
        <div style={{ padding: '10px 14px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 10, color: '#166534', fontSize: 12.5 }}>
          <Sparkles size={16} color="#059669" style={{ flexShrink: 0 }} />
          <span>
            {context === 'CRM'
              ? 'Review order items, machine parameters, and QC benchmarks before handing over to ERP Shop Floor.'
              : 'Verify factory machine specifications and QC standards to release this order into active production.'}
          </span>
        </div>

        {/* Error Alert */}
        {error && (
          <div style={{ padding: '10px 14px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626', fontSize: 12.5 }}>
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* ── Section 1: Order Deliverables / Coating Items Table ── */}
        {lineItems.length > 0 && (
          <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
            <div style={{ padding: '8px 12px', backgroundColor: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Layers size={14} color="#2E6FA0" />
                <span>ORDER DELIVERABLES & SHADES ({lineItems.length})</span>
              </div>
              <span style={{ fontSize: 11.5, color: '#64748b' }}>Terms: <b>{paymentTerms}</b></span>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: 11 }}>
                  <th style={{ padding: '6px 12px' }}>Product</th>
                  <th style={{ padding: '6px 12px' }}>Customer Colour Code</th>
                  <th style={{ padding: '6px 12px' }}>Niltone Colour Code</th>
                  <th style={{ padding: '6px 12px', textAlign: 'center' }}>Qty</th>
                  <th style={{ padding: '6px 12px', textAlign: 'right' }}>Rate (₹)</th>
                  <th style={{ padding: '6px 12px', textAlign: 'right' }}>Disc (₹)</th>
                  <th style={{ padding: '6px 12px', textAlign: 'center' }}>GST (%)</th>
                  <th style={{ padding: '6px 12px', textAlign: 'right' }}>Total (₹)</th>
                </tr>
              </thead>
              <tbody>
                {lineItems.map((it, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '6px 12px', fontWeight: 600, color: '#0f172a' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span>{it.product}</span>
                        {it.sizeMm && (
                          <span style={{ fontSize: 10.5, fontWeight: 700, color: '#0369a1', backgroundColor: '#e0f2fe', border: '1px solid #bae6fd', padding: '1px 5px', borderRadius: 4, whiteSpace: 'nowrap' }} title="Dimensions / Size (MM)">
                            📐 {it.sizeMm}
                          </span>
                        )}
                      </div>
                      {it.description && (
                        <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 400, marginTop: 1 }}>
                          {it.description}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '6px 12px', color: '#1d4ed8' }}>{it.customerColourCode || '—'}</td>
                    <td style={{ padding: '6px 12px', color: '#047857' }}>{it.niltoneColourCode || '—'}</td>
                    <td style={{ padding: '6px 12px', textAlign: 'center', fontWeight: 600 }}>{it.quantity} {it.uom}</td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', color: '#64748b' }}>₹{it.rate.toLocaleString('en-IN')}</td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', color: it.discount > 0 ? '#dc2626' : '#94a3b8' }}>
                      {it.discount > 0 ? `-₹${it.discount.toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td style={{ padding: '6px 12px', textAlign: 'center', color: '#475569', fontWeight: 600 }}>
                      {it.taxPercent ?? 18}%
                    </td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', fontWeight: 700, color: '#059669' }}>₹{it.amount.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Section 2: Delivery Timing, Priority & Category ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          <div>
            <label style={labelStyle}>Expected Delivery Date</label>
            <input
              type="date"
              style={inputStyle}
              value={expectedDeliveryDate}
              onChange={(e) => setExpectedDeliveryDate(e.target.value)}
            />
          </div>

          <div>
            <label style={labelStyle}>Order Priority</label>
            <select
              style={inputStyle}
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="LOW">Low</option>
              <option value="NORMAL">Normal</option>
              <option value="HIGH">High</option>
            </select>
          </div>
        </div>

        {/* ── Section 4: Special Handling & Requirements ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={labelStyle}>Customer Requirements</label>
            <textarea
              style={{ ...inputStyle, minHeight: 65, resize: 'vertical' }}
              placeholder="e.g. Uniform finish, matching sample color chip"
              value={customerRequirements}
              onChange={(e) => setCustomerRequirements(e.target.value)}
            />
          </div>
          <div>
            <label style={labelStyle}>Special Instructions & Packaging</label>
            <textarea
              style={{ ...inputStyle, minHeight: 65, resize: 'vertical' }}
              placeholder="e.g. Bubble wrapped with corner edge protectors"
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
            />
          </div>
        </div>

        {/* ── Action Buttons ── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, paddingTop: 10, borderTop: '1px solid #e2e8f0' }}>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              padding: '9px 18px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#475569',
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
              padding: '9px 22px',
              borderRadius: 7,
              border: 'none',
              backgroundColor: '#059669',
              fontSize: 13,
              fontWeight: 700,
              color: '#ffffff',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.75 : 1,
              boxShadow: '0 1px 3px rgba(5,150,105,0.3)'
            }}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Confirming...</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={16} />
                <span>
                  {context === 'CRM' ? 'Confirm & Handover to ERP' : 'Confirm & Release to Production'}
                </span>
              </>
            )}
          </button>
        </div>

      </form >
    </CrmModal >
  );
};

export default ConfirmHandoverModal;
