import React, { useState } from 'react';
import { 
  Calendar, 
  Clock, 
  Phone, 
  MessageSquare, 
  Users, 
  Mail, 
  Video, 
  CheckCircle2, 
  AlertTriangle, 
  Plus, 
  Building2, 
  Check, 
  X,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { FOLLOWUP_TYPES, CRM_USERS } from '../../data/mockCrmData.js';

export const ScheduleFollowupView = ({
  followups = [],
  leads = [],
  currentUser,
  onOpenLeadDetail,
  onAddFollowup,
  onCompleteFollowup,
  onRescheduleFollowup
}) => {
  const [activeTab, setActiveTab] = useState('today'); // 'today', 'upcoming', 'overdue', 'all'
  const [typeFilter, setTypeFilter] = useState('All');
  
  // Follow-up modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState(leads[0]?.id || '');
  const [newType, setNewType] = useState('Call');
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10));
  const [newTime, setNewTime] = useState('11:00 AM');
  const [newAgenda, setNewAgenda] = useState('');
  const [newRemarks, setNewRemarks] = useState('');

  // Outcome modal state
  const [completingFollowup, setCompletingFollowup] = useState(null);
  const [outcomeText, setOutcomeText] = useState('');
  const [scheduleNextDate, setScheduleNextDate] = useState('');

  const todayStr = new Date().toISOString().slice(0, 10);

  const filteredList = followups.filter((item) => {
    if (activeTab === 'today' && item.status !== 'Today') return false;
    if (activeTab === 'upcoming' && item.status !== 'Upcoming') return false;
    if (activeTab === 'overdue' && item.status !== 'Overdue') return false;
    if (typeFilter !== 'All' && item.type !== typeFilter) return false;
    return true;
  });

  const handleOpenAddModal = (lead = null) => {
    if (lead) {
      setSelectedLeadId(lead.id);
    } else if (leads.length > 0) {
      setSelectedLeadId(leads[0].id);
    }
    setNewType('Call');
    setNewDate(new Date().toISOString().slice(0, 10));
    setNewTime('11:00 AM');
    setNewAgenda('');
    setNewRemarks('');
    setIsModalOpen(true);
  };

  const handleSaveFollowup = (e) => {
    e.preventDefault();
    const targetLead = leads.find((l) => l.id === selectedLeadId);
    if (!targetLead) return;

    let calcStatus = 'Upcoming';
    if (newDate === todayStr) calcStatus = 'Today';
    else if (newDate < todayStr) calcStatus = 'Overdue';

    const newFollowup = {
      id: `FLP-${Math.floor(200 + Math.random() * 800)}`,
      leadId: targetLead.id,
      company: targetLead.company,
      contactPerson: targetLead.contactPerson1,
      phone: targetLead.mobile,
      type: newType,
      scheduledDate: newDate,
      scheduledTime: newTime,
      status: calcStatus,
      agenda: newAgenda || 'Client progress follow-up',
      assignedTo: currentUser?.id || 'usr-exec-1',
      assignedName: currentUser?.name || 'Amit Patel',
      outcome: '',
      remarks: newRemarks
    };

    onAddFollowup(newFollowup);
    setIsModalOpen(false);
  };

  const handleConfirmOutcome = (e) => {
    e.preventDefault();
    if (!completingFollowup) return;

    onCompleteFollowup(completingFollowup.id, {
      outcome: outcomeText || 'Follow-up completed successfully.',
      nextDate: scheduleNextDate || null
    });

    setCompletingFollowup(null);
    setOutcomeText('');
    setScheduleNextDate('');
  };

  const getChannelIcon = (type) => {
    switch (type) {
      case 'Call': return <Phone size={15} />;
      case 'WhatsApp': return <MessageSquare size={15} />;
      case 'Personal Meeting': return <Users size={15} />;
      case 'Online Meeting': return <Video size={15} />;
      case 'Email': return <Mail size={15} />;
      default: return <Clock size={15} />;
    }
  };

  const todayCount = followups.filter((f) => f.status === 'Today').length;
  const upcomingCount = followups.filter((f) => f.status === 'Upcoming').length;
  const overdueCount = followups.filter((f) => f.status === 'Overdue').length;

  return (
    <div className="followup-view-container">
      {/* Header */}
      <div className="view-header-row">
        <div>
          <h2 className="view-page-title">CRM Follow-up Scheduler &amp; Logs</h2>
          <p className="view-page-subtitle">
            Date-wise scheduling for Call, WhatsApp, Personal Meeting, Email, and Outcome tracking
          </p>
        </div>

        <div className="view-header-buttons">
          <button
            type="button"
            className="btn-create-lead-primary"
            onClick={() => handleOpenAddModal()}
          >
            <Plus size={16} /> Schedule Follow-up
          </button>
        </div>
      </div>

      {/* Date Tabs & Type Filter Toolbar */}
      <div className="followup-toolbar">
        <div className="followup-tabs-pills">
          <button
            type="button"
            className={`tab-pill ${activeTab === 'today' ? 'active' : ''}`}
            onClick={() => setActiveTab('today')}
          >
            Today's Follow-ups ({todayCount})
          </button>
          <button
            type="button"
            className={`tab-pill ${activeTab === 'upcoming' ? 'active' : ''}`}
            onClick={() => setActiveTab('upcoming')}
          >
            Upcoming ({upcomingCount})
          </button>
          <button
            type="button"
            className={`tab-pill overdue ${activeTab === 'overdue' ? 'active' : ''}`}
            onClick={() => setActiveTab('overdue')}
          >
            Overdue ({overdueCount})
          </button>
          <button
            type="button"
            className={`tab-pill ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            All Follow-ups ({followups.length})
          </button>
        </div>

        <div className="followup-type-filter">
          <label>Channel:</label>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="filter-select"
          >
            <option value="All">All Channels</option>
            {FOLLOWUP_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Follow-up Cards Grid */}
      <div className="followup-cards-grid">
        {filteredList.length === 0 ? (
          <div className="empty-followup-box col-span-full">
            <CheckCircle2 size={32} className="text-emerald-500 mb-2" />
            <h4 className="font-semibold text-slate-800">No follow-ups found</h4>
            <p className="text-sm text-slate-500">There are no follow-ups matching this category.</p>
          </div>
        ) : (
          filteredList.map((item) => {
            const linkedLead = leads.find((l) => l.id === item.leadId);
            return (
              <div key={item.id} className={`followup-item-card status-${item.status.toLowerCase()}`}>
                <div className="card-top-header">
                  <div className="channel-badge-wrap">
                    <span className={`channel-pill ${item.type.toLowerCase().replace(/\s+/g, '-')}`}>
                      {getChannelIcon(item.type)}
                      <span>{item.type}</span>
                    </span>
                    <span className={`status-badge-chip ${item.status.toLowerCase()}`}>
                      {item.status}
                    </span>
                  </div>
                  <span className="followup-datetime font-semibold text-slate-700">
                    {item.scheduledDate} • {item.scheduledTime}
                  </span>
                </div>

                <div className="card-company-section">
                  <button
                    type="button"
                    className="company-name-button"
                    onClick={() => linkedLead && onOpenLeadDetail(linkedLead)}
                  >
                    <Building2 size={16} className="text-blue-600" />
                    <span>{item.company}</span>
                    <ExternalLink size={13} className="text-slate-400" />
                  </button>
                  <div className="contact-details-row">
                    <span>Contact: <strong>{item.contactPerson}</strong></span>
                    <span className="phone-num font-mono">{item.phone}</span>
                  </div>
                </div>

                <div className="agenda-block">
                  <div className="agenda-label">Agenda:</div>
                  <div className="agenda-text">{item.agenda}</div>
                </div>

                {item.remarks && (
                  <div className="remarks-block">
                    <span className="remarks-label">Note:</span> {item.remarks}
                  </div>
                )}

                <div className="card-footer-actions">
                  <div className="assignee-tag">
                    <span>Rep: {item.assignedName}</span>
                  </div>

                  <div className="action-btns-group">
                    <button
                      type="button"
                      className="btn-outcome-action"
                      onClick={() => setCompletingFollowup(item)}
                    >
                      <Check size={14} /> Record Outcome
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* SCHEDULE FOLLOW-UP MODAL */}
      {isModalOpen && (
        <div className="modal-backdrop-blur">
          <div className="modal-card-medium">
            <div className="modal-header-clean">
              <div className="flex items-center gap-2">
                <div className="modal-icon-badge amber">
                  <Calendar size={20} />
                </div>
                <div>
                  <h3 className="modal-title-text">Schedule CRM Follow-up</h3>
                  <p className="modal-subtitle-text">Connect with customer and record scheduled action</p>
                </div>
              </div>
              <button type="button" className="btn-modal-close" onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveFollowup} className="modal-form-body">
              <div className="form-group">
                <label className="form-label">Select Company / Lead *</label>
                <select
                  className="form-input"
                  value={selectedLeadId}
                  onChange={(e) => setSelectedLeadId(e.target.value)}
                  required
                >
                  {leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.company} — {l.contactPerson1} ({l.city})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-grid-two">
                <div className="form-group">
                  <label className="form-label">Follow-up Channel *</label>
                  <select
                    className="form-input"
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                  >
                    {FOLLOWUP_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Scheduled Date *</label>
                  <input
                    type="date"
                    required
                    className="form-input"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Scheduled Time</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 11:30 AM"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Lead Owner</label>
                  <input
                    type="text"
                    className="form-input bg-slate-50"
                    disabled
                    value={currentUser?.name || 'Amit Patel'}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Meeting / Call Agenda *</label>
                <textarea
                  rows={2}
                  required
                  className="form-input"
                  placeholder="What is the objective of this follow-up? (e.g. Discuss revised quote, site audit, PO collection)"
                  value={newAgenda}
                  onChange={(e) => setNewAgenda(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Additional Remarks</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Special instructions or customer preferences"
                  value={newRemarks}
                  onChange={(e) => setNewRemarks(e.target.value)}
                />
              </div>

              <div className="modal-footer-row mt-4">
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-blue">
                  Confirm &amp; Add to Calendar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD OUTCOME MODAL */}
      {completingFollowup && (
        <div className="modal-backdrop-blur">
          <div className="modal-card-medium">
            <div className="modal-header-clean">
              <div className="flex items-center gap-2">
                <div className="modal-icon-badge green">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <h3 className="modal-title-text">Record Follow-up Outcome</h3>
                  <p className="modal-subtitle-text">{completingFollowup.company} ({completingFollowup.type})</p>
                </div>
              </div>
              <button type="button" className="btn-modal-close" onClick={() => setCompletingFollowup(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleConfirmOutcome} className="modal-form-body">
              <div className="agenda-summary-box mb-3">
                <span className="font-semibold text-slate-700">Original Agenda:</span> {completingFollowup.agenda}
              </div>

              <div className="form-group">
                <label className="form-label">Discussion Outcome &amp; Remarks *</label>
                <textarea
                  rows={3}
                  required
                  className="form-input"
                  placeholder="Describe what was discussed, customer reaction, commitments made..."
                  value={outcomeText}
                  onChange={(e) => setOutcomeText(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Set Next Follow-up Date (Optional)</label>
                <input
                  type="date"
                  className="form-input"
                  value={scheduleNextDate}
                  onChange={(e) => setScheduleNextDate(e.target.value)}
                />
              </div>

              <div className="modal-footer-row mt-4">
                <button type="button" className="btn-secondary" onClick={() => setCompletingFollowup(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-emerald">
                  Save Outcome &amp; Update Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
