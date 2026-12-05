import React, { useState, useEffect, useCallback } from 'react';
import { CrmModal } from '../common/CrmModal.jsx';
import { useCrm } from '../../../context/CrmContext.jsx';
import { CRM_MAIN_STAGES, CRM_TERMINAL_STAGES } from '../common/CrmPipeline.jsx';
import { FOLLOWUP_TYPES } from '../../../data/mockCrmData.js';
import { AlertCircle, Calendar, ArrowRight, MapPin, RefreshCw, Check, ChevronDown } from 'lucide-react';

export const StatusChangeModal = ({ isOpen, onClose, lead }) => {
  const { changeLeadStage, addToast } = useCrm();

  const [newStage, setNewStage] = useState('Quotation');
  const [remark, setRemark] = useState('');
  const [followupType, setFollowupType] = useState('Call');
  const [nextFollowupDate, setNextFollowupDate] = useState(() => {
    return new Date(Date.now() + 86400000).toISOString().split('T')[0];
  });
  const [followupRemarks, setFollowupRemarks] = useState('');
  const [latitude, setLatitude] = useState('23.022505');
  const [longitude, setLongitude] = useState('72.571362');
  const [gpsStatus, setGpsStatus] = useState('detecting'); // 'detecting' | 'captured' | 'fallback'
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Automatic GPS Geolocation Detection
  const captureGPSAutomatically = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsStatus('fallback');
      return;
    }
    setGpsStatus('detecting');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setGpsStatus('captured');
      },
      (err) => {
        console.warn('Auto GPS notice in stage modal:', err.message);
        setLatitude(prev => prev || '23.022505');
        setLongitude(prev => prev || '72.571362');
        setGpsStatus('fallback');
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
    );
  }, []);

  useEffect(() => {
    if (isOpen) {
      captureGPSAutomatically();
    }
  }, [isOpen, captureGPSAutomatically]);

  const isTerminalStage = CRM_TERMINAL_STAGES.some(
    ts => ts.toLowerCase().trim() === (newStage || '').toLowerCase().trim()
  ) || (newStage || '').toLowerCase().includes('reject');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!remark.trim()) {
      addToast('Stage transition remark is strictly mandatory.', 'error');
      return;
    }
    if (!isTerminalStage && !nextFollowupDate) {
      addToast('Next follow-up date is mandatory.', 'error');
      return;
    }

    // Instant submit: Trigger changeLeadStage and immediately close modal without blocking
    try {
      changeLeadStage(
        lead._id || lead.id,
        newStage,
        remark.trim(),
        isTerminalStage
          ? null
          : {
              type: followupType,
              nextFollowupDate,
              remarks: followupRemarks.trim() || remark.trim(),
              latitude: Number(latitude) || 23.022505,
              longitude: Number(longitude) || 72.571362
            }
      );
    } catch (err) {
      console.warn('Background stage change error:', err);
    }
    onClose();
  };

  const inputStyle = {
    width: '100%',
    padding: '8px 12px',
    borderRadius: 8,
    border: '1.5px solid #cbd5e1',
    backgroundColor: '#ffffff',
    fontSize: 13,
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.15s ease, box-shadow 0.15s ease'
  };

  const selectStyle = {
    width: '100%',
    padding: '8px 36px 8px 12px',
    borderRadius: 8,
    border: '1.5px solid #cbd5e1',
    backgroundColor: '#ffffff',
    fontSize: 13,
    fontWeight: 600,
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box',
    appearance: 'none',
    WebkitAppearance: 'none',
    cursor: 'pointer',
    transition: 'border-color 0.15s ease, box-shadow 0.15s ease'
  };

  const labelStyle = {
    display: 'block',
    fontSize: 11.5,
    fontWeight: 700,
    color: '#475569',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: '0.03em'
  };

  return (
    <CrmModal isOpen={isOpen} onClose={onClose} title={`Update Pipeline Stage — ${lead.company}`} maxWidth={560}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

        {/* Stage Comparison Banner */}
        <div
          style={{
            padding: '10px 14px',
            backgroundColor: '#f8fafc',
            borderRadius: 8,
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12
          }}
        >
          <div>
            <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>CURRENT STAGE</div>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a' }}>{lead.stage}</div>
          </div>

          <ArrowRight size={16} color="#2E6FA0" />

          <div>
            <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>NEW STAGE</div>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: '#2E6FA0' }}>{newStage}</div>
          </div>
        </div>

        {/* Auto GPS Verification Indicator */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '6px 12px',
            borderRadius: 7,
            backgroundColor: gpsStatus === 'captured' ? '#f0fdf4' : '#f8fafc',
            border: `1px solid ${gpsStatus === 'captured' ? '#bbf7d0' : '#e2e8f0'}`,
            fontSize: 11.5
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <MapPin size={13} color={gpsStatus === 'captured' ? '#16a34a' : '#2E6FA0'} />
            <span style={{ fontWeight: 600, color: gpsStatus === 'captured' ? '#166534' : '#475569' }}>
              {gpsStatus === 'captured' ? `Auto GPS: ${latitude}, ${longitude}` : `Auto GPS: ${latitude}, ${longitude}`}
            </span>
          </div>
          <button
            type="button"
            onClick={captureGPSAutomatically}
            style={{
              background: 'none',
              border: 'none',
              color: '#2E6FA0',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3
            }}
          >
            <RefreshCw size={10} className={gpsStatus === 'detecting' ? 'spin-anim' : ''} />
            <span>Re-detect</span>
          </button>
        </div>

        {/* Target Stage Dropdown (Custom Dropdown UI) */}
        <div>
          <label style={labelStyle}>Target Stage *</label>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <select
              value={newStage}
              onChange={e => setNewStage(e.target.value)}
              style={selectStyle}
              onFocus={e => { e.currentTarget.style.borderColor = '#2E6FA0'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(46,111,160,0.12)'; }}
              onBlur={e => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.boxShadow = 'none'; }}
            >
              <optgroup label="Active Pipeline Stages">
                {CRM_MAIN_STAGES.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </optgroup>
              <optgroup label="Closed / Terminal Statuses">
                {CRM_TERMINAL_STAGES.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </optgroup>
            </select>
            <div style={{ position: 'absolute', right: 12, pointerEvents: 'none', color: '#64748b', display: 'flex', alignItems: 'center' }}>
              <ChevronDown size={16} />
            </div>
          </div>
        </div>

        {/* Mandatory Stage Remark */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 }}>
            <label style={labelStyle}>Stage Transition Remark *</label>
            <span style={{ fontSize: 10, color: '#dc2626', fontWeight: 700 }}>Mandatory in live backend</span>
          </div>
          <textarea
            required
            rows={2}
            placeholder="Explain reason for stage progression or customer decision..."
            value={remark}
            onChange={e => setRemark(e.target.value)}
            style={{ ...inputStyle, resize: 'vertical' }}
            onFocus={e => { e.currentTarget.style.borderColor = '#2E6FA0'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(46,111,160,0.12)'; }}
            onBlur={e => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.boxShadow = 'none'; }}
          />
        </div>

        {/* Mandatory Next Follow-up Section */}
        <div
          style={{
            padding: '10px 12px',
            backgroundColor: '#eef5fa',
            borderRadius: 8,
            border: '1px solid #deeaf4',
            display: 'flex',
            flexDirection: 'column',
            gap: 8
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#2E6FA0', fontSize: 11.5, fontWeight: 700 }}>
            <Calendar size={13} />
            <span>Scheduled Next Follow-up (Atomic Creation)</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={labelStyle}>Follow-up Type *</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <select
                  value={followupType}
                  onChange={e => setFollowupType(e.target.value)}
                  style={selectStyle}
                  onFocus={e => { e.currentTarget.style.borderColor = '#2E6FA0'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(46,111,160,0.12)'; }}
                  onBlur={e => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.boxShadow = 'none'; }}
                >
                  {FOLLOWUP_TYPES.map(ft => (
                    <option key={ft} value={ft}>{ft}</option>
                  ))}
                </select>
                <div style={{ position: 'absolute', right: 12, pointerEvents: 'none', color: '#64748b', display: 'flex', alignItems: 'center' }}>
                  <ChevronDown size={16} />
                </div>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Next Follow-up Date *</label>
              <input
                type="date"
                required
                value={nextFollowupDate}
                onChange={e => setNextFollowupDate(e.target.value)}
                style={inputStyle}
                onFocus={e => { e.currentTarget.style.borderColor = '#2E6FA0'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(46,111,160,0.12)'; }}
                onBlur={e => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.boxShadow = 'none'; }}
              />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Follow-up Remarks</label>
            <input
              type="text"
              placeholder="e.g. Discuss revised quote & product specs"
              value={followupRemarks}
              onChange={e => setFollowupRemarks(e.target.value)}
              style={inputStyle}
              onFocus={e => { e.currentTarget.style.borderColor = '#2E6FA0'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(46,111,160,0.12)'; }}
              onBlur={e => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.boxShadow = 'none'; }}
            />
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4, paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#475569',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              padding: '8px 20px',
              borderRadius: 8,
              border: 'none',
              backgroundColor: '#2E6FA0',
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 8px rgba(46,111,160,0.25)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              opacity: isSubmitting ? 0.7 : 1,
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#245a84'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#2E6FA0'; }}
          >
            <Check size={14} strokeWidth={2.4} />
            <span>{isSubmitting ? 'Updating...' : 'Confirm Stage & Log Follow-up'}</span>
          </button>
        </div>
      </form>
    </CrmModal>
  );
};

export default StatusChangeModal;
