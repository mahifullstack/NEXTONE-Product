import React, { useState } from 'react';
import { 
  MessageSquare, 
  Phone, 
  Mail, 
  Users, 
  Video, 
  Plus, 
  Building2, 
  Clock, 
  X, 
  Share2,
  FileText
} from 'lucide-react';
import { CRM_USERS } from '../../data/mockCrmData.js';

export const CommunicationView = ({
  communications = [],
  leads = [],
  currentUser,
  onOpenLeadDetail,
  onAddCommunication
}) => {
  const [channelFilter, setChannelFilter] = useState('All');
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);

  // Form State
  const [formLeadId, setFormLeadId] = useState(leads[0]?.id || '');
  const [formChannel, setFormChannel] = useState('Call');
  const [formSubject, setFormSubject] = useState('');
  const [formContent, setFormContent] = useState('');

  const filteredComms = communications.filter((c) => {
    if (channelFilter !== 'All' && c.channel !== channelFilter) return false;
    return true;
  });

  const handleLogSubmit = (e) => {
    e.preventDefault();
    const targetLead = leads.find((l) => l.id === formLeadId);
    if (!targetLead) return;

    const newComm = {
      id: `COM-${Math.floor(410 + Math.random() * 80)}`,
      leadId: targetLead.id,
      company: targetLead.company,
      channel: formChannel,
      subject: formSubject || `${formChannel} with client representative`,
      content: formContent,
      loggedBy: currentUser?.name || 'Amit Patel',
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16)
    };

    onAddCommunication(newComm);
    setIsLogModalOpen(false);
    setFormSubject('');
    setFormContent('');
  };

  const getChannelIcon = (channel) => {
    switch (channel) {
      case 'Call': return <Phone size={15} />;
      case 'WhatsApp': return <MessageSquare size={15} />;
      case 'Email': return <Mail size={15} />;
      case 'Personal Meeting': return <Users size={15} />;
      case 'Online Meeting': return <Video size={15} />;
      default: return <Share2 size={15} />;
    }
  };

  return (
    <div className="communication-view-container">
      {/* Header */}
      <div className="view-header-row">
        <div>
          <h2 className="view-page-title">CRM Communications Log</h2>
          <p className="view-page-subtitle">
            Omni-channel client interaction history across Call, WhatsApp, SMS, Email, and In-person Meetings
          </p>
        </div>

        <div className="view-header-buttons">
          <button
            type="button"
            className="btn-create-lead-primary"
            onClick={() => setIsLogModalOpen(true)}
          >
            <Plus size={16} /> Log Communication
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="quotation-filter-tabs">
        <button
          type="button"
          className={`tab-pill ${channelFilter === 'All' ? 'active' : ''}`}
          onClick={() => setChannelFilter('All')}
        >
          All Channels ({communications.length})
        </button>
        <button
          type="button"
          className={`tab-pill ${channelFilter === 'Call' ? 'active' : ''}`}
          onClick={() => setChannelFilter('Call')}
        >
          Calls
        </button>
        <button
          type="button"
          className={`tab-pill ${channelFilter === 'WhatsApp' ? 'active' : ''}`}
          onClick={() => setChannelFilter('WhatsApp')}
        >
          WhatsApp
        </button>
        <button
          type="button"
          className={`tab-pill ${channelFilter === 'Email' ? 'active' : ''}`}
          onClick={() => setChannelFilter('Email')}
        >
          Email
        </button>
        <button
          type="button"
          className={`tab-pill ${channelFilter === 'Personal Meeting' ? 'active' : ''}`}
          onClick={() => setChannelFilter('Personal Meeting')}
        >
          Meetings
        </button>
      </div>

      {/* Communications Feed */}
      <div className="comm-feed-list">
        {filteredComms.length === 0 ? (
          <div className="empty-comm-box">
            <MessageSquare size={32} className="text-slate-400 mb-2" />
            <h4 className="font-semibold text-slate-800">No communication records found</h4>
            <p className="text-sm text-slate-500">Log calls, WhatsApp interactions, or emails to maintain account transparency.</p>
          </div>
        ) : (
          filteredComms.map((item) => {
            const linkedLead = leads.find((l) => l.id === item.leadId);
            return (
              <div key={item.id} className="comm-card-item">
                <div className="comm-channel-icon-col">
                  <div className={`comm-icon-circle ${item.channel.toLowerCase().replace(/\s+/g, '-')}`}>
                    {getChannelIcon(item.channel)}
                  </div>
                </div>

                <div className="comm-card-content">
                  <div className="comm-top-row">
                    <div className="flex items-center gap-2">
                      <span className={`channel-pill ${item.channel.toLowerCase().replace(/\s+/g, '-')}`}>
                        {item.channel}
                      </span>
                      <button
                        type="button"
                        className="company-name-link font-semibold"
                        onClick={() => linkedLead && onOpenLeadDetail(linkedLead)}
                      >
                        {item.company}
                      </button>
                    </div>
                    <span className="comm-timestamp">{item.timestamp}</span>
                  </div>

                  <h4 className="comm-subject">{item.subject}</h4>
                  <p className="comm-body-text">{item.content}</p>

                  <div className="comm-footer-info">
                    <span className="text-xs text-slate-500">
                      Logged by: <strong>{item.loggedBy}</strong>
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* LOG COMMUNICATION MODAL */}
      {isLogModalOpen && (
        <div className="modal-backdrop-blur">
          <div className="modal-card-medium">
            <div className="modal-header-clean">
              <div className="flex items-center gap-2">
                <div className="modal-icon-badge blue">
                  <MessageSquare size={20} />
                </div>
                <div>
                  <h3 className="modal-title-text">Log Customer Interaction</h3>
                  <p className="modal-subtitle-text">Record communication summary and keep timeline updated</p>
                </div>
              </div>
              <button type="button" className="btn-modal-close" onClick={() => setIsLogModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleLogSubmit} className="modal-form-body">
              <div className="form-group">
                <label className="form-label">Select Customer / Lead *</label>
                <select
                  required
                  className="form-input"
                  value={formLeadId}
                  onChange={(e) => setFormLeadId(e.target.value)}
                >
                  {leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.company} — {l.contactPerson1}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Communication Channel *</label>
                <select
                  className="form-input"
                  value={formChannel}
                  onChange={(e) => setFormChannel(e.target.value)}
                >
                  <option value="Call">Phone Call</option>
                  <option value="WhatsApp">WhatsApp Conversation</option>
                  <option value="Email">Email Communication</option>
                  <option value="Personal Meeting">Personal In-Person Meeting</option>
                  <option value="Online Meeting">Online Video Meeting (Zoom/Meet)</option>
                  <option value="SMS">SMS Message</option>
                  <option value="LinkedIn">LinkedIn InMail</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Interaction Subject *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="e.g. Discussed technical delivery terms and commercial warranty"
                  value={formSubject}
                  onChange={(e) => setFormSubject(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Conversation Minutes / Discussion Notes *</label>
                <textarea
                  rows={4}
                  required
                  className="form-input"
                  placeholder="Detailed notes of what transpired during this interaction..."
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                />
              </div>

              <div className="modal-footer-row mt-4">
                <button type="button" className="btn-secondary" onClick={() => setIsLogModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-blue">
                  Save Communication
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
