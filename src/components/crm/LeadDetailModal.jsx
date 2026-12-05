import React, { useState } from 'react';
import { 
  X, 
  Building2, 
  MapPin, 
  Phone, 
  Mail, 
  User, 
  Layers, 
  Calendar, 
  FileText, 
  DollarSign, 
  History, 
  Clock, 
  CheckCircle2, 
  MessageSquare, 
  Share2, 
  AlertCircle 
} from 'lucide-react';
import { PIPELINE_STAGES, CRM_USERS } from '../../data/mockCrmData.js';

export const LeadDetailModal = ({
  lead,
  isOpen,
  onClose,
  onUpdateLead,
  onScheduleFollowup,
  onCreateQuotation,
  currentUser,
  customerHistory = []
}) => {
  if (!isOpen || !lead) return null;

  const [activeTab, setActiveTab] = useState('overview'); // overview, followups, business, history
  const [currentStage, setCurrentStage] = useState(lead.stage);
  const [currentOwnerId, setCurrentOwnerId] = useState(lead.ownerId);

  const canAssign = currentUser?.role === 'admin' || currentUser?.role === 'sales_manager';

  const handleStageChange = (newStage) => {
    setCurrentStage(newStage);
    if (onUpdateLead) {
      onUpdateLead(lead.id, { stage: newStage });
    }
  };

  const handleOwnerChange = (newOwnerId) => {
    setCurrentOwnerId(newOwnerId);
    const assignedUser = CRM_USERS.find((u) => u.id === newOwnerId);
    if (onUpdateLead && assignedUser) {
      onUpdateLead(lead.id, { 
        ownerId: newOwnerId, 
        ownerName: assignedUser.name 
      });
    }
  };

  const formatINR = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  // Filter history related to this lead/company
  const leadHistory = customerHistory.filter(
    (h) => h.leadId === lead.id || h.company?.toLowerCase() === lead.company?.toLowerCase()
  );

  return (
    <div className="modal-backdrop-blur">
      <div className="lead-detail-modal-card">
        {/* Modal Header */}
        <div className="lead-modal-header">
          <div className="header-company-info">
            <div className="company-avatar-square">
              <Building2 size={24} className="text-blue-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="modal-company-title">{lead.company}</h3>
                <span className="lead-id-badge">{lead.id}</span>
              </div>
              <p className="modal-company-sub">
                {lead.city}, {lead.country} • {lead.area}
              </p>
            </div>
          </div>

          <div className="modal-header-actions">
            <button 
              type="button" 
              className="btn-modal-close"
              onClick={onClose}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Lead Stage & Quick Action Bar */}
        <div className="lead-action-toolbar">
          <div className="stage-control-group">
            <label className="stage-label">Pipeline Stage:</label>
            <select 
              className="lead-stage-dropdown"
              value={currentStage}
              onChange={(e) => handleStageChange(e.target.value)}
            >
              {PIPELINE_STAGES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {canAssign && (
            <div className="owner-control-group">
              <label className="stage-label">Assigned Salesperson:</label>
              <select 
                className="lead-stage-dropdown"
                value={currentOwnerId}
                onChange={(e) => handleOwnerChange(e.target.value)}
              >
                {CRM_USERS.map((u) => (
                  <option key={u.id} value={u.id}>{u.name} ({u.roleLabel})</option>
                ))}
              </select>
            </div>
          )}

          <div className="toolbar-quick-buttons">
            <button 
              type="button" 
              className="btn-pill-blue"
              onClick={() => {
                onClose();
                onScheduleFollowup && onScheduleFollowup(lead);
              }}
            >
              <Calendar size={14} /> Schedule Follow-up
            </button>
            <button 
              type="button" 
              className="btn-pill-emerald"
              onClick={() => {
                onClose();
                onCreateQuotation && onCreateQuotation(lead);
              }}
            >
              <FileText size={14} /> Create Quotation
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="modal-tabs-row">
          <button 
            type="button" 
            className={`modal-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Page 3 Specifications Overview
          </button>
          <button 
            type="button" 
            className={`modal-tab-btn ${activeTab === 'followups' ? 'active' : ''}`}
            onClick={() => setActiveTab('followups')}
          >
            Follow-up &amp; Contact Flow
          </button>
          <button 
            type="button" 
            className={`modal-tab-btn ${activeTab === 'business' ? 'active' : ''}`}
            onClick={() => setActiveTab('business')}
          >
            Business (Quotation/Orders)
          </button>
          <button 
            type="button" 
            className={`modal-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            CRM History Timeline ({leadHistory.length})
          </button>
        </div>

        {/* Modal Body with 4 Tabs */}
        <div className="lead-modal-body">
          {/* TAB 1: OVERVIEW matching PDF Page 3 Sections */}
          {activeTab === 'overview' && (
            <div className="lead-spec-grid">
              {/* Section 1: Company */}
              <div className="spec-card">
                <div className="spec-card-title">
                  <Building2 size={16} /> Company &amp; Country
                </div>
                <div className="spec-data-row">
                  <span className="spec-label">Company Name:</span>
                  <span className="spec-val font-semibold text-slate-900">{lead.company}</span>
                </div>
                <div className="spec-data-row">
                  <span className="spec-label">Country:</span>
                  <span className="spec-val">{lead.country || 'India'}</span>
                </div>
                <div className="spec-data-row">
                  <span className="spec-label">Source:</span>
                  <span className="spec-val-badge">{lead.source || 'Direct Outreach'}</span>
                </div>
              </div>

              {/* Section 2: Contacts */}
              <div className="spec-card">
                <div className="spec-card-title">
                  <User size={16} /> Contact Details
                </div>
                <div className="spec-data-row">
                  <span className="spec-label">Contact Person 1:</span>
                  <span className="spec-val font-medium text-slate-800">{lead.contactPerson1}</span>
                </div>
                {lead.contactPerson2 && (
                  <div className="spec-data-row">
                    <span className="spec-label">Contact Person 2:</span>
                    <span className="spec-val text-slate-600">{lead.contactPerson2}</span>
                  </div>
                )}
                <div className="spec-data-row">
                  <span className="spec-label">Mobile:</span>
                  <span className="spec-val text-blue-700 font-mono">{lead.mobile}</span>
                </div>
                <div className="spec-data-row">
                  <span className="spec-label">Email:</span>
                  <span className="spec-val text-blue-700">{lead.email}</span>
                </div>
              </div>

              {/* Section 3: Requirement */}
              <div className="spec-card">
                <div className="spec-card-title">
                  <Layers size={16} /> Product Requirement &amp; Value
                </div>
                <div className="spec-data-row">
                  <span className="spec-label">Requirement:</span>
                  <span className="spec-val font-medium text-slate-800">{lead.productRequirement}</span>
                </div>
                <div className="spec-data-row">
                  <span className="spec-label">Est. Value:</span>
                  <span className="spec-val text-emerald-700 font-bold text-base">{formatINR(lead.estimatedValue)}</span>
                </div>
              </div>

              {/* Section 4: Assignment & Area */}
              <div className="spec-card">
                <div className="spec-card-title">
                  <MapPin size={16} /> Assignment &amp; Location (GPS)
                </div>
                <div className="spec-data-row">
                  <span className="spec-label">Lead Owner:</span>
                  <span className="spec-val font-medium text-indigo-700">{lead.ownerName}</span>
                </div>
                <div className="spec-data-row">
                  <span className="spec-label">Area / Zone:</span>
                  <span className="spec-val">{lead.area}, {lead.city}</span>
                </div>
                <div className="spec-data-row">
                  <span className="spec-label">GPS Lat / Long:</span>
                  <span className="spec-val font-mono text-xs text-slate-500">
                    {lead.latitude || '23.0225'}° N, {lead.longitude || '72.5714'}° E
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FOLLOW-UP FLOW matching PDF Page 4 */}
          {activeTab === 'followups' && (
            <div className="followup-spec-panel">
              <div className="spec-card mb-4">
                <h4 className="spec-card-title">Current Follow-up Status</h4>
                <div className="spec-grid-two">
                  <div className="spec-data-row">
                    <span className="spec-label">Next Follow-up Date:</span>
                    <span className="spec-val font-semibold text-blue-700">{lead.nextFollowupDate || 'Not scheduled'}</span>
                  </div>
                  <div className="spec-data-row">
                    <span className="spec-label">Last Call Date:</span>
                    <span className="spec-val">{lead.lastCallDate || 'N/A'}</span>
                  </div>
                  <div className="spec-data-row col-span-2">
                    <span className="spec-label">Planned Call / Discussion:</span>
                    <span className="spec-val">{lead.plannedCall || 'Initial qualification call'}</span>
                  </div>
                  <div className="spec-data-row col-span-2">
                    <span className="spec-label">Last Outcome:</span>
                    <span className="spec-val text-slate-700">{lead.outcome || 'Pending next contact'}</span>
                  </div>
                  <div className="spec-data-row col-span-2">
                    <span className="spec-label">Internal Remarks:</span>
                    <span className="spec-val italic text-slate-600">{lead.remarks || 'No internal remarks noted.'}</span>
                  </div>
                </div>
              </div>

              <div className="followup-types-guide">
                <span className="text-xs font-semibold text-slate-600">Supported Follow-up Channels (Page 4):</span>
                <div className="followup-pills-row">
                  <span className="f-pill call">Call</span>
                  <span className="f-pill sms">SMS</span>
                  <span className="f-pill whatsapp">WhatsApp</span>
                  <span className="f-pill meeting">Personal Meeting</span>
                  <span className="f-pill online">Online Meeting</span>
                  <span className="f-pill linkedin">LinkedIn</span>
                  <span className="f-pill email">Email</span>
                  <span className="f-pill other">Other</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: BUSINESS INFO (Quotation, Orders, Payments) */}
          {activeTab === 'business' && (
            <div className="business-spec-panel">
              <div className="spec-card mb-3">
                <h4 className="spec-card-title">Commercial Summary</h4>
                <p className="text-xs text-slate-500 mb-3">
                  Connected quotations, orders, and payment records associated with {lead.company}.
                </p>
                <div className="business-stats-row">
                  <div className="b-stat-box">
                    <span className="b-stat-label">Estimated Deal Value</span>
                    <span className="b-stat-val text-blue-700">{formatINR(lead.estimatedValue)}</span>
                  </div>
                  <div className="b-stat-box">
                    <span className="b-stat-label">Current Pipeline Stage</span>
                    <span className="b-stat-val text-purple-700">{lead.stage}</span>
                  </div>
                  <div className="b-stat-box">
                    <span className="b-stat-label">Joint Lead Review</span>
                    <span className="b-stat-val">{lead.stage === 'Joint Lead' ? 'Required (Active)' : 'Standard Lead'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CRM HISTORY TIMELINE matching PDF Page 5 */}
          {activeTab === 'history' && (
            <div className="history-spec-panel">
              <div className="timeline-header-info">
                <h4 className="text-sm font-semibold text-slate-800">
                  Chronological CRM Customer Timeline
                </h4>
                <p className="text-xs text-slate-500">
                  Single timeline aggregating Lead Creation → Assignment → Status Changes → Follow-ups → Quotation → Order → Payment → Customer Service.
                </p>
              </div>

              {leadHistory.length === 0 ? (
                <div className="empty-history-state">
                  <Clock size={24} className="text-slate-400 mb-1" />
                  <p className="text-sm text-slate-600">Initial lead created on {lead.createdAt || 'recent date'}.</p>
                  <p className="text-xs text-slate-400">Future follow-ups, quotes, orders, and tickets will appear here chronologically.</p>
                </div>
              ) : (
                <div className="crm-timeline-list">
                  {leadHistory.map((item, index) => (
                    <div key={item.id || index} className="crm-timeline-item">
                      <div className="timeline-marker">
                        <div className="marker-dot" />
                        {index < leadHistory.length - 1 && <div className="marker-line" />}
                      </div>
                      <div className="timeline-content-card">
                        <div className="timeline-top-row">
                          <span className="timeline-type-pill">{item.type}</span>
                          <span className="timeline-date">{item.date}</span>
                        </div>
                        <h5 className="timeline-title">{item.title}</h5>
                        <p className="timeline-desc">{item.description}</p>
                        <div className="timeline-actor">
                          <span>Recorded by: <strong>{item.actor}</strong></span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="lead-modal-footer">
          <button 
            type="button" 
            className="btn-secondary"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
