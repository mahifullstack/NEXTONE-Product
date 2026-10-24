import React, { useState } from 'react';
import { formatTime12 } from '../../utils/dataMappers.js';
import { Eye, FileText, Calendar, Clock } from 'lucide-react';
import { TaskStatusBadge } from '../common/TaskStatusBadge.jsx';
import { PriorityBadge } from '../common/PriorityBadge.jsx';
import { USERS } from '../../data/users.js';
import { useTaskContext } from '../../context/TaskContext.jsx';

const BRAND = '#2E6FA0';

export const TaskTable = ({ tasks = [], onViewTask }) => {
  const { currentUser } = useTaskContext();

  const role = currentUser?.role || currentUser?.backendRole || 'user';
  const isAdmin = role === 'admin' || role === 'super_admin' || currentUser?.backendRole === 'admin' || currentUser?.backendRole === 'super_admin';
  const isManager = role === 'manager' || role === 'sales_manager' || isAdmin;

  if (tasks.length === 0) {
    return (
      <div style={{ padding: '48px 24px', textAlign: 'center', background: '#ffffff' }}>
        <div style={{
          width: 54, height: 54, borderRadius: 14,
          background: '#f0f6fb', display: 'flex', alignItems: 'center',
          justifyContent: 'center', margin: '0 auto 12px',
          border: '1.5px solid #deeaf4'
        }}>
          <FileText size={24} color={BRAND} />
        </div>
        <p style={{ fontSize: 14, fontWeight: 700, color: '#0d2137', margin: 0 }}>No tasks found</p>
        <p style={{ fontSize: 12, color: '#8bafc4', marginTop: 4 }}>Create a new task to track SLA and deliverables</p>
      </div>
    );
  }

  // Helper to format due date nicely with proper 12-hour time
  const formatDate = (dateStr, timeStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr + 'T00:00:00');
      if (isNaN(d.getTime())) return dateStr;
      const formatted = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      return timeStr ? `${formatted}, ${formatTime12(timeStr)}` : formatted;
    } catch {
      return dateStr;
    }
  };


  return (
    <div
      className="clean-table-container no-scrollbar"
      style={{
        width: '100%',
        overflowX: 'auto',
        background: '#ffffff',
        scrollbarWidth: 'none',
        msOverflowStyle: 'none'
      }}
    >
      <table className="task-data-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ background: '#f8fbfe', borderBottom: '2px solid #e0edf5' }}>
            <th style={{ padding: '11px 14px', fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#5a7d96', textAlign: 'left', whiteSpace: 'nowrap' }}>
              Task Code
            </th>
            <th style={{ padding: '11px 14px', fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#5a7d96', textAlign: 'left' }}>
              Title &amp; Category
            </th>
            <th style={{ padding: '11px 14px', fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#5a7d96', textAlign: 'left', whiteSpace: 'nowrap' }}>
              Assignee
            </th>
            <th style={{ padding: '11px 14px', fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#5a7d96', textAlign: 'left', whiteSpace: 'nowrap' }}>
              Due Date
            </th>
            <th style={{ padding: '11px 14px', fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#5a7d96', textAlign: 'left', whiteSpace: 'nowrap' }}>
              Priority
            </th>
            <th style={{ padding: '11px 14px', fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#5a7d96', textAlign: 'left', whiteSpace: 'nowrap' }}>
              Status
            </th>
            <th style={{ padding: '11px 14px', fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#5a7d96', textAlign: 'center', whiteSpace: 'nowrap' }}>
              Score Delta
            </th>
            <th style={{ padding: '11px 14px', fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#5a7d96', textAlign: 'right', whiteSpace: 'nowrap' }}>
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => {
            const isCompleted = task.status === 'Completed';
            const scoreDelta = task.scoreDelta;
            const isNegative = typeof scoreDelta === 'number' && scoreDelta < 0;

            // Resolve doer name and initials
            const doerUser = USERS.find(u => u.id === task.doerId);
            const displayName = task.doerName || doerUser?.name || 'Rahul Sharma';
            const initial = displayName ? displayName[0] : 'U';
            
            const isMyTask = (
              task.doerId === currentUser?.id ||
              task.doerId === currentUser?._id ||
              task.assignedTo?._id === currentUser?.id ||
              task.assignedTo?._id === currentUser?._id ||
              (currentUser?.email && task.assignedTo?.email && task.assignedTo.email.toLowerCase() === currentUser.email.toLowerCase())
            );

            const canComplete = !isCompleted && (isAdmin || isManager || isMyTask);
            const canRevise = Boolean(onReviseTask) && !isCompleted;
            const canDelete = onDeleteTask && (isAdmin || (isManager && (task.assignedBy?._id === currentUser?.id || task.assignedBy === currentUser?.id || isMyTask)));

            return (
              <tr key={task.id} style={{ borderBottom: '1px solid #eef5fa', transition: 'background 0.12s' }}>
                {/* Code */}
                <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    fontFamily: 'inherit',
                    fontSize: 11.5,
                    fontWeight: 800,
                    color: BRAND,
                    background: '#eef5fa',
                    border: '1px solid #deeaf4',
                    padding: '3px 9px',
                    borderRadius: 6,
                    letterSpacing: '0.02em'
                  }}>
                    {task.code}
                  </span>
                </td>

                {/* Title & Category */}
                <td style={{ padding: '12px 14px', minWidth: 200, maxWidth: 300 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#0d2137', lineHeight: 1.4 }}>
                    {task.title}
                  </div>
                  <div style={{ fontSize: 11, color: '#8bafc4', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>{task.taskType || 'General Task'}</span>
                    {task.requiresAttachment && (
                      <span style={{
                        background: '#fef3c7', color: '#b45309',
                        fontSize: 9.5, fontWeight: 800, padding: '1px 5px',
                        borderRadius: 4, letterSpacing: '0.04em'
                      }}>
                        PROOF REQ
                      </span>
                    )}
                  </div>
                </td>

                {/* Assignee */}
                <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 26, height: 26, borderRadius: '50%',
                      background: BRAND, color: '#ffffff',
                      fontSize: 11, fontWeight: 800,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {initial}
                    </div>
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: '#2c4558' }}>
                      {displayName}
                    </span>
                  </div>
                </td>

                {/* Due Date */}
                <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#5a7d96' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Calendar size={13} color={task.isRevised ? '#d97706' : '#8bafc4'} />
                      <span style={{ fontWeight: task.isRevised ? 600 : 400, color: task.isRevised ? '#92400e' : '#5a7d96' }}>
                        {formatDate(task.dueDate, task.dueTime)}
                      </span>
                    </div>
                    {task.isRevised && (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 2,
                        padding: '1px 6px',
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 700,
                        background: '#fef3c7',
                        color: '#92400e',
                        border: '1px solid #fde68a'
                      }}>
                        Rev #{task.revisionCount || 1}
                      </span>
                    )}
                  </div>
                </td>

                {/* Priority */}
                <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                  <PriorityBadge priority={task.priority} />
                </td>

                {/* Status */}
                <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                  <TaskStatusBadge status={task.status} />
                </td>

                {/* Score Delta */}
                <td style={{ padding: '12px 14px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                  {typeof scoreDelta === 'number' ? (
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 11.5,
                      fontWeight: 800,
                      color: isNegative ? '#dc2626' : '#15803d',
                      background: isNegative ? '#fff1f2' : '#f0fdf4',
                      border: `1px solid ${isNegative ? '#fecdd3' : '#bbf7d0'}`,
                      padding: '2px 8px',
                      borderRadius: 99
                    }}>
                      {scoreDelta > 0 ? `+${scoreDelta} pts` : `${scoreDelta} pts`}
                    </span>
                  ) : (
                    <span style={{ color: '#8bafc4', fontSize: 12 }}>—</span>
                  )}
                </td>

                {/* Actions */}
                <td style={{ padding: '12px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => onViewTask?.(task)}
                      title="View Details"
                      style={{
                        padding: '5px 12px',
                        borderRadius: 7,
                        border: '1.5px solid #deeaf4',
                        background: '#f8fbfe',
                        color: BRAND,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 11.5,
                        fontWeight: 700,
                        transition: 'all 0.15s'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = BRAND; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = '#f8fbfe'; e.currentTarget.style.color = BRAND; }}
                    >
                      <Eye size={13} />
                      <span>View</span>
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
