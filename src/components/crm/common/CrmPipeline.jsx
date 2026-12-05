import React from 'react';
import { Check, ArrowRight, AlertOctagon } from 'lucide-react';

export const CRM_MAIN_STAGES = [
  'New Lead',
  'Qualified',
  'Quotation',
  'Sample',
  'Order'
];

export const CRM_TERMINAL_STAGES = [
  'Not Qualified',
  'Not Interested',
  'Lost'
];

export const ALL_PIPELINE_STAGES = [
  ...CRM_MAIN_STAGES,
  ...CRM_TERMINAL_STAGES
];

export const CrmPipeline = ({ currentStage, onSelectStage, interactive = false }) => {
  const isTerminal = CRM_TERMINAL_STAGES.some(ts => (currentStage || '').toLowerCase().trim() === ts.toLowerCase());

  const getStageIndex = (stage) => {
    const s = (stage || '').toLowerCase().trim();
    if (s === 'new lead' || s.includes('new')) return 0;
    if (s === 'qualified') return 1;
    if (s === 'quotation') return 2;
    if (s === 'sample') return 3;
    if (s === 'order') return 4;
    return 0;
  };

  const currentIndex = getStageIndex(currentStage);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Active Pipeline Progression Track */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          overflowX: 'auto',
          padding: '6px 0'
        }}
      >
        {CRM_MAIN_STAGES.map((stage, idx) => {
          const isCompleted = !isTerminal && idx < currentIndex;
          const isActive = !isTerminal && idx === currentIndex;

          let bg = '#f8fafc';
          let border = '#e2e8f0';
          let textColor = '#64748b';

          if (isCompleted) {
            bg = '#ecfdf5';
            border = '#a7f3d0';
            textColor = '#059669';
          } else if (isActive) {
            bg = '#eff6ff';
            border = '#2563eb';
            textColor = '#2563eb';
          }

          return (
            <React.Fragment key={stage}>
              <div
                onClick={() => interactive && onSelectStage && onSelectStage(stage)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 14px',
                  borderRadius: 8,
                  backgroundColor: bg,
                  border: `1.5px solid ${border}`,
                  color: textColor,
                  fontSize: 12.5,
                  fontWeight: isActive ? 800 : 600,
                  cursor: interactive ? 'pointer' : 'default',
                  whiteSpace: 'nowrap',
                  boxShadow: isActive ? '0 2px 8px rgba(37,99,235,0.15)' : 'none',
                  transition: 'all 0.15s ease'
                }}
                title={interactive ? `Switch stage to ${stage}` : undefined}
              >
                <div
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    backgroundColor: isCompleted ? '#059669' : isActive ? '#2563eb' : '#cbd5e1',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10.5,
                    fontWeight: 800
                  }}
                >
                  {isCompleted ? <Check size={12} strokeWidth={3} /> : idx + 1}
                </div>
                <span>{stage}</span>
              </div>

              {idx < CRM_MAIN_STAGES.length - 1 && (
                <ArrowRight size={13} color="#94a3b8" style={{ flexShrink: 0 }} />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Terminal Statuses */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          padding: '8px 14px',
          borderRadius: 8,
          backgroundColor: isTerminal ? '#fef2f2' : '#f8fafc',
          border: `1px dashed ${isTerminal ? '#fca5a5' : '#cbd5e1'}`,
          fontSize: 12
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: isTerminal ? '#b91c1c' : '#64748b', fontWeight: 600 }}>
          <AlertOctagon size={14} />
          <span>Non-Progressive / Terminal Outcomes:</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {CRM_TERMINAL_STAGES.map(ts => {
            const isMatch = (currentStage || '').toLowerCase().trim() === ts.toLowerCase();
            return (
              <span
                key={ts}
                onClick={() => interactive && onSelectStage && onSelectStage(ts)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  fontSize: 11.5,
                  fontWeight: 700,
                  backgroundColor: isMatch ? '#fee2e2' : '#ffffff',
                  color: isMatch ? '#dc2626' : '#64748b',
                  border: isMatch ? '1.5px solid #ef4444' : '1px solid #e2e8f0',
                  cursor: interactive ? 'pointer' : 'default',
                  transition: 'all 0.15s ease'
                }}
                title={interactive ? `Switch stage to ${ts}` : undefined}
              >
                {ts}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CrmPipeline;
