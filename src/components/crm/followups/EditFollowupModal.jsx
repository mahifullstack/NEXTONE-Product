import React, { useState, useEffect } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { CrmConfirmDialog } from '../common/CrmConfirmDialog.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import { FOLLOWUP_TYPES } from '../../../data/mockCrmData.js';
import { Edit3, Check, Trash2, Paperclip } from 'lucide-react';

// Safely convert a value that might be a plain object (e.g. populated MongoDB ref) to a string
const safeStr = (val, fallback = '') => {
  if (!val) return fallback;
  if (typeof val === 'string') return val;
  if (typeof val === 'number') return String(val);
  if (typeof val === 'object') return val.name || val.label || val.title || val._id || fallback;
  return fallback;
};

export const EditFollowupModal = ({ isOpen, onClose, followup }) => {
  const { updateFollowup, deleteFollowup, addToast } = useCrm();

  const [type, setType] = useState('Personal Meeting');
  const [scheduledDate, setScheduledDate] = useState('');
  const [remarks, setRemarks] = useState('');
  const [status, setStatus] = useState('Scheduled');
  const [attachmentName, setAttachmentName] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (followup) {
      setType(safeStr(followup.type, 'Personal Meeting'));
      setScheduledDate(safeStr(followup.scheduledDate, ''));
      setRemarks(safeStr(followup.remarks, ''));
      setStatus(safeStr(followup.status, 'Scheduled'));
      setAttachmentName(safeStr(followup.attachment, ''));
    }
  }, [followup]);

  if (!followup) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!scheduledDate) {
      addToast('Scheduled date is mandatory.', 'error');
      return;
    }

    updateFollowup(followup.id || followup._id, {
      type,
      scheduledDate,
      remarks,
      status,
      attachment: attachmentName || null,
    });

    onClose();
  };

  const handleDelete = () => {
    setShowDeleteConfirm(true);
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

  return (
    <CrmModal isOpen={isOpen} onClose={onClose} title="" maxWidth={560}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 9,
                backgroundColor: '#edf5fb',
                color: '#2E6FA0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Edit3 size={18} strokeWidth={2.4} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
                Edit & Reschedule Follow-up
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                {safeStr(followup.company, 'Customer')} · Contact: {safeStr(followup.contactPerson, 'Key Contact')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDelete}
            style={{
              background: 'none',
              border: 'none',
              color: '#dc2626',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <Trash2 size={13} />
            <span>Delete</span>
          </button>
        </div>

        {/* Status & Type */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
              Status
            </label>
            <select
              value={status}
              onChange={e => setStatus(e.target.value)}
              style={{ ...inputStyle, cursor: 'pointer', fontWeight: 600 }}
            >
              <option value="Scheduled">Scheduled (Active)</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
              Follow-up Type
            </label>
            <select
              value={type}
              onChange={e => setType(e.target.value)}
              style={{ ...inputStyle, cursor: 'pointer' }}
            >
              {FOLLOWUP_TYPES.map(ft => (
                <option key={ft} value={ft}>{ft}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Scheduled Date */}
        <div>
          <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
            Scheduled Date *
          </label>
          <input
            type="date"
            required
            value={scheduledDate}
            onChange={e => setScheduledDate(e.target.value)}
            style={inputStyle}
          />
        </div>

        {/* Remarks / Discussion Notes */}
        <div>
          <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
            Discussion Agenda & Notes
          </label>
          <textarea
            rows={3}
            value={remarks}
            onChange={e => setRemarks(e.target.value)}
            style={{ ...inputStyle, resize: 'vertical' }}
          />
        </div>

        {/* Attachment */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 12px',
              borderRadius: 6,
              backgroundColor: '#ffffff',
              border: '1px solid #cbd5e1',
              fontSize: 11.5,
              fontWeight: 600,
              color: '#475569',
              cursor: 'pointer'
            }}
          >
            <Paperclip size={12} />
            <span>Attachment</span>
            <input
              type="file"
              style={{ display: 'none' }}
              onChange={e => {
                if (e.target.files?.[0]) setAttachmentName(e.target.files[0].name);
              }}
            />
          </label>
          <span style={{ fontSize: 11.5, color: '#64748b' }}>
            {attachmentName || 'No document attached'}
          </span>
        </div>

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
            <span>Update Follow-up</span>
          </button>
        </div>

      </form>

      {/* Delete Confirmation Modal */}
      <CrmConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={async () => {
          setIsDeleting(true);
          try {
            await deleteFollowup(followup.id || followup._id);
            setShowDeleteConfirm(false);
            onClose();
          } finally {
            setIsDeleting(false);
          }
        }}
        title="Delete Follow-up"
        itemName={`${safeStr(followup.type, 'Follow-up')} — ${safeStr(followup.company, 'Customer')}`}
        message="Are you sure you want to delete this scheduled follow-up?"
        confirmText="Delete Follow-up"
        cancelText="Cancel"
        type="danger"
        isLoading={isDeleting}
      />
    </CrmModal>
  );
};
