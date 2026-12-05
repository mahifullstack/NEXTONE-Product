import React, { useState } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import { CheckCircle2, Calendar, ArrowRight, Clock, MessageSquare, Tag } from 'lucide-react';
import { CRM_MAIN_STAGES } from '../common/CrmPipeline.jsx';
import { FOLLOWUP_TYPES } from '../../../data/mockCrmData.js';

export const CompleteFollowupModal = ({ isOpen, onClose, followup }) => {
  const { completeFollowup, addToast } = useCrm();

  const [outcome, setOutcome] = useState('');
  const [notes, setNotes] = useState('');
  const [nextStage, setNextStage] = useState(followup?.stage || '');
  const [scheduleNext, setScheduleNext] = useState(false);
  const [nextDate, setNextDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });
  const [nextType, setNextType] = useState('Personal Meeting');
  const [nextRemarks, setNextRemarks] = useState('');

  if (!followup) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!outcome.trim()) {
      addToast('Please enter an outcome or discussion summary.', 'error');
      return;
    }

    completeFollowup(followup.id, {
      outcome,
      notes: notes || outcome,
      nextStage: nextStage !== followup.stage ? nextStage : undefined,
      nextFollowupDate: scheduleNext ? nextDate : undefined,
      nextFollowupType: scheduleNext ? nextType : undefined,
      nextRemarks: scheduleNext ? nextRemarks : undefined
    });

    onClose();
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
    <CrmModal isOpen={isOpen} onClose={onClose} title="" maxWidth={540}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid #e2e8f0', paddingBottom: 12 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 9,
              backgroundColor: '#ecfdf5',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <CheckCircle2 size={20} strokeWidth={2.4} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
              Mark Follow-up as Completed
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
              {followup.company} · {followup.type} ({followup.scheduledDate})
            </p>
          </div>
        </div>

        {/* Outcome Summary */}
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
            Interaction Outcome & Key Discussion Summary <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <textarea
            required
            rows={3}
            placeholder="e.g. Met procurement team; client agreed on sample specs and requested final quotation revision..."
            value={outcome}
            onChange={e => setOutcome(e.target.value)}
            style={{ ...inputStyle, resize: 'vertical' }}
          />
        </div>

        {/* Advance Lead Stage (Optional) */}
        <div style={{ padding: '12px 14px', backgroundColor: '#f8fafc', borderRadius: 9, border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, color: '#2E6FA0', fontSize: 12.5, fontWeight: 700 }}>
            <Tag size={14} />
            <span>Update Lead Stage (Optional)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 12, color: '#64748b' }}>Current: <b>{followup.stage}</b></span>
            <ArrowRight size={13} color="#94a3b8" />
            <select
              value={nextStage}
              onChange={e => setNextStage(e.target.value)}
              style={{ ...inputStyle, width: 'auto', flex: 1, cursor: 'pointer', fontWeight: 600 }}
            >
              {CRM_MAIN_STAGES.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Schedule Next Follow-up Checkbox & Subform */}
        <div style={{ padding: '12px 14px', backgroundColor: '#edf5fb', borderRadius: 9, border: '1px solid #c0d8ec' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 700, color: '#2E6FA0' }}>
            <input
              type="checkbox"
              checked={scheduleNext}
              onChange={e => setScheduleNext(e.target.checked)}
              style={{ accentColor: '#2E6FA0', width: 16, height: 16 }}
            />
            <span>Schedule Immediate Next Follow-up</span>
          </label>

          {scheduleNext && (
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 3 }}>Next Type</label>
                  <select
                    value={nextType}
                    onChange={e => setNextType(e.target.value)}
                    style={{ ...inputStyle, cursor: 'pointer' }}
                  >
                    {FOLLOWUP_TYPES.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 3 }}>Next Date</label>
                  <input
                    type="date"
                    value={nextDate}
                    onChange={e => setNextDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 3 }}>Next Agenda</label>
                <input
                  type="text"
                  placeholder="e.g. Present updated commercial proposal"
                  value={nextRemarks}
                  onChange={e => setNextRemarks(e.target.value)}
                  style={inputStyle}
                />
              </div>
            </div>
          )}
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
              backgroundColor: '#059669',
              color: '#ffffff',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(5,150,105,0.25)'
            }}
          >
            <CheckCircle2 size={14} />
            <span>Mark Completed</span>
          </button>
        </div>

      </form>
    </CrmModal>
  );
};
