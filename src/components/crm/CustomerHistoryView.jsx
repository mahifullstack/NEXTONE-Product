import React, { useState } from 'react';
import { 
  History, 
  Building2, 
  Filter, 
  Clock, 
  CheckCircle2, 
  Calendar, 
  FileText, 
  ShoppingBag, 
  CreditCard, 
  Headphones, 
  UserCheck 
} from 'lucide-react';

export const CustomerHistoryView = ({
  customerHistory = [],
  leads = [],
  onOpenLeadDetail
}) => {
  const [selectedCompany, setSelectedCompany] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  const filteredHistory = customerHistory.filter((item) => {
    if (selectedCompany !== 'All' && item.company !== selectedCompany) return false;
    if (typeFilter !== 'All' && item.type !== typeFilter) return false;
    return true;
  });

  const getTimelineBadgeClass = (type) => {
    switch (type) {
      case 'Lead Created': return 'blue';
      case 'Assignment': return 'indigo';
      case 'First Contact': return 'sky';
      case 'Follow-up': return 'amber';
      case 'Quotation': return 'purple';
      case 'Order Confirmed': return 'emerald';
      case 'Payment': return 'teal';
      case 'Customer Service': return 'red';
      default: return 'slate';
    }
  };

  const getTimelineIcon = (type) => {
    switch (type) {
      case 'Lead Created': return <Building2 size={14} />;
      case 'Assignment': return <UserCheck size={14} />;
      case 'Quotation': return <FileText size={14} />;
      case 'Order Confirmed': return <ShoppingBag size={14} />;
      case 'Payment': return <CreditCard size={14} />;
      case 'Customer Service': return <Headphones size={14} />;
      default: return <Clock size={14} />;
    }
  };

  // Distinct company list from leads
  const companiesList = Array.from(new Set(leads.map((l) => l.company)));

  return (
    <div className="customer-history-view-container">
      {/* Header */}
      <div className="view-header-row">
        <div>
          <h2 className="view-page-title">CRM Customer History (360° Chronological Timeline)</h2>
          <p className="view-page-subtitle">
            Single unified customer journey: Lead Creation → Assignment → Contact → Follow-up → Quotation → Order → Payment → Customer Service
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="leads-filter-toolbar">
        <div className="filter-item">
          <label>Filter by Account / Customer:</label>
          <select
            className="filter-select"
            value={selectedCompany}
            onChange={(e) => setSelectedCompany(e.target.value)}
          >
            <option value="All">All Customer Accounts ({companiesList.length})</option>
            {companiesList.map((comp) => (
              <option key={comp} value={comp}>{comp}</option>
            ))}
          </select>
        </div>

        <div className="filter-item">
          <label>Filter by Lifecycle Milestone:</label>
          <select
            className="filter-select"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="All">All Milestone Types</option>
            <option value="Lead Created">Lead Created</option>
            <option value="Assignment">Assignment</option>
            <option value="First Contact">First Contact</option>
            <option value="Quotation">Quotation</option>
            <option value="Order Confirmed">Order Confirmed</option>
            <option value="Payment">Payment</option>
            <option value="Customer Service">Customer Service</option>
          </select>
        </div>

        <div className="filtered-metric-badge">
          <span>{filteredHistory.length} Milestones Recorded</span>
        </div>
      </div>

      {/* Chronological Timeline Box */}
      <div className="customer-history-panel">
        {filteredHistory.length === 0 ? (
          <div className="empty-history-box">
            <Clock size={32} className="text-slate-400 mb-2" />
            <h4 className="font-semibold text-slate-800">No history milestones match your selection</h4>
            <p className="text-sm text-slate-500">Select another customer or milestone filter.</p>
          </div>
        ) : (
          <div className="vertical-chronological-timeline">
            {filteredHistory.map((item, index) => {
              const linkedLead = leads.find((l) => l.company === item.company);
              const colorClass = getTimelineBadgeClass(item.type);

              return (
                <div key={item.id || index} className="chronological-timeline-node">
                  <div className="node-marker-col">
                    <div className={`node-marker-circle ${colorClass}`}>
                      {getTimelineIcon(item.type)}
                    </div>
                    {index < filteredHistory.length - 1 && <div className="node-marker-line" />}
                  </div>

                  <div className="node-content-card">
                    <div className="node-top-row">
                      <div className="flex items-center gap-2">
                        <span className={`milestone-type-chip ${colorClass}`}>
                          {item.type}
                        </span>
                        <button
                          type="button"
                          className="node-company-btn"
                          onClick={() => linkedLead && onOpenLeadDetail(linkedLead)}
                        >
                          {item.company}
                        </button>
                      </div>
                      <span className="node-date-stamp font-mono">{item.date}</span>
                    </div>

                    <h4 className="node-headline">{item.title}</h4>
                    <p className="node-description-body">{item.description}</p>

                    <div className="node-footer-meta">
                      <span>Action by: <strong>{item.actor}</strong></span>
                      {linkedLead && (
                        <button
                          type="button"
                          className="node-view-lead-btn"
                          onClick={() => onOpenLeadDetail(linkedLead)}
                        >
                          View Lead File →
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
