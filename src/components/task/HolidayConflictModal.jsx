// Holiday Conflict Modal Component (Section 18)
// Strict JavaScript only

import React from 'react';
import { AlertTriangle, Calendar, X, ArrowRight } from 'lucide-react';

export const HolidayConflictModal = ({
  isOpen,
  holiday,
  taskDate,
  onOpenReviseDate,
  onCancel
}) => {
  if (!isOpen || !holiday) return null;

  return (
    <div className="modal-backdrop-blur">
      <div className="modal-card-small holiday-conflict-card">
        <div className="modal-header-clean">
          <div className="flex items-center gap-2">
            <div className="modal-icon-badge amber">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h3 className="modal-title-text">Holiday Conflict Detected</h3>
              <span className="text-xs text-slate-500">Corporate Non-Working Day</span>
            </div>
          </div>
          <button type="button" className="btn-modal-close" onClick={onCancel}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body-padded">
          <div className="holiday-alert-box">
            <Calendar size={22} className="text-amber-600 flex-shrink-0" />
            <div>
              <div className="font-bold text-amber-950 text-sm">
                {taskDate} is a corporate holiday — {holiday.name}
              </div>
              <p className="text-xs text-amber-800 mt-1">
                {holiday.description || 'The organization and plant facilities are officially closed on this holiday.'}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-600 mt-3 leading-relaxed">
            Tasks cannot be executed on configured holiday dates. Would you like to revise the task to the next available working day or cancel?
          </p>
        </div>

        <div className="modal-footer-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary-blue flex items-center gap-1.5"
            onClick={onOpenReviseDate}
          >
            <span>Create on Another Day</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};
