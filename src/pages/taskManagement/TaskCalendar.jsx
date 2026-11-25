import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Plus, Info } from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { TaskCalendarView } from '../../components/calendar/TaskCalendarView.jsx';

export const TaskCalendar = () => {
  const navigate = useNavigate();
  const { tasks, holidays, weeklyOffs, currentUser, checkPermission } = useTaskContext();

  const role = currentUser?.role || currentUser?.backendRole || 'user';
  const isAdmin = role === 'admin' || role === 'super_admin' || currentUser?.backendRole === 'admin' || currentUser?.backendRole === 'super_admin';
  const userPerms = Array.isArray(currentUser?.permissions)
    ? currentUser.permissions
    : (Array.isArray(currentUser?.permissionsList) ? currentUser.permissionsList : []);
  const canCreateTask = Boolean(
    isAdmin ||
    (userPerms.length > 0
      ? userPerms.includes('create_task')
      : (currentUser?.permissions?.canCreateTask || (typeof checkPermission === 'function' && checkPermission('create_task'))))
  );

  const handleSelectTask = (task) => {
    navigate(`/tasks/${task.id}`);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
            <Calendar size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-800">Operational Task Calendar</h1>
            <p className="text-xs text-slate-500">Monthly schedule overview showing deadlines, corporate holidays, and weekly off rosters</p>
          </div>
        </div>

        {canCreateTask && (
          <button
            onClick={() => navigate('/tasks/create')}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-2 transition-colors"
          >
            <Plus size={16} />
            Schedule Task
          </button>
        )}
      </div>

      {/* Legend Banner */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center gap-2 font-medium text-slate-600">
          <span className="w-3 h-3 rounded bg-indigo-100 border border-indigo-300"></span>
          <span>Scheduled Task</span>
        </div>
        <div className="flex items-center gap-2 font-medium text-slate-600">
          <span className="w-3 h-3 rounded bg-rose-100 border border-rose-300"></span>
          <span>Corporate Holiday (Blocked)</span>
        </div>
        <div className="flex items-center gap-2 font-medium text-slate-600">
          <span className="w-3 h-3 rounded bg-slate-100 border border-slate-300"></span>
          <span>Overall Weekly Off</span>
        </div>
        <div className="flex items-center gap-2 font-medium text-slate-600">
          <span className="w-3 h-3 rounded-full bg-rose-500"></span>
          <span>High / Urgent Priority</span>
        </div>
      </div>

      {/* Main Calendar View */}
      <TaskCalendarView
        tasks={tasks}
        holidays={holidays}
        weeklyOffs={weeklyOffs}
        onSelectTask={handleSelectTask}
      />
    </div>
  );
};
