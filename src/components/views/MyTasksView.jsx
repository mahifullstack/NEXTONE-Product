import React from 'react';
import { CURRENT_USER } from '../../data/mockTasks.js';

export const MyTasksView = ({
  tasks = [],
  onOpenCompleteModal,
  onOpenDetailModal,
  onStartTask,
}) => {
  const myTasks = tasks.filter((t) => t.assignedPerson.name === CURRENT_USER.name);
  const myPending = myTasks.filter((t) => t.status === 'Pending').length;
  const myInProgress = myTasks.filter((t) => t.status === 'In Progress').length;
  const myCompleted = myTasks.filter((t) => t.status === 'Completed').length;

  return (
    <div className="view-container">
      {/* Personal Summary Card */}
      <div className="personal-header-card">
        <div>
          <h2 className="personal-name">{CURRENT_USER.name}</h2>
          <p className="personal-role">{CURRENT_USER.role} • {CURRENT_USER.department}</p>
        </div>

        <div className="personal-stats-grid">
          <div className="p-stat-box">
            <span className="p-stat-val">{myTasks.length}</span>
            <span className="p-stat-lbl">My Tasks</span>
          </div>
          <div className="p-stat-box">
            <span className="p-stat-val amber">{myPending + myInProgress}</span>
            <span className="p-stat-lbl">Pending / In Progress</span>
          </div>
          <div className="p-stat-box">
            <span className="p-stat-val green">{myCompleted}</span>
            <span className="p-stat-lbl">Completed</span>
          </div>
          <div className="p-stat-box highlight">
            <span className="p-stat-val score">{CURRENT_USER.score}%</span>
            <span className="p-stat-lbl">My Score</span>
          </div>
        </div>
      </div>

      {/* My Task Cards / List */}
      <div className="my-tasks-grid">
        {myTasks.length === 0 ? (
          <div className="empty-card">
            <p>No active tasks assigned currently.</p>
          </div>
        ) : (
          myTasks.map((task) => (
            <div key={task.id} className="my-task-card">
              <div className="my-card-header">
                <span className="task-id-badge">{task.id}</span>
                <span className={`priority-pill priority-${task.priority.toLowerCase()}`}>
                  {task.priority}
                </span>
              </div>

              <h3 className="my-task-title">{task.taskTitle}</h3>
              <p className="my-task-desc">{task.description}</p>

              <div className="my-task-meta-row">
                <span className="due-text">Due: {task.dueDate}</span>
                <span className={`status-pill ${task.status.toLowerCase().replace(' ', '-')}`}>
                  {task.status}
                </span>
              </div>

              {task.attachmentRule === 'Compulsory' && (
                <div className="compulsory-alert-strip">
                  Proof attachment required to complete
                </div>
              )}

              <div className="my-card-actions">
                <button
                  className="btn-outline-sm"
                  onClick={() => onOpenDetailModal(task)}
                >
                  Details
                </button>

                {task.status === 'Pending' && (
                  <button
                    className="btn-start-sm"
                    onClick={() => onStartTask(task.id)}
                  >
                    Start
                  </button>
                )}

                {task.status !== 'Completed' && task.status !== 'Cancelled' && (
                  <button
                    className="btn-complete-sm"
                    onClick={() => onOpenCompleteModal(task)}
                  >
                    Mark Done
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
