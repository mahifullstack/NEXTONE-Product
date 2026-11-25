import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  UserCheck, Plus, Filter, Search, CheckCircle2, Clock,
  AlertTriangle, Eye, Calendar, Paperclip,
  PlayCircle, AlertCircle, ShieldAlert, ArrowRight, ChevronDown, ChevronLeft, ChevronRight,
  Edit3, Trash2, RotateCcw, X
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { CompleteTaskModal } from '../../components/task/CompleteTaskModal.jsx';
import { DeleteConfirmationModal } from '../../components/task/DeleteConfirmationModal.jsx';
import { EditTaskModal } from '../../components/task/EditTaskModal.jsx';
import { ReviseTaskModal } from '../../components/task/ReviseTaskModal.jsx';
import { TaskStatusBadge } from '../../components/common/TaskStatusBadge.jsx';
import { PriorityBadge } from '../../components/common/PriorityBadge.jsx';
import { getLocalDateStr, isTaskOverdue } from '../../utils/dataMappers.js';

const BRAND = '#2E6FA0';

// Interactive Calendar Date Picker Dropdown Component
const CalendarDatePicker = ({ selectedDate, onChange, todayStr, tasks = [], brandColor = BRAND }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const [viewYear, setViewYear] = useState(() => {
    if (selectedDate) {
      const y = parseInt(selectedDate.split('-')[0], 10);
      if (!isNaN(y)) return y;
    }
    return new Date().getFullYear();
  });

  const [viewMonth, setViewMonth] = useState(() => {
    if (selectedDate) {
      const m = parseInt(selectedDate.split('-')[1], 10);
      if (!isNaN(m)) return m - 1;
    }
    return new Date().getMonth();
  });

  // Sync viewing month/year if selectedDate changes
  useEffect(() => {
    if (selectedDate) {
      const parts = selectedDate.split('-').map(Number);
      if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        setViewYear(parts[0]);
        setViewMonth(parts[1] - 1);
      }
    }
  }, [selectedDate]);

  // Handle outside click & escape key
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

  const prevMonth = (e) => {
    e.stopPropagation();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(y => y - 1);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const nextMonth = (e) => {
    e.stopPropagation();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(y => y + 1);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  // Map task counts by date
  const taskCountMap = useMemo(() => {
    const map = {};
    if (!Array.isArray(tasks)) return map;
    tasks.forEach(t => {
      const d = t.dueDate || t.taskDate || t.scheduledDate || '';
      if (!d) return;
      const key = d.includes('T') ? d.split('T')[0] : d.split(' ')[0];
      if (key) map[key] = (map[key] || 0) + 1;
    });
    return map;
  }, [tasks]);

  const formatDisplay = (dStr) => {
    if (!dStr) return 'All Dates';
    try {
      const [y, m, d] = dStr.split('-').map(Number);
      const date = new Date(y, m - 1, d);
      return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dStr;
    }
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-block' }}>
      {/* Trigger Button - Matches user's screenshot layout */}
      <div
        onClick={() => setIsOpen(prev => !prev)}
        title="Click to open calendar and select date"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          background: selectedDate ? '#eef5fa' : '#ffffff',
          border: `1.5px solid ${selectedDate ? brandColor : '#deeaf4'}`,
          borderRadius: 8,
          padding: '6px 12px',
          boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
          cursor: 'pointer',
          transition: 'all 0.15s ease',
          userSelect: 'none'
        }}
      >
        <Calendar size={15} color={selectedDate ? brandColor : '#475569'} />
        <span style={{ fontSize: 12, fontWeight: 700, color: selectedDate ? brandColor : '#475569' }}>
          Date:
        </span>
        <span style={{
          fontSize: 12,
          fontWeight: 700,
          color: selectedDate ? brandColor : '#0f172a',
          minWidth: 70,
          maxWidth: 130,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}>
          {formatDisplay(selectedDate)}
        </span>

        {selectedDate ? (
          <span
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            title="Reset to All Dates"
            style={{
              padding: 2,
              display: 'inline-flex',
              alignItems: 'center',
              borderRadius: 4,
              color: '#dc2626',
              cursor: 'pointer'
            }}
            onMouseEnter={e => e.currentTarget.style.color = '#991b1b'}
            onMouseLeave={e => e.currentTarget.style.color = '#dc2626'}
          >
            <X size={14} />
          </span>
        ) : (
          <ChevronDown
            size={14}
            color="#64748b"
            style={{
              transition: 'transform 0.2s ease',
              transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)'
            }}
          />
        )}
      </div>

      {/* Interactive Calendar Dropdown Modal */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            right: 0,
            width: 290,
            background: '#ffffff',
            borderRadius: 14,
            border: '1.5px solid #deeaf4',
            boxShadow: '0 12px 30px rgba(15, 23, 42, 0.15), 0 4px 10px rgba(15, 23, 42, 0.06)',
            padding: '14px',
            zIndex: 1050
          }}
        >
          {/* Header: Month/Year navigation */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10
          }}>
            <button
              type="button"
              onClick={prevMonth}
              title="Previous Month"
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#475569'
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#e2e8f0'}
              onMouseLeave={e => e.currentTarget.style.background = '#f8fafc'}
            >
              <ChevronLeft size={16} />
            </button>

            <span style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>
              {monthNames[viewMonth]} {viewYear}
            </span>

            <button
              type="button"
              onClick={nextMonth}
              title="Next Month"
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#475569'
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#e2e8f0'}
              onMouseLeave={e => e.currentTarget.style.background = '#f8fafc'}
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Quick Filter Buttons */}
          <div style={{
            display: 'flex',
            gap: 6,
            marginBottom: 10,
            paddingBottom: 8,
            borderBottom: '1px solid #f1f5f9'
          }}>
            <button
              type="button"
              onClick={() => {
                onChange('');
                setIsOpen(false);
              }}
              style={{
                flex: 1,
                padding: '4px 6px',
                fontSize: 11,
                fontWeight: 700,
                borderRadius: 6,
                border: `1px solid ${!selectedDate ? brandColor : '#e2e8f0'}`,
                background: !selectedDate ? '#eef5fa' : '#ffffff',
                color: !selectedDate ? brandColor : '#64748b',
                cursor: 'pointer'
              }}
            >
              All Dates
            </button>
            <button
              type="button"
              onClick={() => {
                onChange(todayStr);
                const parts = todayStr.split('-').map(Number);
                setViewYear(parts[0]);
                setViewMonth(parts[1] - 1);
                setIsOpen(false);
              }}
              style={{
                flex: 1,
                padding: '4px 6px',
                fontSize: 11,
                fontWeight: 700,
                borderRadius: 6,
                border: `1px solid ${selectedDate === todayStr ? brandColor : '#e2e8f0'}`,
                background: selectedDate === todayStr ? '#eef5fa' : '#ffffff',
                color: selectedDate === todayStr ? brandColor : '#64748b',
                cursor: 'pointer'
              }}
            >
              Today
            </button>
          </div>

          {/* Week Days Row */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            textAlign: 'center',
            marginBottom: 6
          }}>
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d, idx) => (
              <span
                key={d}
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: idx === 0 || idx === 6 ? '#94a3b8' : '#64748b',
                  textTransform: 'uppercase'
                }}
              >
                {d}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: 3,
            textAlign: 'center'
          }}>
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`blank-${i}`} style={{ height: 32 }} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const isSelected = selectedDate === dateStr;
              const isToday = todayStr === dateStr;
              const count = taskCountMap[dateStr] || 0;

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => {
                    onChange(dateStr);
                    setIsOpen(false);
                  }}
                  title={count > 0 ? `${count} task(s) on ${dateStr}` : dateStr}
                  style={{
                    height: 32,
                    width: '100%',
                    borderRadius: 7,
                    border: isToday && !isSelected ? `1.5px solid ${brandColor}` : '1px solid transparent',
                    background: isSelected ? brandColor : '#ffffff',
                    color: isSelected ? '#ffffff' : (isToday ? brandColor : '#1e293b'),
                    fontSize: 12,
                    fontWeight: isSelected || isToday ? 800 : 500,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    transition: 'all 0.1s ease',
                    padding: 0
                  }}
                  onMouseEnter={e => {
                    if (!isSelected) e.currentTarget.style.background = '#f1f5f9';
                  }}
                  onMouseLeave={e => {
                    if (!isSelected) e.currentTarget.style.background = '#ffffff';
                  }}
                >
                  <span>{dayNum}</span>
                  {count > 0 && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: 2,
                        width: 4,
                        height: 4,
                        borderRadius: '50%',
                        background: isSelected ? '#ffffff' : '#16a34a'
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const MyTasks = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    tasks,
    currentUser,
    completeTask,
    updateTask,
    reviseTask,
    deleteTask,
    refreshData,
    isLoadingData,
    addToast,
    checkPermission
  } = useTaskContext();

  const [activeTab, setActiveTab] = useState('all'); // all, pending, in_progress, completed, delayed, cancelled
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPriority, setFilterPriority] = useState('all');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTaskForCompletion, setSelectedTaskForCompletion] = useState(null);
  const [taskToEdit, setTaskToEdit] = useState(null);
  const [taskToRevise, setTaskToRevise] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);

  // Sync tab from URL query params (e.g. from Dashboard cards)
  useEffect(() => {
    const tabParam = searchParams.get('tab') || searchParams.get('status');
    if (tabParam) {
      const lower = tabParam.toLowerCase().replace(/[\s_-]+/g, '');
      if (lower === 'pending') setActiveTab('pending');
      else if (lower === 'active' || lower === 'inprogress') setActiveTab('in_progress');
      else if (lower === 'completed') setActiveTab('completed');
      else if (lower === 'delayed' || lower === 'overdue') setActiveTab('delayed');
      else if (lower === 'cancelled' || lower === 'canceled') setActiveTab('cancelled');
      else if (lower === 'all') setActiveTab('all');
    }
  }, [searchParams]);

  const role = currentUser?.role || currentUser?.backendRole || 'user';
  const isAdmin = role === 'admin' || role === 'super_admin' || currentUser?.backendRole === 'admin' || currentUser?.backendRole === 'super_admin';
  const isManager = role === 'manager' || role === 'sales_manager' || isAdmin;
  const currentUid = currentUser?.id || currentUser?._id;
  const currentEmail = currentUser?.email?.toLowerCase();

  const userPerms = Array.isArray(currentUser?.permissions)
    ? currentUser.permissions
    : (Array.isArray(currentUser?.permissionsList) ? currentUser.permissionsList : []);
  const canCreateTask = Boolean(
    isAdmin ||
    (userPerms.length > 0
      ? userPerms.includes('create_task')
      : (isManager || currentUser?.permissions?.canCreateTask || (typeof checkPermission === 'function' && checkPermission('create_task'))))
  );

  const now = new Date();
  const todayStr = getLocalDateStr(now);

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = getLocalDateStr(tomorrow);

  const dayOfWeek = now.getDay();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - dayOfWeek);
  const startOfWeekStr = getLocalDateStr(startOfWeek);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  const endOfWeekStr = getLocalDateStr(endOfWeek);

  const currentYear = now.getFullYear();
  const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
  const thisMonthPrefix = `${currentYear}-${currentMonth}`;

  // Scoped to current user tasks
  const myTasks = useMemo(() => {
    if (!currentUser) return [];
    const directTasks = tasks.filter(t => {
      const doerId = t.doerId || t.assignedTo?._id || t.assignedTo;
      const doerEmail = t.assignedTo?.email?.toLowerCase();
      return (
        doerId === currentUid ||
        (currentEmail && doerEmail && doerEmail === currentEmail)
      );
    });
    // If admin or manager has no self-assigned tasks, fallback to all tasks for full visibility
    if (directTasks.length === 0 && (isAdmin || isManager)) {
      return tasks;
    }
    return directTasks;
  }, [tasks, currentUser, currentUid, currentEmail, isAdmin, isManager]);

  // Tab counts
  const tabCounts = useMemo(() => {
    return {
      all: myTasks.length,
      pending: myTasks.filter(t => (t.status === 'Pending' || t.status === 'pending')).length,
      in_progress: myTasks.filter(t => (t.status === 'In Progress' || t.status === 'in_progress')).length,
      completed: myTasks.filter(t => (t.status === 'Completed' || t.status === 'completed')).length,
      delayed: myTasks.filter(t => isTaskOverdue(t, now)).length,
      cancelled: myTasks.filter(t => (t.status === 'Cancelled' || t.status === 'cancelled')).length,
    };
  }, [myTasks, now]);

  // Filtered by tab, search, priority
  const filteredTasks = useMemo(() => {
    return myTasks.filter(t => {
      // 1. Search
      const q = searchTerm.toLowerCase();
      const matchSearch = !searchTerm ||
        t.title?.toLowerCase().includes(q) ||
        t.code?.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q);

      // 2. Priority
      const matchPriority = filterPriority === 'all' ||
        (t.priority && t.priority.toLowerCase() === filterPriority.toLowerCase());

      // 3. Tab filter
      const st = (t.status || 'Pending').toLowerCase();

      let matchTab = true;
      if (activeTab === 'pending') {
        matchTab = st === 'pending';
      } else if (activeTab === 'in_progress') {
        matchTab = st === 'in progress' || st === 'in_progress';
      } else if (activeTab === 'completed') {
        matchTab = st === 'completed';
      } else if (activeTab === 'delayed') {
        matchTab = isTaskOverdue(t, now);
      } else if (activeTab === 'cancelled') {
        matchTab = st === 'cancelled';
      }

      // 4. Calendar Date filter
      let matchDate = true;
      if (selectedDate) {
        const rawDate = t.dueDate || '';
        const taskDueDate = rawDate.includes('T') ? rawDate.split('T')[0] : rawDate;
        matchDate = taskDueDate === selectedDate;
      }

      return matchSearch && matchPriority && matchTab && matchDate;
    });
  }, [myTasks, searchTerm, filterPriority, activeTab, selectedDate]);

  // Actions
  const handleStartTask = async (task) => {
    try {
      await updateTask(task.id || task._id, { status: 'In Progress' });
      addToast(`Task "${task.title}" started! Status changed to In Progress.`, 'success');
    } catch (err) {
      addToast('Could not start task', 'error');
    }
  };

  const handleCompleteSubmit = async (completionData) => {
    try {
      await completeTask(completionData);
      addToast('Task submitted for completion! Score updated.', 'success');
    } catch (err) {
      addToast(err?.message || 'Failed to complete task', 'error');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div style={{ paddingBottom: 48, display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* ── Page Header ── */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        background: '#ffffff',
        padding: '16px 20px',
        borderRadius: 14,
        border: '1px solid #eef2f6',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: '#eef5fa',
            color: BRAND,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid #deeaf4'
          }}>
            <UserCheck size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0 }}>
                My Tasks
              </h1>
              <span style={{
                background: selectedDate ? '#fee2e2' : '#eef5fa',
                color: selectedDate ? '#dc2626' : BRAND,
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 99,
                border: `1px solid ${selectedDate ? '#fecaca' : '#deeaf4'}`
              }}>
                {selectedDate ? `${filteredTasks.length} on ${formatDate(selectedDate)}` : `${tabCounts.all} Assigned`}
              </span>
            </div>
            <p style={{ fontSize: 12, color: '#64748b', margin: '2px 0 0', fontWeight: 500 }}>
              {role === 'user'
                ? 'Your personal work queue — execute tasks, attach proofs when required, and hit 0.00% target score'
                : 'Tasks assigned directly to you for action and SLA delivery'}
            </p>
          </div>
        </div>

        {/* Action & Filter controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* Interactive Calendar Date Picker */}
          <CalendarDatePicker
            selectedDate={selectedDate}
            onChange={(dateStr) => setSelectedDate(dateStr)}
            todayStr={todayStr}
            tasks={myTasks}
            brandColor={BRAND}
          />

          {/* Quick "Today" Shortcut Button */}
          <button
            type="button"
            onClick={() => setSelectedDate(selectedDate === todayStr ? '' : todayStr)}
            title="Toggle Today's tasks"
            style={{
              padding: '6px 12px',
              background: selectedDate === todayStr ? BRAND : '#ffffff',
              color: selectedDate === todayStr ? '#ffffff' : '#475569',
              border: `1.5px solid ${selectedDate === todayStr ? BRAND : '#cbd5e1'}`,
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => {
              if (selectedDate !== todayStr) {
                e.currentTarget.style.borderColor = BRAND;
                e.currentTarget.style.color = BRAND;
              }
            }}
            onMouseLeave={e => {
              if (selectedDate !== todayStr) {
                e.currentTarget.style.borderColor = '#cbd5e1';
                e.currentTarget.style.color = '#475569';
              }
            }}
          >
            <span>Today</span>
          </button>

          {canCreateTask && (
            <button
              type="button"
              onClick={() => navigate('/tasks/create')}
              style={{
                padding: '7px 15px',
                background: BRAND,
                color: '#ffffff',
                border: 'none',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 1px 3px rgba(46, 111, 160, 0.3)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#245a84'}
              onMouseLeave={e => e.currentTarget.style.background = BRAND}
            >
              <Plus size={15} />
              <span>Create Task</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Status Filter Tabs Bar ── */}
      <div style={{
        background: '#ffffff',
        padding: '10px 16px',
        borderRadius: 14,
        border: '1px solid #eef2f6',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12
      }}>
        {/* Filter Tabs: [All] [Pending] [In Progress] [Completed] [Delayed] [Cancelled] */}
        <div
          className="no-scrollbar touch-scroll-row"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            overflowX: 'auto',
            WebkitOverflowScrolling: 'touch',
            maxWidth: '100%',
            flexWrap: 'nowrap',
            paddingBottom: 2
          }}
        >
          {[
            { id: 'all', label: 'All', count: tabCounts.all },
            { id: 'pending', label: 'Pending', count: tabCounts.pending },
            { id: 'in_progress', label: 'In Progress', count: tabCounts.in_progress },
            { id: 'completed', label: 'Completed', count: tabCounts.completed },
            { id: 'delayed', label: 'Delayed', count: tabCounts.delayed, alert: tabCounts.delayed > 0 },
            { id: 'cancelled', label: 'Cancelled', count: tabCounts.cancelled },
          ].map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 12px',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: isActive ? 700 : 600,
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  border: isActive ? `1px solid ${BRAND}` : '1px solid #e2e8f0',
                  background: isActive ? '#eef5fa' : '#ffffff',
                  color: isActive ? BRAND : '#475569',
                  transition: 'all 0.15s ease'
                }}
              >
                <span>{tab.label}</span>
                <span style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  padding: '1px 6px',
                  borderRadius: 99,
                  background: tab.alert ? '#fee2e2' : (isActive ? '#deeaf4' : '#f1f5f9'),
                  color: tab.alert ? '#dc2626' : (isActive ? BRAND : '#64748b'),
                }}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Priority Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', width: 'auto' }}>
          <div style={{ position: 'relative', flex: '1 1 160px' }}>
            <Search size={13} color="#94a3b8" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <input
              type="text"
              placeholder="Search Task..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                padding: '6px 12px 6px 30px',
                fontSize: 12,
                borderRadius: 7,
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                outline: 'none',
                width: '100%',
                minWidth: 150,
                color: '#0f172a',
                transition: 'all 0.15s ease'
              }}
              onFocus={e => { e.currentTarget.style.borderColor = BRAND; e.currentTarget.style.background = '#ffffff'; }}
              onBlur={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.background = '#f8fafc'; }}
            />
          </div>

          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              style={{
                appearance: 'none',
                WebkitAppearance: 'none',
                MozAppearance: 'none',
                fontSize: 12,
                fontWeight: 600,
                padding: '6px 26px 6px 10px',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 7,
                color: '#334155',
                outline: 'none',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onFocus={e => { e.currentTarget.style.borderColor = BRAND; e.currentTarget.style.background = '#ffffff'; }}
              onBlur={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.background = '#f8fafc'; }}
            >
              <option value="all">All Priorities</option>
              <option value="Urgent">Urgent</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <ChevronDown size={13} color="#64748b" style={{ position: 'absolute', right: 8, pointerEvents: 'none' }} />
          </div>
        </div>
      </div>

      {/* ── Task Cards Action Board ── */}
      {filteredTasks.length === 0 ? (
        <div style={{
          background: '#ffffff',
          borderRadius: 14,
          border: '1px solid #eef2f6',
          padding: '60px 24px',
          textAlign: 'center'
        }}>
          <div style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: '#f0fdf4',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 14px',
            border: '1px solid #bbf7d0'
          }}>
            <CheckCircle2 size={24} color="#16a34a" />
          </div>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>All Caught Up!</h3>
          <p style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
            No tasks found in the selected tab. Your deliverable queue is clean.
          </p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))',
          gap: 16
        }}>
          {filteredTasks.map(task => {
            const isDone = task.status === 'Completed' || task.status === 'completed';
            const isDelayed = isTaskOverdue(task, now);
            const isCompulsoryProof = task.requiresAttachment || task.isProofRequired;
            const isToday = task.dueDate && task.dueDate.startsWith(todayStr);

            const isSuperOrAdmin = isAdmin || role === 'superadmin' || currentUser?.backendRole === 'admin';
            const canEdit = isSuperOrAdmin || (isManager && (task.assignedBy === currentUid || task.assignedBy?._id === currentUid));
            const canDelete = isSuperOrAdmin || (isManager && (task.assignedBy === currentUid || task.assignedBy?._id === currentUid));

            const statusStripeColor = isDone
              ? '#16a34a'
              : isDelayed
                ? '#ef4444'
                : (task.status === 'In Progress' || task.status === 'in_progress')
                  ? '#0284c7'
                  : BRAND;

            return (
              <div
                key={task.id || task._id}
                style={{
                  background: '#ffffff',
                  borderRadius: 14,
                  border: `1px solid ${isDelayed ? '#fee2e2' : '#eef2f6'}`,
                  borderTop: `3px solid ${statusStripeColor}`,
                  padding: '16px 18px',
                  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 14,
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  position: 'relative'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 10px 22px -4px rgba(46, 111, 160, 0.12), 0 2px 6px -1px rgba(0, 0, 0, 0.03)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = '0 1px 3px rgba(15, 23, 42, 0.04)';
                }}
              >
                {/* Top badges */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '2px 7px',
                        borderRadius: 6,
                        background: '#f1f5f9',
                        color: '#334155',
                        border: '1px solid #e2e8f0',
                        letterSpacing: '0.02em'
                      }}>
                        {task.code || 'TSK'}
                      </span>
                      <PriorityBadge priority={task.priority || 'Medium'} />
                    </div>
                    <TaskStatusBadge status={task.status || 'Pending'} />
                  </div>

                  {/* Title & Description */}
                  <h3
                    style={{
                      fontSize: 14.5,
                      fontWeight: 700,
                      color: '#0f172a',
                      margin: '6px 0 4px',
                      lineHeight: 1.35,
                      cursor: 'pointer',
                      transition: 'color 0.15s ease'
                    }}
                    onClick={() => navigate(`/tasks/${task.id || task._id}`)}
                    onMouseEnter={e => e.currentTarget.style.color = BRAND}
                    onMouseLeave={e => e.currentTarget.style.color = '#0f172a'}
                  >
                    {task.title}
                  </h3>

                  {task.description && (
                    <p style={{
                      fontSize: 12.5,
                      color: '#64748b',
                      margin: '0 0 10px',
                      lineHeight: 1.45,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden'
                    }}>
                      {task.description}
                    </p>
                  )}

                  {/* Metadata tags */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 8 }}>
                    {/* Due Date */}
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: isDelayed ? '#dc2626' : isToday ? '#d97706' : '#475569',
                      background: isDelayed ? '#fef2f2' : isToday ? '#fffbeb' : '#f8fafc',
                      padding: '3px 8px',
                      borderRadius: 6,
                      border: `1px solid ${isDelayed ? '#fee2e2' : isToday ? '#fef3c7' : '#e2e8f0'}`
                    }}>
                      <Calendar size={12} strokeWidth={2} />
                      <span>Due: {isToday ? 'Today' : formatDate(task.dueDate || task.revisedDate)}</span>
                    </div>

                    {/* Revised Badge */}
                    {Boolean(task.isRevised || Number(task.revisionCount) > 0) && (
                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11,
                        fontWeight: 700,
                        color: '#b45309',
                        background: '#fffbeb',
                        padding: '3px 8px',
                        borderRadius: 6,
                        border: '1px solid #fde68a'
                      }}>
                        <RotateCcw size={11} strokeWidth={2.2} />
                        <span>Rev #{task.revisionCount || 1}</span>
                      </div>
                    )}

                    {/* Frequency */}
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#15803d',
                      background: '#f0fdf4',
                      padding: '3px 8px',
                      borderRadius: 6,
                      border: '1px solid #bbf7d0'
                    }}>
                      <Clock size={11} strokeWidth={2} />
                      <span>{task.frequency || 'Daily'}</span>
                    </div>

                    {/* Attachment Rule Badge */}
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 11,
                      fontWeight: 700,
                      color: isCompulsoryProof ? '#b45309' : '#64748b',
                      background: isCompulsoryProof ? '#fffbeb' : '#f8fafc',
                      padding: '3px 8px',
                      borderRadius: 6,
                      border: `1px solid ${isCompulsoryProof ? '#fde68a' : '#e2e8f0'}`
                    }}>
                      <Paperclip size={11} strokeWidth={2} />
                      <span>{isCompulsoryProof ? 'Compulsory Proof' : 'Optional Proof'}</span>
                    </div>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  paddingTop: 12,
                  borderTop: '1px solid #f1f5f9'
                }}>
                  <div>
                    {isDone ? (
                      <span style={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: '#15803d',
                        background: '#dcfce7',
                        border: '1px solid #bbf7d0',
                        padding: '3px 9px',
                        borderRadius: 99,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4
                      }}>
                        <CheckCircle2 size={13} strokeWidth={2.5} /> Completed
                      </span>
                    ) : (
                      <span style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: '#64748b'
                      }}>
                        Click to view & take action
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/tasks/${task.id || task._id}`)}
                    title="View Task Details"
                    style={{
                      padding: '6px 14px',
                      background: '#f8fbfe',
                      color: BRAND,
                      border: '1.5px solid #deeaf4',
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = BRAND;
                      e.currentTarget.style.color = '#ffffff';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = '#f8fbfe';
                      e.currentTarget.style.color = BRAND;
                    }}
                  >
                    <Eye size={14} />
                    <span>View Task</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Complete Task Modal */}
      <CompleteTaskModal
        isOpen={!!selectedTaskForCompletion}
        onClose={() => setSelectedTaskForCompletion(null)}
        task={selectedTaskForCompletion}
        onComplete={handleCompleteSubmit}
      />

      {/* Edit Task Modal */}
      <EditTaskModal
        isOpen={!!taskToEdit}
        onClose={() => setTaskToEdit(null)}
        task={taskToEdit}
        onSave={async (id, data) => {
          await updateTask(id, data);
          setTaskToEdit(null);
          addToast('Task updated successfully!', 'success');
        }}
      />

      {/* Revise Task Modal */}
      <ReviseTaskModal
        isOpen={!!taskToRevise}
        onClose={() => setTaskToRevise(null)}
        task={taskToRevise}
        onRevise={async (id, revData) => {
          if (reviseTask) {
            await reviseTask(id, revData);
          }
          setTaskToRevise(null);
        }}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={!!taskToDelete}
        onClose={() => setTaskToDelete(null)}
        task={taskToDelete}
        onConfirm={async (target) => {
          await deleteTask(target._id || target.backendId || target.id || target);
          setTaskToDelete(null);
        }}
      />
    </div>
  );
};
