import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useCrm } from '../../context/CrmContext.jsx';
import { orderApi } from '../../api/orderApi.js';
import { CrmDataTable } from '../../components/crm/common/CrmDataTable.jsx';
import { CrmStatusBadge } from '../../components/crm/common/CrmStatusBadge.jsx';
import { CreateOrderModal } from '../../components/crm/orders/CreateOrderModal.jsx';
import { OrderDetailModal } from '../../components/crm/orders/OrderDetailModal.jsx';
import { EditOrderModal } from '../../components/crm/orders/EditOrderModal.jsx';
import { ConfirmHandoverModal } from '../../components/crm/orders/ConfirmHandoverModal.jsx';
import { CrmConfirmDialog } from '../../components/crm/common/CrmConfirmDialog.jsx';
import {
  Plus,
  RefreshCw,
  CheckCircle2,
  Eye,
  Edit3,
  Trash2,
  AlertCircle,
  ShoppingCart,
  Clock,
  ArrowUpRight,
  TrendingUp,
  PackageCheck
} from 'lucide-react';

export const CrmOrders = () => {
  const { visibleOrders = [], quotations = [], leads = [], hasPermission, addToast } = useCrm();

  const [ordersList, setOrdersList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedOrderForDetail, setSelectedOrderForDetail] = useState(null);
  const [selectedOrderForEdit, setSelectedOrderForEdit] = useState(null);
  const [handoverModal, setHandoverModal] = useState({ isOpen: false, order: null });
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // 1. GET /api/crm/orders or /api/orders (Live fetch)
  const fetchOrders = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await orderApi.getCrmOrders();
      const rawList = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.orders)
          ? res.orders
          : Array.isArray(res)
            ? res
            : [];

      // Always bind directly to live database results
      setOrdersList(rawList);
    } catch (err) {
      console.warn('Failed to load orders from live API:', err);
      setError(err?.message || 'Could not fetch live orders.');
      setOrdersList([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const isOrderHandedOver = useCallback((o) => {
    if (!o) return false;
    const st = String(o.status || '').toLowerCase();
    if (st.includes('confirm') || st.includes('dispatched') || st.includes('delivered') || st.includes('completed')) {
      return true;
    }
    if (o.erp_synced === true || o.isHandedOverToErp === true) {
      return true;
    }
    const prod = String(o.production_status || o.productionStatus || '').toLowerCase();
    if (prod && prod !== 'pending' && prod !== 'not_started' && prod !== 'draft') {
      return true;
    }
    return false;
  }, []);

  // Compute stats for KPI cards & filter tabs (ERP Handover lifecycle)
  const stats = useMemo(() => {
    const total = ordersList.length;
    let awaitingHandover = 0;
    let handedOver = 0;
    let totalValue = 0;

    ordersList.forEach(o => {
      const amt = Number(o.amount || o.totalAmount || 0);
      totalValue += amt;

      const isConfirmed = isOrderHandedOver(o);

      if (isConfirmed) {
        handedOver += 1;
      } else {
        awaitingHandover += 1;
      }
    });

    return { total, awaitingHandover, handedOver, totalValue };
  }, [ordersList, isOrderHandedOver]);

  // Filtered orders for tab filtering (All, Awaiting ERP Handover, Handed Over to ERP)
  const filteredOrders = useMemo(() => {
    if (statusFilter === 'ALL') return ordersList;
    return ordersList.filter(o => {
      const isConfirmed = isOrderHandedOver(o);

      if (statusFilter === 'AWAITING_HANDOVER') return !isConfirmed;
      if (statusFilter === 'HANDED_OVER') return isConfirmed;
      return true;
    });
  }, [ordersList, statusFilter, isOrderHandedOver]);

  // 2. GET /api/crm/orders/{id} (Fetch single order live for detail view)
  const handleOpenDetail = async (row) => {
    const orderId = row._id || row.id || row.order_id;
    try {
      const freshOrder = await orderApi.getCrmOrderById(orderId);
      setSelectedOrderForDetail(freshOrder || row);
    } catch {
      setSelectedOrderForDetail(row);
    }
  };

  // 3. Confirm & Handover Modal Handler
  const handleConfirmOrder = (order) => {
    setHandoverModal({ isOpen: true, order });
  };

  // 4. DELETE /api/crm/orders/{id}
  const handleConfirmDelete = async () => {
    if (!orderToDelete) return;
    const orderId = orderToDelete._id || orderToDelete.id || orderToDelete.order_id || orderToDelete.orderNumber;
    setIsDeleting(true);
    try {
      await orderApi.deleteCrmOrder(orderId);

      // Instant optimistic UI cleanup
      setOrdersList(prev => prev.filter(o => {
        const oId = o._id || o.id || o.order_id || o.orderNumber;
        return oId !== orderId && o._id !== orderToDelete._id && o.order_id !== orderToDelete.order_id;
      }));



      addToast?.(`Customer Order deleted successfully.`, 'info');
      setOrderToDelete(null);
      await fetchOrders();
    } catch (err) {
      console.error('Failed to delete order:', err);
      addToast?.(err?.response?.data?.message || err?.message || 'Failed to delete order.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  // Helper to extract clean order identifier
  const resolveOrderNo = (row) => {
    if (!row) return 'Order';
    return row.order_id || row.orderNumber || row.id || (row._id ? `ORD-${String(row._id).slice(-6).toUpperCase()}` : 'ORD');
  };

  // Helper to extract clean customer name (guaranteed string)
  const resolveCustomerName = (row) => {
    if (!row) return 'Customer Account';
    const isValid = (str) =>
      typeof str === 'string' &&
      str.trim() &&
      str.trim() !== 'Customer Account' &&
      str.trim() !== 'Valued Customer Account' &&
      str.trim() !== 'Enterprise Client' &&
      !str.match(/^[0-9a-fA-F]{24}$/);

    if (isValid(row.customer_name)) return row.customer_name.trim();
    if (isValid(row.company_name)) return row.company_name.trim();
    if (isValid(row.companyName)) return row.companyName.trim();
    if (isValid(row.customerName)) return row.customerName.trim();
    if (isValid(row.company)) return row.company.trim();
    if (isValid(row.customer)) return row.customer.trim();

    const c = row.customer_id || row.customer;
    if (typeof c === 'object' && c !== null) {
      const cName = c.companyName || c.customerName || c.displayName || c.name || c.company || c.customer_name;
      if (isValid(cName)) return cName.trim();
    }

    if (row.quotation && typeof row.quotation === 'object') {
      const qName = row.quotation.customerName || row.quotation.companyName || row.quotation.company_name || row.quotation.customer || row.quotation.company;
      if (isValid(qName)) return qName.trim();
    }

    // Match by quotation reference or ID in quotations array from context
    const qRef = row.quotationNumber || row.quotationNo || row.quotation_no || row.quotationId || row.converted_from_quotation_id;
    if (qRef && Array.isArray(quotations)) {
      const qMatch = quotations.find(q =>
        q.id === qRef ||
        q._id === qRef ||
        q.quotationNo === qRef ||
        q.quotationNumber === qRef ||
        q.quotation_no === qRef
      );
      if (qMatch) {
        const qCust = qMatch.customer || qMatch.customerName || qMatch.companyName || qMatch.company_name || qMatch.company;
        if (isValid(qCust)) return qCust.trim();
      }
    }

    if (row.lead && typeof row.lead === 'object') {
      const lName = row.lead.company || row.lead.companyName || row.lead.customerName;
      if (isValid(lName)) return lName.trim();
    }

    // Match by leadId or customerId in leads array from context
    const targetId = String(
      (typeof row.customer_id === 'object' ? row.customer_id?._id : row.customer_id) ||
      (typeof row.customerId === 'object' ? row.customerId?._id : row.customerId) ||
      row.leadId ||
      row.lead_id ||
      row.lead ||
      ''
    );
    if (targetId && Array.isArray(leads)) {
      const lMatch = leads.find(l => String(l.id || l._id) === targetId);
      if (lMatch) {
        const lCust = lMatch.company || lMatch.companyName || lMatch.customerName || lMatch.customer;
        if (isValid(lCust)) return lCust.trim();
      }
    }

    return 'Customer Account';
  };

  // Helper to extract ONLY the clean item name (no description, no specs, no quantities)
  const resolveCleanItemName = (raw) => {
    if (!raw) return '';
    let str = String(raw).trim();
    // If the item name has description attached with ' - ', take only the item name before ' - '
    if (str.includes(' - ')) {
      const parts = str.split(' - ');
      if (parts[0] && parts[0].trim()) {
        str = parts[0].trim();
      }
    }
    return str;
  };

  const resolveItemsOnly = (row) => {
    if (!row) return 'Powder Coating Service';

    // 1. Direct row products or items
    let rawItems = [];
    if (Array.isArray(row.products) && row.products.length > 0) {
      rawItems = row.products;
    } else if (Array.isArray(row.items) && row.items.length > 0) {
      rawItems = row.items;
    }

    // 2. Linked quotation resolution from Context or Object reference
    const rawQuoteId = (typeof row.converted_from_quotation_id === 'object' ? (row.converted_from_quotation_id?._id || row.converted_from_quotation_id?.id) : row.converted_from_quotation_id)
      || (typeof row.quotationId === 'object' ? (row.quotationId?._id || row.quotationId?.id) : row.quotationId)
      || row.quotation_id
      || row.quotationNumber
      || row.quotationNo;

    const quoteObj = (typeof row.converted_from_quotation_id === 'object' && row.converted_from_quotation_id !== null)
      ? row.converted_from_quotation_id
      : (typeof row.quotationId === 'object' && row.quotationId !== null)
        ? row.quotationId
        : null;

    const matchedQuoteFromCtx = rawQuoteId && Array.isArray(quotations)
      ? quotations.find(q => String(q._id) === String(rawQuoteId) || String(q.id) === String(rawQuoteId) || q.quotationNo === rawQuoteId || q.quotationNumber === rawQuoteId)
      : null;

    const linkedQuote = quoteObj || matchedQuoteFromCtx;

    // Helper to filter out generic fallback placeholder words
    const isGeneric = (name) => {
      if (!name) return true;
      const lower = name.toLowerCase().trim();
      return (
        lower === 'powder coating service' ||
        lower === 'standard powder coating' ||
        lower === 'powder coating' ||
        lower === 'coating item' ||
        lower === 'precision line item' ||
        lower === 'service'
      );
    };

    const getCleanNames = (arr) => {
      if (!Array.isArray(arr) || arr.length === 0) return [];
      return arr
        .map(it => {
          const raw = it?.product || it?.name || it?.productName || it?.productOrService || it?.item || '';
          return resolveCleanItemName(raw);
        })
        .filter(n => n && !isGeneric(n));
    };

    // Step A: Check if row.products/items have non-generic names
    let meaningfulNames = getCleanNames(rawItems);

    // Step B: If order has generic items or no items, extract from linked quotation
    if (meaningfulNames.length === 0 && linkedQuote) {
      const quoteItems = linkedQuote.items || linkedQuote.lineItems || linkedQuote.products || [];
      meaningfulNames = getCleanNames(quoteItems);
    }

    if (meaningfulNames.length > 0) {
      return Array.from(new Set(meaningfulNames)).join(', ');
    }

    // Step C: Check direct order.item property
    if (row.item && typeof row.item === 'string' && !isGeneric(row.item)) {
      return resolveCleanItemName(row.item);
    }

    // Step D: Fallback to whatever name exists
    const allNames = rawItems
      .map(it => resolveCleanItemName(it?.product || it?.name || it?.productName || it?.productOrService || it?.item || ''))
      .filter(Boolean);

    if (allNames.length > 0) {
      return Array.from(new Set(allNames)).join(', ');
    }

    return row.item || (linkedQuote?.item) || 'Powder Coating Service';
  };

  // Table Columns Definition (Order ID column removed as requested)
  const columns = [
    {
      key: 'customer',
      label: 'Customer & Quote Reference',
      sortable: true,
      width: '28%',
      render: (row) => {
        const custName = resolveCustomerName(row);
        const quoteRef = typeof row.converted_from_quotation_id === 'object' && row.converted_from_quotation_id !== null
          ? (row.converted_from_quotation_id?.quotation_no || 'Quote Conversion')
          : typeof row.quotationId === 'object' && row.quotationId !== null
            ? (row.quotationId?.quotation_no || (typeof row.quotationId?._id === 'string' ? row.quotationId._id : 'Quote Conversion'))
            : (typeof row.quotationNumber === 'string' ? row.quotationNumber : typeof row.quotationNo === 'string' ? row.quotationNo : typeof row.quotationId === 'string' ? row.quotationId : 'Direct Order');
        const dateStr = row.order_date ? new Date(row.order_date).toLocaleDateString() : (row.orderDate || '');

        return (
          <div onClick={() => handleOpenDetail(row)} style={{ cursor: 'pointer' }}>
            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13.5 }}>{custName}</div>
            <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>Ref:</span>
              <span style={{ color: quoteRef !== 'Direct Order' ? '#2E6FA0' : '#64748b', fontWeight: 600 }}>
                {quoteRef}
              </span>
              {dateStr && <span style={{ color: '#94a3b8' }}>• {dateStr}</span>}
            </div>
          </div>
        );
      }
    },
    {
      key: 'products',
      label: 'Item',
      sortable: false,
      width: '20%',
      render: (row) => {
        const itemText = resolveItemsOnly(row);
        return (
          <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', lineHeight: 1.35 }} title={itemText}>
            {itemText}
          </div>
        );
      }
    },
    {
      key: 'amount',
      label: 'Order Value (₹)',
      sortable: true,
      width: '13%',
      render: (row) => {
        const total = Number(row.amount || row.totalAmount || 0);
        return (
          <div>
            <div style={{ fontWeight: 800, color: '#059669', fontSize: 13.5 }}>
              ₹{total.toLocaleString('en-IN')}
            </div>
            {row.advancePaid > 0 && (
              <div style={{ fontSize: 10.5, color: '#d97706', fontWeight: 600 }}>
                Adv: ₹{Number(row.advancePaid).toLocaleString('en-IN')}
              </div>
            )}
          </div>
        );
      }
    },
    {
      key: 'delivery',
      label: 'Date & Priority',
      sortable: true,
      width: '15%',
      render: (row) => {
        const rawDate = row.expected_delivery_date || row.expectedDeliveryDate || row.deliveryDate;
        const dueStr = rawDate ? new Date(rawDate).toLocaleDateString('en-IN') : 'Scheduled';
        const priority = row.priority || 'Normal';

        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>{dueStr}</span>
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                padding: '1px 5px',
                borderRadius: 4,
                backgroundColor: (priority === 'High' || priority === 'Urgent / Critical' || priority === 'HIGH' || priority === 'URGENT') ? '#fef2f2' : ((priority === 'Low' || priority === 'LOW') ? '#f0fdf4' : '#eff6ff'),
                color: (priority === 'High' || priority === 'Urgent / Critical' || priority === 'HIGH' || priority === 'URGENT') ? '#dc2626' : ((priority === 'Low' || priority === 'LOW') ? '#16a34a' : '#1d4ed8'),
                border: `1px solid ${(priority === 'High' || priority === 'Urgent / Critical' || priority === 'HIGH' || priority === 'URGENT') ? '#fecaca' : ((priority === 'Low' || priority === 'LOW') ? '#bbf7d0' : '#bfdbfe')}`
              }}
            >
              {priority}
            </span>
          </div>
        );
      }
    },
    {
      key: 'status',
      label: 'ERP Handover / Status',
      sortable: true,
      width: '16%',
      render: (row) => {
        const isConfirmed = isOrderHandedOver(row);

        return (
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {isConfirmed ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  borderRadius: 12,
                  backgroundColor: '#ecfdf5',
                  color: '#059669',
                  border: '1px solid #a7f3d0',
                  fontSize: 11.5,
                  fontWeight: 700
                }}
              >
                <CheckCircle2 size={12} />
                Handed Over to ERP
              </span>
            ) : (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  borderRadius: 12,
                  backgroundColor: '#fffbeb',
                  color: '#d97706',
                  border: '1px solid #fde68a',
                  fontSize: 11.5,
                  fontWeight: 700
                }}
              >
                <Clock size={12} />
                Awaiting Handover
              </span>
            )}
          </div>
        );
      }
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      width: '20%',
      render: (row) => {
        const isConfirmed = isOrderHandedOver(row);

        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
            {/* 1. Confirm & Handover to ERP (POST /api/crm/orders/{id}/confirm) */}
            {!isConfirmed ? (
              <button
                type="button"
                onClick={() => handleConfirmOrder(row)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '5px 9px',
                  borderRadius: 6,
                  border: 'none',
                  backgroundColor: '#059669',
                  color: '#ffffff',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'background-color 0.15s ease'
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#047857'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#059669'; }}
                title="Confirm & Handover Customer Order to ERP System"
              >
                <CheckCircle2 size={12} />
                <span>Handover to ERP</span>
              </button>
            ) : (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  padding: '4px 8px',
                  borderRadius: 6,
                  backgroundColor: '#f0fdf4',
                  color: '#16a34a',
                  border: '1px solid #bbf7d0',
                  fontSize: 11,
                  fontWeight: 700
                }}
                title="Order handed over to ERP Production"
              >
                <CheckCircle2 size={11} />
                <span>In ERP</span>
              </span>
            )}

            {/* 2. Edit Order (PUT /api/crm/orders/{id}) */}
            <button
              type="button"
              onClick={() => setSelectedOrderForEdit(row)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                padding: '5px 7px',
                borderRadius: 6,
                border: '1px solid #fed7aa',
                backgroundColor: '#fff7ed',
                color: '#ea580c',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#ffedd5'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#fff7ed'; }}
              title="Edit Customer Order Details"
            >
              <Edit3 size={11} />
              <span>Edit</span>
            </button>

            {/* 3. View Details (GET /api/crm/orders/{id}) */}
            <button
              type="button"
              onClick={() => handleOpenDetail(row)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '5px 7px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#475569',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
              title="View Complete Customer Order Details"
            >
              <Eye size={12} />
            </button>

            {/* 4. Delete Order (Always available for proper order management) */}
            <button
              type="button"
              onClick={() => setOrderToDelete(row)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                padding: '5px 8px',
                borderRadius: 6,
                border: '1px solid #fecaca',
                backgroundColor: '#fef2f2',
                color: '#dc2626',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#fee2e2'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#fef2f2'; }}
              title="Delete Customer Order"
            >
              <Trash2 size={11} />
              <span>Delete</span>
            </button>
          </div>
        );
      }
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <style>{`
        @media (max-width: 640px) {
          .crm-orders-header-actions {
            width: 100% !important;
            display: flex !important;
            gap: 8px !important;
          }
          .crm-orders-header-actions button {
            flex: 1 !important;
            justify-content: center !important;
            padding: 8px 10px !important;
            font-size: 12px !important;
          }
          .crm-orders-kpi-grid {
            grid-template-columns: 1fr !important;
            gap: 8px !important;
          }
          .crm-orders-filter-tabs {
            overflow-x: auto !important;
            -webkit-overflow-scrolling: touch !important;
            width: 100% !important;
            flex-wrap: nowrap !important;
            padding-bottom: 4px !important;
            scrollbar-width: none !important;
          }
          .crm-orders-filter-tabs::-webkit-scrollbar {
            display: none !important;
          }
        }
      `}</style>

      {/* Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h1 style={{ fontSize: 21, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
              Customer Orders & ERP Handover
            </h1>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#2E6FA0', backgroundColor: '#edf5fb', padding: '2px 8px', borderRadius: 12, border: '1px solid #c0d8ec' }}>
              {ordersList.length} Total
            </span>
          </div>
          <p style={{ fontSize: 13, color: '#64748b', margin: '3px 0 0' }}>
            Manage commercial orders, powder coating deliverables, ERP manufacturing handover & dispatch tracking
          </p>
        </div>

        <div className="crm-orders-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={fetchOrders}
            disabled={isLoading}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 13px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: isLoading ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.15s ease'
            }}
            title="Refresh orders from live backend"
          >
            <RefreshCw size={13} style={{ animation: isLoading ? 'spin 1s linear infinite' : 'none' }} />
            <span>Refresh</span>
          </button>

          {hasPermission('orders', 'create') && (
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 18px',
                borderRadius: 8,
                backgroundColor: '#2E6FA0',
                color: '#ffffff',
                border: 'none',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(46,111,160,0.30)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#245a84'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#2E6FA0'; }}
            >
              <Plus size={15} strokeWidth={2.4} />
              <span>Create Customer Order</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards Banner */}
      <div className="crm-orders-kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        {/* Card 1: Total Orders */}
        <div style={{ backgroundColor: '#ffffff', padding: '14px 16px', borderRadius: 8, border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: '#edf5fb', color: '#2E6FA0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <ShoppingCart size={20} />
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Orders Value</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginTop: 1 }}>
              ₹{stats.totalValue.toLocaleString('en-IN')}
            </div>
            <div style={{ fontSize: 11.5, color: '#2E6FA0', fontWeight: 600 }}>{stats.total} total customer orders</div>
          </div>
        </div>

        {/* Card 2: Awaiting ERP Handover */}
        <div style={{ backgroundColor: '#ffffff', padding: '14px 16px', borderRadius: 8, border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: '#fffbeb', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Clock size={20} />
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Awaiting ERP Handover</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginTop: 1 }}>
              {stats.awaitingHandover}
            </div>
            <div style={{ fontSize: 11.5, color: '#d97706', fontWeight: 600 }}>Commercial review & pending push</div>
          </div>
        </div>

        {/* Card 3: Handed Over to ERP */}
        <div style={{ backgroundColor: '#ffffff', padding: '14px 16px', borderRadius: 8, border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: '#f0fdf4', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Handed Over to ERP</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginTop: 1 }}>
              {stats.handedOver}
            </div>
            <div style={{ fontSize: 11.5, color: '#059669', fontWeight: 600 }}>Active in ERP Manufacturing</div>
          </div>
        </div>
      </div>

      {/* Clean Status Filter Tabs */}
      <div className="crm-orders-filter-tabs" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {[
          { label: 'All Customer Orders', value: 'ALL', count: stats.total },
          { label: 'Awaiting ERP Handover', value: 'AWAITING_HANDOVER', count: stats.awaitingHandover },
          { label: 'Handed Over to ERP', value: 'HANDED_OVER', count: stats.handedOver }
        ].map(tab => {
          const isActive = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '6px 14px',
                borderRadius: 20,
                fontSize: 12.5,
                fontWeight: isActive ? 700 : 500,
                cursor: 'pointer',
                backgroundColor: isActive ? '#2E6FA0' : '#ffffff',
                color: isActive ? '#ffffff' : '#475569',
                border: `1px solid ${isActive ? '#2E6FA0' : '#cbd5e1'}`,
                transition: 'all 0.15s ease',
                boxShadow: isActive ? '0 1px 3px rgba(46,111,160,0.2)' : 'none'
              }}
            >
              <span>{tab.label}</span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '1px 6px',
                  borderRadius: 10,
                  backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : '#f1f5f9',
                  color: isActive ? '#ffffff' : '#64748b'
                }}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Error alert if any */}
      {error && (
        <div style={{ padding: '10px 14px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: 7, display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626', fontSize: 12.5 }}>
          <AlertCircle size={15} />
          <span>{error}</span>
        </div>
      )}

      {/* Orders Data Table */}
      <CrmDataTable
        columns={columns}
        data={filteredOrders}
        onRowClick={(row) => handleOpenDetail(row)}
        searchPlaceholder="Search order ID, customer, quotation, colour shade..."
        emptyMessage="No customer orders found matching your criteria."
      />

      {/* 1. Create Order Modal (POST /api/crm/orders) */}
      {isCreateModalOpen && (
        <CreateOrderModal
          isOpen={isCreateModalOpen}
          onClose={() => {
            setIsCreateModalOpen(false);
            fetchOrders();
          }}
        />
      )}

      {/* 2. Order Detail Modal (GET /api/crm/orders/{id}) */}
      {selectedOrderForDetail && (
        <OrderDetailModal
          isOpen={Boolean(selectedOrderForDetail)}
          onClose={() => setSelectedOrderForDetail(null)}
          order={selectedOrderForDetail}
          onConfirm={handleConfirmOrder}
          onEdit={(order) => setSelectedOrderForEdit(order)}
          onDelete={(order) => {
            setSelectedOrderForDetail(null);
            setOrderToDelete(order);
          }}
          onRefresh={fetchOrders}
        />
      )}

      {/* 3. Edit Order Modal (PUT /api/crm/orders/{id}) */}
      {selectedOrderForEdit && (
        <EditOrderModal
          isOpen={Boolean(selectedOrderForEdit)}
          onClose={() => setSelectedOrderForEdit(null)}
          order={selectedOrderForEdit}
          onSaveSuccess={fetchOrders}
        />
      )}

      {/* 4. Confirm & Handover to ERP Modal with Technical & QC Parameters */}
      {handoverModal.isOpen && handoverModal.order && (
        <ConfirmHandoverModal
          isOpen={handoverModal.isOpen}
          onClose={() => setHandoverModal({ isOpen: false, order: null })}
          order={handoverModal.order}
          onConfirmed={fetchOrders}
          context="CRM"
        />
      )}

      {/* 6. Delete Order Confirmation (DELETE /api/crm/orders/{id}) */}
      <CrmConfirmDialog
        isOpen={Boolean(orderToDelete)}
        onClose={() => !isDeleting && setOrderToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Customer Order"
        itemName={orderToDelete ? resolveOrderNo(orderToDelete) : 'this order'}
        message="Are you sure you want to delete this customer order? This action cannot be undone."
        confirmText="Delete Order"
        cancelText="Cancel"
        type="danger"
        isLoading={isDeleting}
      />

    </div>
  );
};

export default CrmOrders;
