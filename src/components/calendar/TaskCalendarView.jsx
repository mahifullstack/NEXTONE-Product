import React, { useState, useMemo } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  Clock, 
  Filter, 
  Info, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';
import { isHoliday, isOverallWeeklyOff } from '../../utils/taskValidation.js';
import { TaskStatusBadge } from '../common/TaskStatusBadge.jsx';

export const TaskCalendarView = ({ 
  tasks = [], 
  holidays = [], 
  weeklyOffs = {}, 
  onSelectTask 
}) => {
  const [currentDate, setCurrentDate] = useState(new Date(2026, 7, 1)); // August 2026 default
  const [filterType, setFilterType] = useState('all');
  const [filterDoer, setFilterDoer] = useState('all');

  // Month navigation
  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };
  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };
  const resetToToday = () => {
    setCurrentDate(new Date());
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  // Days in month calculation
  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sun, 1 = Mon ...
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const days = [];

    // Previous month filler days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      days.push({
        dayNumber: prevMonthDays - i,
        isCurrentMonth: false,
        dateString: null
      });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const monthStr = String(month + 1).padStart(2, '0');
      const dayStr = String(d).padStart(2, '0');
      const dateString = `${year}-${monthStr}-${dayStr}`;

      const holidayInfo = isHoliday(dateString, holidays);
      const isOff = isOverallWeeklyOff(dateString, weeklyOffs.overallWeeklyOff || 'Sunday');

      // Filter tasks on this date
      const dayTasks = tasks.filter(t => {
        if (!t.dueDate) return false;
        const matchesDate = t.dueDate.startsWith(dateString);
        const matchesType = filterType === 'all' || t.taskType === filterType;
        const matchesDoer = filterDoer === 'all' || t.doerId === filterDoer;
        return matchesDate && matchesType && matchesDoer;
      });

      days.push({
        dayNumber: d,
        isCurrentMonth: true,
        dateString,
        holidayInfo,
        isOff,
        tasks: dayTasks
      });
    }

    return days;
  }, [year, month, holidays, weeklyOffs, tasks, filterType, filterDoer]);

  // Unique doers and task types for filter dropdowns
  const uniqueDoers = useMemo(() => {
    const map = new Map();
    tasks.forEach(t => {
      if (t.doerId && t.doerName) map.set(t.doerId, t.doerName);
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [tasks]);

  const uniqueTypes = useMemo(() => {
    return Array.from(new Set(tasks.map(t => t.taskType).filter(Boolean)));
  }, [tasks]);

  const weekHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="task-calendar-container bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      {/* Calendar Header Controls */}
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-slate-50/70">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
            <CalendarIcon size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-800">{monthName}</h2>
            <p className="text-xs text-slate-500 font-medium">Task schedule, SLAs, corporate holidays and weekly offs</p>
          </div>
        </div>

        {/* Filters and Navigation */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Filter by Type */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="all">All Task Types</option>
            {uniqueTypes.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>

          {/* Filter by Doer */}
          <select
            value={filterDoer}
            onChange={(e) => setFilterDoer(e.target.value)}
            className="text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="all">All Assignees</option>
            {uniqueDoers.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          {/* Nav buttons */}
          <div className="flex items-center border border-slate-300 rounded-lg bg-white shadow-xs overflow-hidden">
            <button
              onClick={prevMonth}
              className="p-1.5 text-slate-600 hover:bg-slate-100 transition-colors"
              title="Previous Month"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={resetToToday}
              className="px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 border-x border-slate-200"
            >
              Today
            </button>
            <button
              onClick={nextMonth}
              className="p-1.5 text-slate-600 hover:bg-slate-100 transition-colors"
              title="Next Month"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-100 text-center text-xs font-semibold text-slate-600 py-2">
        {weekHeaders.map((day, idx) => (
          <div key={day} className={idx === 0 ? 'text-rose-600 font-bold' : ''}>
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-slate-100 min-h-[580px]">
        {calendarDays.map((cell, index) => {
          if (!cell.isCurrentMonth) {
            return (
              <div key={index} className="bg-slate-50/50 p-2 text-slate-300 text-xs min-h-[95px]">
                <span>{cell.dayNumber}</span>
              </div>
            );
          }

          const hasHoliday = !!cell.holidayInfo;
          const isWeeklyOff = cell.isOff;

          return (
            <div
              key={index}
              className={`p-1.5 transition-colors relative min-h-[105px] flex flex-col justify-between ${
                hasHoliday 
                  ? 'bg-rose-50/40' 
                  : isWeeklyOff 
                  ? 'bg-slate-50/60' 
                  : 'bg-white hover:bg-slate-50/80'
              }`}
            >
              {/* Day Top Bar */}
              <div className="flex items-center justify-between mb-1">
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                  hasHoliday 
                    ? 'bg-rose-600 text-white shadow-xs' 
                    : isWeeklyOff 
                    ? 'text-slate-400 font-normal' 
                    : 'text-slate-700'
                }`}>
                  {cell.dayNumber}
                </span>

                {hasHoliday && (
                  <span className="text-[10px] font-bold text-rose-700 bg-rose-100/90 px-1.5 py-0.5 rounded truncate max-w-[85px]" title={cell.holidayInfo.name}>
                    {cell.holidayInfo.name}
                  </span>
                )}

                {!hasHoliday && isWeeklyOff && (
                  <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">
                    Off
                  </span>
                )}
              </div>

              {/* Day Tasks List */}
              <div className="space-y-1 overflow-y-auto max-h-[75px] pr-0.5 custom-scrollbar">
                {cell.tasks.map((task) => (
                  <div
                    key={task.id}
                    onClick={() => onSelectTask && onSelectTask(task)}
                    className="p-1 rounded bg-indigo-50/90 hover:bg-indigo-100 border border-indigo-200/80 text-[11px] cursor-pointer transition-all shadow-xs group"
                  >
                    <div className="font-semibold text-indigo-950 truncate leading-tight flex items-center justify-between">
                      <span className="truncate">{task.title}</span>
                      {task.status === 'Completed' ? (
                        <CheckCircle2 size={11} className="text-emerald-600 shrink-0 ml-1" />
                      ) : task.priority === 'High' || task.priority === 'Urgent' ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0 ml-1"></span>
                      ) : null}
                    </div>
                    <div className="text-[9px] text-slate-500 flex items-center justify-between mt-0.5">
                      <span className="truncate max-w-[65px]">{task.doerName?.split(' ')[0]}</span>
                      <span className="font-mono text-[9px] text-slate-400">{task.dueTime || ''}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Task Count badge if many */}
              {cell.tasks.length > 2 && (
                <div className="text-[9px] font-medium text-slate-400 text-right mt-0.5">
                  {cell.tasks.length} tasks
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
