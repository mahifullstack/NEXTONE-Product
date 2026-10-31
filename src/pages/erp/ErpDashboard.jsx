import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Factory,
  Package,
  Layers,
  ShieldCheck,
  Truck,
  RefreshCw,
  Plus,
  ChevronRight,
  CheckCircle2,
  Clock,
  ShoppingBag,
  FileText,
  Search,
  Activity,
  Boxes,
  Check
} from 'lucide-react';
import { orderApi } from '../../api/orderApi.js';
import { salesOrderApi } from '../../api/salesOrderApi.js';
import { materialReceivingApi } from '../../api/materialReceivingApi.js';
import { lotApi } from '../../api/lotApi.js';
import { erpDashboardApi } from '../../api/erpDashboardApi.js';
import { productionPlanApi } from '../../api/productionPlanApi.js';
import { productionQcApi } from '../../api/productionQcApi.js';

// In-Memory SWR Cache for Instant Load
let erpDashboardGlobalCache = null;
try {
  const cached = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('niltone_erp_dashboard_cache') : null;
  if (cached) erpDashboardGlobalCache = JSON.parse(cached);
} catch (_) {}

export const ErpDashboard = () => {
  const navigate = useNavigate();

  // State (Initialized with instant cache for 0ms render)
  const [orders, setOrders] = useState(() => erpDashboardGlobalCache?.orders || []);
  const [receivings, setReceivings] = useState(() => erpDashboardGlobalCache?.receivings || []);
  const [lots, setLots] = useState(() => erpDashboardGlobalCache?.lots || []);
  const [plans, setPlans] = useState(() => erpDashboardGlobalCache?.plans || []);
  const [qcResults, setQcResults] = useState(() => erpDashboardGlobalCache?.qcResults || []);
  const [isLoading, setIsLoading] = useState(() => !erpDashboardGlobalCache);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'receiving', 'lots'
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch live operational data across ERP modules
  const loadDashboardData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    else if (!erpDashboardGlobalCache) setIsLoading(true);

    try {
      const [
        ordersRes,
        receivingRes,
        lotsRes,
        plansRes,
        qcRes,
        dashRes
      ] = await Promise.allSettled([
        salesOrderApi.getAll({ limit: 100 }).catch(() => orderApi.getSalesOrders({ limit: 100 })),
        materialReceivingApi.getAll({ limit: 100 }),
        lotApi.getLots({ limit: 100 }).catch(() => ({ data: [] })),
        productionPlanApi?.getAll ? productionPlanApi.getAll({ limit: 50 }).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
        productionQcApi?.getAll ? productionQcApi.getAll({ limit: 50 }).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
        erpDashboardApi?.getDashboard ? erpDashboardApi.getDashboard({ forceRefresh: isManualRefresh }).catch(() => null) : Promise.resolve(null)
      ]);

      let newOrders = orders;
      let newReceivings = receivings;
      let newLots = lots;
      let newPlans = plans;
      let newQc = qcResults;

      // 1. Orders
      if (ordersRes.status === 'fulfilled') {
        const val = ordersRes.value;
        newOrders = Array.isArray(val?.data)
          ? val.data
          : Array.isArray(val?.orders)
            ? val.orders
            : Array.isArray(val)
              ? val
              : [];
        setOrders(newOrders);
      }

      // 2. Material Inward / Receiving
      if (receivingRes.status === 'fulfilled') {
        const val = receivingRes.value;
        newReceivings = Array.isArray(val?.data)
          ? val.data
          : Array.isArray(val?.receivings)
            ? val.receivings
            : Array.isArray(val)
              ? val
              : [];
        setReceivings(newReceivings);
      }

      // 3. Lots
      if (lotsRes.status === 'fulfilled') {
        const val = lotsRes.value;
        newLots = Array.isArray(val?.data)
          ? val.data
          : Array.isArray(val?.lots)
            ? val.lots
            : Array.isArray(val)
              ? val
              : [];
        setLots(newLots);
      }

      // 4. Production Plans
      if (plansRes.status === 'fulfilled') {
        const val = plansRes.value;
        newPlans = Array.isArray(val?.data)
          ? val.data
          : Array.isArray(val)
            ? val
            : [];
        setPlans(newPlans);
      }

      // 5. QC Results
      if (qcRes.status === 'fulfilled') {
        const val = qcRes.value;
        newQc = Array.isArray(val?.data)
          ? val.data
          : Array.isArray(val)
            ? val
            : [];
        setQcResults(newQc);
      }

      erpDashboardGlobalCache = {
        orders: newOrders,
        receivings: newReceivings,
        lots: newLots,
        plans: newPlans,
        qcResults: newQc
      };

      try {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem('niltone_erp_dashboard_cache', JSON.stringify(erpDashboardGlobalCache));
        }
      } catch (_) {}

    } catch (err) {
      console.warn('ERP Dashboard fetch notice:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData(false);

    // Auto-refresh ERP dashboard data every 25 seconds
    const interval = setInterval(() => {
      if (!document.hidden) {
        loadDashboardData(true);
      }
    }, 25000);

    const handleFocus = () => {
      if (!document.hidden) {
        loadDashboardData(true);
      }
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [loadDashboardData]);

  // Safe String Helpers
  const getCustomerName = (entity) => {
    if (!entity) return 'Customer Account';
    if (typeof entity.customer_id === 'object' && entity.customer_id !== null) {
      return entity.customer_id.companyName || entity.customer_id.customerName || 'Customer Account';
    }
    if (typeof entity.customerName === 'object' && entity.customerName !== null) {
      return entity.customerName.companyName || entity.customerName.customerName || 'Customer Account';
    }
    if (typeof entity.customer === 'object' && entity.customer !== null) {
      return entity.customer.companyName || entity.customer.customerName || 'Customer Account';
    }
    if (typeof entity.customerName === 'string' && entity.customerName) return entity.customerName;
    if (typeof entity.customer === 'string' && entity.customer) return entity.customer;
    if (typeof entity.partyName === 'object' && entity.partyName !== null) {
      return entity.partyName.companyName || entity.partyName.customerName || 'Customer Account';
    }
    if (typeof entity.partyName === 'string' && entity.partyName) return entity.partyName;
    return 'Customer Account';
  };

  const getPartyName = (rcv) => {
    if (!rcv) return 'Customer Party';
    if (typeof rcv.customer_id === 'object' && rcv.customer_id !== null) {
      return rcv.customer_id.companyName || rcv.customer_id.customerName || 'Customer Party';
    }
    if (typeof rcv.customerName === 'object' && rcv.customerName !== null) {
      return rcv.customerName.companyName || rcv.customerName.customerName || 'Customer Party';
    }
    if (typeof rcv.partyName === 'object' && rcv.partyName !== null) {
      return rcv.partyName.companyName || rcv.partyName.customerName || 'Customer Party';
    }
    if (typeof rcv.supplierName === 'object' && rcv.supplierName !== null) {
      return rcv.supplierName.companyName || rcv.supplierName.supplierName || 'Customer Party';
    }
    if (typeof rcv.customerName === 'string' && rcv.customerName) return rcv.customerName;
    if (typeof rcv.partyName === 'string' && rcv.partyName) return rcv.partyName;
    if (typeof rcv.supplierName === 'string' && rcv.supplierName) return rcv.supplierName;
    return 'Customer Party';
  };

  const getItemName = (ord) => {
    if (!ord) return 'Powder Coating Service';
    if (Array.isArray(ord.products) && ord.products.length > 0) {
      const p = ord.products[0]?.product;
      if (typeof p === 'object' && p !== null) return p.name || p.productName || 'Powder Coating';
      if (typeof p === 'string' && p) return p;
    }
    if (typeof ord.item === 'object' && ord.item !== null) return ord.item.name || ord.item.productName || 'Powder Coating';
    if (typeof ord.item === 'string' && ord.item) return ord.item;
    if (typeof ord.productName === 'string' && ord.productName) return ord.productName;
    return 'Powder Coating Service';
  };

  const getSafeString = (val, fallback = '') => {
    if (val === null || val === undefined) return fallback;
    if (typeof val === 'string' || typeof val === 'number') return String(val);
    if (typeof val === 'object') {
      return val.companyName || val.customerName || val.name || val.title || val.code || val.label || fallback;
    }
    return fallback;
  };

  // Currency Formatter
  const formatCurrency = (val) => {
    const num = Number(val) || 0;
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
    if (num >= 100000) return `₹${(num / 100000).toFixed(2)} L`;
    return `₹${num.toLocaleString('en-IN')}`;
  };

  // Date Formatter
  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '-';
      return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    } catch {
      return '-';
    }
  };

  // Calculated Metrics
  const totalOrders = orders.length;
  const totalOrderValue = orders.reduce((sum, o) => sum + Number(o.amount || o.totalAmount || o.grandTotal || 0), 0);

  const confirmedOrders = orders.filter(o => {
    const st = String(o.status || o.order_status || '').toUpperCase();
    return st.includes('CONFIRM') || o.erp_synced || o.isHandedOverToErp;
  }).length;

  const inProductionOrders = orders.filter(o => {
    const st = String(o.production_status || o.productionStatus || o.status || '').toUpperCase();
    return st.includes('PRODUCTION') || st.includes('PROGRESS') || st.includes('COATING') || st.includes('SCHEDULED');
  }).length;

  const totalInwardLots = receivings.length;
  const verifiedInwardLots = receivings.filter(r => {
    const st = String(r.status || r.verification_status || '').toUpperCase();
    return st.includes('VERIF') || st.includes('APPROV') || st.includes('COMPLET');
  }).length;
  const pendingInwardLots = Math.max(0, totalInwardLots - verifiedInwardLots);

  const runningLots = lots.filter(l => {
    const st = String(l.status || '').toUpperCase();
    return st === 'RUNNING' || st.includes('PROGRESS') || st.includes('ACTIVE');
  }).length;

  const readyForDispatchOrders = orders.filter(o => {
    const st = String(o.production_status || o.status || '').toUpperCase();
    return st.includes('READY') || st.includes('DISPATCH') || st.includes('PACK');
  }).length;

  // Filtered Orders for search & tabs
  const filteredOrders = useMemo(() => {
    let list = orders;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(o => {
        const orderNo = String(o.order_id || o.orderNumber || o.soNumber || '').toLowerCase();
        const cust = getCustomerName(o).toLowerCase();
        const item = getItemName(o).toLowerCase();
        return orderNo.includes(q) || cust.includes(q) || item.includes(q);
      });
    }
    return list;
  }, [orders, searchQuery]);

  // Filtered Receivings
  const filteredReceivings = useMemo(() => {
    let list = receivings;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(r => {
        const inwardNo = String(r.inwardNo || r.inward_number || r.mrNumber || r.challanNo || '').toLowerCase();
        const party = getPartyName(r).toLowerCase();
        return inwardNo.includes(q) || party.includes(q);
      });
    }
    return list;
  }, [receivings, searchQuery]);

  // Filtered Lots
  const filteredLots = useMemo(() => {
    let list = lots;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(l => {
        const lotNo = String(l.lotNumber || l.lot_number || l.lotCode || '').toLowerCase();
        const col = String(l.targetColour || l.shadeCode || '').toLowerCase();
        return lotNo.includes(q) || col.includes(q);
      });
    }
    return list;
  }, [lots, searchQuery]);

  return (
    <div style={{
      maxWidth: 1400,
      margin: '0 auto',
      padding: '16px 20px 40px',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      color: '#0f172a',
      backgroundColor: '#f8fafc',
      minHeight: '100vh'
    }}>

      {/* ─── 1. COMPACT HEADER & PRIMARY ACTION ─── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 16,
        backgroundColor: '#ffffff',
        padding: '12px 18px',
        borderRadius: 12,
        border: '1px solid #e2e8f0',
        boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            boxShadow: '0 2px 6px rgba(2, 132, 199, 0.25)'
          }}>
            <Factory size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
                ERP Dashboard
              </h1>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 20,
                backgroundColor: '#dcfce7',
                color: '#15803d',
                border: '1px solid #bbf7d0'
              }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#16a34a', display: 'inline-block' }} />
                Live
              </span>
            </div>
            <p style={{ margin: '1px 0 0', fontSize: 12, color: '#64748b' }}>
              Material Inward, Production Lots & Dispatch Overview
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => loadDashboardData(true)}
            disabled={isRefreshing || isLoading}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 13px',
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              backgroundColor: '#f8fafc',
              color: '#475569',
              fontSize: 12,
              fontWeight: 600,
              cursor: isRefreshing || isLoading ? 'not-allowed' : 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f1f5f9'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
          >
            <RefreshCw size={13} style={{ animation: isRefreshing ? 'spin 1s linear infinite' : 'none', color: '#0284c7' }} />
            <span>{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/erp/receiving')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              borderRadius: 8,
              border: 'none',
              backgroundColor: '#0284c7',
              color: '#ffffff',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(2, 132, 199, 0.25)',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#0369a1'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#0284c7'; e.currentTarget.style.transform = 'translateY(0)'; }}
          >
            <Plus size={15} />
            <span>Inward Challan</span>
          </button>
        </div>
      </div>

      {/* ─── 2. THE 4 ESSENTIAL STAT CARDS (Clean, Simple, High Value) ─── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
        gap: 14,
        marginBottom: 16
      }}>
        {/* Card 1: Orders */}
        <div
          onClick={() => navigate('/erp/orders')}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: '14px 16px',
            border: '1px solid #e2e8f0',
            borderLeft: '4px solid #0284c7',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 6px 14px rgba(2,132,199,0.08)';
            e.currentTarget.style.borderColor = '#7dd3fc';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.02)';
            e.currentTarget.style.borderColor = '#e2e8f0';
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Orders in ERP
            </span>
            <div style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: '#f0f9ff', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShoppingBag size={16} />
            </div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '4px 0 2px' }}>
            {totalOrders} <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}>Active</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: '#64748b', marginTop: 6 }}>
            <span>Val: <strong style={{ color: '#0f172a' }}>{formatCurrency(totalOrderValue)}</strong></span>
            <span style={{ color: '#0284c7', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              View <ChevronRight size={12} />
            </span>
          </div>
        </div>

        {/* Card 2: Material Inward */}
        <div
          onClick={() => navigate('/erp/receiving')}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: '14px 16px',
            border: '1px solid #e2e8f0',
            borderLeft: '4px solid #0284c7',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 6px 14px rgba(2,132,199,0.08)';
            e.currentTarget.style.borderColor = '#7dd3fc';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.02)';
            e.currentTarget.style.borderColor = '#e2e8f0';
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Material Inward
            </span>
            <div style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: '#f0f9ff', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Package size={16} />
            </div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '4px 0 2px' }}>
            {totalInwardLots} <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}>Challans</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: '#64748b', marginTop: 6 }}>
            <span style={{ color: pendingInwardLots > 0 ? '#b45309' : '#15803d', fontWeight: 600 }}>
              {pendingInwardLots > 0 ? `⚠️ ${pendingInwardLots} Pending Verify` : '✅ All Verified'}
            </span>
            <span style={{ color: '#0284c7', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              Receive <ChevronRight size={12} />
            </span>
          </div>
        </div>

        {/* Card 3: Active Production Lots */}
        <div
          onClick={() => navigate('/erp/planning')}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: '14px 16px',
            border: '1px solid #e2e8f0',
            borderLeft: '4px solid #0284c7',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 6px 14px rgba(2,132,199,0.08)';
            e.currentTarget.style.borderColor = '#7dd3fc';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.02)';
            e.currentTarget.style.borderColor = '#e2e8f0';
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              In Production
            </span>
            <div style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: '#f0f9ff', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Layers size={16} />
            </div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '4px 0 2px' }}>
            {runningLots || inProductionOrders} <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}>Runs</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: '#64748b', marginTop: 6 }}>
            <span>Coating, Oven & Pretreatment</span>
            <span style={{ color: '#0284c7', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              Plans <ChevronRight size={12} />
            </span>
          </div>
        </div>

        {/* Card 4: Ready for Dispatch */}
        <div
          onClick={() => navigate('/erp/dispatch')}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: '14px 16px',
            border: '1px solid #e2e8f0',
            borderLeft: '4px solid #0284c7',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 6px 14px rgba(2,132,199,0.08)';
            e.currentTarget.style.borderColor = '#7dd3fc';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.02)';
            e.currentTarget.style.borderColor = '#e2e8f0';
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Ready for Dispatch
            </span>
            <div style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: '#f0f9ff', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Truck size={16} />
            </div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '4px 0 2px' }}>
            {readyForDispatchOrders} <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}>Ready</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: '#64748b', marginTop: 6 }}>
            <span>Gate Pass & Deliveries</span>
            <span style={{ color: '#0284c7', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              Dispatch <ChevronRight size={12} />
            </span>
          </div>
        </div>
      </div>

      {/* ─── 3. MAIN WORKSPACE (8 cols Clean Table + 4 cols Fast Actions) ─── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(12, 1fr)',
        gap: 16
      }}>

        {/* ── Left Column (8 of 12 cols): Live Operational Feed ── */}
        <div style={{
          gridColumn: 'span 8',
          backgroundColor: '#ffffff',
          borderRadius: 12,
          border: '1px solid #e2e8f0',
          padding: '16px 18px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
          display: 'flex',
          flexDirection: 'column'
        }}>
          {/* Header & Tabs */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 14
          }}>
            {/* Tabs */}
            <div style={{ display: 'flex', gap: 4, backgroundColor: '#f1f5f9', padding: 3, borderRadius: 8 }}>
              {[
                { id: 'orders', label: 'Active Orders', count: orders.length },
                { id: 'receiving', label: 'Inward Challans', count: receivings.length },
                { id: 'lots', label: 'Lots', count: lots.length }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 12px',
                    borderRadius: 6,
                    border: 'none',
                    fontSize: 12,
                    fontWeight: activeTab === tab.id ? 700 : 500,
                    backgroundColor: activeTab === tab.id ? '#ffffff' : 'transparent',
                    color: activeTab === tab.id ? '#0284c7' : '#64748b',
                    boxShadow: activeTab === tab.id ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>{tab.label}</span>
                  <span style={{
                    fontSize: 10.5,
                    padding: '1px 6px',
                    borderRadius: 10,
                    backgroundColor: activeTab === tab.id ? '#f0f9ff' : '#e2e8f0',
                    color: activeTab === tab.id ? '#0284c7' : '#475569',
                    fontWeight: 700
                  }}>
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Clean Search Input */}
            <div style={{ position: 'relative', width: 200 }}>
              <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '5px 10px 5px 28px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  fontSize: 12,
                  outline: 'none',
                  backgroundColor: '#f8fafc'
                }}
              />
            </div>
          </div>

          {/* Table Container */}
          <div style={{ flex: 1, minHeight: 320, overflowX: 'auto' }}>
            {/* 1. ORDERS TABLE */}
            {activeTab === 'orders' && (
              filteredOrders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 10px', color: '#94a3b8', fontSize: 12.5 }}>
                  <FileText size={28} style={{ margin: '0 auto 6px', color: '#cbd5e1' }} />
                  <div>No customer orders found in ERP</div>
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                      <th style={{ padding: '8px 8px' }}>Order No</th>
                      <th style={{ padding: '8px 8px' }}>Customer</th>
                      <th style={{ padding: '8px 8px' }}>Item / Shade</th>
                      <th style={{ padding: '8px 8px' }}>Value</th>
                      <th style={{ padding: '8px 8px' }}>Status</th>
                      <th style={{ padding: '8px 8px', textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.slice(0, 7).map((ord) => {
                      const st = String(ord.status || ord.production_status || '').toUpperCase();
                      const isConfirmed = st.includes('CONFIRM') || ord.erp_synced || ord.isHandedOverToErp;
                      const customerName = getCustomerName(ord);
                      const firstItem = getItemName(ord);
                      const orderNo = getSafeString(ord.order_id || ord.orderNumber || ord.soNumber, 'SO');

                      return (
                        <tr key={ord._id || ord.id || orderNo} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '9px 8px', fontWeight: 700, color: '#0284c7' }}>{orderNo}</td>
                          <td style={{ padding: '9px 8px', color: '#1e293b', fontWeight: 600, maxWidth: 130, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{customerName}</td>
                          <td style={{ padding: '9px 8px', color: '#64748b', maxWidth: 110, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{firstItem}</td>
                          <td style={{ padding: '9px 8px', fontWeight: 700, color: '#0f172a' }}>{formatCurrency(ord.amount || ord.totalAmount || ord.grandTotal || 0)}</td>
                          <td style={{ padding: '9px 8px' }}>
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                              padding: '2px 7px',
                              borderRadius: 10,
                              fontSize: 10.5,
                              fontWeight: 700,
                              backgroundColor: isConfirmed ? '#f0f9ff' : '#fffbeb',
                              color: isConfirmed ? '#0284c7' : '#d97706',
                              border: `1px solid ${isConfirmed ? '#bae6fd' : '#fde68a'}`
                            }}>
                              {isConfirmed ? <CheckCircle2 size={10} /> : <Clock size={10} />}
                              {isConfirmed ? 'In ERP' : 'Awaiting'}
                            </span>
                          </td>
                          <td style={{ padding: '9px 8px', textAlign: 'right' }}>
                            <button
                              type="button"
                              onClick={() => navigate('/erp/orders')}
                              style={{
                                padding: '3px 9px',
                                borderRadius: 5,
                                border: '1px solid #cbd5e1',
                                backgroundColor: '#ffffff',
                                color: '#0284c7',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f0f9ff'; }}
                              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
                            >
                              Open
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )
            )}

            {/* 2. RECEIVING TABLE */}
            {activeTab === 'receiving' && (
              filteredReceivings.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 10px', color: '#94a3b8', fontSize: 12.5 }}>
                  <Package size={28} style={{ margin: '0 auto 6px', color: '#cbd5e1' }} />
                  <div>No inward challans found</div>
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                      <th style={{ padding: '8px 8px' }}>Inward No</th>
                      <th style={{ padding: '8px 8px' }}>Party Name</th>
                      <th style={{ padding: '8px 8px' }}>Quantity</th>
                      <th style={{ padding: '8px 8px' }}>Date</th>
                      <th style={{ padding: '8px 8px' }}>Status</th>
                      <th style={{ padding: '8px 8px', textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReceivings.slice(0, 7).map((rcv) => {
                      const inNo = getSafeString(rcv.inwardNo || rcv.inward_number || rcv.mrNumber || rcv.challanNo, 'INW');
                      const party = getPartyName(rcv);
                      const isVerified = String(rcv.status || rcv.verification_status || '').toUpperCase().includes('VERIF') || String(rcv.status || '').toUpperCase().includes('APPROV');

                      return (
                        <tr key={rcv._id || rcv.id || inNo} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '9px 8px', fontWeight: 700, color: '#0284c7' }}>{inNo}</td>
                          <td style={{ padding: '9px 8px', color: '#1e293b', fontWeight: 600, maxWidth: 130, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{party}</td>
                          <td style={{ padding: '9px 8px', fontWeight: 700, color: '#0f172a' }}>{rcv.totalQuantity || rcv.quantity || rcv.receivedQty || 0} Pcs</td>
                          <td style={{ padding: '9px 8px', color: '#64748b' }}>{formatDate(rcv.createdAt || rcv.inwardDate || rcv.date)}</td>
                          <td style={{ padding: '9px 8px' }}>
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                              padding: '2px 7px',
                              borderRadius: 10,
                              fontSize: 10.5,
                              fontWeight: 700,
                              backgroundColor: isVerified ? '#f0f9ff' : '#fffbeb',
                              color: isVerified ? '#0284c7' : '#d97706',
                              border: `1px solid ${isVerified ? '#bae6fd' : '#fde68a'}`
                            }}>
                              {isVerified ? <Check size={10} /> : <Clock size={10} />}
                              {isVerified ? 'Verified' : 'Pending'}
                            </span>
                          </td>
                          <td style={{ padding: '9px 8px', textAlign: 'right' }}>
                            <button
                              type="button"
                              onClick={() => navigate('/erp/receiving')}
                              style={{
                                padding: '3px 9px',
                                borderRadius: 5,
                                border: '1px solid #cbd5e1',
                                backgroundColor: '#ffffff',
                                color: '#0284c7',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              Open
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )
            )}

            {/* 3. LOTS TABLE */}
            {activeTab === 'lots' && (
              filteredLots.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 10px', color: '#94a3b8', fontSize: 12.5 }}>
                  <Boxes size={28} style={{ margin: '0 auto 6px', color: '#cbd5e1' }} />
                  <div>No production lots created yet</div>
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                      <th style={{ padding: '8px 8px' }}>Lot No</th>
                      <th style={{ padding: '8px 8px' }}>Colour Shade</th>
                      <th style={{ padding: '8px 8px' }}>Quantity</th>
                      <th style={{ padding: '8px 8px' }}>Stage</th>
                      <th style={{ padding: '8px 8px', textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLots.slice(0, 7).map((lt) => {
                      const lotNo = getSafeString(lt.lotNumber || lt.lot_number || lt.lotCode, 'LOT');
                      const colour = getSafeString(lt.targetColour || lt.shadeCode || lt.colour, 'RAL Shade');
                      const stage = getSafeString(lt.currentStage || lt.stage || lt.status, 'PLANNED');

                      return (
                        <tr key={lt._id || lt.id || lotNo} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '9px 8px', fontWeight: 700, color: '#0284c7' }}>{lotNo}</td>
                          <td style={{ padding: '9px 8px', color: '#1e293b', fontWeight: 600 }}>{colour}</td>
                          <td style={{ padding: '9px 8px', fontWeight: 700, color: '#0f172a' }}>{lt.totalPieces || lt.quantity || 0} Pcs</td>
                          <td style={{ padding: '9px 8px' }}>
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                              padding: '2px 7px',
                              borderRadius: 10,
                              fontSize: 10.5,
                              fontWeight: 700,
                              backgroundColor: '#f0f9ff',
                              color: '#0284c7',
                              border: '1px solid #bae6fd'
                            }}>
                              <Activity size={10} />
                              {stage}
                            </span>
                          </td>
                          <td style={{ padding: '9px 8px', textAlign: 'right' }}>
                            <button
                              type="button"
                              onClick={() => navigate('/erp/planning')}
                              style={{
                                padding: '3px 9px',
                                borderRadius: 5,
                                border: '1px solid #cbd5e1',
                                backgroundColor: '#ffffff',
                                color: '#0284c7',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              Open
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )
            )}
          </div>

          {/* Footer Link */}
          <div style={{ marginTop: 'auto', paddingTop: 10, borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11.5, color: '#64748b' }}>
              Real-time operational records
            </span>
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'orders') navigate('/erp/orders');
                else if (activeTab === 'receiving') navigate('/erp/receiving');
                else navigate('/erp/planning');
              }}
              style={{
                fontSize: 11.5,
                fontWeight: 700,
                color: '#0284c7',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3
              }}
            >
              <span>View Full Module</span>
              <ChevronRight size={13} />
            </button>
          </div>
        </div>

        {/* ── Right Column (4 of 12 cols): Quick Factory Actions ── */}
        <div style={{
          gridColumn: 'span 4',
          display: 'flex',
          flexDirection: 'column',
          gap: 12
        }}>
          {/* Quick Actions Card */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            border: '1px solid #e2e8f0',
            padding: '16px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontSize: 12.5, fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Factory Shortcuts
              </span>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: '#0284c7', backgroundColor: '#f0f9ff', padding: '1px 7px', borderRadius: 10 }}>
                Direct Jump
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {/* Action 1: Inward */}
              <div
                onClick={() => navigate('/erp/receiving')}
                style={{
                  padding: '11px 13px',
                  borderRadius: 9,
                  border: '1px solid #bae6fd',
                  backgroundColor: '#f0f9ff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#e0f2fe'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#f0f9ff'; e.currentTarget.style.transform = 'translateY(0)'; }}
              >
                <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#ffffff', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 2px rgba(2,132,199,0.1)' }}>
                  <Package size={17} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#0369a1' }}>Inward Material</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Create raw material challan</div>
                </div>
                <ChevronRight size={14} style={{ color: '#0284c7' }} />
              </div>

              {/* Action 2: Production Planning */}
              <div
                onClick={() => navigate('/erp/planning')}
                style={{
                  padding: '11px 13px',
                  borderRadius: 9,
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#f8fafc',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f0f9ff'; e.currentTarget.style.borderColor = '#bae6fd'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.transform = 'translateY(0)'; }}
              >
                <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#ffffff', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
                  <Factory size={17} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>Production Planning</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Batch lots & daily schedules</div>
                </div>
                <ChevronRight size={14} style={{ color: '#94a3b8' }} />
              </div>

              {/* Action 3: QC Test */}
              <div
                onClick={() => navigate('/erp/production-qc')}
                style={{
                  padding: '11px 13px',
                  borderRadius: 9,
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#f8fafc',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f0f9ff'; e.currentTarget.style.borderColor = '#bae6fd'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.transform = 'translateY(0)'; }}
              >
                <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#ffffff', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
                  <ShieldCheck size={17} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>Quality Inspection</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>DFT & powder adhesion check</div>
                </div>
                <ChevronRight size={14} style={{ color: '#94a3b8' }} />
              </div>

              {/* Action 4: Dispatch */}
              <div
                onClick={() => navigate('/erp/dispatch')}
                style={{
                  padding: '11px 13px',
                  borderRadius: 9,
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#f8fafc',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f0f9ff'; e.currentTarget.style.borderColor = '#bae6fd'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.transform = 'translateY(0)'; }}
              >
                <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#ffffff', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
                  <Truck size={17} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>Gate Pass Dispatch</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Delivery & packing slip</div>
                </div>
                <ChevronRight size={14} style={{ color: '#94a3b8' }} />
              </div>
            </div>
          </div>

          {/* Shift / Production Status Banner */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            border: '1px solid #e2e8f0',
            padding: '14px 16px',
            boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#16a34a' }} />
              <span style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>Factory Shift Summary</span>
            </div>
            <p style={{ margin: 0, fontSize: 11.5, color: '#64748b', lineHeight: 1.5 }}>
              Plant running normally. <strong>{totalOrders}</strong> customer orders active in system, <strong>{totalInwardLots}</strong> inward challans received, and <strong>{runningLots || inProductionOrders}</strong> active coating lots.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
};

export default ErpDashboard;
