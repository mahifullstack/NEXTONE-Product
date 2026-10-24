import React from 'react';
import { TaskList } from '../tasks/TaskList.jsx';

export const AllTasksView = ({
  tasks = [],
  onOpenCreateTask,
  onOpenCompleteModal,
  onOpenDetailModal,
  onDeleteTask,
  onExport,
  onUpdateTaskStatus,
  onBulkUpdateStatus,
}) => {
  return (
    <div className="view-container">
      <TaskList
        tasks={tasks}
        onOpenCreateTask={onOpenCreateTask}
        onOpenCompleteModal={onOpenCompleteModal}
        onOpenDetailModal={onOpenDetailModal}
        onDeleteTask={onDeleteTask}
        onExport={onExport}
        onUpdateTaskStatus={onUpdateTaskStatus}
        onBulkUpdateStatus={onBulkUpdateStatus}
      />
    </div>
  );
};
