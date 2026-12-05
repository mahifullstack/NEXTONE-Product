import React, { useState } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import { LifeBuoy, Plus, CheckCircle, Clock, User, MessageSquare } from 'lucide-react';
import { CrmStatusBadge } from '../common/CrmStatusBadge.jsx';

export const TicketDetailModal = ({ isOpen, onClose, ticket }) => {
  const { addTicketActivityLog, addTicketSubTask, updateTicketStatus, addToast } = useCrm();

  const [newLogNote, setNewLogNote] = useState('');
  const [newSubTaskTitle, setNewSubTaskTitle] = useState('');
  const [subTaskAssignee, setSubTaskAssignee] = useState('');

  if (!ticket) return null;

  const handleAddLog = (e) => {
    e.preventDefault();
    if (!newLogNote.trim()) {
      addToast('Activity note cannot be empty.', 'error');
      return;
    }
    addTicketActivityLog(ticket.id, newLogNote);
    setNewLogNote('');
  };

  const handleAddSubTask = (e) => {
    e.preventDefault();
    if (!newSubTaskTitle.trim()) {
      addToast('Sub-task title cannot be empty.', 'error');
      return;
    }
    addTicketSubTask(ticket.id, newSubTaskTitle, subTaskAssignee);
    setNewSubTaskTitle('');
    setSubTaskAssignee('');
  };

  return (
    <CrmModal isOpen={isOpen} onClose={onClose} title={`Ticket #${ticket.id} — ${ticket.customer}`} maxWidth={680}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        
        {/* Header Summary */}
        <div
          style={{
            padding: '14px 16px',
            backgroundColor: '#f8fafc',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>{ticket.complaint}</span>
              <CrmStatusBadge status={ticket.status} />
              <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 4, backgroundColor: ticket.priority === 'High' ? '#fee2e2' : '#fef3c7', color: ticket.priority === 'High' ? '#dc2626' : '#b45309' }}>
                {ticket.priority} Priority
              </span>
            </div>
            <div style={{ fontSize: 12, color: '#64748b' }}>
              Customer: <b>{ticket.customer}</b> • Order: <b>{ticket.orderId || 'Direct'}</b> • Assigned: <b>{ticket.assignedTo}</b>
            </div>
          </div>

          {/* Quick Status Buttons */}
          <div style={{ display: 'flex', gap: 6 }}>
            {['In Progress', 'Resolved', 'Closed'].map(st => (
              <button
                key={st}
                type="button"
                onClick={() => updateTicketStatus(ticket.id, st)}
                style={{
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: ticket.status === st ? '1.5px solid #2E6FA0' : '1px solid #cbd5e1',
                  backgroundColor: ticket.status === st ? '#eef5fa' : '#ffffff',
                  color: ticket.status === st ? '#2E6FA0' : '#475569',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Mark {st}
              </button>
            ))}
          </div>
        </div>

        {/* Description */}
        <div>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 4 }}>
            Customer Problem Statement
          </div>
          <p style={{ margin: 0, fontSize: 13, color: '#334155', backgroundColor: '#ffffff', padding: '10px 14px', borderRadius: 8, border: '1px solid #e2e8f0', lineHeight: 1.5 }}>
            {ticket.description || 'No detailed description provided.'}
          </p>
        </div>

        {/* CRM Sub-Tasks Section (Isolated from Task Management) */}
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px', backgroundColor: '#ffffff' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                CRM Ticket Sub-Tasks (CRM-Internal Resolution Steps)
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                Strictly internal to this CRM ticket; isolated from global task manager
              </div>
            </div>
          </div>

          {/* Sub-tasks list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
            {(ticket.subTasks || []).map(st => (
              <div
                key={st.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  borderRadius: 6,
                  backgroundColor: '#f8fafc',
                  border: '1px solid #eef5fa',
                  fontSize: 12.5
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: st.status === 'Completed' ? '#10b981' : '#f59e0b' }} />
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{st.title}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#64748b' }}>
                  <span>Assignee: <b>{st.assignedTo}</b></span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 4, backgroundColor: st.status === 'Completed' ? '#ecfdf5' : '#fffbeb', color: st.status === 'Completed' ? '#059669' : '#b45309' }}>
                    {st.status}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Add Sub-task form */}
          <form onSubmit={handleAddSubTask} style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr auto', gap: 8 }}>
            <input
              type="text"
              required
              placeholder="e.g. Dispatch replacement seal kit..."
              value={newSubTaskTitle}
              onChange={e => setNewSubTaskTitle(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12 }}
            />
            <input
              type="text"
              placeholder="Assignee (e.g. QC Eng)"
              value={subTaskAssignee}
              onChange={e => setSubTaskAssignee(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12 }}
            />
            <button
              type="submit"
              style={{
                padding: '6px 12px',
                borderRadius: 6,
                backgroundColor: '#2E6FA0',
                color: '#ffffff',
                border: 'none',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              + Add Step
            </button>
          </form>
        </div>

        {/* Activity Logs Timeline */}
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px', backgroundColor: '#ffffff' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 10 }}>
            Activity Logs & Investigation History
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 180, overflowY: 'auto', marginBottom: 12 }}>
            {(ticket.activityLogs || []).map((log, i) => (
              <div key={i} style={{ padding: '8px 12px', borderRadius: 6, backgroundColor: '#f8fafc', borderLeft: '3px solid #2E6FA0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#64748b', marginBottom: 2 }}>
                  <span style={{ fontWeight: 700, color: '#0f172a' }}>{log.user}</span>
                  <span>{new Date(log.timestamp).toLocaleString('en-IN')}</span>
                </div>
                <div style={{ fontSize: 12.5, color: '#334155' }}>{log.note}</div>
              </div>
            ))}
          </div>

          {/* Add Log Form */}
          <form onSubmit={handleAddLog} style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              required
              placeholder="Add investigation progress note or client update..."
              value={newLogNote}
              onChange={e => setNewLogNote(e.target.value)}
              style={{ flex: 1, padding: '7px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12 }}
            />
            <button
              type="submit"
              style={{
                padding: '7px 16px',
                borderRadius: 6,
                backgroundColor: '#0f172a',
                color: '#ffffff',
                border: 'none',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Post Log
            </button>
          </form>
        </div>

      </div>
    </CrmModal>
  );
};

export default TicketDetailModal;
