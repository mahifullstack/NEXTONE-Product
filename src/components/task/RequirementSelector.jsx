// Requirement Selector Component (Sections 9 & 14)
// Strict JavaScript only

import React from 'react';
import { CheckSquare, Square, AlertCircle, FileCheck, AlertTriangle, Info } from 'lucide-react';

export const RequirementSelector = ({
  taskType,
  selectedRequirements = [],
  onToggleRequirement
}) => {
  if (!taskType) {
    return (
      <div className="empty-requirements-notice">
        <AlertCircle size={16} />
        <span>Please select a Task Type in Step 1 to load required deliverables.</span>
      </div>
    );
  }

  const hasCompulsory = taskType.hasCompulsoryRequirement;

  return (
    <div className="requirement-selector-container">
      <div className="requirement-header-row">
        <div>
          <h4 className="requirement-title flex items-center gap-2">
            <FileCheck size={16} className="text-blue-600" /> Deliverables for {taskType.name}
          </h4>
          <p className="requirement-subtitle">
            Configure checklist items and verification deliverables required for completion sign-off.
          </p>
        </div>

        <div className={`dynamic-rule-banner ${hasCompulsory ? 'compulsory' : 'optional'}`}>
          {hasCompulsory ? (
            <span className="font-semibold text-amber-800 flex items-center gap-1.5">
              <AlertTriangle size={15} className="text-amber-600 flex-shrink-0" />
              <span>Compulsory Deliverables Configured: Attachment is required for this task.</span>
            </span>
          ) : (
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <Info size={15} className="text-blue-600 flex-shrink-0" />
              <span>Standard Checklist: Attachment is optional for this task.</span>
            </span>
          )}
        </div>
      </div>

      <div className="requirements-checklist-grid">
        {taskType.requirements?.map((req) => {
          const isSelected = selectedRequirements.includes(req.name);

          return (
            <div
              key={req.id}
              className={`requirement-item-box ${isSelected ? 'selected' : ''}`}
              onClick={() => onToggleRequirement(req.name)}
            >
              <div className="req-checkbox-icon">
                {isSelected ? (
                  <CheckSquare size={18} className="text-blue-600" />
                ) : (
                  <Square size={18} className="text-slate-400" />
                )}
              </div>

              <div className="req-item-details">
                <span className="req-name">{req.name}</span>
                <span className={`req-tag ${req.isRequired ? 'required' : 'optional'}`}>
                  {req.isRequired ? 'Required' : 'Optional'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
