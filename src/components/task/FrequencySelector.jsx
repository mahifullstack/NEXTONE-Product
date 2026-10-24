// Frequency and Off Selector with Live Recurrence Preview (Sections 12-13)
// Strict JavaScript only

import React from 'react';
import { Calendar, Repeat, ArrowRight, Clock } from 'lucide-react';
import { calculateNextRecurrenceDates } from '../../utils/recurrence.js';

export const FREQUENCIES = [
  'Daily',
  'Weekly',
  'Monthly',
  'Quarterly',
  'Fourth-Quarterly',
  'Yearly',
  'One Time'
];

export const OFF_RULES = [
  'First Off',
  'Second Off',
  'Third Off',
  'Fourth Off',
  'Fifth Off',
  'Sixth Off'
];

export const FrequencySelector = ({
  frequency = 'Daily',
  offRule = 'First Off',
  baseDate = new Date().toISOString().slice(0, 10),
  onFrequencyChange,
  onOffRuleChange
}) => {
  const isOneTime = frequency === 'One Time';
  const previewDates = calculateNextRecurrenceDates(baseDate, frequency, offRule);

  return (
    <div className="frequency-scheduling-component">
      {/* Visually Connected Schedule Control Box */}
      <div className="connected-scheduler-card">
        <div className="scheduler-header">
          <div className="flex items-center gap-2">
            <Repeat size={18} className="text-blue-600" />
            <h4 className="font-bold text-slate-900 text-sm">Recurrence &amp; Non-Working Off Rule</h4>
          </div>
          <span className="text-xs text-slate-500">Configures task automation engine cadence</span>
        </div>

        <div className="connected-selectors-row">
          {/* Frequency Selector */}
          <div className="selector-block flex-1">
            <label className="input-label">Task Frequency *</label>
            <select
              className="landify-input"
              value={frequency}
              onChange={(e) => onFrequencyChange(e.target.value)}
            >
              {FREQUENCIES.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

          {!isOneTime && (
            <div className="connection-arrow">
              <ArrowRight size={18} className="text-slate-400" />
            </div>
          )}

          {/* Off Rule Selector (Hidden if One Time) */}
          {!isOneTime ? (
            <div className="selector-block flex-1">
              <label className="input-label">Applicable Off Configuration *</label>
              <select
                className="landify-input"
                value={offRule}
                onChange={(e) => onOffRuleChange(e.target.value)}
              >
                {OFF_RULES.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
          ) : (
            <div className="one-time-notice flex-1">
              <span className="text-xs text-slate-500 italic">
                One-time tasks run once on the designated task date. No recurring weekly off shifts apply.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Recurrence Live Preview Card (Section 13) */}
      {!isOneTime && previewDates.length > 0 && (
        <div className="recurrence-live-preview-card">
          <div className="preview-top-row">
            <div className="flex items-center gap-2">
              <Clock size={15} className="text-emerald-600" />
              <span className="font-bold text-xs text-slate-800">Recurrence Schedule Preview</span>
            </div>
            <span className="preview-meta-pill">
              Cadence: <strong>{frequency}</strong> ({offRule})
            </span>
          </div>

          <div className="preview-dates-grid">
            {previewDates.map((item, index) => (
              <div key={item.dateStr} className="preview-date-item">
                <span className="date-order-num">Run #{index + 1}</span>
                <span className="date-value-text">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
