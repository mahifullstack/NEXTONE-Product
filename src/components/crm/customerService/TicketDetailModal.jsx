import React, { useState, useEffect } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import { Headphones, CheckCircle2, AlertTriangle, User, MessageSquare, Check, Plus, Clock } from 'lucide-react';
import { CrmStatusBadge } from '../common/CrmStatusBadge.jsx';

export const TicketDetailModal = ({ isOpen, onClose, ticket }) => {
  const { updateTicketStatus, addTicketActivityLog, addTicketSubTask, addToast } = useCrm();

  const [status, setStatus] = useState('Open');
  const [resolutionNote, setResolutionNote] = useState('');
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'logs' | 'subtasks'

  useEffect(() => {
    if (ticket) {
      setStatus(ticket.status || 'Open');
      setResolutionNote(ticket.resolutionNotes || '');
    }
  }, [ticket]);

  if (!ticket) return null;

  const handleUpdate = async (e) => {
    e.preventDefault();
    await updateTicketStatus(ticket.id, status, resolutionNote.trim() || undefined);
    if (resolutionNote.trim()) {
      await addTicketActivityLog(ticket.id, resolutionNote.trim());
    }
    onClose();
  };

  const handleAddSubtask = (e) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    addTicketSubTask(ticket.id, newSubtaskTitle.trim());
    setNewSubtaskTitle('');
  };

  const inputStyle = {
    width: '100%',
    padding: '8px 12px',
    borderRadius: 7,
    border: '1.5px solid #cbd5e1',
    backgroundColor: '#ffffff',
    fontSize: 13,
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box'
  };

  const logs = ticket.activityLogs || [];
  const subTasks = ticket.subTasks || [];

  return (
    <CrmModal isOpen={isOpen} onClose={onClose} title="" maxWidth={640}>
      <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                backgroundColor: '#edf5fb',
                color: '#2E6FA0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Headphones size={20} strokeWidth={2.4} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 800, color: '#0f172a' }}>
                  {ticket.id} — {ticket.complaint || ticket.title || ticket.issue}
                </h2>
                <CrmStatusBadge status={status} />
              </div>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                Customer: <b style={{ color: '#0f172a' }}>{ticket.customer || ticket.company}</b> · Order: <b>{ticket.orderId || 'Direct Service'}</b>
              </p>
            </div>
          </div>
        </div>

        {/* Tab selection for rich sub-features */}
        <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', gap: 8, paddingBottom: 4 }}>
          {[
            { id: 'overview', label: 'Ticket Overview & SLA' },
            { id: 'subtasks', label: `Sub-Tasks (${subTasks.length})` },
            { id: 'logs', label: `Activity Audit Logs (${logs.length})` }
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: activeTab === tab.id ? '2px solid #2E6FA0' : '2px solid transparent',
                padding: '6px 12px',
                fontSize: 12.5,
                fontWeight: activeTab === tab.id ? 700 : 500,
                color: activeTab === tab.id ? '#2E6FA0' : '#64748b',
                cursor: 'pointer'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Complaint Description */}
            <div style={{ backgroundColor: '#f8fafc', padding: '12px 14px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Description & SLA Details</span>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#334155', lineHeight: 1.4 }}>
                {ticket.description || 'Customer logged service request for quality/spec verification.'}
              </p>
              <div style={{ marginTop: 8, fontSize: 11.5, color: '#64748b', display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                <span>Assigned: <b style={{ color: '#0f172a' }}>{ticket.assignedTo || ticket.assignedPerson || 'Service Team'}</b></span>
                <span>Priority: <b style={{ color: ticket.priority === 'High' || ticket.priority === 'Critical' ? '#dc2626' : '#b45309' }}>{ticket.priority || 'Medium'}</b></span>
                <span>Logged Date: <b style={{ color: '#0f172a' }}>{ticket.complaintDate || 'Recent'}</b></span>
              </div>
            </div>

            {/* Quick Status Buttons */}
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 6, textTransform: 'uppercase' }}>
                Change SLA Status
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                {[
                  { value: 'Open', label: 'Open' },
                  { value: 'In Progress', label: 'In Progress' },
                  { value: 'Resolution in Progress', label: 'Resolving' },
                  { value: 'Closed', label: 'Close / Solved' }
                ].map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStatus(opt.value)}
                    style={{
                      padding: '7px 8px',
                      borderRadius: 7,
                      border: status === opt.value ? '2px solid #2E6FA0' : '1px solid #cbd5e1',
                      backgroundColor: status === opt.value ? '#edf5fb' : '#ffffff',
                      color: status === opt.value ? '#2E6FA0' : '#475569',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'center'
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Resolution Notes */}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                Resolution Note / Action Taken
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Dispatched replacement seal kit; client verified functioning on site..."
                value={resolutionNote}
                onChange={e => setResolutionNote(e.target.value)}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>
          </div>
        )}

        {/* Tab 2: Sub-tasks */}
        {activeTab === 'subtasks' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                placeholder="Add internal checklist item (e.g. Test valve pressure)..."
                value={newSubtaskTitle}
                onChange={e => setNewSubtaskTitle(e.target.value)}
                style={{ ...inputStyle, flex: 1 }}
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                style={{
                  padding: '8px 14px',
                  borderRadius: 7,
                  border: 'none',
                  backgroundColor: '#2E6FA0',
                  color: '#ffffff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                + Add
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 200, overflowY: 'auto' }}>
              {subTasks.length === 0 ? (
                <div style={{ fontSize: 12.5, color: '#94a3b8', fontStyle: 'italic', textAlign: 'center', padding: '16px 0' }}>
                  No subtasks logged. Add checklist items above.
                </div>
              ) : (
                subTasks.map((st, idx) => (
                  <div
                    key={st.id || idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 12px',
                      backgroundColor: '#f8fafc',
                      borderRadius: 6,
                      border: '1px solid #e2e8f0'
                    }}
                  >
                    <CheckCircle2 size={16} color={st.done ? '#059669' : '#cbd5e1'} />
                    <span style={{ fontSize: 12.5, color: st.done ? '#64748b' : '#1e293b', textDecoration: st.done ? 'line-through' : 'none' }}>
                      {st.title}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Activity Logs */}
        {activeTab === 'logs' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 240, overflowY: 'auto' }}>
            {logs.length === 0 ? (
              <div style={{ fontSize: 12.5, color: '#94a3b8', fontStyle: 'italic', textAlign: 'center', padding: '20px 0' }}>
                No activity logs recorded yet.
              </div>
            ) : (
              logs.map((log, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 6,
                    backgroundColor: '#f8fafc',
                    borderLeft: '3px solid #2E6FA0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#64748b' }}>
                    <span style={{ fontWeight: 700, color: '#0f172a' }}>{log.author || 'Service Desk'}</span>
                    <span>{log.timestamp ? new Date(log.timestamp).toLocaleString() : 'Recent'}</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: '#334155' }}>{log.note}</div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid #e2e8f0', paddingTop: 10 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 12.5,
              fontWeight: 600,
              color: '#475569',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 20px',
              borderRadius: 7,
              border: 'none',
              backgroundColor: '#2E6FA0',
              color: '#ffffff',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(46,111,160,0.25)'
            }}
          >
            <Check size={14} />
            <span>Save & Synchronize</span>
          </button>
        </div>

      </form>
    </CrmModal>
  );
};

export default TicketDetailModal;
