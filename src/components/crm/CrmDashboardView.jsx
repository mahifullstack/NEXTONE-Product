import React from 'react';
import { 
  Users, 
  TrendingUp, 
  CalendarClock, 
  FileCheck, 
  ShoppingBag, 
  CreditCard, 
  Headphones, 
  ArrowUpRight, 
  ChevronRight, 
  PhoneCall, 
  MessageCircle, 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import { PIPELINE_STAGES } from '../../data/mockCrmData.js';

export const CrmDashboardView = ({
  leads = [],
  followups = [],
  quotations = [],
  orders = [],
  payments = [],
  serviceTickets = [],
  currentUser,
  onNavigate,
  onOpenLeadDetail,
  onOpenCreateLead,
  onOpenQuotationModal
}) => {
  // Metric calculations
  const totalLeads = leads.length;
  const pipelineValue = leads.reduce((sum, l) => sum + (Number(l.estimatedValue) || 0), 0);
  
  const todayFollowups = followups.filter((f) => f.status === 'Today');
  const overdueFollowups = followups.filter((f) => f.status === 'Overdue');
  
  const pendingQuotations = quotations.filter((q) => q.status === 'Sent' || q.status === 'Revision Required');
  const approvedQuotations = quotations.filter((q) => q.status === 'Approved');
  
  const totalOrdersValue = orders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
  
  const totalReceivables = payments.reduce((sum, p) => sum + (Number(p.pendingAmount) || 0), 0);
  const totalCollected = payments.reduce((sum, p) => sum + (Number(p.paidAmount) || 0), 0);
  
  const openServiceTickets = serviceTickets.filter((s) => s.status !== 'Resolved' && s.status !== 'Closed');

  // Format INR currency
  const formatINR = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Pipeline count breakdown
  const stageCounts = PIPELINE_STAGES.reduce((acc, stage) => {
    acc[stage] = leads.filter((l) => l.stage === stage).length;
    return acc;
  }, {});

  return (
    <div className="crm-dashboard-container">
      {/* Welcome Banner with Role indicator */}
      <div className="crm-welcome-banner">
        <div className="banner-text">
          <div className="banner-role-tag">
            <span>Workspace: {currentUser?.roleLabel || 'Admin'}</span>
            <span className="dot-divider">•</span>
            <span>{currentUser?.designation}</span>
          </div>
          <h2 className="banner-heading">CRM Sales &amp; Lifecycle Operations</h2>
          <p className="banner-subtext">
            End-to-end customer journey from initial lead capture through quotations, orders, payments, and service resolution.
          </p>
        </div>

        <div className="banner-actions">
          <button 
            type="button" 
            className="btn-banner-primary"
            onClick={onOpenCreateLead}
          >
            + Add New Lead
          </button>
          <button 
            type="button" 
            className="btn-banner-secondary"
            onClick={() => onNavigate('crm-followups')}
          >
            Today's Follow-ups ({todayFollowups.length})
          </button>
        </div>
      </div>

      {/* Primary KPI Cards Grid */}
      <div className="crm-kpi-grid">
        <div className="crm-kpi-card blue" onClick={() => onNavigate('crm-leads')}>
          <div className="kpi-top">
            <span className="kpi-label">Active Leads</span>
            <div className="kpi-icon-wrap blue">
              <Users size={18} />
            </div>
          </div>
          <div className="kpi-number">{totalLeads}</div>
          <div className="kpi-footer">
            <span className="kpi-subtext">Estimated Pipeline:</span>
            <span className="kpi-subval">{formatINR(pipelineValue)}</span>
          </div>
        </div>

        <div className="crm-kpi-card amber" onClick={() => onNavigate('crm-followups')}>
          <div className="kpi-top">
            <span className="kpi-label">Follow-ups Today</span>
            <div className="kpi-icon-wrap amber">
              <CalendarClock size={18} />
            </div>
          </div>
          <div className="kpi-number">{todayFollowups.length}</div>
          <div className="kpi-footer">
            <span className={`kpi-badge-alert ${overdueFollowups.length > 0 ? 'overdue' : ''}`}>
              {overdueFollowups.length} Overdue
            </span>
            <span className="kpi-link">View schedule →</span>
          </div>
        </div>

        <div className="crm-kpi-card purple" onClick={() => onNavigate('crm-quotations')}>
          <div className="kpi-top">
            <span className="kpi-label">Quotations</span>
            <div className="kpi-icon-wrap purple">
              <FileCheck size={18} />
            </div>
          </div>
          <div className="kpi-number">{quotations.length}</div>
          <div className="kpi-footer">
            <span className="text-emerald-600 font-medium">{approvedQuotations.length} Approved</span>
            <span className="text-amber-600 font-medium">{pendingQuotations.length} In Review</span>
          </div>
        </div>

        <div className="crm-kpi-card green" onClick={() => onNavigate('crm-orders')}>
          <div className="kpi-top">
            <span className="kpi-label">Confirmed Orders</span>
            <div className="kpi-icon-wrap green">
              <ShoppingBag size={18} />
            </div>
          </div>
          <div className="kpi-number">{orders.length}</div>
          <div className="kpi-footer">
            <span className="kpi-subtext">Orders Value:</span>
            <span className="kpi-subval text-emerald-700">{formatINR(totalOrdersValue)}</span>
          </div>
        </div>

        <div className="crm-kpi-card teal" onClick={() => onNavigate('crm-payments')}>
          <div className="kpi-top">
            <span className="kpi-label">Pending Collections</span>
            <div className="kpi-icon-wrap teal">
              <CreditCard size={18} />
            </div>
          </div>
          <div className="kpi-number text-red-600">{formatINR(totalReceivables)}</div>
          <div className="kpi-footer">
            <span className="kpi-subtext">Collected:</span>
            <span className="kpi-subval text-emerald-600">{formatINR(totalCollected)}</span>
          </div>
        </div>

        <div className="crm-kpi-card red" onClick={() => onNavigate('crm-service')}>
          <div className="kpi-top">
            <span className="kpi-label">Service Complaints</span>
            <div className="kpi-icon-wrap red">
              <Headphones size={18} />
            </div>
          </div>
          <div className="kpi-number text-red-600">{openServiceTickets.length}</div>
          <div className="kpi-footer">
            <span className="text-slate-500 font-medium">{serviceTickets.length - openServiceTickets.length} Resolved</span>
            <span className="kpi-link">Open tickets →</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Pipeline Funnel + Today's Action Center */}
      <div className="crm-split-grid">
        {/* Lead Pipeline Flow Stage Tracker */}
        <div className="crm-panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Lead Status &amp; Pipeline Funnel</h3>
              <p className="panel-subtitle">Sequential customer progression as specified in PDF</p>
            </div>
            <button 
              type="button" 
              className="panel-action-link"
              onClick={() => onNavigate('crm-leads')}
            >
              Full Kanban View <ArrowRight size={14} />
            </button>
          </div>

          <div className="pipeline-flow-list">
            {PIPELINE_STAGES.slice(0, 10).map((stage, idx) => {
              const count = stageCounts[stage] || 0;
              const percent = totalLeads ? Math.round((count / totalLeads) * 100) : 0;
              return (
                <div key={stage} className="pipeline-flow-item">
                  <div className="pipeline-step-badge">
                    <span>{idx + 1}</span>
                  </div>
                  <div className="pipeline-stage-info">
                    <div className="pipeline-stage-name-row">
                      <span className="pipeline-stage-title">{stage}</span>
                      <span className="pipeline-stage-count">{count} {count === 1 ? 'Lead' : 'Leads'}</span>
                    </div>
                    <div className="pipeline-progress-bar">
                      <div 
                        className="pipeline-progress-fill" 
                        style={{ width: `${Math.max(percent, count > 0 ? 12 : 2)}%` }} 
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pipeline-alternate-outcomes">
            <span className="alt-label">Alternative Outcomes:</span>
            <span className="alt-tag">Not Qualified: {stageCounts['Not Qualified'] || 0}</span>
            <span className="alt-tag">Not Interested: {stageCounts['Not Interested'] || 0}</span>
            <span className="alt-tag red">Lost / Deal Cancelled: {stageCounts['Lost / Deal Cancelled'] || 0}</span>
          </div>
        </div>

        {/* Action Center: Today's Follow-ups & Approval Alerts */}
        <div className="crm-panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Today's Action Queue</h3>
              <p className="panel-subtitle">Immediate follow-ups and manager approvals</p>
            </div>
            <button 
              type="button" 
              className="panel-action-link"
              onClick={() => onNavigate('crm-followups')}
            >
              View Calendar <ArrowRight size={14} />
            </button>
          </div>

          {/* Today's Follow-ups List */}
          <div className="action-queue-list">
            <h4 className="queue-section-heading">
              <Clock size={15} /> Scheduled for Today ({todayFollowups.length})
            </h4>

            {todayFollowups.length === 0 ? (
              <div className="empty-queue-state">
                <CheckCircle2 size={24} className="text-emerald-500 mb-1" />
                <p>All today's follow-ups have been addressed!</p>
              </div>
            ) : (
              todayFollowups.map((item) => (
                <div key={item.id} className="queue-item-card">
                  <div className="queue-item-top">
                    <span className={`channel-pill ${item.type.toLowerCase().replace(/\s+/g, '-')}`}>
                      {item.type}
                    </span>
                    <span className="queue-item-time">{item.scheduledTime}</span>
                  </div>
                  <h5 className="queue-item-company">{item.company}</h5>
                  <p className="queue-item-agenda">{item.agenda}</p>
                  <div className="queue-item-footer">
                    <span className="queue-contact-person">Contact: {item.contactPerson} ({item.phone})</span>
                    <button 
                      type="button" 
                      className="btn-quick-action"
                      onClick={() => onNavigate('crm-followups')}
                    >
                      Log Call / Done
                    </button>
                  </div>
                </div>
              ))
            )}

            {/* Manager Quotation Approval Alerts */}
            {currentUser?.role !== 'sales_executive' && pendingQuotations.length > 0 && (
              <div className="manager-alert-block mt-4">
                <div className="alert-header">
                  <AlertTriangle size={16} className="text-amber-600" />
                  <span className="font-semibold text-amber-900">Quotations Awaiting Manager Approval ({pendingQuotations.length})</span>
                </div>
                <div className="alert-items-list">
                  {pendingQuotations.map((q) => (
                    <div key={q.id} className="alert-item-row">
                      <div>
                        <div className="font-medium text-slate-800">{q.company} ({q.id})</div>
                        <div className="text-xs text-slate-500">Amount: {formatINR(q.finalAmount)} • Prepared by: {q.createdBy}</div>
                      </div>
                      <button 
                        type="button" 
                        className="btn-review-quote"
                        onClick={() => onNavigate('crm-quotations')}
                      >
                        Review
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section: Recent Leads Table & Customer Service Status */}
      <div className="crm-panel mt-4">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">Active Key Accounts &amp; Pipeline Status</h3>
            <p className="panel-subtitle">Click on any account to view complete Lead Details, CRM History, and Business Data</p>
          </div>
          <button 
            type="button" 
            className="panel-action-link"
            onClick={() => onNavigate('crm-leads')}
          >
            View All Leads ({leads.length}) <ArrowRight size={14} />
          </button>
        </div>

        <div className="table-responsive">
          <table className="landify-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Area / Location</th>
                <th>Requirement</th>
                <th>Est. Value</th>
                <th>Lead Owner</th>
                <th>Stage</th>
                <th>Next Follow-up</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {leads.slice(0, 5).map((lead) => (
                <tr key={lead.id} className="hover-row">
                  <td>
                    <button 
                      type="button" 
                      className="company-name-link"
                      onClick={() => onOpenLeadDetail(lead)}
                    >
                      {lead.company}
                    </button>
                    <div className="text-xs text-slate-500">{lead.contactPerson1}</div>
                  </td>
                  <td>
                    <div className="text-sm font-medium text-slate-700">{lead.city}</div>
                    <div className="text-xs text-slate-500">{lead.area}</div>
                  </td>
                  <td className="max-w-xs text-xs text-slate-600 truncate" title={lead.productRequirement}>
                    {lead.productRequirement}
                  </td>
                  <td className="font-semibold text-slate-800">
                    {formatINR(lead.estimatedValue)}
                  </td>
                  <td>
                    <span className="owner-badge">{lead.ownerName}</span>
                  </td>
                  <td>
                    <span className={`crm-stage-pill ${lead.stage.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}>
                      {lead.stage}
                    </span>
                  </td>
                  <td>
                    <div className="text-xs font-medium text-slate-700">{lead.nextFollowupDate}</div>
                    <div className="text-xs text-slate-500 truncate">{lead.plannedCall}</div>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn-table-details"
                      onClick={() => onOpenLeadDetail(lead)}
                    >
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
