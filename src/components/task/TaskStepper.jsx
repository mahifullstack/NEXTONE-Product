import React from 'react';
import { Check, FileText, User, Calendar, Paperclip, ShieldCheck, Send } from 'lucide-react';

export const STEPS = [
  { step: 1, label: 'Task Info', icon: FileText },
  { step: 2, label: 'Assignment', icon: User },
  { step: 3, label: 'Schedule', icon: Calendar },
  { step: 4, label: 'Requirements', icon: Paperclip },
  { step: 5, label: 'Validation', icon: ShieldCheck },
  { step: 6, label: 'Review', icon: Send }
];

export const TaskStepper = ({ currentStep, onStepClick }) => {
  return (
    <div className="task-stepper">
      {STEPS.map((s, idx) => {
        const isDone = s.step < currentStep;
        const isActive = s.step === currentStep;
        const canClick = isDone && onStepClick;

        return (
          <div key={s.step} className="task-stepper-step">
            <div
              className="task-stepper-node"
              onClick={() => canClick && onStepClick(s.step)}
              style={{ cursor: canClick ? 'pointer' : 'default' }}
              title={`Step ${s.step}: ${s.label}`}
            >
              <div className={`task-stepper-circle ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}`}>
                {isDone ? <Check size={15} strokeWidth={3} /> : s.step}
              </div>
              <span className={`task-stepper-label ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}>
                {s.label}
              </span>
            </div>

            {idx < STEPS.length - 1 && (
              <div className={`task-stepper-connector ${isDone ? 'done' : ''}`} />
            )}
          </div>
        );
      })}
    </div>
  );
};
