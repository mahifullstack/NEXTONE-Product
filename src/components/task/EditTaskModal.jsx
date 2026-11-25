import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Calendar, User, Clock, AlertCircle, Paperclip, Save, CheckCircle2 } from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { USERS } from '../../data/users.js';

const BRAND = '#2E6FA0';

const CATEGORIES = [
  'General Operations',
  'Sales Outreach & Calls',
  'Client Meetings & Visits',
  'Documentation & Reporting',
  'Audit & Quality Inspection',
  'Payment Collection & Follow-up',
  'Compliance & Regulatory',
  'Training & Development'
];

export const EditTaskModal = ({ isOpen, onClose, task, onSave }) => {
  const navigate = useNavigate();
  const { users = USERS } = useTaskContext();

  // Instantly redirect to the unified Create/Edit form page if opened
  useEffect(() => {
    if (isOpen && task) {
      const taskId = task._id || task.id;
      if (taskId) {
        onClose?.();
        navigate(`/tasks/${taskId}/edit`);
      }
    }
  }, [isOpen, task, navigate, onClose]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [priority, setPriority] = useState('Medium');
  const [frequency, setFrequency] = useState('One-Time');
  const [dueDate, setDueDate] = useState('');
  const [attachmentRule, setAttachmentRule] = useState('Optional');
  const [status, setStatus] = useState('Pending');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Prefill whenever task prop changes or modal opens
  useEffect(() => {
    if (!task) return;

    setTitle(task.title || '');
    setDescription(task.description || '');

    // Determine assigned user ID with robust matching
    let doerId =
      task.doerId ||
      (typeof task.assignedTo === 'object' ? task.assignedTo?._id || task.assignedTo?.id : task.assignedTo) ||
      '';
    
    let matchedUser = users.find(u => (u.id || u._id) === doerId);
    if (!matchedUser) {
      const email = (typeof task.assignedTo === 'object' ? task.assignedTo?.email : null) || task.doerEmail;
      if (email) {
        matchedUser = users.find(u => u.email?.toLowerCase() === email.toLowerCase());
      }
    }
    if (!matchedUser) {
      const name = (typeof task.assignedTo === 'object' ? task.assignedTo?.name : null) || task.doerName;
      if (name) {
        matchedUser = users.find(u => u.name?.toLowerCase() === name.toLowerCase());
      }
    }
    setAssignedTo(matchedUser ? (matchedUser.id || matchedUser._id) : doerId);

    setCategory(task.category || CATEGORIES[0]);

    // Format priority with capital first letter
    const prio = task.priority ? task.priority.charAt(0).toUpperCase() + task.priority.slice(1).toLowerCase() : 'Medium';
    setPriority(['Urgent', 'High', 'Medium', 'Low'].includes(prio) ? prio : 'Medium');

    // Format frequency
    let rawFreq = task.frequency ? String(task.frequency).toLowerCase() : 'one-time';
    if (rawFreq === 'once' || rawFreq === 'one_time' || rawFreq === 'one-time') rawFreq = 'One-Time';
    else if (rawFreq === 'daily') rawFreq = 'Daily';
    else if (rawFreq === 'weekly') rawFreq = 'Weekly';
    else if (rawFreq === 'monthly') rawFreq = 'Monthly';
    else if (rawFreq === 'quarterly') rawFreq = 'Quarterly';
    else if (rawFreq === 'fourth_quarterly' || rawFreq === 'fourth-quarterly') rawFreq = 'Fourth-Quarterly';
    else if (rawFreq === 'yearly') rawFreq = 'Yearly';
    else rawFreq = 'One-Time';
    setFrequency(rawFreq);

    // Format due date to YYYY-MM-DD
    if (task.dueDate) {
      try {
        const d = new Date(task.dueDate);
        if (!isNaN(d.getTime())) {
          setDueDate(d.toISOString().slice(0, 10));
        } else {
          setDueDate(task.dueDate.slice(0, 10));
        }
      } catch {
        setDueDate(task.dueDate.slice(0, 10));
      }
    } else {
      const tomorrow = new Date(Date.now() + 86400000);
      setDueDate(tomorrow.toISOString().slice(0, 10));
    }

    // Attachment Rule
    const hasProof = task.attachmentRule?.toLowerCase() === 'compulsory' || task.requiresAttachment || task.isProofRequired;
    setAttachmentRule(hasProof ? 'Compulsory' : 'Optional');

    // Status
    setStatus(task.status || 'Pending');
    // remarks from backend is an array of objects with {text, ...}; extract latest text safely
    const rawRemarks = task.remarks;
    let remarksText = '';
    if (Array.isArray(rawRemarks) && rawRemarks.length > 0) {
      const last = rawRemarks[rawRemarks.length - 1];
      remarksText = typeof last === 'string' ? last : (last?.text || last?.note || '');
    } else if (typeof rawRemarks === 'string') {
      remarksText = rawRemarks;
    }
    setRemarks(remarksText);
  }, [task, isOpen, users]);

  if (!isOpen || !task) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    try {
      const origDueDateStr = task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : '';
      const isDateChanged = Boolean(origDueDateStr && dueDate && origDueDateStr !== dueDate);
      const currentRevCount = Number(task.revisionCount || (Array.isArray(task.revisions) ? task.revisions.length : (task.isRevised ? 1 : 0)));
      const newRevCount = isDateChanged ? currentRevCount + 1 : currentRevCount;

      const updatedData = {
        title: title.trim(),
        description: description.trim(),
        assignedTo,
        category,
        priority,
        frequency,
        dueDate,
        attachmentRule,
        requiresAttachment: attachmentRule === 'Compulsory',
        isProofRequired: attachmentRule === 'Compulsory',
        status,
        remarks: String(remarks || '').trim(),
        ...(isDateChanged ? {
          isRevised: true,
          revisionCount: newRevCount,
          revisedDate: dueDate,
          originalDueDate: task.originalDueDate || origDueDateStr
        } : {})
      };

      await onSave(task.id || task._id, updatedData);
      onClose();
    } catch (err) {
      console.error('Failed to save task edits:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const taskCode = task.code || `TSK-${(task.id || task._id || '').slice(-3).toUpperCase()}`;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        animation: 'fadeIn 0.15s ease-out'
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: 16,
          width: '100%',
          maxWidth: 620,
          maxHeight: '90vh',
          boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25), 0 0 0 1px rgba(226, 232, 240, 0.9)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 22px',
            borderBottom: '1px solid #eef2f6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            background: '#ffffff'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0 }}>
              Edit Task
            </h2>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 6,
                background: '#eef5fa',
                color: BRAND,
                border: '1px solid #deeaf4'
              }}
            >
              {taskCode}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              color: '#64748b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#f1f5f9';
              e.currentTarget.style.color = '#0f172a';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#f8fafc';
              e.currentTarget.style.color = '#64748b';
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
          <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Task Title */}
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 5 }}>
                Task Title <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter task title"
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#0f172a',
                  background: '#f8fafc',
                  outline: 'none',
                  transition: 'all 0.15s ease'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = BRAND;
                  e.currentTarget.style.background = '#ffffff';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = '#e2e8f0';
                  e.currentTarget.style.background = '#f8fafc';
                }}
              />
            </div>

            {/* Description */}
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 5 }}>
                Description & Instructions
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe deliverables and expectations..."
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  fontSize: 12.5,
                  color: '#0f172a',
                  background: '#f8fafc',
                  outline: 'none',
                  resize: 'vertical',
                  transition: 'all 0.15s ease'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = BRAND;
                  e.currentTarget.style.background = '#ffffff';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = '#e2e8f0';
                  e.currentTarget.style.background = '#f8fafc';
                }}
              />
            </div>

            {/* Assigned To & Category */}
            <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 5 }}>
                  Assigned Employee
                </label>
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 10px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: '#0f172a',
                    background: '#f8fafc',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Select Employee</option>
                  {users.map((u) => {
                    const uId = u.id || u._id;
                    const r = (u.backendRole || u.role || '').toLowerCase();
                    const roleLabel = (r === 'super_admin' || r === 'superadmin') ? 'Super Admin' : (r === 'admin' || r === 'company_admin') ? 'Admin' : r === 'owner' ? 'Company Owner' : r === 'hod' ? 'HOD' : (r === 'sales_manager' || r === 'manager') ? 'Manager' : u.roleLabel || 'Employee';
                    const desig = (typeof u.designation === 'object' ? u.designation?.designationName : u.designation) || u.designationName || roleLabel;
                    return (
                      <option key={uId} value={uId}>
                        {u.name} (Role: {roleLabel} • Designation: {desig})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 5 }}>
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 10px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: '#0f172a',
                    background: '#f8fafc',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Priority & Frequency */}
            <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 5 }}>
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 10px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: '#0f172a',
                    background: '#f8fafc',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="Urgent">Urgent (Highest)</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 5 }}>
                  Frequency
                </label>
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 10px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: '#0f172a',
                    background: '#f8fafc',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="One-Time">One-Time</option>
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Monthly">Monthly</option>
                  <option value="Quarterly">Quarterly</option>
                  <option value="Fourth-Quarterly">Fourth-Quarterly</option>
                  <option value="Yearly">Yearly</option>
                </select>
              </div>
            </div>

            {/* Due Date & Attachment Rule */}
            <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 5 }}>
                  Due Date
                </label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: '#0f172a',
                    background: '#f8fafc',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 5 }}>
                  Attachment Requirement
                </label>
                <select
                  value={attachmentRule}
                  onChange={(e) => setAttachmentRule(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 10px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: '#0f172a',
                    background: '#f8fafc',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="Optional">Optional (Not mandatory)</option>
                  <option value="Compulsory">Compulsory (Must upload proof)</option>
                </select>
              </div>
            </div>

            {/* Status & Remarks */}
            <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 5 }}>
                  Task Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 10px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: '#0f172a',
                    background: '#f8fafc',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Delayed">Delayed / Overdue</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 5 }}>
                  Remarks / Notes
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional audit notes"
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 12.5,
                    color: '#0f172a',
                    background: '#f8fafc',
                    outline: 'none'
                  }}
                />
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div
            style={{
              padding: '14px 22px',
              borderTop: '1px solid #eef2f6',
              background: '#f8fafc',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 10
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              style={{
                padding: '8px 16px',
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                background: '#ffffff',
                color: '#475569',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f1f5f9';
                e.currentTarget.style.color = '#0f172a';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#ffffff';
                e.currentTarget.style.color = '#475569';
              }}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting || !title.trim()}
              style={{
                padding: '8px 18px',
                borderRadius: 8,
                border: 'none',
                background: BRAND,
                color: '#ffffff',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: isSubmitting || !title.trim() ? 'not-allowed' : 'pointer',
                opacity: isSubmitting || !title.trim() ? 0.6 : 1,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 2px 6px rgba(46, 111, 160, 0.28)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                if (!isSubmitting && title.trim()) e.currentTarget.style.background = '#245a84';
              }}
              onMouseLeave={(e) => {
                if (!isSubmitting && title.trim()) e.currentTarget.style.background = BRAND;
              }}
            >
              <Save size={14} />
              <span>{isSubmitting ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
