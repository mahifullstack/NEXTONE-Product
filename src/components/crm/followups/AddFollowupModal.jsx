import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import { FOLLOWUP_TYPES } from '../../../data/mockCrmData.js';
import { CRM_MAIN_STAGES } from '../common/CrmPipeline.jsx';
import {
  MapPin, RefreshCw, Check, ChevronDown,
  Phone, Calendar, MessageSquare, Activity,
  TrendingUp, Paperclip, User, X, Upload
} from 'lucide-react';

const OUTCOMES = [
  'Meeting / Discussion Completed',
  'Demo Presented',
  'Sample Provided',
  'Quotation Shared',
  'Order Confirmed',
  'Payment Received',
  'Follow-up Scheduled',
  'Not Interested',
  'Call Not Answered',
  'Site Visit Done',
  'Other',
];

const focus = (e) => {
  e.currentTarget.style.borderColor = '#2E6FA0';
  e.currentTarget.style.boxShadow = '0 0 0 3px rgba(46,111,160,0.12)';
};
const blur = (e) => {
  e.currentTarget.style.borderColor = '#e2e8f0';
  e.currentTarget.style.boxShadow = 'none';
};

const FieldLabel = ({ icon: Icon, label, required, badge }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 5 }}>
    {Icon && <Icon size={12} color="#64748b" />}
    <span style={{
      fontSize: 11,
      fontWeight: 700,
      color: '#475569',
      textTransform: 'uppercase',
      letterSpacing: '0.05em'
    }}>
      {label}
      {required && <span style={{ color: '#ef4444', marginLeft: 2 }}>*</span>}
    </span>
    {badge && (
      <span style={{
        fontSize: 9.5,
        fontWeight: 700,
        color: '#dc2626',
        backgroundColor: '#fff1f2',
        border: '1px solid #fecaca',
        borderRadius: 4,
        padding: '1px 5px',
        marginLeft: 'auto'
      }}>
        {badge}
      </span>
    )}
  </div>
);

const inputCss = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: 8,
  border: '1.5px solid #e2e8f0',
  backgroundColor: '#ffffff',
  fontSize: 13,
  color: '#0f172a',
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
  transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
};

const selectCss = {
  ...inputCss,
  padding: '9px 36px 9px 12px',
  appearance: 'none',
  WebkitAppearance: 'none',
  cursor: 'pointer',
  fontWeight: 500,
};

const SectionTitle = ({ children }) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: 8,
    marginTop: 4, marginBottom: 0
  }}>
    <div style={{ flex: 1, height: 1, backgroundColor: '#f1f5f9' }} />
    <span style={{
      fontSize: 10, fontWeight: 800, color: '#94a3b8',
      textTransform: 'uppercase', letterSpacing: '0.08em',
      whiteSpace: 'nowrap'
    }}>{children}</span>
    <div style={{ flex: 1, height: 1, backgroundColor: '#f1f5f9' }} />
  </div>
);

const CLOSED_STAGES = ['not qualified', 'unqualified', 'not interested', 'lost', 'lead lost', 'closed lost'];
export const isFollowupDisabledForStage = (stage) => {
  if (!stage) return false;
  return CLOSED_STAGES.includes(String(stage).toLowerCase().trim());
};

