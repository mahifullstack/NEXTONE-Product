import React from 'react';
import { Clock, CheckCircle2, AlertTriangle, Timer, Info } from 'lucide-react';

/**
 * Format minutes into a readable string (e.g. "45 min" or "1h 15m")
 */
export const formatMinutes = (minutes) => {
  if (minutes === null || minutes === undefined || isNaN(minutes) || minutes === '') {
    return 'Not Configured';
  }
  const mins = Math.round(Number(minutes));
  if (mins < 60) {
    return `${mins} min`;
  }
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

/**
 * Calculate actual duration in minutes between two timestamps
 */
export const calculateActualMinutes = (startTime, endTime) => {
  if (!startTime || !endTime) return null;
  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();
  if (isNaN(start) || isNaN(end)) return null;
  return Math.max(0, Math.round((end - start) / 60000));
};

/**
 * Render time comparison badge: Early, On Time, Delayed, or Not Configured
 */
export const TimeStatusBadge = ({ timeStatus, timeDeviationMinutes, expectedDurationMinutes, actualDurationMinutes }) => {
  const baseBadgeStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: '2px 8px',
    borderRadius: 9999,
    fontSize: 11,
    fontWeight: 600,
    whiteSpace: 'nowrap'
  };

  if (expectedDurationMinutes === null || expectedDurationMinutes === undefined) {
    return (
      <span
        style={{
          ...baseBadgeStyle,
          backgroundColor: '#f1f5f9',
          color: '#64748b',
          border: '1px solid #e2e8f0'
        }}
        title="Expected time not configured for this stage"
      >
        <Info size={12} color="#94a3b8" />
        Not Configured
      </span>
    );
  }

  if (actualDurationMinutes === null || actualDurationMinutes === undefined) {
    return (
      <span
        style={{
          ...baseBadgeStyle,
          backgroundColor: '#eff6ff',
          color: '#1d4ed8',
          border: '1px solid #bfdbfe'
        }}
      >
        <Timer size={12} color="#2563eb" />
        Exp: {formatMinutes(expectedDurationMinutes)}
      </span>
    );
  }

  const deviation = Number(timeDeviationMinutes) || 0;

  switch (timeStatus) {
    case 'EARLY':
      return (
        <span
          style={{
            ...baseBadgeStyle,
            backgroundColor: '#f0fdf4',
            color: '#15803d',
            border: '1px solid #bbf7d0'
          }}
        >
          <CheckCircle2 size={12} color="#16a34a" />
          Early ({Math.abs(deviation)}m saved)
        </span>
      );
    case 'ON_TIME':
      return (
        <span
          style={{
            ...baseBadgeStyle,
            backgroundColor: '#eff6ff',
            color: '#1d4ed8',
            border: '1px solid #bfdbfe'
          }}
        >
          <Clock size={12} color="#2563eb" />
          On Time
        </span>
      );
    case 'DELAYED':
      return (
        <span
          style={{
            ...baseBadgeStyle,
            backgroundColor: '#fff1f2',
            color: '#be123c',
            border: '1px solid #fecdd3'
          }}
        >
          <AlertTriangle size={12} color="#e11d48" />
          Delayed (+{deviation}m)
        </span>
      );
    default:
      return (
        <span
          style={{
            ...baseBadgeStyle,
            backgroundColor: '#f1f5f9',
            color: '#475569',
            border: '1px solid #e2e8f0'
          }}
        >
          {formatMinutes(actualDurationMinutes)}
        </span>
      );
  }
};

/**
 * Standard Time Summary Cell for ERP Tables
 */
export const StandardTimeSummaryCell = ({
  expectedDurationMinutes,
  actualDurationMinutes,
  timeStatus,
  timeDeviationMinutes,
  startTime,
  endTime,
}) => {
  const actual = actualDurationMinutes !== undefined && actualDurationMinutes !== null
    ? actualDurationMinutes
    : (startTime && endTime ? calculateActualMinutes(startTime, endTime) : null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, lineHeight: 1.2 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <span style={{ color: '#64748b', fontWeight: 600 }}>Exp:</span>
        <span style={{ fontWeight: 700, color: '#1e293b' }}>
          {formatMinutes(expectedDurationMinutes)}
        </span>
        {actual !== null && (
          <>
            <span style={{ color: '#cbd5e1' }}>|</span>
            <span style={{ color: '#64748b', fontWeight: 600 }}>Act:</span>
            <span style={{ fontWeight: 800, color: '#0f172a' }}>{formatMinutes(actual)}</span>
          </>
        )}
      </div>
      <div>
        <TimeStatusBadge
          timeStatus={timeStatus}
          timeDeviationMinutes={timeDeviationMinutes}
          expectedDurationMinutes={expectedDurationMinutes}
          actualDurationMinutes={actual}
        />
      </div>
    </div>
  );
};
