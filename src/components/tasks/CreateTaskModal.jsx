import React, { useState } from 'react';
import { X } from 'lucide-react';
import { DOER_LIST } from '../../data/mockTasks.js';

export const CreateTaskModal = ({ isOpen, onClose, onCreateTask }) => {
  const [taskTitle, setTaskTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedDoerName, setAssignedDoerName] = useState(DOER_LIST[0].name);
  const [category, setCategory] = useState('Operations');
  const getMinDateTime = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const h = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${d}T${h}:${min}`;
  };

  const [dueDate, setDueDate] = useState(() => {
    const now = new Date();
    const d = new Date();
    d.setHours(d.getHours() + 1, 0, 0, 0);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const h = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${day}T${h}:${min}`;
  });
  const [priority, setPriority] = useState('Medium');
  const [frequency, setFrequency] = useState('Once');
  const [attachmentRule, setAttachmentRule] = useState('Compulsory');
  const [remarks, setRemarks] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    if (new Date(dueDate) < new Date()) {
      alert('Due date and time cannot be in the past. Please select an upcoming date and time.');
      return;
    }

    const assignedPerson = DOER_LIST.find((u) => u.name === assignedDoerName) || DOER_LIST[0];

    const nowFormatted = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const dueFormatted = dueDate.replace('T', ' ');

    onCreateTask({
      taskTitle,
      description,
      assignedPerson,
      createdDate: nowFormatted,
      dueDate: dueFormatted,
      priority,
      status: 'Pending',
      frequency,
      attachmentRule,
      proofAttached: false,
      remarks,
      category,
    });

    onClose();
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-window">
        <div className="modal-header">
          <div>
            <h3 className="modal-heading">Create New Task</h3>
            <p className="modal-subheading">Fill in task parameters and assign to team member</p>
          </div>
          <button className="modal-close-btn" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label className="form-label">Task Title *</label>
            <input
              type="text"
              required
              placeholder="Enter brief task title"
              value={taskTitle || ''}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="form-control"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Work Description / Instructions</label>
            <textarea
              rows={3}
              placeholder="Describe work to be done and required checklist"
              value={description || ''}
              onChange={(e) => setDescription(e.target.value)}
              className="form-control textarea"
            />
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Assign To *</label>
              <select
                value={assignedDoerName || ''}
                onChange={(e) => setAssignedDoerName(e.target.value)}
                className="form-control"
              >
                {DOER_LIST.map((user) => (
                  <option key={user.id} value={user.name}>
                    {user.name} ({user.department})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Department / Category</label>
              <select
                value={category || 'Operations'}
                onChange={(e) => setCategory(e.target.value)}
                className="form-control"
              >
                <option value="Operations">Operations</option>
                <option value="Quality & Maintenance">Quality & Maintenance</option>
                <option value="Production">Production</option>
                <option value="Accounts">Accounts</option>
                <option value="Procurement">Procurement</option>
                <option value="Dispatch">Dispatch</option>
                <option value="Administration">Administration</option>
              </select>
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Due Date & Time *</label>
              <input
                type="datetime-local"
                required
                min={getMinDateTime()}
                value={dueDate || ''}
                onChange={(e) => setDueDate(e.target.value)}
                className="form-control"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Priority</label>
              <select
                value={priority || 'Medium'}
                onChange={(e) => setPriority(e.target.value)}
                className="form-control"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Frequency Rule</label>
              <select
                value={frequency || 'Once'}
                onChange={(e) => setFrequency(e.target.value)}
                className="form-control"
              >
                <option value="Once">Once (One-time)</option>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Yearly">Yearly</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Proof Requirement</label>
              <select
                value={attachmentRule || 'Compulsory'}
                onChange={(e) => setAttachmentRule(e.target.value)}
                className="form-control"
              >
                <option value="Compulsory">Compulsory (Document required to complete)</option>
                <option value="Optional">Optional (Not mandatory)</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Remarks</label>
            <input
              type="text"
              placeholder="Any specific note or instruction"
              value={remarks || ''}
              onChange={(e) => setRemarks(e.target.value)}
              className="form-control"
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary-modal">
              Save & Assign Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