export const AddFollowupModal = ({ isOpen, onClose, defaultLead = null }) => {
  const { leads, addFollowup, addToast } = useCrm();
  const fileInputRef = useRef(null);

  const eligibleLeads = useMemo(() => {
    return (leads || []).filter(l => !isFollowupDisabledForStage(l.stage));
  }, [leads]);

  const [leadId, setLeadId] = useState(defaultLead ? (defaultLead.id || defaultLead._id) : (eligibleLeads[0]?.id || eligibleLeads[0]?._id || ''));
  const [followUpMode, setFollowUpMode] = useState('schedule'); // 'schedule' | 'completed'
  const [type, setType] = useState('Personal Meeting');
  const [outcome, setOutcome] = useState('Meeting / Discussion Completed');
  const [nextFollowupDate, setNextFollowupDate] = useState(() =>
    new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0]
  );
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stageChange, setStageChange] = useState('');
  const [attachment, setAttachment] = useState(null);

  useEffect(() => {
    if (defaultLead?.id || defaultLead?._id) setLeadId(defaultLead.id || defaultLead._id);
    else if (eligibleLeads.length > 0 && !leadId) setLeadId(eligibleLeads[0].id || eligibleLeads[0]._id);
  }, [defaultLead, eligibleLeads, leadId]);

  const selectedLead = leads.find(l => (l.id || l._id) === leadId) || defaultLead;
  const isLeadClosed = isFollowupDisabledForStage(selectedLead?.stage);
  const isOther = type === 'Other';
  const isCompletedMode = followUpMode === 'completed';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLeadClosed) {
      addToast(`Follow-ups cannot be scheduled or taken for leads in '${selectedLead?.stage}' stage.`, 'error');
      return;
    }
    if (isOther && !remarks.trim()) {
      addToast('Remarks are mandatory when follow-up type is "Other".', 'error');
      return;
    }
    if (!attachment) {
      addToast('Attachment (Meeting photo, Document or Proof) is compulsory for all follow-ups.', 'error');
      return;
    }
    setIsSubmitting(true);
    try {
      await addFollowup({
        leadId,
        customerId: selectedLead?._id || leadId,
        customer_id: selectedLead?._id || leadId,
        company: selectedLead?.company || 'Customer',
        contactPerson: selectedLead?.contactPerson1 || selectedLead?.contactPerson || 'Representative',
        mobile: selectedLead?.mobile || selectedLead?.phone || '',
        type,
        follow_up_type: type,
        status: isCompletedMode ? 'Completed' : 'Scheduled',
        outcome: isCompletedMode ? (outcome || 'Meeting / Discussion Completed') : '',
        completionNotes: isCompletedMode ? (remarks || outcome) : '',
        scheduledDate: nextFollowupDate,
        nextFollowupDate,
        next_follow_up_date: nextFollowupDate,
        remarks: remarks || (isCompletedMode ? outcome : 'Scheduled customer follow-up'),
        stage: selectedLead?.stage || 'Qualified',
        stage_change: stageChange,
        attachment: attachment,
      });
      onClose();
      setRemarks('');
      setOutcome('Meeting / Discussion Completed');
      setStageChange('');
      setAttachment(null);
    } catch (err) {
      console.error('Follow-up schedule error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <CrmModal isOpen={isOpen} onClose={onClose} title="Log Customer Follow-up" maxWidth={560}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>

        {/* ── SECTION: Customer ── */}
        <SectionTitle>Customer Details</SectionTitle>
        <div style={{ marginTop: 10, marginBottom: 14 }}>
          <FieldLabel icon={User} label="Customer / Lead" required />
          <div style={{ position: 'relative' }}>
            <select
              value={leadId}
              onChange={e => setLeadId(e.target.value)}
              style={selectCss}
              onFocus={focus} onBlur={blur}
            >
              {(eligibleLeads.length > 0 ? eligibleLeads : leads).map(l => (
                <option key={l.id || l._id} value={l.id || l._id}>
                  {l.company || l.companyName} — {l.contactPerson1 || l.contactPerson || 'Contact'} ({l.stage || 'Lead'})
                </option>
              ))}
            </select>
            <ChevronDown size={15} style={{ position: 'absolute', right: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#94a3b8' }} />
          </div>
        </div>

        {isLeadClosed && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '10px 12px', borderRadius: 8, marginBottom: 12,
            backgroundColor: '#fef2f2', border: '1.5px solid #fecaca',
            color: '#dc2626', fontSize: 12, fontWeight: 700
          }}>
            <span>🚫 Follow-ups cannot be scheduled or taken for leads in <b>'{selectedLead?.stage}'</b> stage.</span>
          </div>
        )}

        {/* ── SECTION: Follow-up Info ── */}
        <SectionTitle>Follow-up Information</SectionTitle>

        {/* Follow-up Mode Switcher */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
          marginTop: 10,
          marginBottom: 12,
          padding: 3,
          backgroundColor: '#f1f5f9',
          borderRadius: 9,
          border: '1px solid #e2e8f0'
        }}>
          <button
            type="button"
            onClick={() => setFollowUpMode('schedule')}
            style={{
              padding: '7px 12px',
              borderRadius: 7,
              border: 'none',
              backgroundColor: followUpMode === 'schedule' ? '#ffffff' : 'transparent',
              color: followUpMode === 'schedule' ? '#2E6FA0' : '#64748b',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              boxShadow: followUpMode === 'schedule' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            <Calendar size={13} />
            <span>Schedule Upcoming</span>
          </button>

          <button
            type="button"
            onClick={() => setFollowUpMode('completed')}
            style={{
              padding: '7px 12px',
              borderRadius: 7,
              border: 'none',
              backgroundColor: followUpMode === 'completed' ? '#ffffff' : 'transparent',
              color: followUpMode === 'completed' ? '#16a34a' : '#64748b',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              boxShadow: followUpMode === 'completed' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            <Check size={13} />
            <span>Log Past Completed</span>
          </button>
        </div>

        {/* Status Indicator */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 10px',
          borderRadius: 6,
          backgroundColor: isCompletedMode ? '#f0fdf4' : '#eff6ff',
          border: `1px solid ${isCompletedMode ? '#bbf7d0' : '#bfdbfe'}`,
          fontSize: 11.5,
          color: isCompletedMode ? '#15803d' : '#1d4ed8',
          fontWeight: 600,
          marginBottom: 10
        }}>
          {isCompletedMode ? (
            <span>✓ Follow-up will be marked as <b>Completed</b> and logged in interaction history.</span>
          ) : (
            <span>📅 Follow-up will be <b>Scheduled (Active)</b>. It stays active until completed.</span>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
          {/* Follow-up Type */}
          <div>
            <FieldLabel icon={Phone} label="Follow-up Type" required />
            <div style={{ position: 'relative' }}>
              <select value={type} onChange={e => setType(e.target.value)} style={selectCss} onFocus={focus} onBlur={blur}>
                {FOLLOWUP_TYPES.map(ft => <option key={ft} value={ft}>{ft}</option>)}
              </select>
              <ChevronDown size={15} style={{ position: 'absolute', right: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#94a3b8' }} />
            </div>
          </div>
          {/* Next Date */}
          <div>
            <FieldLabel icon={Calendar} label={isCompletedMode ? "Interaction Date" : "Scheduled Date"} required />
            <input
              type="date" required
              value={nextFollowupDate}
              onChange={e => setNextFollowupDate(e.target.value)}
              style={inputCss} onFocus={focus} onBlur={blur}
            />
          </div>
        </div>

        {/* Outcome (Only shown when logging completed interaction) */}
        {isCompletedMode && (
          <div style={{ marginBottom: 10 }}>
            <FieldLabel icon={Activity} label="Outcome / Result" required />
            <div style={{ position: 'relative' }}>
              <select value={outcome} onChange={e => setOutcome(e.target.value)} style={selectCss} onFocus={focus} onBlur={blur}>
                {OUTCOMES.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
              <ChevronDown size={15} style={{ position: 'absolute', right: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#94a3b8' }} />
            </div>
          </div>
        )}

        {/* Remarks / Discussion Notes */}
        <div style={{ marginBottom: 14 }}>
          <FieldLabel
            icon={MessageSquare}
            label={isCompletedMode ? "Discussion Remarks / Outcome Summary" : "Discussion Agenda / Expected Purpose"}
            required={isOther}
            badge={isOther ? 'Mandatory for "Other"' : null}
          />
          <textarea
            required={isOther}
            rows={3}
            placeholder={isOther
              ? 'Specify the channel and objective (Mandatory)…'
              : (isCompletedMode ? 'Key discussion points, customer feedback, agreement…' : 'Discussion agenda, quotation specs review, payment follow-up…')
            }
            value={remarks}
            onChange={e => setRemarks(e.target.value)}
            style={{ ...inputCss, resize: 'vertical', lineHeight: 1.5 }}
            onFocus={focus} onBlur={blur}
          />
        </div>

        {/* ── SECTION: Pipeline & Docs ── */}
        <SectionTitle>Pipeline &amp; Documents</SectionTitle>
        <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>

          {/* Stage Change */}
          <div>
            <FieldLabel icon={TrendingUp} label="Move to Stage" />
            <div style={{ position: 'relative' }}>
              <select
                value={stageChange}
                onChange={e => setStageChange(e.target.value)}
                style={selectCss} onFocus={focus} onBlur={blur}
              >
                <option value="">— No change —</option>
                {CRM_MAIN_STAGES.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <ChevronDown size={15} style={{ position: 'absolute', right: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#94a3b8' }} />
            </div>
          </div>

          {/* Attachment */}
          <div>
            <FieldLabel icon={Paperclip} label="Attachment Proof" required badge="Mandatory" />
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: '1.5px dashed #cbd5e1',
                borderRadius: 8,
                padding: '8px 12px',
                cursor: 'pointer',
                backgroundColor: '#f8fafc',
                display: 'flex', alignItems: 'center', gap: 8,
                transition: 'border-color 0.15s, background-color 0.15s',
                minHeight: 38,
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#2E6FA0'; e.currentTarget.style.backgroundColor = '#eff6ff'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.backgroundColor = '#f8fafc'; }}
            >
              <Upload size={14} color="#64748b" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: 12, color: attachment ? '#0f172a' : '#94a3b8', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {attachment ? attachment.name : 'Click to upload file'}
              </span>
              {attachment && (
                <button
                  type="button"
                  onClick={e => { e.stopPropagation(); setAttachment(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#94a3b8', display: 'flex', alignItems: 'center' }}
                >
                  <X size={13} />
                </button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              style={{ display: 'none' }}
              onChange={e => setAttachment(e.target.files[0] || null)}
            />
          </div>
        </div>

        {/* ── Form Actions ── */}
        <div style={{
          display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10,
          paddingTop: 12, borderTop: '1px solid #f1f5f9',
        }}>
          <button
            type="button" onClick={onClose}
            style={{
              padding: '9px 20px', borderRadius: 8,
              border: '1.5px solid #e2e8f0', backgroundColor: '#ffffff',
              fontSize: 13, fontWeight: 600, color: '#475569',
              cursor: 'pointer', transition: 'all 0.15s ease',
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
          >
            Cancel
          </button>

          <button
            type="submit" disabled={isSubmitting}
            style={{
              padding: '9px 24px', borderRadius: 8, border: 'none',
              background: isSubmitting ? '#93c5fd' : 'linear-gradient(135deg, #2E6FA0 0%, #1d4ed8 100%)',
              color: '#ffffff', fontSize: 13, fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 10px rgba(46,111,160,0.35)',
              display: 'inline-flex', alignItems: 'center', gap: 7,
              transition: 'all 0.15s ease',
              letterSpacing: '0.01em',
            }}
            onMouseEnter={e => { if (!isSubmitting) e.currentTarget.style.boxShadow = '0 4px 16px rgba(46,111,160,0.45)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 10px rgba(46,111,160,0.35)'; }}
          >
            <Check size={14} strokeWidth={2.5} />
            <span>{isSubmitting ? 'Saving…' : (isCompletedMode ? 'Log Completed Interaction' : 'Schedule Follow-up')}</span>
          </button>
        </div>

      </form>
    </CrmModal>
  );
};

export default AddFollowupModal;
