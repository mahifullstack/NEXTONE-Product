import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar, Clock, AlertCircle, X, CheckCircle2, RotateCcw, AlertTriangle, ArrowRight, User, RefreshCw
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { validateTaskDate, getNextWorkingDay } from '../../utils/taskValidation.js';
import { formatTime12 } from '../../utils/dataMappers.js';


export const ReviseTaskModal = ({ isOpen, onClose, task, onRevise }) => {
  const { holidays = [], weeklyOffs = {} } = useTaskContext();

  const currentDueDate = task?.dueDate || new Date().toISOString().slice(0, 10);
  const currentDueTime = task?.dueTime || '18:00';
  const currentRevCount = Number(
    task?.revisionCount ||
    (Array.isArray(task?.revisions) ? task.revisions.length : (task?.isRevised ? 1 : 0))
  );

  const getTomorrowStr = () => {
    try {
      const d = new Date(currentDueDate + 'T00:00:00');
      d.setDate(d.getDate() + 1);
      return isNaN(d.getTime()) ? new Date().toISOString().slice(0, 10) : d.toISOString().slice(0, 10);
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  };

  const [newDueDate, setNewDueDate] = useState(() => getTomorrowStr());
  const [newDueTime, setNewDueTime] = useState(currentDueTime);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync state whenever modal opens or task changes
  useEffect(() => {
    if (isOpen && task) {
      const d = task.dueDate || new Date().toISOString().slice(0, 10);
      try {
        const nextD = new Date(d + 'T00:00:00');
        nextD.setDate(nextD.getDate() + 1);
        setNewDueDate(isNaN(nextD.getTime()) ? d : nextD.toISOString().slice(0, 10));
      } catch {
        setNewDueDate(d);
      }
      setNewDueTime(task.dueTime || '18:00');
      setReason('');
      setError('');
    }
  }, [isOpen, task]);

  const doerId = task?.doerId || (typeof task?.assignedTo === 'object' ? task.assignedTo?._id || task.assignedTo?.id : task?.assignedTo);
  const doerName = task?.doerName || (typeof task?.assignedTo === 'object' ? task.assignedTo?.name : 'Assigned Employee');

  const memberOff = useMemo(() => {
    const mOff = weeklyOffs?.memberWeeklyOffs?.[doerId];
    if (mOff) return Array.isArray(mOff) ? mOff.flat(Infinity) : [mOff];
    const oOff = weeklyOffs?.overallWeeklyOff;
    if (Array.isArray(oOff)) return oOff.flat(Infinity);
    return [oOff || 'Sunday'];
  }, [weeklyOffs, doerId]);

  const dateValidation = useMemo(() => {
    if (!newDueDate) return { isValid: false, reason: 'Please select a date' };
    const overallOff = weeklyOffs?.overallWeeklyOff || 'Sunday';
    return validateTaskDate(newDueDate, holidays, overallOff, memberOff, doerName);
  }, [newDueDate, holidays, weeklyOffs, memberOff, doerName]);

  const nextWD = useMemo(() => {
    if (!newDueDate || dateValidation.isValid) return '';
    const overallOff = weeklyOffs?.overallWeeklyOff || 'Sunday';
    return getNextWorkingDay(newDueDate, holidays, overallOff, memberOff, doerName);
  }, [newDueDate, dateValidation.isValid, holidays, weeklyOffs, memberOff, doerName]);

  if (!isOpen || !task) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!newDueDate) {
      setError('Please select a valid new due date.');
      return;
    }

    if (newDueDate === currentDueDate && newDueTime === currentDueTime) {
      setError('Please select a new date or time different from the current schedule.');
      return;
    }

    if (!reason.trim()) {
      setError('Please specify the reason for revising this task.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (onRevise) {
        await onRevise(task.id || task._id, {
          id: task.id || task._id,
          taskId: task.id || task._id,
          newDueDate,
          dueDate: newDueDate,
          revisedDate: newDueDate,
          newDueTime,
          dueTime: newDueTime,
          reason: reason.trim(),
          previousDueDate: currentDueDate,
          previousDueTime: currentDueTime
        });
      }
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to revise task. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const taskCode = task.code || task.id?.slice(-6) || 'TASK';
  const taskTitle = task.title || task.taskTitle || 'Untitled Task';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 16,
          width: '100%',
          maxWidth: 480,
          boxShadow: '0 20px 40px -10px rgba(15, 23, 42, 0.28), 0 0 0 1px rgba(15, 23, 42, 0.08)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Header */}
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid #f1f5f9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#ffffff'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                backgroundColor: '#fffbeb',
                border: '1px solid #fde68a',
                color: '#d97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <RotateCcw size={16} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0f172a' }}>
                  Revise Task Schedule
                </h3>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: '#b45309',
                    backgroundColor: '#fffbeb',
                    border: '1px solid #fde68a',
                    padding: '1.5px 6px',
                    borderRadius: 5
                  }}
                >
                  {taskCode}
                </span>
              </div>
              <p style={{ margin: '1px 0 0', fontSize: 11.5, color: '#64748b' }}>
                <strong style={{ color: '#334155' }}>{taskTitle}</strong> • {doerName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: '#f1f5f9',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              padding: 5,
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Short & Clean Form Body (No Scrollbar) */}
        <div style={{ padding: '14px 18px' }}>
          {error && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 10px',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: 6,
                color: '#b91c1c',
                fontSize: 11.5,
                fontWeight: 600,
                marginBottom: 10
              }}
            >
              <AlertCircle size={14} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form id="revise-task-form" onSubmit={handleSubmit}>
            {/* Inline Timeline Strip */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                marginBottom: 12,
                fontSize: 12
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#64748b' }}>
                <Calendar size={13} color="#64748b" />
                <span>Current: <strong style={{ color: '#0f172a' }}>{currentDueDate} {formatTime12(currentDueTime)}</strong></span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#b45309', fontWeight: 700 }}>
                <span>Revision #{currentRevCount + 1}</span>
              </div>
            </div>

            {/* Inline Date & Time Inputs */}
            <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 10, marginBottom: 8 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  New Due Date <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="date"
                  value={newDueDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '7px 10px',
                    fontSize: 12.5,
                    border: '1.5px solid #cbd5e1',
                    borderRadius: 8,
                    outline: 'none',
                    color: '#0f172a',
                    backgroundColor: '#ffffff'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Due Time
                </label>
                <input
                  type="time"
                  value={newDueTime}
                  onChange={(e) => setNewDueTime(e.target.value)}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '7px 10px',
                    fontSize: 12.5,
                    border: '1.5px solid #cbd5e1',
                    borderRadius: 8,
                    outline: 'none',
                    color: '#0f172a',
                    backgroundColor: '#ffffff'
                  }}
                />
              </div>
            </div>

            {/* Validation Feedback Strip */}
            {newDueDate && (
              <div style={{ marginBottom: 10 }}>
                {dateValidation.isValid ? (
                  <div
                    style={{
                      padding: '5px 9px',
                      borderRadius: 6,
                      background: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 11.5,
                      color: '#166534',
                      fontWeight: 600
                    }}
                  >
                    <CheckCircle2 size={13} color="#16a34a" />
                    <span>Valid Working Day for {doerName} ({dateValidation.dayOfWeek || 'Working'})</span>
                  </div>
                ) : (
                  <div
                    style={{
                      padding: '6px 9px',
                      borderRadius: 6,
                      background: '#fffbeb',
                      border: '1px solid #fde68a',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                      fontSize: 11.5,
                      color: '#92400e'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                      <AlertTriangle size={13} color="#d97706" />
                      <span>{dateValidation.reason || 'Non-working day'}</span>
                    </div>
                    {nextWD && (
                      <button
                        type="button"
                        onClick={() => setNewDueDate(nextWD)}
                        style={{
                          padding: '3px 7px',
                          borderRadius: 5,
                          fontSize: 10.5,
                          fontWeight: 700,
                          background: '#d97706',
                          color: '#ffffff',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3
                        }}
                      >
                        <RefreshCw size={10} /> Shift to {nextWD}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Revision Reason */}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                Revision Reason <span style={{ color: '#ef4444' }}>*</span>
              </label>

              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
                placeholder="State client/operational reason for rescheduling..."
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '7px 10px',
                  fontSize: 12.5,
                  border: '1.5px solid #cbd5e1',
                  borderRadius: 8,
                  outline: 'none',
                  color: '#0f172a',
                  fontFamily: 'inherit',
                  resize: 'none'
                }}
              />
            </div>
          </form>
        </div>

        {/* Compact Footer */}
        <div
          style={{
            padding: '10px 18px',
            borderTop: '1px solid #f1f5f9',
            backgroundColor: '#f8fafc',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 8
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              padding: '7px 14px',
              backgroundColor: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 600,
              color: '#475569',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="revise-task-form"
            disabled={isSubmitting}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 16px',
              backgroundColor: '#d97706',
              color: '#ffffff',
              border: 'none',
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 6px rgba(217, 119, 6, 0.28)'
            }}
          >
            {isSubmitting ? (
              <span>Revising...</span>
            ) : (
              <>
                <RotateCcw size={13} strokeWidth={2.5} />
                <span>Confirm Revision</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReviseTaskModal;
