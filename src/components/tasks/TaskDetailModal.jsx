import React from 'react';
import { X, Clock, User, CheckCircle2, Paperclip, FileText } from 'lucide-react';

export const TaskDetailModal = ({ task, isOpen, onClose }) => {
  if (!isOpen || !task) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal-window">
        <div className="modal-header">
          <div className="modal-title-wrap">
            <span className="modal-badge-id">{task.id}</span>
            <h3 className="modal-heading">{task.taskTitle}</h3>
          </div>
          <button className="modal-close-btn" onClick={onClose} type="button">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body detail-view">
          {/* Status & Priority Row */}
          <div className="detail-status-strip">
            <div className="status-item">
              <span className="detail-label">Status</span>
              <span className={`status-pill ${task.status.toLowerCase().replace(' ', '-')}`}>
                {task.status}
              </span>
            </div>
            <div className="status-item">
              <span className="detail-label">Priority</span>
              <span className={`priority-pill priority-${task.priority.toLowerCase()}`}>
                {task.priority}
              </span>
            </div>
            <div className="status-item">
              <span className="detail-label">Frequency</span>
              <span className="detail-badge-neutral">{task.frequency}</span>
            </div>
            <div className="status-item">
              <span className="detail-label">Proof Requirement</span>
              <span className={`proof-badge ${task.attachmentRule.toLowerCase()}`}>
                {task.attachmentRule}
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="detail-section">
            <h4 className="detail-section-title">
              <FileText size={16} /> Work Description & Instructions
            </h4>
            <p className="detail-text">{task.description || 'No detailed instructions provided.'}</p>
          </div>

          {/* Assigned Person */}
          <div className="detail-section">
            <h4 className="detail-section-title">
              <User size={16} /> Assigned Employee
            </h4>
            <div className="assignee-card">
              <div 
                className="assignee-avatar-lg-badge"
                style={{
                  backgroundColor: '#eff6ff',
                  color: '#1d4ed8',
                  border: '1px solid #bfdbfe',
                }}
              >
                {task.assignedPerson.name ? task.assignedPerson.name.split(' ').map(p => p[0]).slice(0, 2).join('') : 'TM'}
              </div>
              <div className="assignee-details">
                <span className="assignee-name-lg">{task.assignedPerson.name}</span>
                <span className="assignee-role-lg">{task.assignedPerson.role} • {task.assignedPerson.department}</span>
                <span className="assignee-email-lg">{task.assignedPerson.email}</span>
              </div>
              <div className="assignee-doer-score-badge">
                <span className="score-num">{task.assignedPerson.doerScore}%</span>
                <span className="score-sub">Doer Score</span>
              </div>
            </div>
          </div>

          {/* Timelines */}
          <div className="detail-section">
            <h4 className="detail-section-title">
              <Clock size={16} /> Timelines & SLA
            </h4>
            <div className="timeline-grid">
              <div className="timeline-box">
                <span className="time-lbl">Created On:</span>
                <span className="time-val">{task.createdDate}</span>
              </div>
              <div className="timeline-box">
                <span className="time-lbl">Due Date:</span>
                <span className="time-val highlight">{task.dueDate}</span>
              </div>
              {task.completedDate && (
                <div className="timeline-box">
                  <span className="time-lbl">Completed On:</span>
                  <span className="time-val success">{task.completedDate}</span>
                </div>
              )}
            </div>
          </div>

          {Boolean(task.proofAttached || (Array.isArray(task.attachments) && task.attachments.length > 0)) && (
            <div className="detail-section">
              <h4 className="detail-section-title">
                <Paperclip size={16} /> Attached Proof & Deliverable Files
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(() => {
                  const raw = (task.attachments && task.attachments.length > 0) ? task.attachments : [{
                    name: task.proofFileName || 'completion_proof_document.pdf',
                    fileUrl: task.proofFileUrl
                  }];
                  const seen = new Set();
                  const uniqueList = [];
                  for (const a of raw) {
                    const k = (a.originalName || a.name || a.fileName || a.fileUrl || 'proof').trim().toLowerCase();
                    if (!seen.has(k)) {
                      seen.add(k);
                      uniqueList.push(a);
                    }
                  }
                  return uniqueList;
                })().map((att, idx) => {
                  const aName = att.originalName || att.name || att.fileName || task.proofFileName || 'attachment.pdf';
                  const aUrl = att.fileUrl || att.url || task.proofFileUrl;
                  const isCloud = att.isCloudinary || (aUrl && aUrl.includes('cloudinary'));
                  return (
                    <div key={idx} className="proof-attachment-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Paperclip size={16} className="proof-icon" />
                        <div className="proof-name-wrap">
                          <span className="proof-name" style={{ fontWeight: 600 }}>{aName}</span>
                          <span className="proof-meta">
                            {isCloud ? 'Cloud Verified Attachment (Cloudinary)' : 'Verified Digital Submission'}
                          </span>
                        </div>
                      </div>
                      {aUrl && (
                        <a
                          href={aUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-view-proof"
                          style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          View / Download
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Completion Notes */}
          {task.completionNotes && (
            <div className="detail-section">
              <h4 className="detail-section-title">
                <CheckCircle2 size={16} /> Completion Remarks & Findings
              </h4>
              <p className="detail-text highlighted">{task.completionNotes}</p>
            </div>
          )}

          {/* Remarks */}
          {task.remarks && (
            <div className="detail-section">
              <h4 className="detail-section-title">Initial Remarks</h4>
              <p className="detail-text">{task.remarks}</p>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-cancel" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
