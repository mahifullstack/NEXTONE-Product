import React, { useState } from 'react';
import { ChevronDown, Check, CheckCircle2 } from 'lucide-react';

export const RecentExecutionsTable = ({ tasks = [], onOpenDetailModal, onUpdateTaskStatus }) => {
  const [period, setPeriod] = useState('Yearly');
  const [openStatusDropdownId, setOpenStatusDropdownId] = useState(null);
  const recentTasks = tasks.slice(0, 5);

  const getInitials = (name) => {
    if (!name) return 'TM';
    const parts = name.split(' ');
    return parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : name.slice(0, 2).toUpperCase();
  };

  const AVATAR_COLORS = [
    { bg: '#eff6ff', color: '#1d4ed8' },
    { bg: '#ecfdf5', color: '#047857' },
    { bg: '#f5f3ff', color: '#6d28d9' },
    { bg: '#fffbeb', color: '#b45309' },
    { bg: '#fdf2f8', color: '#be185d' },
    { bg: '#f0fdfa', color: '#0f766e' },
    { bg: '#fff1f2', color: '#be123c' },
    { bg: '#f0f9ff', color: '#0369a1' },
  ];

  const getAvatarColor = (name) => {
    if (!name) return AVATAR_COLORS[0];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
  };

  return (
    <div className="landify-card">
      <div className="card-header-row">
        <h3 className="card-title">Recent Task Executions</h3>
        <div className="dropdown-trigger-pill">
          <span>{period}</span>
          <ChevronDown size={14} />
        </div>
      </div>

      <div className="table-responsive">
        <table className="landify-compact-table">
          <thead>
            <tr>
              <th>Assigned To</th>
              <th>Task Title</th>
              <th>Department</th>
              <th>Doer Score</th>
              <th>Status (1-Click)</th>
              <th style={{ width: '36px', textAlign: 'center' }}></th>
            </tr>
          </thead>
          <tbody>
            {recentTasks.map((task) => {
              const avColor = getAvatarColor(task.assignedPerson?.name);
              const initials = getInitials(task.assignedPerson?.name);
              const isOpen = openStatusDropdownId === task.id;

              return (
                <tr 
                  key={task.id} 
                  className="compact-tr" 
                  onClick={() => onOpenDetailModal && onOpenDetailModal(task)}
                >
                  <td>
                    <div className="exec-user-cell">
                      <div 
                        className="exec-user-avatar-badge"
                        style={{ backgroundColor: avColor.bg, color: avColor.color }}
                      >
                        {initials}
                      </div>
                      <span className="exec-user-name">{task.assignedPerson?.name}</span>
                    </div>
                  </td>
                  <td>
                    <span className="exec-task-title" title={task.taskTitle}>{task.taskTitle}</span>
                  </td>
                  <td>
                    <span className="exec-dept-text">{task.assignedPerson?.department}</span>
                  </td>
                  <td>
                    <span className={`exec-score-val ${Number(task.assignedPerson?.score) < 0 ? 'neg' : 'pos'}`}>
                      {task.assignedPerson?.score !== undefined ? `${task.assignedPerson.score}%` : '0.00%'}
                    </span>
                  </td>
                  <td>
                    <div className="status-pill-anchor" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className={`landify-status-pill ${task.status.toLowerCase().replace(' ', '-')} clickable-status-pill`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenStatusDropdownId(isOpen ? null : task.id);
                        }}
                        title="1-Click: Change status"
                      >
                        <span>{task.status}</span>
                        <ChevronDown size={11} className="pill-arrow-icon" />
                      </button>

                      {isOpen && (
                        <div className="status-quick-dropdown" onClick={(e) => e.stopPropagation()}>
                          <div className="quick-dropdown-header">Change Status (1-Click)</div>
                          
                          <button
                            type="button"
                            className={`status-opt-btn ${task.status === 'Pending' ? 'active-opt' : ''}`}
                            onClick={() => {
                              onUpdateTaskStatus && onUpdateTaskStatus(task.id, 'Pending');
                              setOpenStatusDropdownId(null);
                            }}
                          >
                            <span className="opt-color-dot dot-pending"></span>
                            <span className="opt-title-text">Pending</span>
                            {task.status === 'Pending' && <Check size={13} className="opt-checked-icon" />}
                          </button>

                          <button
                            type="button"
                            className={`status-opt-btn ${task.status === 'In Progress' ? 'active-opt' : ''}`}
                            onClick={() => {
                              onUpdateTaskStatus && onUpdateTaskStatus(task.id, 'In Progress');
                              setOpenStatusDropdownId(null);
                            }}
                          >
                            <span className="opt-color-dot dot-in-progress"></span>
                            <span className="opt-title-text">In Progress</span>
                            {task.status === 'In Progress' && <Check size={13} className="opt-checked-icon" />}
                          </button>

                          <button
                            type="button"
                            className={`status-opt-btn ${task.status === 'Completed' ? 'active-opt' : ''}`}
                            onClick={() => {
                              onUpdateTaskStatus && onUpdateTaskStatus(task.id, 'Completed');
                              setOpenStatusDropdownId(null);
                            }}
                          >
                            <span className="opt-color-dot dot-completed"></span>
                            <span className="opt-title-text">Completed</span>
                            {task.status === 'Completed' && <Check size={13} className="opt-checked-icon" />}
                          </button>

                          <button
                            type="button"
                            className={`status-opt-btn ${task.status === 'Delayed' ? 'active-opt' : ''}`}
                            onClick={() => {
                              onUpdateTaskStatus && onUpdateTaskStatus(task.id, 'Delayed');
                              setOpenStatusDropdownId(null);
                            }}
                          >
                            <span className="opt-color-dot dot-delayed"></span>
                            <span className="opt-title-text">Delayed</span>
                            {task.status === 'Delayed' && <Check size={13} className="opt-checked-icon" />}
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn-quick-complete ${task.status === 'Completed' ? 'is-completed' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateTaskStatus && onUpdateTaskStatus(
                          task.id,
                          task.status === 'Completed' ? 'In Progress' : 'Completed'
                        );
                      }}
                      title={task.status === 'Completed' ? 'Completed! Click to re-open' : '1-Click: Mark as Completed'}
                    >
                      <CheckCircle2 size={15} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
