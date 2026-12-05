import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, Clock, FileText, ShoppingCart, CreditCard,
  Headphones, ChevronRight, RefreshCw, Calendar, CheckCircle2,
  MapPin, UserCheck, ArrowUpRight, Package, Plus, AlertCircle,
  TrendingUp, Phone, Check, ChevronDown, Eye, DollarSign,
  ArrowRight, ShieldCheck, AlertTriangle
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext.jsx';
import { CrmStatusBadge } from '../../components/crm/common/CrmStatusBadge.jsx';
import { QuotationStatusBadge } from '../../components/crm/quotations/QuotationStatusBadge.jsx';
import { AddLeadModal } from '../../components/crm/leads/AddLeadModal.jsx';
import { AddFollowupModal } from '../../components/crm/followups/AddFollowupModal.jsx';
import { CreateQuotationModal } from '../../components/crm/quotations/CreateQuotationModal.jsx';

export const CrmDashboard = () => {
  const navigate = useNavigate();
  const {
    currentUser,
    visibleLeads = [],
    visibleFollowups = [],
    visibleQuotations = [],
    visibleOrders = [],
    visiblePayments = [],
    visibleTickets = [],
    samples = [],
    isLoadingBackend,
    fetchLiveData,
    hasPermission
  } = useCrm();

  // Quick Action Modal states
  const [isAddLeadOpen, setIsAddLeadOpen] = useState(false);
  const [isAddFollowupOpen, setIsAddFollowupOpen] = useState(false);
  const [isAddQuotationOpen, setIsAddQuotationOpen] = useState(false);

  // Follow-up tab filter: 'all' | 'overdue' | 'today'
  const [followupFilter, setFollowupFilter] = useState('all');

  const todayStr = new Date().toISOString().split('T')[0];

  // Helper currency formatter
  const formatCurrency = (val) => {
    const num = Number(val) || 0;
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
    if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
    return `₹${num.toLocaleString('en-IN')}`;
  };

  // Metrics calculation
  const totalLeads = visibleLeads.length;
  const qualifiedLeads = visibleLeads.filter(l => (l.stage || '').toLowerCase().includes('qualified')).length;
  
  const activeFollowupsList = visibleFollowups.filter(f => f.status === 'Scheduled');
  const overdueFollowups = visibleFollowups.filter(f => f.scheduledDate < todayStr && f.status === 'Scheduled');
  const todaysFollowups = visibleFollowups.filter(f => f.scheduledDate === todayStr && f.status === 'Scheduled');
  
  const isApprovedQuote = (st) => ['approved', 'accepted'].includes((st || '').toLowerCase().replace(/_/g, ' '));
  const isPendingQuote = (st) => ['pending approval', 'pending', 'sent', 'under review'].includes((st || '').toLowerCase().replace(/_/g, ' '));
  const isDraftQuote = (st) => ['draft', 'revision required', 'revised'].includes((st || '').toLowerCase().replace(/_/g, ' '));

  const totalQuotations = visibleQuotations.length;
  const approvedQuotations = visibleQuotations.filter(q => isApprovedQuote(q.status)).length;
  const pendingQuotations = visibleQuotations.filter(q => isPendingQuote(q.status)).length;
  const draftQuotations = visibleQuotations.filter(q => isDraftQuote(q.status)).length;

  const totalSamples = (samples || []).length;
  const dispatchedSamples = (samples || []).filter(s => (s.status || '').toLowerCase() === 'dispatched').length;

  const totalOrders = visibleOrders.length;
  const totalOrderValue = visibleOrders.reduce((sum, o) => sum + Number(o.amount || o.totalAmount || 0), 0);

  // Quotations & Pipeline conversion metrics
  const totalQuotationValue = visibleQuotations.reduce((sum, q) => sum + Number(q.finalAmount || q.totalAmount || 0), 0);
  const approvedQuotationValue = visibleQuotations
    .filter(q => isApprovedQuote(q.status))
    .reduce((sum, q) => sum + Number(q.finalAmount || q.totalAmount || 0), 0);
  const pendingQuotationValue = visibleQuotations
    .filter(q => isPendingQuote(q.status))
    .reduce((sum, q) => sum + Number(q.finalAmount || q.totalAmount || 0), 0);
  const quoteApprovalRate = totalQuotations > 0 
    ? Math.round((approvedQuotations / totalQuotations) * 100) 
    : 0;

  const openComplaints = visibleTickets.filter(t => ['Open', 'In Progress'].includes(t.status)).length;

  // Filtered followups list based on active tab
  const displayedFollowups = (() => {
    if (followupFilter === 'overdue') return overdueFollowups;
    if (followupFilter === 'today') return todaysFollowups;
    // 'all' includes overdue first, then today's, then others
    return [...overdueFollowups, ...todaysFollowups];
  })();

  // Core CRM Process Stages (Sales Journey)
  const crmProcessFlow = [
    {
      step: '1',
      title: 'Leads Pipeline',
      stat: totalLeads,
      sub: `${qualifiedLeads} Qualified`,
      to: '/crm/leads',
      icon: Users,
      color: '#2563eb',
      bg: '#eff6ff',
      alert: false
    },
    {
      step: '2',
      title: 'Follow-ups',
      stat: activeFollowupsList.length,
      sub: overdueFollowups.length > 0 ? `${overdueFollowups.length} Overdue` : 'All On Track',
      to: '/crm/followups',
      icon: Clock,
      color: overdueFollowups.length > 0 ? '#dc2626' : '#2E6FA0',
      bg: overdueFollowups.length > 0 ? '#fef2f2' : '#edf5fb',
      alert: overdueFollowups.length > 0
    },
    {
      step: '3',
      title: 'Quotations',
      stat: totalQuotations,
      sub: `${approvedQuotations} Approved`,
      to: '/crm/quotations',
      icon: FileText,
      color: '#7c3aed',
      bg: '#f5f3ff',
      alert: false
    },
    {
      step: '4',
      title: 'Sample Trials',
      stat: totalSamples,
      sub: `${dispatchedSamples} Dispatched`,
      to: '/crm/samples',
      icon: Package,
      color: '#d97706',
      bg: '#fffbeb',
      alert: false
    },
    {
      step: '5',
      title: 'Orders Booked',
      stat: totalOrders,
      sub: formatCurrency(totalOrderValue),
      to: '/crm/orders',
      icon: ShoppingCart,
      color: '#059669',
      bg: '#ecfdf5',
      alert: false
    },
    {
      step: '6',
      title: 'Customer Service',
      stat: openComplaints,
      sub: `${visibleTickets.length} Support Tickets`,
      to: '/crm/tickets',
      icon: Headphones,
      color: openComplaints > 0 ? '#dc2626' : '#0284c7',
      bg: openComplaints > 0 ? '#fef2f2' : '#f0f9ff',
      alert: openComplaints > 0
    }
  ];

  const Skeleton = ({ w = '100%', h = 18, r = 6, mb = 0 }) => (
    <div
      style={{
        width: w,
        height: h,
        borderRadius: r,
        marginBottom: mb,
        background: 'linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%)',
        backgroundSize: '200% 100%',
        animation: 'shimmer 1.4s infinite'
      }}
    />
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <style>{`
        @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }

        .crm-dashboard-hero {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 14px;
          background: #ffffff;
          padding: 16px 20px;
          border-radius: 12px;
          border: 1px solid #e2e8f0;
          box-shadow: 0 1px 3px rgba(0,0,0,0.02);
        }

        .crm-flow-grid {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 10px;
          width: 100%;
        }

        /* ── All Cards Must Remain HORIZONTAL (Never Stack Vertically) ── */
        @media (max-width: 1200px) {
          .crm-flow-grid {
            display: flex !important;
            flex-direction: row !important;
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            -webkit-overflow-scrolling: touch !important;
            gap: 10px !important;
            padding-bottom: 8px !important;
            width: 100% !important;
            scrollbar-width: none !important;
            -ms-overflow-style: none !important;
          }

          .crm-flow-grid::-webkit-scrollbar {
            display: none !important;
            height: 0 !important;
          }

          .crm-flow-grid .flow-card {
            flex: 0 0 165px !important;
            min-width: 165px !important;
            max-width: 165px !important;
          }

          .mobile-swipe-hint {
            display: inline-flex !important;
          }
        }

        .mobile-swipe-hint {
          display: none;
        }

        .crm-main-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 18px;
          width: 100%;
          box-sizing: border-box;
        }

        @media (max-width: 980px) {
          .crm-main-grid {
            grid-template-columns: 1fr;
            gap: 14px;
          }
        }

        .crm-dash-card {
          background-color: #ffffff;
          border-radius: 12px;
          border: 1px solid #e2e8f0;
          padding: 18px 20px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.02);
          width: 100%;
          box-sizing: border-box;
          overflow: hidden;
        }

        .quotation-metrics-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 8px;
          margin-bottom: 14px;
        }

        @media (max-width: 640px) {
          .crm-dash-card {
            padding: 12px 10px !important;
          }
          .quotation-metrics-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 6px !important;
          }
        }

        @media (max-width: 980px) {
          .crm-main-grid {
            grid-template-columns: 1fr;
          }
        }

        .crm-action-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          border-radius: 8px;
          font-size: 12.5px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
          border: none;
        }

        .crm-action-btn:hover {
          transform: translateY(-1px);
        }

        .crm-btn-primary {
          background-color: #2E6FA0;
          color: #ffffff;
          box-shadow: 0 2px 6px rgba(46,111,160,0.25);
        }
        .crm-btn-primary:hover {
          background-color: #23577f;
        }

        .crm-btn-secondary {
          background-color: #f8fafc;
          color: #334155;
          border: 1px solid #cbd5e1;
        }
        .crm-btn-secondary:hover {
          background-color: #f1f5f9;
          border-color: #94a3b8;
        }

        .flow-card {
          background-color: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 12px 11px;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          position: relative;
          min-height: 104px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
          overflow: hidden;
        }

        .flow-card:hover {
          border-color: #2E6FA0;
          transform: translateY(-3px);
          box-shadow: 0 10px 20px -4px rgba(46, 111, 160, 0.14), 0 2px 6px rgba(0, 0, 0, 0.04);
        }

        .flow-card.alert-card {
          border-color: #fed7aa;
          background-color: #fffdfb;
        }

        .flow-card.alert-card:hover {
          border-color: #f97316;
          box-shadow: 0 10px 20px -4px rgba(249, 115, 22, 0.16), 0 2px 6px rgba(0, 0, 0, 0.04);
        }

        .tab-pill {
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 11.5px;
          font-weight: 600;
          cursor: pointer;
          border: none;
          background: transparent;
          color: #64748b;
          transition: all 0.12s ease;
        }
        .tab-pill.active {
          background-color: #2E6FA0;
          color: #ffffff;
        }
      `}</style>

      {/* ── 1. Clean Top Header & Quick Actions Bar ─────────────────────── */}
      <div className="crm-dashboard-hero">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
              CRM Operations Dashboard
            </h1>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 5,
              fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 99,
              backgroundColor: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0'
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#10b981' }} />
              Live Synced
            </span>
          </div>
          <p style={{ fontSize: 12.5, color: '#64748b', margin: '4px 0 0' }}>
            Welcome back, <strong style={{ color: '#0f172a' }}>{currentUser?.name || 'User'}</strong> · <span style={{ color: '#2E6FA0', fontWeight: 600 }}>{currentUser?.roleLabel || 'Team Member'}</span> · Track inquiries, quotations, follow-ups, and orders in one place.
          </p>
        </div>

        {/* Action Buttons: Add New Lead & Refresh */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {hasPermission('leads', 'create') && (
            <button
              type="button"
              className="crm-action-btn crm-btn-primary"
              onClick={() => setIsAddLeadOpen(true)}
              title="Add New Lead"
              style={{ fontWeight: 700 }}
            >
              <Plus size={14} strokeWidth={2.5} />
              Add New Lead
            </button>
          )}

          <button
            type="button"
            className="crm-action-btn crm-btn-secondary"
            onClick={() => fetchLiveData?.()}
            disabled={isLoadingBackend}
            title="Refresh CRM Data"
          >
            <RefreshCw size={13} style={{ animation: isLoadingBackend ? 'spin 1s linear infinite' : 'none' }} />
            {isLoadingBackend ? 'Syncing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* ── 2. Full CRM Lifecycle Stages (Sales Journey) ──────────────── */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', letterSpacing: '-0.01em' }}>
              Sales & Client Lifecycle
            </span>
            <span style={{ fontSize: 11.5, color: '#64748b', fontWeight: 500 }}>
              (Click to view)
            </span>
          </div>
          <span className="mobile-swipe-hint" style={{ fontSize: 11, color: '#2E6FA0', fontWeight: 700, alignItems: 'center', gap: 4 }}>
            Scroll →
          </span>
        </div>

        <div className="crm-flow-grid">
          {crmProcessFlow.map((stage, idx) => {
            const Icon = stage.icon;
            return (
              <div
                key={idx}
                className={`flow-card ${stage.alert ? 'alert-card' : ''}`}
                onClick={() => navigate(stage.to)}
                title={`Open ${stage.title}`}
                style={{
                  borderTop: stage.alert ? '3px solid #f97316' : `3px solid ${stage.color}`
                }}
              >
                {/* Top Row: Title & Stat on Left, Icon on Right */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#64748b',
                      lineHeight: 1.25,
                      minHeight: 28,
                      display: 'flex',
                      alignItems: 'center',
                      wordBreak: 'break-word'
                    }}>
                      {stage.title}
                    </div>
                    <div style={{
                      fontSize: 19,
                      fontWeight: 800,
                      color: '#0f172a',
                      letterSpacing: '-0.02em',
                      lineHeight: 1.15,
                      marginTop: 3
                    }}>
                      {stage.stat}
                    </div>
                  </div>

                  <div style={{
                    width: 28,
                    height: 28,
                    borderRadius: 7,
                    backgroundColor: stage.bg,
                    color: stage.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Icon size={14} strokeWidth={2.2} />
                  </div>
                </div>

                {/* Footer: Subtext / Alert Status */}
                <div style={{ marginTop: 6 }}>
                  {stage.alert ? (
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 10,
                      fontWeight: 700,
                      color: stage.color,
                      backgroundColor: stage.bg,
                      padding: '2px 6px',
                      borderRadius: 5,
                      border: `1px solid ${stage.color}30`,
                      maxWidth: '100%',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: stage.color, flexShrink: 0 }} />
                      {stage.sub}
                    </span>
                  ) : (
                    <span style={{
                      fontSize: 10.5,
                      fontWeight: 500,
                      color: '#64748b',
                      display: 'block',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {stage.sub}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── 3. Priority Action Center: Follow-ups + Recent Orders ──────────── */}
      <div className="crm-main-grid">

        {/* Left Column: Follow-ups Action List */}
        <div className="crm-dash-card" style={{ display: 'flex', flexDirection: 'column' }}>
          {/* Card Header with Filter Pills */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 10, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#edf5fb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Clock size={16} color="#2E6FA0" />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap' }}>Priority Follow-ups</div>
                <div style={{ fontSize: 11, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Calls, visits & tasks needing your action</div>
              </div>
            </div>

            {/* Filter Pills */}
            <div style={{ display: 'flex', alignItems: 'center', backgroundColor: '#f1f5f9', borderRadius: 8, padding: '3px 4px', gap: 2, flexShrink: 0 }}>
              <button
                type="button"
                className={`tab-pill ${followupFilter === 'all' ? 'active' : ''}`}
                onClick={() => setFollowupFilter('all')}
                style={{ whiteSpace: 'nowrap', fontSize: 11, padding: '3px 8px' }}
              >
                All ({overdueFollowups.length + todaysFollowups.length})
              </button>
              <button
                type="button"
                className={`tab-pill ${followupFilter === 'overdue' ? 'active' : ''}`}
                onClick={() => setFollowupFilter('overdue')}
                style={{
                  whiteSpace: 'nowrap',
                  fontSize: 11,
                  padding: '3px 8px',
                  color: followupFilter === 'overdue' ? '#ffffff' : overdueFollowups.length > 0 ? '#dc2626' : '#64748b'
                }}
              >
                Overdue ({overdueFollowups.length})
              </button>
              <button
                type="button"
                className={`tab-pill ${followupFilter === 'today' ? 'active' : ''}`}
                onClick={() => setFollowupFilter('today')}
                style={{ whiteSpace: 'nowrap', fontSize: 11, padding: '3px 8px' }}
              >
                Today ({todaysFollowups.length})
              </button>
            </div>
          </div>

          {/* Follow-ups List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minHeight: 180 }}>
            {isLoadingBackend && displayedFollowups.length === 0 ? (
              [1, 2, 3].map(i => (
                <div key={i} style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <Skeleton w="65%" h={14} r={4} mb={6} />
                  <Skeleton w="40%" h={11} r={4} />
                </div>
              ))
            ) : displayedFollowups.length === 0 ? (
              <div style={{ padding: '36px 16px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
                <CheckCircle2 size={36} color="#10b981" style={{ marginBottom: 8 }} />
                <div style={{ fontSize: 13.5, color: '#0f172a', fontWeight: 700 }}>
                  {followupFilter === 'overdue' ? 'No overdue tasks!' : 'All caught up!'}
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>
                  No pending follow-ups match this filter.
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddFollowupOpen(true)}
                  style={{
                    marginTop: 12,
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#2E6FA0',
                    background: '#edf5fb',
                    border: '1px solid #c0d8ec',
                    borderRadius: 6,
                    padding: '5px 12px',
                    cursor: 'pointer'
                  }}
                >
                  + Schedule a Follow-up
                </button>
              </div>
            ) : (
              displayedFollowups.slice(0, 5).map(f => {
                const isOverdue = f.scheduledDate < todayStr;
                return (
                  <div
                    key={f.id}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 8,
                      backgroundColor: isOverdue ? '#fffbfb' : '#f8fafc',
                      border: `1px solid ${isOverdue ? '#fecaca' : '#e2e8f0'}`,
                      borderLeft: `4px solid ${isOverdue ? '#ef4444' : '#2E6FA0'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    onClick={() => navigate('/crm/followups')}
                    onMouseEnter={e => { e.currentTarget.style.backgroundColor = isOverdue ? '#fee2e2' : '#f1f5f9'; }}
                    onMouseLeave={e => { e.currentTarget.style.backgroundColor = isOverdue ? '#fffbfb' : '#f8fafc'; }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                        {f.company}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 3, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{
                          padding: '1px 6px', borderRadius: 4,
                          backgroundColor: '#f1f5f9', color: '#475569',
                          fontWeight: 600, fontSize: 10.5
                        }}>
                          {f.type || 'Interaction'}
                        </span>
                        <span>·</span>
                        <span>{f.contactPerson || 'Primary Contact'}</span>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3 }}>
                      <span style={{
                        fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99,
                        backgroundColor: isOverdue ? '#fee2e2' : '#edf5fb',
                        color: isOverdue ? '#dc2626' : '#2E6FA0',
                        border: `1px solid ${isOverdue ? '#fca5a5' : '#c0d8ec'}`
                      }}>
                        {isOverdue ? 'Overdue' : 'Due Today'}
                      </span>
                      <span style={{ fontSize: 10.5, color: '#94a3b8' }}>
                        {f.scheduledDate} {f.scheduledTime ? `· ${f.scheduledTime}` : ''}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div style={{ borderTop: '1px solid #f1f5f9', marginTop: 12, paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11.5, color: '#64748b' }}>
              Showing {Math.min(5, displayedFollowups.length)} of {displayedFollowups.length} tasks
            </span>
            <button
              type="button"
              onClick={() => navigate('/crm/followups')}
              style={{ background: 'none', border: 'none', color: '#2E6FA0', fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}
            >
              Open Follow-ups Manager <ChevronRight size={13} />
            </button>
          </div>
        </div>

        {/* Right Column: Recent Confirmed Orders & Bookings */}
        <div className="crm-dash-card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShoppingCart size={16} color="#059669" />
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a' }}>Recent Orders Booked</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>
                  {totalOrders} confirmed orders · <strong>{formatCurrency(totalOrderValue)}</strong> total value
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/crm/orders')}
              style={{ background: 'none', border: 'none', color: '#2E6FA0', fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}
            >
              View All <ChevronRight size={13} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minHeight: 180 }}>
            {isLoadingBackend && visibleOrders.length === 0 ? (
              [1, 2, 3].map(i => (
                <div key={i} style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <Skeleton w="60%" h={14} r={4} mb={6} />
                  <Skeleton w="40%" h={11} r={4} />
                </div>
              ))
            ) : visibleOrders.length === 0 ? (
              <div style={{ padding: '36px 16px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
                <ShoppingCart size={36} color="#cbd5e1" style={{ marginBottom: 8 }} />
                <div style={{ fontSize: 13.5, color: '#0f172a', fontWeight: 700 }}>No orders booked yet</div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>
                  Converted quotations and placed orders will appear here.
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/crm/orders')}
                  style={{
                    marginTop: 12,
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#059669',
                    background: '#ecfdf5',
                    border: '1px solid #a7f3d0',
                    borderRadius: 6,
                    padding: '5px 12px',
                    cursor: 'pointer'
                  }}
                >
                  Go to Orders Module
                </button>
              </div>
            ) : (
              visibleOrders.slice(0, 5).map(o => (
                <div
                  key={o.id}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 8,
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                  onClick={() => navigate('/crm/orders')}
                  onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f1f5f9'; }}
                  onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                      {o.customer || o.company}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 3 }}>
                      Delivery: <span style={{ color: '#334155', fontWeight: 600 }}>{o.expectedDeliveryDate || o.deliveryDate || 'Scheduled'}</span>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: '#059669' }}>
                      ₹{Number(o.amount || o.totalAmount || 0).toLocaleString('en-IN')}
                    </div>
                    <div style={{
                      fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 99, marginTop: 3, display: 'inline-block',
                      backgroundColor: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0'
                    }}>
                      {o.productionStatus || o.progressStatus || 'Confirmed'}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div style={{ borderTop: '1px solid #f1f5f9', marginTop: 12, paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11.5, color: '#64748b' }}>
              Showing {Math.min(5, visibleOrders.length)} of {visibleOrders.length} orders
            </span>
            <button
              type="button"
              onClick={() => navigate('/crm/orders')}
              style={{ background: 'none', border: 'none', color: '#2E6FA0', fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}
            >
              Open Order Books <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* ── 4. Bottom Grid: Leads Inquiries + Collections/Performance ── */}
      <div className="crm-main-grid">

        {/* Left: Active Leads & Inquiries */}
        <div className="crm-dash-card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Users size={16} color="#2563eb" />
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a' }}>Latest Inquiries & Leads</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{totalLeads} total prospects in pipeline</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/crm/leads')}
              style={{ background: 'none', border: 'none', color: '#2E6FA0', fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}
            >
              View Pipeline <ChevronRight size={13} />
            </button>
          </div>

          <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', width: '100%' }}>
            <table style={{ width: '100%', minWidth: 420, borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #f1f5f9', textAlign: 'left', color: '#64748b', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '8px 10px', fontWeight: 700, minWidth: 120 }}>Company</th>
                  <th style={{ padding: '8px 10px', fontWeight: 700, minWidth: 110 }}>Requirement</th>
                  <th style={{ padding: '8px 10px', fontWeight: 700, minWidth: 100 }}>Stage</th>
                  <th style={{ padding: '8px 10px', fontWeight: 700, textAlign: 'right', minWidth: 60 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {isLoadingBackend && visibleLeads.length === 0 ? (
                  [1, 2, 3].map(i => (
                    <tr key={i} style={{ borderBottom: '1px solid #f8fafc' }}>
                      <td style={{ padding: '8px 10px' }}><Skeleton w="80%" h={13} r={4} /></td>
                      <td style={{ padding: '8px 10px' }}><Skeleton w="70%" h={13} r={4} /></td>
                      <td style={{ padding: '8px 10px' }}><Skeleton w="50%" h={13} r={4} /></td>
                      <td style={{ padding: '8px 10px', textAlign: 'right' }}><Skeleton w="40%" h={13} r={4} /></td>
                    </tr>
                  ))
                ) : visibleLeads.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: '24px 0', textAlign: 'center', color: '#94a3b8' }}>
                      No leads found
                    </td>
                  </tr>
                ) : (
                  visibleLeads.slice(0, 5).map((lead, idx) => (
                    <tr
                      key={lead.id || lead._id || idx}
                      style={{ borderBottom: '1px solid #f8fafc', transition: 'background-color 0.12s ease' }}
                      onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                      onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <td style={{ padding: '8px 10px' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{lead.company}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{lead.contactPerson1 || lead.contactPerson || 'Contact'}</div>
                      </td>
                      <td style={{ padding: '8px 10px', color: '#475569', maxWidth: 160 }}>
                        <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: 12 }}>
                          {lead.productRequirement || 'General Inquiry'}
                        </div>
                      </td>
                      <td style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>
                        <CrmStatusBadge status={lead.stage || 'New Lead'} />
                      </td>
                      <td style={{ padding: '8px 10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          onClick={() => navigate(`/crm/leads/${lead.id}`)}
                          style={{
                            background: '#edf5fb',
                            border: '1px solid #deeaf4',
                            borderRadius: 6,
                            padding: '3px 8px',
                            color: '#2E6FA0',
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3
                          }}
                        >
                          View <ArrowUpRight size={11} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Quotations Overview & Recent Quotations */}
        <div className="crm-dash-card" style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}>
          <div>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <FileText size={16} color="#7c3aed" />
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a' }}>Quotations Overview</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>
                    {totalQuotations} Total Proposals • {formatCurrency(totalQuotationValue)} Pipeline Value
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/crm/quotations')}
                style={{ background: 'none', border: 'none', color: '#2E6FA0', fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}
              >
                View All Quotations <ChevronRight size={13} />
              </button>
            </div>

            {/* 4 Clean Metric Cards (Easy to understand at a glance, wraps 2x2 on mobile) */}
            <div className="quotation-metrics-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
              <div style={{ padding: '8px 10px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Total</div>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>{totalQuotations}</div>
                <div style={{ fontSize: 10, color: '#64748b', marginTop: 1, fontWeight: 600 }}>{formatCurrency(totalQuotationValue)}</div>
              </div>

              <div style={{ padding: '8px 10px', borderRadius: 8, backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: '#047857', fontWeight: 700, textTransform: 'uppercase' }}>Approved</div>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#065f46', marginTop: 2 }}>{approvedQuotations}</div>
                <div style={{ fontSize: 10, color: '#059669', marginTop: 1, fontWeight: 600 }}>{formatCurrency(approvedQuotationValue)}</div>
              </div>

              <div style={{ padding: '8px 10px', borderRadius: 8, backgroundColor: '#fffbeb', border: '1px solid #fde68a', textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: '#b45309', fontWeight: 700, textTransform: 'uppercase' }}>Pending</div>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#92400e', marginTop: 2 }}>{pendingQuotations}</div>
                <div style={{ fontSize: 10, color: '#b45309', marginTop: 1, fontWeight: 600 }}>{formatCurrency(pendingQuotationValue)}</div>
              </div>

              <div style={{ padding: '8px 10px', borderRadius: 8, backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: '#6d28d9', fontWeight: 700, textTransform: 'uppercase' }}>Draft / Rev</div>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#5b21b6', marginTop: 2 }}>{draftQuotations}</div>
                <div style={{ fontSize: 10, color: '#7c3aed', marginTop: 1, fontWeight: 600 }}>In Review</div>
              </div>
            </div>

            {/* Recent Quotations Table (Clean & Easy to Read, scrollable on mobile) */}
            <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflowX: 'auto', WebkitOverflowScrolling: 'touch', width: '100%' }}>
              <table style={{ width: '100%', minWidth: 380, borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: 10.5, fontWeight: 700, textAlign: 'left' }}>
                    <th style={{ padding: '7px 10px', minWidth: 120 }}>QUOTATION & CLIENT</th>
                    <th style={{ padding: '7px 10px', minWidth: 80 }}>VALUE</th>
                    <th style={{ padding: '7px 10px', minWidth: 90 }}>STATUS</th>
                    <th style={{ padding: '7px 10px', textAlign: 'right', minWidth: 60 }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleQuotations.length === 0 ? (
                    <tr>
                      <td colSpan="4" style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>
                        No quotations created yet
                      </td>
                    </tr>
                  ) : (
                    visibleQuotations.slice(0, 5).map((q, idx) => {
                      const qId = q.quotationNo || q.id || `QT-${idx + 1}`;
                      const company = q.company || q.customerName || q.clientName || 'Valued Customer';
                      const val = Number(q.finalAmount || q.totalAmount || 0);
                      return (
                        <tr
                          key={q.id || q._id || idx}
                          style={{ borderBottom: '1px solid #f8fafc', transition: 'background-color 0.12s ease' }}
                          onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                          onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                        >
                          <td style={{ padding: '8px 10px' }}>
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>{qId}</div>
                            <div style={{ fontSize: 11, color: '#64748b', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {company}
                            </div>
                          </td>
                          <td style={{ padding: '8px 10px', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                            {formatCurrency(val)}
                          </td>
                          <td style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>
                            <QuotationStatusBadge status={q.status || 'DRAFT'} />
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              onClick={() => navigate('/crm/quotations')}
                              style={{
                                background: '#edf5fb',
                                border: '1px solid #deeaf4',
                                borderRadius: 6,
                                padding: '3px 8px',
                                color: '#2E6FA0',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3
                              }}
                            >
                              View <ArrowUpRight size={11} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom Action Footer */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, marginTop: 12, borderTop: '1px solid #f1f5f9', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
              {quoteApprovalRate > 0 ? `${quoteApprovalRate}% Quotation Win Rate (${approvedQuotations} Approved)` : `${totalQuotations} Active Quotations`}
            </div>
            <button
              type="button"
              onClick={() => setIsAddQuotationOpen(true)}
              style={{
                backgroundColor: '#2E6FA0',
                color: '#ffffff',
                border: 'none',
                borderRadius: 6,
                padding: '6px 12px',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                whiteSpace: 'nowrap'
              }}
            >
              <Plus size={13} /> New Quotation
            </button>
          </div>
        </div>
      </div>

      {/* ── 5. Quick Modals ────────────────────────────────────────────── */}
      {isAddLeadOpen && (
        <AddLeadModal
          isOpen={isAddLeadOpen}
          onClose={() => setIsAddLeadOpen(false)}
        />
      )}

      {isAddFollowupOpen && (
        <AddFollowupModal
          isOpen={isAddFollowupOpen}
          onClose={() => setIsAddFollowupOpen(false)}
        />
      )}

      {isAddQuotationOpen && (
        <CreateQuotationModal
          isOpen={isAddQuotationOpen}
          onClose={() => setIsAddQuotationOpen(false)}
        />
      )}

    </div>
  );
};

export default CrmDashboard;
