import React, { useState, useEffect } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { orderApi } from '../../../api/orderApi.js';
import { quotationApi } from '../../../api/quotationApi.js';
import { useCrm } from '../../../context/CrmContext.jsx';
import {
  ShoppingCart,
  CheckCircle2,
  Calendar,
  FileText,
  Truck,
  IndianRupee,
  ShieldCheck,
  Edit3,
  User,
  Building,
  Layers,
  Clock,
  ArrowRight,
  ExternalLink,
  PackageCheck,
  AlertTriangle,
  History,
  AlertOctagon,
  Check,
  Trash2
} from 'lucide-react';

export const OrderDetailModal = ({
  isOpen,
  onClose,
  order,
  onConfirm,
  onEdit,
  onDelete,
  onRefresh
}) => {
  const { quotations = [], leads = [], addToast } = useCrm();

  const [paymentStatus, setPaymentStatus] = useState(null);
  const [historyList, setHistoryList] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [linkedQuote, setLinkedQuote] = useState(null);

  // Fetch live payment status, history & linked quotation on open
  useEffect(() => {
    if (!isOpen || !order) return;
    const rawId = order._id || order.id || order.order_id;
    if (!rawId) return;

    // 1. GET /api/sales-orders/:id/payment-status
    orderApi.getPaymentStatus(rawId)
      .then(res => setPaymentStatus(res))
      .catch(() => null);

    // 2. GET /api/sales-orders/:id/history
    orderApi.getHistory(rawId)
      .then(res => {
        const list = res?.history || res?.data || (Array.isArray(res) ? res : []);
        setHistoryList(list);
      })
      .catch(() => null);

    // 3. Fetch linked quotation if available to resolve accurate Customer and Niltone Colour Codes
    const rawQuoteId = (typeof order.converted_from_quotation_id === 'object' ? order.converted_from_quotation_id?._id : order.converted_from_quotation_id)
      || (typeof order.quotationId === 'object' ? order.quotationId?._id : order.quotationId)
      || order.quotation_id
      || order.quotationNumber
      || order.quotationNo;

    if (rawQuoteId) {
      quotationApi.getById(rawQuoteId)
        .then(res => {
          const qDoc = res?.data || res;
          setLinkedQuote(qDoc);
        })
        .catch(() => setLinkedQuote(null));
    } else {
      setLinkedQuote(null);
    }
  }, [isOpen, order]);

  if (!order) return null;

  // Resolve Order Identifier
  const orderId = order.order_id || order.orderNumber || order.id || (order._id ? `ORD-${String(order._id).slice(-6).toUpperCase()}` : 'ORD');

  // Direct Handover / Confirm Handler
  const handleApproveOrder = async () => {
    const rawId = order._id || order.id || order.order_id;
    setIsApproving(true);
    try {
      if (onConfirm) {
        await onConfirm(order);
      } else {
        await orderApi.confirm(rawId);
        addToast?.(`Customer Order #${orderId} confirmed & handed over to ERP Production!`, 'success');
      }
      onRefresh?.();
      onClose();
    } catch (err) {
      console.error('Handover failed:', err);
      addToast?.(err?.message || 'Failed to handover order to ERP', 'error');
    } finally {
      setIsApproving(false);
    }
  };

  // Direct Reject Handler (PATCH /api/sales-orders/:id/reject)
  const handleRejectOrder = async () => {
    const reason = window.prompt(`Enter reason for rejecting Sales Order #${orderId}:`);
    if (!reason || !reason.trim()) return;

    const rawId = order._id || order.id || order.order_id;
    setIsRejecting(true);
    try {
      await orderApi.reject(rawId, reason.trim());
      addToast?.(`Sales Order #${orderId} rejected/cancelled.`, 'info');
      onRefresh?.();
      onClose();
    } catch (err) {
      console.error('Reject failed:', err);
      addToast?.(err?.message || 'Failed to reject sales order', 'error');
    } finally {
      setIsRejecting(false);
    }
  };

  // Status checks
  const isDispatched = String(order.status || '').toLowerCase().includes('dispatch') || String(order.production_status || '').toLowerCase().includes('dispatch');
  const isConfirmed = order.status === 'Confirmed' || order.status === 'Confirmed (Handed over to ERP)' || order.progressStatus === 'Handed over to ERP' || order.isHandedOverToErp || order.erp_synced;
  const isCompleted = order.status === 'Completed' || order.status === 'Delivered';

  // Resolve Customer details safely (guaranteed strings, never raw objects)
  const extractCustomerString = (obj) => {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    if (typeof obj === 'object') {
      return obj.companyName || obj.customerName || obj.name || obj.company || '';
    }
    return '';
  };

  const isValidStr = (str) => typeof str === 'string' && str.trim() && str.trim() !== 'Customer Account';

  const rawQuoteNo = order.quotationNumber || order.quotationNo || order.quotation_no;
  const quoteFromCtx = (rawQuoteNo && Array.isArray(quotations))
    ? quotations.find(q => q.id === rawQuoteNo || q._id === rawQuoteNo || q.quotationNo === rawQuoteNo || q.quotationNumber === rawQuoteNo)
    : null;

  const leadFromCtx = (order.leadId && Array.isArray(leads))
    ? leads.find(l => l.id === order.leadId || l._id === order.leadId)
    : null;

  const custName = (isValidStr(order.companyName) ? order.companyName : null) ||
    (isValidStr(order.customerName) ? order.customerName : null) ||
    (isValidStr(extractCustomerString(order.customer_id)) ? extractCustomerString(order.customer_id) : null) ||
    (isValidStr(extractCustomerString(order.customer)) ? extractCustomerString(order.customer) : null) ||
    (isValidStr(order.company) ? order.company : null) ||
    (linkedQuote && isValidStr(linkedQuote.customerName || linkedQuote.companyName || linkedQuote.customer || linkedQuote.company) ? (linkedQuote.customerName || linkedQuote.companyName || linkedQuote.customer || linkedQuote.company) : null) ||
    (quoteFromCtx && isValidStr(quoteFromCtx.customer || quoteFromCtx.customerName || quoteFromCtx.companyName || quoteFromCtx.company) ? (quoteFromCtx.customer || quoteFromCtx.customerName || quoteFromCtx.companyName || quoteFromCtx.company) : null) ||
    (leadFromCtx && isValidStr(leadFromCtx.company || leadFromCtx.companyName || leadFromCtx.customerName) ? (leadFromCtx.company || leadFromCtx.companyName || leadFromCtx.customerName) : null) ||
    'Customer Account';

  const custObj = (typeof order.customer_id === 'object' && order.customer_id !== null)
    ? order.customer_id
    : (typeof order.customer === 'object' && order.customer !== null)
      ? order.customer
      : {};

  const custMobile = custObj.mobile || custObj.phone || (typeof order.mobile === 'string' ? order.mobile : typeof order.phone === 'string' ? order.phone : '');
  const custCity = custObj.city || (typeof order.city === 'string' ? order.city : '');
  const custCode = custObj.customerCode || custObj.customerId || (typeof order.customerCode === 'string' ? order.customerCode : '');

  // Resolve Quotation
  const quoteRef = (typeof order.converted_from_quotation_id === 'object' && order.converted_from_quotation_id?.quotation_no)
    ? order.converted_from_quotation_id.quotation_no
    : (typeof order.quotationId === 'object' && order.quotationId?.quotation_no)
      ? order.quotationId.quotation_no
      : (typeof order.quotationNumber === 'string' ? order.quotationNumber : typeof order.quotationNo === 'string' ? order.quotationNo : typeof order.quotation_no === 'string' ? order.quotation_no : 'Direct Order');

  // Resolve Responsible Employee
  const employeeName = (typeof order.responsible_employee === 'object' && order.responsible_employee?.name)
    ? order.responsible_employee.name
    : (typeof order.responsibleEmployee === 'object' && order.responsibleEmployee?.name)
      ? order.responsibleEmployee.name
      : (typeof order.responsibleEmployee === 'string' ? order.responsibleEmployee : typeof order.salesPerson === 'string' ? order.salesPerson : 'Sales Team');

  // Resolve Items / Products
  const lineItems = (Array.isArray(order.products) && order.products.length > 0)
    ? order.products
    : (Array.isArray(order.items) && order.items.length > 0)
      ? order.items
      : [];

  const totalValue = Number(order.amount || order.totalAmount || 0);
  const totalQty = Number(order.total_quantity || lineItems.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0));

  // Advance and Balance
  const effectiveAdvPercent = Number(order.advancePercentage || (order.advanceRequired ? 30 : 0));
  const advanceAmt = Number(order.advancePaid || Math.round((totalValue * effectiveAdvPercent) / 100));
  const balanceDue = Math.max(0, totalValue - advanceAmt);

  return (
    <CrmModal isOpen={isOpen} onClose={onClose} title="" maxWidth={960}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                backgroundColor: '#edf5fb',
                color: '#2E6FA0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <ShoppingCart size={22} strokeWidth={2.4} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: '#0f172a' }}>
                  {orderId}
                </h2>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    padding: '2px 9px',
                    borderRadius: 12,
                    backgroundColor: isConfirmed ? '#ecfdf5' : '#fffbeb',
                    color: isConfirmed ? '#059669' : '#d97706',
                    border: `1px solid ${isConfirmed ? '#a7f3d0' : '#fde68a'}`
                  }}
                >
                  {isConfirmed ? 'Handed Over to ERP' : 'Awaiting ERP Handover'}
                </span>
              </div>
              <p style={{ margin: '3px 0 0', fontSize: 13, color: '#64748b' }}>
                Customer: <b style={{ color: '#0f172a' }}>{custName}</b>
                {custCode ? ` [${custCode}]` : ''}
                {custCity ? ` • ${custCity}` : ''}
              </p>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Total Order Value</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#059669' }}>
              ₹{totalValue.toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        {/* Customer & Quote Reference Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, backgroundColor: '#f8fafc', padding: '12px 14px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
          <div>
            <span style={{ fontSize: 11, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
              <Building size={12} /> CUSTOMER
            </span>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', display: 'block', marginTop: 2 }}>
              {custName}
            </span>
            {custMobile && (
              <span style={{ fontSize: 11.5, color: '#475569' }}>Ph: {custMobile}</span>
            )}
          </div>

          <div>
            <span style={{ fontSize: 11, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
              <FileText size={12} /> QUOTATION REF
            </span>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#2E6FA0', display: 'block', marginTop: 2 }}>
              {quoteRef}
            </span>
            <span style={{ fontSize: 11.5, color: '#64748b' }}>
              {quoteRef !== 'Direct Order' ? 'Approved Quote Conversion' : 'Direct Repeat Order'}
            </span>
          </div>

          <div>
            <span style={{ fontSize: 11, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
              <User size={12} /> ACCOUNT MANAGER
            </span>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', display: 'block', marginTop: 2 }}>
              {employeeName}
            </span>
            <span style={{ fontSize: 11.5, color: '#64748b' }}>Responsible Sales Rep</span>
          </div>
        </div>

        {/* Commercial Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10, backgroundColor: '#f8fafc', padding: '12px 14px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
          <div>
            <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>Order Date</span>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>
              {order.order_date ? new Date(order.order_date).toLocaleDateString() : (order.orderDate || 'Today')}
            </span>
          </div>

          <div>
            <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>Expected Delivery</span>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#2E6FA0' }}>
              {order.expected_delivery_date ? new Date(order.expected_delivery_date).toLocaleDateString() : (order.expectedDeliveryDate || order.deliveryDate || 'Scheduled')}
            </span>
          </div>

          <div>
            <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>Priority</span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 7px',
                borderRadius: 4,
                display: 'inline-block',
                marginTop: 2,
                backgroundColor: (order.priority === 'High' || order.priority === 'Urgent / Critical') ? '#fef2f2' : (order.priority === 'Low' ? '#f0fdf4' : '#eff6ff'),
                color: (order.priority === 'High' || order.priority === 'Urgent / Critical') ? '#dc2626' : (order.priority === 'Low' ? '#16a34a' : '#1d4ed8'),
                border: `1px solid ${(order.priority === 'High' || order.priority === 'Urgent / Critical') ? '#fecaca' : (order.priority === 'Low' ? '#bbf7d0' : '#bfdbfe')}`
              }}
            >
              {order.priority || 'Medium'}
            </span>
          </div>

          <div>
            <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>Payment Terms</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>
              {order.payment_terms || order.paymentTerms || 'Standard Terms'}
            </span>
          </div>

          <div>
            <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>Advance Due</span>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: advanceAmt > 0 ? '#d97706' : '#64748b' }}>
              {advanceAmt > 0 ? `₹${advanceAmt.toLocaleString('en-IN')} (${effectiveAdvPercent}%)` : 'Nil (0%)'}
            </span>
          </div>

          <div>
            <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>Balance Due</span>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>
              ₹{balanceDue.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* ERP Production Sync Card */}
        {isConfirmed && (
          <div style={{ padding: '10px 14px', backgroundColor: '#f0fdf4', borderRadius: 8, border: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16a34a' }}>
                <CheckCircle2 size={18} />
              </div>
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#166534' }}>
                  Handed Over to ERP Production System
                </div>
                <div style={{ fontSize: 11.5, color: '#15803d' }}>
                  ERP Reference: <b>{order.erp_reference_id || `ERP-${orderId}`}</b>
                  {order.erp_sync_timestamp && ` • Synced on ${new Date(order.erp_sync_timestamp).toLocaleDateString()}`}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Order Deliverables / Line Items Table */}
        <div>
          <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0f172a', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Layers size={14} color="#2E6FA0" />
            <span>Order Deliverables & Coating Specs</span>
            <span style={{ fontSize: 11.5, color: '#64748b' }}>({lineItems.length} items)</span>
          </div>

          <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: 11.5 }}>
                  <th style={{ padding: '9px 14px', textAlign: 'left', fontWeight: 700, whiteSpace: 'nowrap' }}>Product / Component</th>
                  <th style={{ padding: '9px 10px', textAlign: 'center', fontWeight: 700, whiteSpace: 'nowrap' }}>Cust. Color</th>
                  <th style={{ padding: '9px 10px', textAlign: 'center', fontWeight: 700, whiteSpace: 'nowrap' }}>Niltone Color</th>
                  <th style={{ padding: '9px 10px', textAlign: 'center', fontWeight: 700, whiteSpace: 'nowrap' }}>Qty</th>
                  <th style={{ padding: '9px 10px', textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }}>Unit Rate</th>
                  <th style={{ padding: '9px 10px', textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }}>Disc (₹)</th>
                  <th style={{ padding: '9px 10px', textAlign: 'center', fontWeight: 700, whiteSpace: 'nowrap' }}>GST</th>
                  <th style={{ padding: '9px 14px', textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }}>Total (₹)</th>
                </tr>
              </thead>
              <tbody>
                {lineItems.length > 0 ? (
                  lineItems.map((it, idx) => {
                    const quoteItems = linkedQuote?.items || linkedQuote?.products || (order.converted_from_quotation_id && (order.converted_from_quotation_id.items || order.converted_from_quotation_id.products)) || [];
                    const matchQ = quoteItems[idx] || quoteItems.find(q => (q.product || q.productOrService || q.name) === (it.product || it.name || it.productName));
                    
                    let custColor = (it.customerColourCode || it.customerColorCode || matchQ?.customerColourCode || matchQ?.customerColorCode || '').trim();
                    let niltoneColor = (it.niltoneColourCode || it.niltoneColorCode || matchQ?.niltoneColourCode || matchQ?.niltoneColorCode || matchQ?.colourCode || matchQ?.colorCode || it.colourCode || order.niltoneColourCode || '').trim();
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

                    const itemDesc = it.description || matchQ?.description || '';
                    const disc = Number(it.discount ?? matchQ?.discount ?? 0);
                    const tax = Number(it.taxPercent ?? it.tax ?? matchQ?.taxPercent ?? matchQ?.tax ?? 18);
                    const qty = Number(it.quantity || it.qty || 1);
                    const rate = Number(it.rate || it.unitPrice || 0);
                    const net = Math.max(0, (qty * rate) - disc);
                    const calcAmt = Math.round((net + (net * tax / 100)) * 100) / 100;
                    const finalAmt = Number(it.amount || it.total || calcAmt);

                    const calcMm = (ft, inches) => {
                      const safeFt = Number(ft) || 0;
                      const safeIn = Number(inches) || 0;
                      if (!safeFt && !safeIn) return 0;
                      return Math.round(((safeFt * 304.8) + (safeIn * 25.4)) * 10) / 10;
                    };

                    const resolveSizeMm = () => {
                      if (it.sizeMm || it.sizeMM) {
                        const val = String(it.sizeMm || it.sizeMM).trim();
                        return val.toLowerCase().endsWith('mm') ? val : `${val} mm`;
                      }
                      if (matchQ?.sizeMm || matchQ?.sizeMM) {
                        const val = String(matchQ.sizeMm || matchQ.sizeMM).trim();
                        return val.toLowerCase().endsWith('mm') ? val : `${val} mm`;
                      }
                      const lMm = Number(it.lengthMm || matchQ?.lengthMm) || calcMm(it.lengthFt ?? matchQ?.lengthFt ?? order.lengthFt, it.lengthIn ?? matchQ?.lengthIn ?? order.lengthIn);
                      const wMm = Number(it.widthMm || matchQ?.widthMm) || calcMm(it.widthFt ?? matchQ?.widthFt ?? order.widthFt, it.widthIn ?? matchQ?.widthIn ?? order.widthIn);
                      const hMm = Number(it.heightMm || matchQ?.heightMm) || calcMm(it.heightFt ?? matchQ?.heightFt ?? order.heightFt, it.heightIn ?? matchQ?.heightIn ?? order.heightIn);
                      if (lMm && wMm && hMm) return `${lMm}x${wMm}x${hMm} mm`;
                      if (lMm && wMm) return `${lMm}x${wMm} mm`;
                      if (lMm) return `${lMm} mm`;
                      const rawDim = it.dimensions || it.dimension || it.size || it.spec || matchQ?.dimensions || matchQ?.dimension || matchQ?.size || matchQ?.spec || order.sizeMM || order.size;
                      if (rawDim && typeof rawDim === 'string' && rawDim.trim()) {
                        return rawDim.trim().toLowerCase().endsWith('mm') ? rawDim.trim() : `${rawDim.trim()} mm`;
                      }
                      if (typeof rawDim === 'number' && rawDim > 0) return `${rawDim} mm`;
                      return '';
                    };

                    const itemSizeMm = resolveSizeMm();

                    return (
                      <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px 14px', verticalAlign: 'middle' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>
                              {it.product || it.name || it.productName || 'Industrial Component'}
                            </span>
                            {itemSizeMm && (
                              <span style={{ fontSize: 11, fontWeight: 700, color: '#0369a1', backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', padding: '1.5px 6px', borderRadius: 4, whiteSpace: 'nowrap' }} title="Dimensions / Size (MM)">
                                📐 {itemSizeMm}
                              </span>
                            )}
                          </div>
                          {itemDesc && (
                            <div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 400, marginTop: 3 }}>
                              {itemDesc}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '10px 10px', textAlign: 'center', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                          {custColor ? (
                            <span style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '2.5px 8px', borderRadius: 5, border: '1px solid #bfdbfe', fontWeight: 700, fontSize: 11.5 }}>
                              {custColor}
                            </span>
                          ) : (
                            <span style={{ color: '#94a3b8' }}>—</span>
                          )}
                        </td>
                        <td style={{ padding: '10px 10px', textAlign: 'center', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                          {niltoneColor ? (
                            <span style={{ backgroundColor: '#ecfdf5', color: '#047857', padding: '2.5px 8px', borderRadius: 5, border: '1px solid #a7f3d0', fontWeight: 700, fontSize: 11.5 }}>
                              {niltoneColor}
                            </span>
                          ) : (
                            <span style={{ color: '#94a3b8' }}>—</span>
                          )}
                        </td>
                        <td style={{ padding: '10px 10px', textAlign: 'center', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                          <span style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>{qty}</span>{' '}
                          <span style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>{it.uom || it.unit || 'PCS'}</span>
                        </td>
                        <td style={{ padding: '10px 10px', textAlign: 'right', verticalAlign: 'middle', color: '#475569', fontWeight: 600, whiteSpace: 'nowrap' }}>
                          ₹{rate.toLocaleString('en-IN')}
                        </td>
                        <td style={{ padding: '10px 10px', textAlign: 'right', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                          {disc > 0 ? (
                            <span style={{ color: '#dc2626', fontWeight: 600, fontSize: 12 }}>-₹{disc.toLocaleString('en-IN')}</span>
                          ) : (
                            <span style={{ color: '#94a3b8' }}>—</span>
                          )}
                        </td>
                        <td style={{ padding: '10px 10px', textAlign: 'center', verticalAlign: 'middle', color: '#475569', fontWeight: 600, fontSize: 12, whiteSpace: 'nowrap' }}>
                          {tax}%
                        </td>
                        <td style={{ padding: '10px 14px', textAlign: 'right', verticalAlign: 'middle', fontWeight: 800, color: '#059669', fontSize: 13, whiteSpace: 'nowrap' }}>
                          ₹{finalAmt.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} style={{ padding: '14px', textAlign: 'center', color: '#64748b' }}>
                      Standard Powder Coating Supply Lot — Value: ₹{totalValue.toLocaleString('en-IN')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            <div style={{ backgroundColor: '#f8fafc', padding: '10px 14px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: '#64748b' }}>
                Total Items: <b>{totalQty}</b> units
              </span>
              <span style={{ fontSize: 14, fontWeight: 800, color: '#059669' }}>
                Order Total: ₹{totalValue.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        {/* Production Notes / Instructions */}
        {order.notes && (
          <div style={{ padding: '10px 14px', backgroundColor: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Special Instructions</span>
            <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#334155' }}>{order.notes}</p>
          </div>
        )}

        {/* Live Advance Payment Status (GET /api/sales-orders/:id/payment-status) */}
        {paymentStatus && (
          <div style={{ padding: '12px 14px', backgroundColor: paymentStatus.isAdvanceCleared ? '#f0fdf4' : '#fffbeb', borderRadius: 8, border: `1px solid ${paymentStatus.isAdvanceCleared ? '#bbf7d0' : '#fde68a'}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, color: paymentStatus.isAdvanceCleared ? '#15803d' : '#b45309' }}>
                <CheckCircle2 size={16} />
                <span>Advance Payment Status: {paymentStatus.isAdvanceCleared ? 'Cleared & Verified' : 'Pending Clearance'}</span>
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                Required: ₹{Number(paymentStatus.requiredAdvanceAmount || 0).toLocaleString('en-IN')} ({paymentStatus.advancePercent || 0}%) | Total Cleared: ₹{Number(paymentStatus.totalReceived || 0).toLocaleString('en-IN')}
              </div>
            </div>
            <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 6, backgroundColor: paymentStatus.isAdvanceCleared ? '#dcfce7' : '#fef3c7', color: paymentStatus.isAdvanceCleared ? '#15803d' : '#b45309' }}>
              Terms: {paymentStatus.paymentTerms || 'Standard Terms'}
            </span>
          </div>
        )}

        {/* Order History / Audit Trail (GET /api/sales-orders/:id/history) */}
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
          <div
            onClick={() => setShowHistory(prev => !prev)}
            style={{ padding: '10px 14px', backgroundColor: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, color: '#334155' }}>
              <History size={14} color="#0284c7" />
              <span>Chronological Order History & Status Lifecycle ({historyList.length})</span>
            </div>
            <span style={{ fontSize: 11, color: '#0284c7', fontWeight: 600 }}>
              {showHistory ? 'Hide Trail ▲' : 'View Trail ▼'}
            </span>
          </div>

          {showHistory && (
            <div style={{ padding: '10px 14px', maxHeight: 180, overflowY: 'auto', backgroundColor: '#ffffff', borderTop: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {historyList.length === 0 ? (
                <div style={{ fontSize: 12, color: '#94a3b8', textAlign: 'center', padding: '10px 0' }}>
                  No historical state changes recorded.
                </div>
              ) : (
                historyList.map((h, hIdx) => (
                  <div key={h._id || hIdx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, borderBottom: '1px solid #f1f5f9', paddingBottom: 6 }}>
                    <div>
                      <span style={{ fontWeight: 700, color: '#0f172a' }}>{h.status || h.actionType || 'UPDATED'}</span>
                      {h.remark && <span style={{ color: '#64748b', marginLeft: 8 }}>— "{h.remark}"</span>}
                    </div>
                    <span style={{ fontSize: 11, color: '#94a3b8' }}>
                      {h.changedAt || h.createdAt ? new Date(h.changedAt || h.createdAt).toLocaleString() : ''}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Modal Footer Actions - Single Unified Horizontal Row */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid #e2e8f0',
          paddingTop: 16,
          marginTop: 4,
          flexWrap: 'nowrap',
          gap: 12
        }}>
          {/* Left Actions: Edit & Management */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(order);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  height: 36,
                  padding: '0 13px',
                  borderRadius: 6,
                  border: '1px solid #fed7aa',
                  backgroundColor: '#fff7ed',
                  color: '#ea580c',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = '#ffedd5'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = '#fff7ed'}
              >
                <Edit3 size={13} />
                <span>Edit Order</span>
              </button>
            )}

            {order.status !== 'CANCELLED' && (
              <button
                type="button"
                onClick={handleRejectOrder}
                disabled={isRejecting}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  height: 36,
                  padding: '0 13px',
                  borderRadius: 6,
                  border: '1px solid #fecaca',
                  backgroundColor: '#fef2f2',
                  color: '#dc2626',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = '#fee2e2'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = '#fef2f2'}
              >
                <AlertOctagon size={13} />
                <span>{isRejecting ? 'Rejecting...' : 'Reject / Cancel'}</span>
              </button>
            )}

            {onDelete && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(order);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  height: 36,
                  padding: '0 13px',
                  borderRadius: 6,
                  border: '1px solid #fecaca',
                  backgroundColor: '#fef2f2',
                  color: '#dc2626',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = '#fee2e2'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = '#fef2f2'}
                title="Delete Customer Order"
              >
                <Trash2 size={13} />
                <span>Delete Order</span>
              </button>
            )}
          </div>

          {/* Right Actions: Close & Primary Handover */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                height: 36,
                padding: '0 18px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#475569',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = '#ffffff'}
            >
              Close
            </button>

            {/* Approve Order (PATCH /api/sales-orders/:id/approve) */}
            {!isConfirmed && (
              <button
                type="button"
                onClick={handleApproveOrder}
                disabled={isApproving}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  height: 36,
                  padding: '0 18px',
                  borderRadius: 6,
                  backgroundColor: '#059669',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(5,150,105,0.25)',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = '#047857'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = '#059669'}
              >
                <CheckCircle2 size={14} />
                <span>{isApproving ? 'Handing Over...' : 'Confirm & Handover to ERP'}</span>
              </button>
            )}
          </div>
        </div>


      </div>
    </CrmModal>
  );
};

export default OrderDetailModal;
