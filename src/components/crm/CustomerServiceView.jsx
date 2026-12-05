import React, { useState } from 'react';
import { 
  Headphones, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Plus, 
  Building2, 
  User, 
  Calendar, 
  X,
  MessageSquare,
  Check
} from 'lucide-react';
import { CRM_USERS } from '../../data/mockCrmData.js';

export const CustomerServiceView = ({
  serviceTickets = [],
  leads = [],
  currentUser,
  onOpenLeadDetail,
  onAddTicket,
  onResolveTicket
}) => {
  const [filterStatus, setFilterStatus] = useState('All');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [resolvingTicket, setResolvingTicket] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState('');

  // New Ticket Form State
  const [formCompany, setFormCompany] = useState(leads[0]?.company || '');
  const [formContact, setFormContact] = useState(leads[0]?.contactPerson1 || '');
  const [formPhone, setFormPhone] = useState(leads[0]?.mobile || '');
  const [formIssue, setFormIssue] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formPriority, setFormPriority] = useState('Medium');
  const [formAssignee, setFormAssignee] = useState(currentUser?.name || 'Amit Patel');
  const [formExpectedDate, setFormExpectedDate] = useState(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));

  const filteredTickets = serviceTickets.filter((t) => {
    if (filterStatus !== 'All' && t.status !== filterStatus) return false;
    return true;
  });

  const handleCreateTicketSubmit = (e) => {
    e.preventDefault();
    if (!formIssue.trim() || !formCompany.trim()) {
      alert('Please provide Company and Issue title.');
      return;
    }

    const newTicket = {
      id: `SRV-${Math.floor(310 + Math.random() * 80)}`,
      company: formCompany,
      contactPerson: formContact,
      phone: formPhone,
      issue: formIssue,
      description: formDesc,
      priority: formPriority,
      assignedPerson: formAssignee,
      complaintDate: new Date().toISOString().slice(0, 10),
      expectedResolutionDate: formExpectedDate,
      status: 'In Progress',
      resolutionNotes: ''
    };

    onAddTicket(newTicket);
    setIsCreateModalOpen(false);
    setFormIssue('');
    setFormDesc('');
  };

  const handleResolveSubmit = (e) => {
    e.preventDefault();
    if (!resolvingTicket) return;

    onResolveTicket(resolvingTicket.id, {
      resolutionNotes: resolutionNotes || 'Service completed and customer confirmed satisfaction.'
    });

    setResolvingTicket(null);
    setResolutionNotes('');
  };

  return (
    <div className="service-view-container">
      {/* Header */}
      <div className="view-header-row">
        <div>
          <h2 className="view-page-title">Customer Service &amp; Support Requests</h2>
          <p className="view-page-subtitle">
            Manage customer complaints, technical service requests, assignment, SLA resolution, and customer confirmation
          </p>
        </div>

        <div className="view-header-buttons">
          <button
            type="button"
            className="btn-create-lead-primary"
            onClick={() => setIsCreateModalOpen(true)}
          >
            <Plus size={16} /> Record Complaint / Request
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="quotation-filter-tabs">
        <button
          type="button"
          className={`tab-pill ${filterStatus === 'All' ? 'active' : ''}`}
          onClick={() => setFilterStatus('All')}
        >
          All Tickets ({serviceTickets.length})
        </button>
        <button
          type="button"
          className={`tab-pill warning ${filterStatus === 'In Progress' ? 'active' : ''}`}
          onClick={() => setFilterStatus('In Progress')}
        >
          In Progress ({serviceTickets.filter((t) => t.status === 'In Progress').length})
        </button>
        <button
          type="button"
          className={`tab-pill success ${filterStatus === 'Resolved' ? 'active' : ''}`}
          onClick={() => setFilterStatus('Resolved')}
        >
          Resolved ({serviceTickets.filter((t) => t.status === 'Resolved').length})
        </button>
      </div>

      {/* Tickets List */}
      <div className="service-tickets-grid">
        {filteredTickets.length === 0 ? (
          <div className="empty-service-box col-span-full">
            <CheckCircle2 size={32} className="text-emerald-500 mb-2" />
            <h4 className="font-semibold text-slate-800">No support tickets found</h4>
            <p className="text-sm text-slate-500">All customer support requests are currently resolved.</p>
          </div>
        ) : (
          filteredTickets.map((ticket) => (
            <div key={ticket.id} className="service-ticket-card">
              <div className="ticket-header-row">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-red-600">{ticket.id}</span>
                  <span className={`priority-badge ${ticket.priority.toLowerCase()}`}>
                    {ticket.priority} Priority
                  </span>
                </div>
                <span className={`ticket-status-chip ${ticket.status.toLowerCase().replace(/\s+/g, '-')}`}>
                  {ticket.status}
                </span>
              </div>

              <h4 className="ticket-issue-title">{ticket.issue}</h4>
              <p className="ticket-description-text">{ticket.description}</p>

              <div className="ticket-meta-box">
                <div className="ticket-meta-item">
                  <Building2 size={14} className="text-slate-400" />
                  <span className="font-medium text-slate-800">{ticket.company}</span>
                </div>
                <div className="ticket-meta-item">
                  <User size={14} className="text-slate-400" />
                  <span>{ticket.contactPerson} ({ticket.phone})</span>
                </div>
                <div className="ticket-meta-item">
                  <Calendar size={14} className="text-slate-400" />
                  <span>Reported: {ticket.complaintDate} • Target: <strong className="text-amber-700">{ticket.expectedResolutionDate}</strong></span>
                </div>
              </div>

              {ticket.resolutionNotes && (
                <div className="ticket-resolution-box">
                  <span className="font-semibold text-emerald-800">Resolution Note:</span>
                  <p className="text-xs text-emerald-900 mt-1">{ticket.resolutionNotes}</p>
                </div>
              )}

              <div className="ticket-footer-actions">
                <span className="text-xs text-slate-500">
                  Assigned: <strong>{ticket.assignedPerson}</strong>
                </span>

                {ticket.status !== 'Resolved' && (
                  <button
                    type="button"
                    className="btn-resolve-ticket"
                    onClick={() => setResolvingTicket(ticket)}
                  >
                    <Check size={14} /> Resolve &amp; Close
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* CREATE TICKET MODAL */}
      {isCreateModalOpen && (
        <div className="modal-backdrop-blur">
          <div className="modal-card-medium">
            <div className="modal-header-clean">
              <div className="flex items-center gap-2">
                <div className="modal-icon-badge red">
                  <Headphones size={20} />
                </div>
                <div>
                  <h3 className="modal-title-text">Record Customer Complaint / Service</h3>
                  <p className="modal-subtitle-text">Log issue, assign responsibility, and track SLA resolution</p>
                </div>
              </div>
              <button type="button" className="btn-modal-close" onClick={() => setIsCreateModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateTicketSubmit} className="modal-form-body">
              <div className="form-group">
                <label className="form-label">Customer Company *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="e.g. Sterling Pharma Machinery Pvt Ltd"
                  value={formCompany}
                  onChange={(e) => setFormCompany(e.target.value)}
                />
              </div>

              <div className="form-grid-two">
                <div className="form-group">
                  <label className="form-label">Contact Person</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formContact}
                    onChange={(e) => setFormContact(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="\d{10}"
                    placeholder="10-digit phone"
                    className="form-input"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Issue Headline *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="e.g. Hydraulic pressure drop during continuous load"
                  value={formIssue}
                  onChange={(e) => setFormIssue(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Issue Description *</label>
                <textarea
                  rows={3}
                  required
                  className="form-input"
                  placeholder="Describe technical observations, alarms, symptoms, or requested replacement..."
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                />
              </div>

              <div className="form-grid-two">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-input"
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value)}
                  >
                    <option value="High">High (Immediate SLA)</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low / Preventive</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Target Resolution Date</label>
                  <input
                    type="date"
                    required
                    className="form-input"
                    value={formExpectedDate}
                    onChange={(e) => setFormExpectedDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Assigned Service Executive / Engineer</label>
                <select
                  className="form-input"
                  value={formAssignee}
                  onChange={(e) => setFormAssignee(e.target.value)}
                >
                  {CRM_USERS.map((u) => (
                    <option key={u.id} value={u.name}>{u.name} ({u.roleLabel})</option>
                  ))}
                </select>
              </div>

              <div className="modal-footer-row mt-4">
                <button type="button" className="btn-secondary" onClick={() => setIsCreateModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-blue">
                  Register Ticket &amp; Notify Support Team
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESOLVE TICKET MODAL */}
      {resolvingTicket && (
        <div className="modal-backdrop-blur">
          <div className="modal-card-medium">
            <div className="modal-header-clean">
              <div className="flex items-center gap-2">
                <div className="modal-icon-badge green">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <h3 className="modal-title-text">Resolve Service Request</h3>
                  <p className="modal-subtitle-text">{resolvingTicket.id} — {resolvingTicket.company}</p>
                </div>
              </div>
              <button type="button" className="btn-modal-close" onClick={() => setResolvingTicket(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleResolveSubmit} className="modal-form-body">
              <div className="agenda-summary-box mb-3">
                <span className="font-semibold text-slate-700">Complaint:</span> {resolvingTicket.issue}
              </div>

              <div className="form-group">
                <label className="form-label">Resolution Details &amp; Confirmation *</label>
                <textarea
                  rows={3}
                  required
                  className="form-input"
                  placeholder="Describe corrective actions taken, parts replaced, and customer confirmation..."
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                />
              </div>

              <div className="modal-footer-row mt-4">
                <button type="button" className="btn-secondary" onClick={() => setResolvingTicket(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-emerald">
                  Close Ticket &amp; Log in Customer History
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
