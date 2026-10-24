import React from 'react';
import { MoreVertical, ArrowUpRight, CheckCircle2, Zap } from 'lucide-react';

export const PriorityTasksList = ({ tasks = [], onViewAllTasks, onOpenDetailModal, onUpdateTaskStatus }) => {
  const priorityTasks = tasks.filter((t) => t.priority === 'Urgent' || t.priority === 'High').slice(0, 3);

  return (
    <div className="landify-card">
      <div className="card-header-row">
        <h3 className="card-title">High Priority Tasks</h3>
        <button type="button" className="link-text-btn" onClick={onViewAllTasks}>
          <span>All Tasks</span>
          <ArrowUpRight size={14} />
        </button>
      </div>

      <div className="priority-items-list">
        {priorityTasks.map((task) => (
          <div 
            key={task.id} 
            className="priority-item-card"
            onClick={() => onOpenDetailModal && onOpenDetailModal(task)}
          >
            <div className="priority-item-thumb">
              <span className="priority-thumb-icon">
                <Zap size={15} strokeWidth={2.5} />
              </span>
            </div>
            <div className="priority-item-info">
              <span className="priority-task-id">{task.id} • {task.assignedPerson?.name}</span>
              <span className="priority-task-title">{task.taskTitle}</span>
              <span className="priority-dept-tag">{task.category || task.assignedPerson?.department}</span>
            </div>
            <div className="priority-item-actions" onClick={(e) => e.stopPropagation()}>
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
                <CheckCircle2 size={16} />
              </button>
              <button type="button" className="icon-more-btn" title="Options">
                <MoreVertical size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

