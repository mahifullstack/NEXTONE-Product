import React from 'react';
import { Calendar, Sparkles, Clock, ArrowRight, X, CalendarPlus, ShieldAlert, CheckCircle2 } from 'lucide-react';

const BRAND = '#2E6FA0';

export const AnnualHolidayReminderModal = ({
  isOpen = false,
  reminderData = null,
  onClose,
  onAction,
  recurringHolidaysCount = 0
}) => {
  if (!isOpen || !reminderData) return null;

  const targetYear = reminderData.targetYear || (new Date().getFullYear() + 1);
  const currentYear = new Date().getFullYear();

  const handleCreateToday = () => {
    if (onAction) {
      onAction('CREATE_TODAY', targetYear);
    }
  };

  const handleLater = () => {
    if (onAction) {
      onAction('LATER', targetYear);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(13, 33, 55, 0.65)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        animation: 'fadeIn 0.2s ease-out'
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#ffffff',
          width: '100%',
          maxWidth: '560px',
          borderRadius: 20,
          boxShadow: '0 20px 45px rgba(13, 33, 55, 0.28), 0 0 0 1px rgba(224, 237, 245, 0.8)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          animation: 'slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Banner Gradient with festive / planning aesthetic */}
        <div
          style={{
            background: 'linear-gradient(135deg, #1e4f75 0%, #2E6FA0 50%, #4a8bbd 100%)',
            padding: '26px 28px 22px',
            color: '#ffffff',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          {/* Subtle background glow */}
          <div
            style={{
              position: 'absolute',
              top: -30,
              right: -30,
              width: 140,
              height: 140,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(255,255,255,0.2) 0%, transparent 70%)',
              pointerEvents: 'none'
            }}
          />

          <button
            type="button"
            onClick={onClose}
            style={{
              position: 'absolute',
              top: 18,
              right: 18,
              width: 32,
              height: 32,
              borderRadius: '50%',
              border: 'none',
              background: 'rgba(255,255,255,0.18)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'background 0.15s'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.3)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.18)')}
            title="Dismiss popup"
          >
            <X size={16} />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                borderRadius: 99,
                background: 'rgba(255, 255, 255, 0.22)',
                backdropFilter: 'blur(4px)',
                fontSize: 11.5,
                fontWeight: 800,
                letterSpacing: '0.04em',
                textTransform: 'uppercase'
              }}
            >
              <Sparkles size={13} /> Annual Planning Reminder
            </span>
            <span
              style={{
                padding: '4px 8px',
                borderRadius: 6,
                background: '#10b981',
                color: '#ffffff',
                fontSize: 10.5,
                fontWeight: 800
              }}
            >
              December Routine
            </span>
          </div>

          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900, letterSpacing: '-0.02em', lineHeight: 1.25 }}>
            Prepare Corporate Holidays for {targetYear}
          </h2>
          <p style={{ margin: '8px 0 0 0', fontSize: 13.5, color: '#e0f0ff', lineHeight: 1.5 }}>
            {reminderData.message || `Set up your organization's official non-working days for ${targetYear} so team task scheduling and due dates remain accurate.`}
          </p>
        </div>

        {/* Content Body */}
        <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Summary Box */}
          <div
            style={{
              background: '#f8fbfe',
              border: '1.5px solid #e0edf5',
              borderRadius: 14,
              padding: '16px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: '#eef5fa',
                  color: BRAND,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <CalendarPlus size={20} />
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0d2137' }}>
                  Smart Year-Over-Year Projection
                </div>
                <div style={{ fontSize: 12.5, color: '#5a7d96', marginTop: 2, lineHeight: 1.45 }}>
                  Recurring fixed holidays (<strong style={{ color: '#0d2137' }}>{recurringHolidaysCount} configured</strong>) are automatically rolled forward into {targetYear}. You can review them now or add newly designated national and regional holidays.
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 10,
                paddingTop: 8,
                borderTop: '1px solid #eef5fa'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={16} color="#16a34a" />
                <span style={{ fontSize: 12, color: '#334155', fontWeight: 600 }}>Auto Task Shift Rules</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={16} color="#16a34a" />
                <span style={{ fontSize: 12, color: '#334155', fontWeight: 600 }}>Prevents Date Conflicts</span>
              </div>
            </div>
          </div>

          {/* Action Options */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
            <button
              type="button"
              onClick={handleCreateToday}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                width: '100%',
                padding: '13px 20px',
                background: 'linear-gradient(135deg, #2E6FA0 0%, #1e4f75 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(46, 111, 160, 0.35)',
                transition: 'transform 0.15s ease, box-shadow 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-1px)';
                e.currentTarget.style.boxShadow = '0 6px 18px rgba(46, 111, 160, 0.45)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 14px rgba(46, 111, 160, 0.35)';
              }}
            >
              <CalendarPlus size={18} />
              <span>Configure {targetYear} Calendar Today</span>
              <ArrowRight size={16} />
            </button>

            <button
              type="button"
              onClick={handleLater}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                width: '100%',
                padding: '11px 20px',
                background: '#ffffff',
                color: '#5a7d96',
                border: '1.5px solid #d0e2ef',
                borderRadius: 12,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f0f6fb';
                e.currentTarget.style.borderColor = '#b8d6ec';
                e.currentTarget.style.color = '#0d2137';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#ffffff';
                e.currentTarget.style.borderColor = '#d0e2ef';
                e.currentTarget.style.color = '#5a7d96';
              }}
            >
              <Clock size={16} />
              <span>Remind Me Later</span>
            </button>
          </div>
        </div>

        {/* Modal Footer Note */}
        <div
          style={{
            padding: '12px 28px',
            background: '#f8fbfe',
            borderTop: '1px solid #e0edf5',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 11.5,
            color: '#8bafc4'
          }}
        >
          <span>Synced directly with backend endpoint <code>/api/holidays/reminder/action</code></span>
        </div>
      </div>
    </div>
  );
};
