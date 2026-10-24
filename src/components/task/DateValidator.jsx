// Live Date Validation Card Component (Step 5 of Stepper)
// Strict JavaScript only

import React from 'react';
import { Calendar, CheckCircle2, AlertTriangle, UserCheck, ShieldCheck } from 'lucide-react';
import { validateTaskDate } from '../../utils/taskValidation.js';

export const DateValidator = ({
  taskDate,
  dueDate,
  assigneeId,
  assigneeName,
  onDateChange,
  onDueDateChange,
  onHolidayConflict
}) => {
  const validation = validateTaskDate(taskDate, assigneeId, assigneeName);

  return (
    <div className="date-validator-component">
      <div className="validator-header">
        <div className="flex items-center gap-2">
          <Calendar size={18} className="text-blue-600" />
          <h4 className="font-bold text-slate-900 text-sm">Date &amp; Weekly Off Automated Validation</h4>
        </div>
        <span className="text-xs text-slate-500">
          Evaluates organization holiday calendars and assignee work rosters
        </span>
      </div>

      <div className="date-inputs-row">
        <div className="form-group flex-1">
          <label className="input-label">Task Date *</label>
          <input
            type="date"
            required
            className="landify-input"
            value={taskDate}
            onChange={(e) => {
              const newDate = e.target.value;
              onDateChange(newDate);
              const check = validateTaskDate(newDate, assigneeId, assigneeName);
              if (check.type === 'holiday' && onHolidayConflict) {
                onHolidayConflict(check.holiday, newDate);
              }
            }}
          />
        </div>

        <div className="form-group flex-1">
          <label className="input-label">Task SLA Due Date &amp; Time *</label>
          <input
            type="text"
            required
            placeholder="e.g. 2026-09-07 17:00"
            className="landify-input"
            value={dueDate}
            onChange={(e) => onDueDateChange(e.target.value)}
          />
        </div>
      </div>

      {/* Automated Checklist Verification Results */}
      <div className="validation-rules-card mt-3">
        <span className="rules-section-title">Automated Verification Checklist:</span>

        <div className="rules-check-list">
          {/* Rule 1: Holiday Check */}
          <div className="rule-check-item">
            <div className="rule-icon">
              {validation.type === 'holiday' ? (
                <AlertTriangle size={16} className="text-amber-600" />
              ) : (
                <CheckCircle2 size={16} className="text-emerald-600" />
              )}
            </div>
            <div className="rule-text">
              <span className="rule-title">1. Organization Holiday Calendar</span>
              <span className="rule-desc">
                {validation.type === 'holiday'
                  ? `Conflict: ${validation.holiday?.name} is a scheduled holiday.`
                  : 'Passed: Selected date is not a corporate holiday.'}
              </span>
            </div>
          </div>

          {/* Rule 2: Overall Weekly Off */}
          <div className="rule-check-item">
            <div className="rule-icon">
              {validation.type === 'overall_weekly_off' ? (
                <AlertTriangle size={16} className="text-red-600" />
              ) : (
                <CheckCircle2 size={16} className="text-emerald-600" />
              )}
            </div>
            <div className="rule-text">
              <span className="rule-title">2. Overall Weekly Off (Sunday)</span>
              <span className="rule-desc">
                {validation.type === 'overall_weekly_off'
                  ? 'Conflict: Sundays are configured as overall company-wide weekly off.'
                  : 'Passed: Selected day is an active business operating day.'}
              </span>
            </div>
          </div>

          {/* Rule 3: Member-Specific Weekly Off */}
          <div className="rule-check-item">
            <div className="rule-icon">
              {validation.type === 'member_weekly_off' ? (
                <AlertTriangle size={16} className="text-red-600" />
              ) : (
                <CheckCircle2 size={16} className="text-emerald-600" />
              )}
            </div>
            <div className="rule-text">
              <span className="rule-title">3. Member-Specific Roster Off ({assigneeName || 'Assignee'})</span>
              <span className="rule-desc">
                {validation.type === 'member_weekly_off'
                  ? `Conflict: ${validation.dayOfWeek} is a personal roster off for ${assigneeName}.`
                  : `Passed: ${assigneeName || 'Member'} is on active work roster for this date.`}
              </span>
            </div>
          </div>
        </div>

        {/* Global Summary Badge */}
        <div className={`validation-summary-pill mt-3 ${validation.isValid ? 'valid' : 'invalid'}`}>
          {validation.isValid ? (
            <span className="text-emerald-800 font-semibold text-xs flex items-center gap-1.5">
              <CheckCircle2 size={14} className="text-emerald-600" />
              Validation Passed: Task date is available and compliant with all work rules.
            </span>
          ) : (
            <span className="text-red-800 font-semibold text-xs flex items-center gap-1.5">
              <AlertTriangle size={14} className="text-red-600" />
              Validation Notice: {validation.reason}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
