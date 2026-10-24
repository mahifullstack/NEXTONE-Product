// Revise Date Flow Modal (Section 19)
// Strict JavaScript only

import React, { useState } from 'react';
import { Calendar, CheckCircle2, AlertCircle, X, ArrowRight } from 'lucide-react';
import { validateTaskDate } from '../../utils/taskValidation.js';

export const ReviseDateModal = ({
  isOpen,
  originalDate,
  holidayName,
  assigneeId,
  assigneeName,
  onApplyNewDate,
  onCancel
}) => {
  const [newDate, setNewDate] = useState(() => {
    // Pick next day by default
    const d = new Date(originalDate + 'T00:00:00');
    d.setDate(d.getDate() + 1);
    return isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
  });

  const [validationResult, setValidationResult] = useState(() => {
    const d = new Date(originalDate + 'T00:00:00');
    d.setDate(d.getDate() + 1);
    const candidate = isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
    return validateTaskDate(candidate, assigneeId, assigneeName);
  });

  const handleDateChange = (val) => {
    setNewDate(val);
    const res = validateTaskDate(val, assigneeId, assigneeName);
    setValidationResult(res);
  };

  const handleConfirm = (e) => {
    e.preventDefault();
    if (!validationResult.isValid) return;
    onApplyNewDate(newDate);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop-blur">
      <div className="modal-card-medium revise-date-card">
        <div className="modal-header-clean">
          <div className="flex items-center gap-2">
            <div className="modal-icon-badge blue">
              <Calendar size={20} />
            </div>
            <div>
              <h3 className="modal-title-text">Revise Task Execution Date</h3>
              <span className="text-xs text-slate-500">Reschedule to an available working day</span>
            </div>
          </div>
          <button type="button" className="btn-modal-close" onClick={onCancel}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="modal-form-body">
          {/* Conflict context box */}
          <div className="revise-context-banner">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-500 font-medium">Original Date:</span>
              <span className="font-bold text-red-600 line-through">{originalDate}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 font-medium">Conflict Reason:</span>
              <span className="font-semibold text-slate-800">{holidayName || 'Holiday / Non-Working Day'}</span>
            </div>
          </div>

          <div className="form-group mt-3">
            <label className="input-label">Select Alternate Task Date *</label>
            <input
              type="date"
              required
              className="landify-input"
              value={newDate}
              onChange={(e) => handleDateChange(e.target.value)}
            />
          </div>

          {/* Dynamic Validation Feedback */}
          {validationResult && (
            <div
              className={`validation-feedback-box mt-3 ${
                validationResult.isValid ? 'valid' : 'invalid'
              }`}
            >
              {validationResult.isValid ? (
                <div className="flex items-center gap-2 text-emerald-800">
                  <CheckCircle2 size={16} className="text-emerald-600 flex-shrink-0" />
                  <span className="text-xs font-semibold">
                    {validationResult.reason} ({validationResult.dayOfWeek})
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-red-800">
                  <AlertCircle size={16} className="text-red-600 flex-shrink-0" />
                  <span className="text-xs font-semibold">
                    {validationResult.reason}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="modal-footer-row mt-4">
            <button type="button" className="btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary-blue"
              disabled={!validationResult.isValid}
            >
              Apply Revised Date &amp; Continue
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
