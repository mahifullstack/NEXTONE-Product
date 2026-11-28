import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Layers, Plus, Filter, Search, Download, RefreshCw,
  Calendar, User, Clock, AlertCircle, CheckCircle2,
  Eye, Trash2, Edit3, ArrowUpDown,
  Paperclip, ShieldAlert, Sparkles, ChevronLeft, ChevronRight, ChevronDown, RotateCcw, CalendarClock, FileSpreadsheet
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { CompleteTaskModal } from '../../components/task/CompleteTaskModal.jsx';
import { DeleteConfirmationModal } from '../../components/task/DeleteConfirmationModal.jsx';
import { EditTaskModal } from '../../components/task/EditTaskModal.jsx';
import { ReviseTaskModal } from '../../components/task/ReviseTaskModal.jsx';
import { ImportTasksModal } from '../../components/task/ImportTasksModal.jsx';
import { TaskStatusBadge } from '../../components/common/TaskStatusBadge.jsx';
import { PriorityBadge } from '../../components/common/PriorityBadge.jsx';
import { getLocalDateStr, isTaskOverdue } from '../../utils/dataMappers.js';
import { USERS } from '../../data/users.js';

const BRAND = '#2E6FA0';

export const AllTasks = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const {
    tasks = [],
    activeCompanyContext,
    currentUser,
    completeTask,
    deleteTask,
    updateTask,
    reviseTask,
    users = USERS,
    refreshData,
    isLoadingData,
    addToast,
    checkPermission
  } = useTaskContext();

  const role = currentUser?.role || currentUser?.backendRole || 'user';
  const isAdmin = role === 'admin' || role === 'super_admin' || currentUser?.backendRole === 'admin' || currentUser?.backendRole === 'super_admin';
  const isManager = role === 'manager' || role === 'sales_manager' || isAdmin;
  const userPerms = Array.isArray(currentUser?.permissions)
    ? currentUser.permissions
    : (Array.isArray(currentUser?.permissionsList) ? currentUser.permissionsList : []);
  const canCreate = Boolean(
    isAdmin ||
    (userPerms.length > 0
      ? userPerms.includes('create_task')
      : (isManager || currentUser?.permissions?.canCreateTask || (typeof checkPermission === 'function' && checkPermission('create_task'))))
  );

  // Filters State matching documentation: [Employee ▼] [Status ▼] [Priority ▼] [Frequency ▼] [Date ▼]
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterFrequency, setFilterFrequency] = useState('all');
  const [filterDate, setFilterDate] = useState('all');

  const [selectedTaskForCompletion, setSelectedTaskForCompletion] = useState(null);
  const [activeMenuTaskId, setActiveMenuTaskId] = useState(null);
  const [sortField, setSortField] = useState('dueDate');
  const [sortDirection, setSortDirection] = useState('asc'); // 'asc' | 'desc'
  const [taskToEdit, setTaskToEdit] = useState(null);
  const [taskToRevise, setTaskToRevise] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Today reference
  const todayStr = getLocalDateStr();

  // Synchronize state with URL search params (e.g. from Dashboard cards)
  useEffect(() => {
    const statusParam = searchParams.get('status');
    if (statusParam) {
      const norm = statusParam.toLowerCase().replace(/[\s_-]+/g, '');
      if (norm === 'pending') setFilterStatus('Pending');
      else if (norm === 'inprogress') setFilterStatus('In Progress');
      else if (norm === 'completed') setFilterStatus('Completed');
      else if (norm === 'delayed' || norm === 'overdue') setFilterStatus('Delayed');
      else if (norm === 'cancelled' || norm === 'canceled') setFilterStatus('Cancelled');
      else if (norm === 'all') setFilterStatus('all');
      else setFilterStatus(statusParam);
    } else {
      setFilterStatus('all');
    }

    const filterParam = searchParams.get('filter');
    if (filterParam) {
      if (filterParam === 'today') setFilterDate('today');
      else if (filterParam === 'overdue') setFilterDate('overdue');
      else if (filterParam === 'upcoming') setFilterDate('upcoming');
    } else {
      setFilterDate('all');
    }

    const empParam = searchParams.get('employee') || searchParams.get('doerId');
    if (empParam) {
      setFilterEmployee(empParam);
    } else {
      setFilterEmployee('all');
    }
  }, [searchParams]);

  // Reset page to 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterEmployee, filterStatus, filterPriority, filterFrequency, filterDate, pageSize]);

  // Handle status filter change (syncs URL & state)
  const handleStatusFilterChange = (newStatus) => {
    setFilterStatus(newStatus);
    const newParams = new URLSearchParams(searchParams);
    if (newStatus === 'all') {
      newParams.delete('status');
    } else {
      const mapParam = {
        'Pending': 'pending',
        'In Progress': 'in_progress',
        'Completed': 'completed',
        'Delayed': 'delayed',
        'Cancelled': 'cancelled'
      }[newStatus] || newStatus.toLowerCase();
      newParams.set('status', mapParam);
    }
    setSearchParams(newParams);
  };

  // Reset all filters and clear search params
  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterEmployee('all');
    setFilterStatus('all');
    setFilterPriority('all');
    setFilterFrequency('all');
    setFilterDate('all');
    setSearchParams({});
  };

  // Status counts for interactive filter cards (matching Dashboard business logic)
  const statusCounts = useMemo(() => {
    let pending = 0;
    let inProgress = 0;
    let completed = 0;
    let delayed = 0;
    let cancelled = 0;

    (tasks || []).forEach(t => {
      const s = (t.status || 'Pending').toLowerCase().replace(/[\s_-]+/g, '');
      if (s === 'completed') {
        completed++;
      } else if (s === 'cancelled' || s === 'canceled') {
        cancelled++;
      } else if (s === 'delayed' || s === 'overdue' || Boolean(t.isDelayed)) {
        delayed++;
      } else if (s === 'inprogress') {
        inProgress++;
      } else {
        pending++;
      }
    });

    return {
      total: (tasks || []).length,
      pending,
      inProgress,
      completed,
      delayed,
      cancelled
    };
  }, [tasks]);

  // Filter tasks with strict business condition matching
  const filteredTasks = useMemo(() => {
    return (tasks || []).filter(t => {
      // 1. Search (Title, Code, Description)
      const q = searchTerm.toLowerCase();
      const matchSearch = !searchTerm ||
        t.title?.toLowerCase().includes(q) ||
        t.code?.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q);

      // 2. Employee filter
      const doerId = t.doerId || t.assignedTo?._id || t.assignedTo;
      const matchEmployee = filterEmployee === 'all' || doerId === filterEmployee;

      // 3. Status filter
      let matchStatus = true;
      if (filterStatus !== 'all') {
        const normFilter = (filterStatus || '').toLowerCase().replace(/[\s_-]+/g, '');
        const normStatus = (t.status || 'Pending').toLowerCase().replace(/[\s_-]+/g, '');

        if (normFilter === 'pending') {
          // Show ONLY tasks whose status is Pending
          matchStatus = normStatus === 'pending';
        } else if (normFilter === 'inprogress') {
          // Show ONLY In Progress tasks
          matchStatus = normStatus === 'inprogress';
        } else if (normFilter === 'completed') {
          // Show ONLY Completed tasks
          matchStatus = normStatus === 'completed';
        } else if (normFilter === 'delayed' || normFilter === 'overdue') {
          // Show ONLY tasks whose status is Delayed or Overdue
          matchStatus = normStatus === 'delayed' || normStatus === 'overdue' || Boolean(t.isDelayed) || isTaskOverdue(t);
        } else if (normFilter === 'cancelled' || normFilter === 'canceled') {
          // Show ONLY cancelled tasks
          matchStatus = normStatus === 'cancelled' || normStatus === 'canceled';
        } else {
          matchStatus = normStatus === normFilter;
        }
      }

      // 4. Priority filter
      const matchPriority = filterPriority === 'all' ||
        (t.priority && t.priority.toLowerCase() === filterPriority.toLowerCase());

      // 5. Frequency filter
      const currentFreq = t.frequency || 'Daily';
      const matchFrequency = filterFrequency === 'all' ||
        currentFreq.toLowerCase() === filterFrequency.toLowerCase();

      // 6. Date filter
      let matchDate = true;
      if (filterDate === 'today') {
        matchDate = t.dueDate && t.dueDate.startsWith(todayStr);
      } else if (filterDate === 'overdue') {
        matchDate = isTaskOverdue(t);
      } else if (filterDate === 'upcoming') {
        matchDate = t.dueDate && t.dueDate > todayStr;
      } else if (filterDate !== 'all' && filterDate) {
        const rawDate = t.dueDate || t.taskDate || t.scheduledDate || '';
        const taskDueDate = rawDate.includes('T') ? rawDate.split('T')[0] : rawDate.split(' ')[0];
        matchDate = taskDueDate === filterDate;
      }

      return matchSearch && matchEmployee && matchStatus && matchPriority && matchFrequency && matchDate;
    });
  }, [tasks, searchTerm, filterEmployee, filterStatus, filterPriority, filterFrequency, filterDate, todayStr]);

  // Pagination calculations
  const totalTasks = filteredTasks.length;
  const totalPages = Math.max(1, Math.ceil(totalTasks / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const paginatedTasks = useMemo(() => {
    return filteredTasks.slice(startIndex, startIndex + pageSize);
  }, [filteredTasks, startIndex, pageSize]);

  // Handle task complete submit
  const handleCompleteSubmit = async (completionData) => {
    try {
      await completeTask(completionData);
      addToast('Task successfully completed!', 'success');
    } catch (err) {
      addToast(err?.message || 'Failed to complete task', 'error');
    }
  };

  // Quick status change
  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await updateTask(taskId, { status: newStatus });
      addToast(`Task status updated to ${newStatus}`, 'success');
      setActiveMenuTaskId(null);
    } catch (err) {
      addToast('Failed to update status', 'error');
    }
  };

  // Format date helper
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
    <div style={{ paddingBottom: 48, display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ── Top Header Section ── */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        background: '#ffffff',
        padding: '20px 24px',
        borderRadius: 16,
        border: '1.5px solid #e0edf5',
        boxShadow: '0 2px 8px rgba(46,111,160,0.06)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: '#eef5fa',
            color: BRAND,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1.5px solid #deeaf4',
            boxShadow: '0 4px 12px rgba(46,111,160,0.12)'
          }}>
            <Layers size={24} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 style={{ fontSize: 22, fontWeight: 900, color: '#0d2137', letterSpacing: '-0.02em', margin: 0 }}>
                {activeCompanyContext ? `${activeCompanyContext.name} Tasks` : 'Tasks'}
              </h1>
              <span style={{
                background: '#eef5fa',
                color: BRAND,
                fontSize: 11,
                fontWeight: 800,
                padding: '3px 9px',
                borderRadius: 99,
                border: '1px solid #deeaf4'
              }}>
                {filteredTasks.length} {filteredTasks.length === 1 ? 'Record' : 'Records'}
              </span>
            </div>
            <p style={{ fontSize: 12.5, color: '#5a7d96', margin: '4px 0 0', fontWeight: 500 }}>
              {activeCompanyContext
                ? `Central task register for ${activeCompanyContext.name} (${activeCompanyContext.code || 'Company Workspace'})`
                : 'Central Master Register for tracking, assigning, monitoring, and auditing organizational deliverables'}
            </p>
          </div>
        </div>

        {/* Top Actions */}
        {canCreate && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              style={{
                padding: '9px 16px',
                background: '#ffffff',
                color: BRAND,
                border: `1.5px solid ${BRAND}`,
                borderRadius: 10,
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                transition: 'all 0.15s'
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#eef5fa'}
              onMouseLeave={e => e.currentTarget.style.background = '#ffffff'}
            >
              <FileSpreadsheet size={15} />
              <span>Import Excel</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/tasks/create')}
              style={{
                padding: '9px 18px',
                background: BRAND,
                color: '#ffffff',
                border: 'none',
                borderRadius: 10,
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 4px 14px rgba(46,111,160,0.3)',
                transition: 'all 0.15s'
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#245a84'}
              onMouseLeave={e => e.currentTarget.style.background = BRAND}
            >
              <Plus size={16} />
              <span>Create Task</span>
            </button>
          </div>
        )}
      </div>

      {/* ── Interactive Status Filter Cards (Sync with Dashboard & Table) ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
        gap: 10
      }}>
        {[
          { key: 'all', label: 'Total Tasks', count: statusCounts.total, color: '#2563eb', bg: '#eff6ff' },
          { key: 'Pending', label: 'Pending', count: statusCounts.pending, color: '#0284c7', bg: '#f0f9ff' },
          { key: 'In Progress', label: 'In Progress', count: statusCounts.inProgress, color: '#7c3aed', bg: '#faf5ff' },
          { key: 'Completed', label: 'Completed', count: statusCounts.completed, color: '#16a34a', bg: '#ecfdf5' },
          { key: 'Delayed', label: 'Delayed', count: statusCounts.delayed, color: '#e11d48', bg: '#fff1f2' },
          { key: 'Cancelled', label: 'Cancelled', count: statusCounts.cancelled, color: '#64748b', bg: '#f8fafc' }
        ].map(card => {
          const isActive = (filterStatus || 'all').toLowerCase().replace(/[\s_-]+/g, '') === card.key.toLowerCase().replace(/[\s_-]+/g, '');
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => handleStatusFilterChange(card.key)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                padding: '10px 14px',
                borderRadius: 12,
                border: `1.5px solid ${isActive ? card.color : '#e0edf5'}`,
                background: isActive ? card.bg : '#ffffff',
                boxShadow: isActive ? `0 3px 10px ${card.color}22` : '0 1px 3px rgba(46,111,160,0.04)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                textAlign: 'left',
                position: 'relative'
              }}
              onMouseEnter={e => {
                if (!isActive) e.currentTarget.style.borderColor = card.color;
              }}
              onMouseLeave={e => {
                if (!isActive) e.currentTarget.style.borderColor = '#e0edf5';
              }}
            >
              <div style={{
                fontSize: 11,
                fontWeight: 700,
                color: isActive ? card.color : '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: 3
              }}>
                {card.label}
              </div>
              <div style={{
                fontSize: 20,
                fontWeight: 800,
                color: isActive ? card.color : '#0d2137',
                lineHeight: 1.1
              }}>
                {card.count}
              </div>
              {isActive && (
                <div style={{
                  position: 'absolute',
                  top: 9,
                  right: 9,
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: card.color
                }} />
              )}
            </button>
          );
        })}
      </div>

      {/* ── Search & Filter Toolbar ── */}
      <div style={{
        background: '#ffffff',
        padding: '14px 18px',
        borderRadius: 14,
        border: '1.5px solid #e0edf5',
        boxShadow: '0 2px 8px rgba(46,111,160,0.04)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }}>
        {/* Top line: Search Bar + Active Filters Reset */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 280px' }}>
            <Search size={15} color="#8bafc4" style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search tasks by title, code or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px 9px 38px',
                fontSize: 12.5,
                fontWeight: 500,
                background: '#f8fbfe',
                border: '1.5px solid #deeaf4',
                borderRadius: 9,
                outline: 'none',
                color: '#0d2137',
                fontFamily: 'inherit',
                transition: 'all 0.15s'
              }}
              onFocus={e => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.borderColor = BRAND; }}
              onBlur={e => { e.currentTarget.style.background = '#f8fbfe'; e.currentTarget.style.borderColor = '#deeaf4'; }}
            />
          </div>

          {(filterEmployee !== 'all' || filterStatus !== 'all' || filterPriority !== 'all' || filterFrequency !== 'all' || filterDate !== 'all' || searchTerm) && (
            <button
              type="button"
              onClick={handleResetFilters}
              style={{
                fontSize: 11.5,
                fontWeight: 700,
                padding: '7px 12px',
                background: '#fee2e2',
                color: '#dc2626',
                border: '1px solid #fecaca',
                borderRadius: 8,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5
              }}
            >
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Filter Dropdowns Line (Compact, inline, auto width) */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#64748b', fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', marginRight: 4 }}>
            <Filter size={13} color={BRAND} />
            <span>Filters:</span>
          </div>

          {/* Employee */}
          <select
            value={filterEmployee}
            onChange={(e) => setFilterEmployee(e.target.value)}
            style={{
              width: 'auto',
              minWidth: 140,
              maxWidth: 190,
              flex: '0 0 auto',
              fontSize: 12,
              fontWeight: 600,
              padding: '7px 10px',
              background: filterEmployee !== 'all' ? '#eef5fa' : '#ffffff',
              border: `1.5px solid ${filterEmployee !== 'all' ? BRAND : '#deeaf4'}`,
              borderRadius: 8,
              color: filterEmployee !== 'all' ? BRAND : '#2c4a60',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="all">All Employees</option>
            {users.map(u => (
              <option key={u.id || u._id} value={u.id || u._id}>
                {u.name}
              </option>
            ))}
          </select>

          {/* Status */}
          <select
            value={filterStatus}
            onChange={(e) => handleStatusFilterChange(e.target.value)}
            style={{
              width: 'auto',
              minWidth: 125,
              maxWidth: 160,
              flex: '0 0 auto',
              fontSize: 12,
              fontWeight: 600,
              padding: '7px 10px',
              background: filterStatus !== 'all' ? '#eef5fa' : '#ffffff',
              border: `1.5px solid ${filterStatus !== 'all' ? BRAND : '#deeaf4'}`,
              borderRadius: 8,
              color: filterStatus !== 'all' ? BRAND : '#2c4a60',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="all">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Delayed">Delayed</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          {/* Priority */}
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            style={{
              width: 'auto',
              minWidth: 120,
              maxWidth: 150,
              flex: '0 0 auto',
              fontSize: 12,
              fontWeight: 600,
              padding: '7px 10px',
              background: filterPriority !== 'all' ? '#eef5fa' : '#ffffff',
              border: `1.5px solid ${filterPriority !== 'all' ? BRAND : '#deeaf4'}`,
              borderRadius: 8,
              color: filterPriority !== 'all' ? BRAND : '#2c4a60',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="all">All Priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          {/* Frequency */}
          <select
            value={filterFrequency}
            onChange={(e) => setFilterFrequency(e.target.value)}
            style={{
              width: 'auto',
              minWidth: 125,
              maxWidth: 160,
              flex: '0 0 auto',
              fontSize: 12,
              fontWeight: 600,
              padding: '7px 10px',
              background: filterFrequency !== 'all' ? '#eef5fa' : '#ffffff',
              border: `1.5px solid ${filterFrequency !== 'all' ? BRAND : '#deeaf4'}`,
              borderRadius: 8,
              color: filterFrequency !== 'all' ? BRAND : '#2c4a60',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="all">All Frequencies</option>
            <option value="Daily">Daily</option>
            <option value="Weekly">Weekly</option>
            <option value="Monthly">Monthly</option>
            <option value="Quarterly">Quarterly</option>
            <option value="Yearly">Yearly</option>
            <option value="Once">One-Time / Ad-hoc</option>
          </select>

          {/* Date Filter & Calendar Picker */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            background: filterDate !== 'all' ? '#eef5fa' : '#ffffff',
            border: `1.5px solid ${filterDate !== 'all' ? BRAND : '#deeaf4'}`,
            borderRadius: 8,
            padding: '2px 8px',
            gap: 6
          }}>
            <select
              value={['all', 'today', 'overdue', 'upcoming'].includes(filterDate) ? filterDate : 'custom'}
              onChange={(e) => {
                if (e.target.value !== 'custom') {
                  setFilterDate(e.target.value);
                }
              }}
              style={{
                border: 'none',
                background: 'transparent',
                fontSize: 12,
                fontWeight: 600,
                color: filterDate !== 'all' ? BRAND : '#2c4a60',
                outline: 'none',
                cursor: 'pointer',
                padding: '5px 2px'
              }}
            >
              <option value="all">All Dates</option>
              <option value="today">Due Today</option>
              <option value="overdue">Overdue / Delayed</option>
              <option value="upcoming">Upcoming</option>
              {!['all', 'today', 'overdue', 'upcoming'].includes(filterDate) && (
                <option value="custom">{filterDate}</option>
              )}
            </select>
            <input
              type="date"
              title="Pick specific date from calendar"
              value={!['all', 'today', 'overdue', 'upcoming'].includes(filterDate) ? filterDate : ''}
              onChange={(e) => setFilterDate(e.target.value || 'all')}
              style={{
                border: 'none',
                background: 'transparent',
                fontSize: 11,
                color: filterDate !== 'all' ? BRAND : '#475569',
                outline: 'none',
                cursor: 'pointer',
                width: 22,
                padding: 0
              }}
            />
          </div>
        </div>
      </div>

      {/* ── Master Task Table (Exact Documentation Layout) ── */}
      <div style={{
        background: '#ffffff',
        borderRadius: 16,
        border: '1.5px solid #e0edf5',
        boxShadow: '0 2px 10px rgba(46,111,160,0.06)',
        overflow: 'hidden'
      }}>
        {isLoadingData && tasks.length === 0 ? (
          <div style={{ padding: '60px 24px', textAlign: 'center' }}>
            <div style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: '#f0f6fb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              border: '1.5px solid #deeaf4'
            }}>
              <RefreshCw size={26} color={BRAND} style={{ animation: 'spin 1s linear infinite' }} />
            </div>
            <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0d2137', margin: 0 }}>Loading Tasks...</h3>
            <p style={{ fontSize: 12.5, color: '#5a7d96', marginTop: 6 }}>
              Fetching latest tasks from the system...
            </p>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div style={{ padding: '60px 24px', textAlign: 'center' }}>
            <div style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: '#f0f6fb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              border: '1.5px solid #deeaf4'
            }}>
              <Layers size={28} color={BRAND} />
            </div>
            <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0d2137', margin: 0 }}>No Tasks Found</h3>
            <p style={{ fontSize: 12.5, color: '#5a7d96', marginTop: 6 }}>
              No tasks match your current filter criteria. Try adjusting or resetting your filters.
            </p>
          </div>
        ) : (
          <>
            <div
              className="clean-table-container no-scrollbar responsive-table-wrapper task-desktop-only"
              style={{
                width: '100%',
                overflowX: 'auto',
                WebkitOverflowScrolling: 'touch'
              }}
            >
              <table style={{ width: '100%', minWidth: 760, borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8fbfe', borderBottom: '2px solid #e0edf5' }}>
                    <th style={{ padding: '12px 14px', textAlign: 'left', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Task
                    </th>
                    <th style={{ padding: '12px 12px', textAlign: 'left', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Assigned To
                    </th>
                    <th style={{ padding: '12px 10px', textAlign: 'left', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Priority
                    </th>
                    <th style={{ padding: '12px 10px', textAlign: 'left', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Due Date
                    </th>
                    <th style={{ padding: '12px 10px', textAlign: 'left', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Frequency
                    </th>
                    <th style={{ padding: '12px 10px', textAlign: 'left', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Status
                    </th>
                    <th style={{ padding: '12px 14px', textAlign: 'right', fontSize: 11, fontWeight: 800, color: '#5a7d96', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTasks.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: '60px 20px', textAlign: 'center', background: '#fafcff' }}>
                        <div style={{
                          width: 56,
                          height: 56,
                          borderRadius: 16,
                          background: '#f1f5f9',
                          color: '#64748b',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          margin: '0 auto 14px'
                        }}>
                          <Clock size={28} color="#64748b" />
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 800, color: '#0d2137', marginBottom: 6 }}>
                          {filterStatus !== 'all' ? `No ${filterStatus} Tasks Found` : 'No Tasks Found'}
                        </div>
                        <p style={{ fontSize: 13, color: '#64748b', maxWidth: 420, margin: '0 auto 16px', lineHeight: 1.5 }}>
                          {filterStatus !== 'all'
                            ? `There are currently no tasks matching the "${filterStatus}" status filter.`
                            : 'No tasks have been created or match your active search criteria.'}
                        </p>
                        {filterStatus !== 'all' && (
                          <button
                            type="button"
                            onClick={handleResetFilters}
                            style={{
                              padding: '8px 18px',
                              background: BRAND,
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: 8,
                              fontSize: 12.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                              boxShadow: '0 2px 8px rgba(46,111,160,0.2)'
                            }}
                          >
                            View All Tasks
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    paginatedTasks.map((task) => {
                      const doerUser = users.find(u => (u.id || u._id) === (task.doerId || task.assignedTo?._id || task.assignedTo));
                      const doerName = task.doerName || doerUser?.name || 'Rahul Sharma';
                      const initial = doerName ? doerName[0].toUpperCase() : 'U';

                      const isDone = task.status === 'Completed' || task.status === 'completed';
                      const isDelayed = isTaskOverdue(task);
                      const isCompulsoryProof = task.requiresAttachment || task.isProofRequired;

                      const isMyTask = (
                        task.doerId === currentUser?.id ||
                        task.doerId === currentUser?._id ||
                        task.assignedTo?._id === currentUser?.id ||
                        task.assignedTo?._id === currentUser?._id ||
                        (currentUser?.email && task.assignedTo?.email && task.assignedTo.email.toLowerCase() === currentUser.email.toLowerCase())
                      );

                      const currentUid = currentUser?.id || currentUser?._id;
                      const isSuperAdmin = role === 'super_admin' || currentUser?.backendRole === 'super_admin';
                      const isOwner = currentUser?.isCompanyOwner || currentUser?.isCompanyAccount || role === 'owner';
                      const isUnrestricted = isSuperAdmin || isOwner;
                      const hasCustomPerms = userPerms.length > 0;
                      const canComplete = !isDone && (isUnrestricted || (hasCustomPerms ? userPerms.includes('complete_task') : (isAdmin || isManager || isMyTask)));
                      const canDelete = isUnrestricted || (hasCustomPerms ? (userPerms.includes('delete_task') || userPerms.includes('cancel_task')) : (isAdmin || (isManager && (task.assignedBy === currentUid || task.assignedBy?._id === currentUid))));
                      const canEdit = isUnrestricted || (hasCustomPerms ? userPerms.includes('edit_task') : (isAdmin || (isManager && (task.assignedBy === currentUid || task.assignedBy?._id === currentUid))));

                      return (
                        <tr
                          key={task.id || task._id}
                          style={{
                            borderBottom: '1px solid #eef5fa',
                            transition: 'background 0.12s'
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = '#f9fcfe'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          {/* Task Title & Code */}
                          <td style={{ padding: '12px 14px', minWidth: 180 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                              <span style={{
                                fontSize: 10.5,
                                fontWeight: 800,
                                padding: '2px 7px',
                                borderRadius: 6,
                                background: '#eef5fa',
                                color: BRAND,
                                border: '1px solid #deeaf4',
                                letterSpacing: '0.02em'
                              }}>
                                {task.code || 'TSK'}
                              </span>
                              {isCompulsoryProof && (
                                <span
                                  title="Compulsory proof/attachment required to mark complete"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 3,
                                    fontSize: 9.5,
                                    fontWeight: 800,
                                    padding: '1px 6px',
                                    borderRadius: 4,
                                    background: '#fef3c7',
                                    color: '#b45309',
                                    border: '1px solid #fde68a'
                                  }}
                                >
                                  <Paperclip size={9} /> Proof Required
                                </span>
                              )}
                            </div>
                            <div
                              style={{
                                fontSize: 13,
                                fontWeight: 700,
                                color: '#0d2137',
                                cursor: 'pointer',
                                lineHeight: 1.35
                              }}
                              onClick={() => navigate(`/tasks/${task.id || task._id}`)}
                              title="Click to view details"
                            >
                              {task.title}
                            </div>
                            {task.description && (
                              <div style={{ fontSize: 11.5, color: '#8bafc4', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 280 }}>
                                {task.description}
                              </div>
                            )}
                          </td>

                          {/* Assigned To */}
                          <td style={{ padding: '12px 12px', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div style={{
                                width: 26,
                                height: 26,
                                borderRadius: '50%',
                                background: BRAND,
                                color: '#ffffff',
                                fontSize: 11,
                                fontWeight: 800,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                              }}>
                                {initial}
                              </div>
                              <div>
                                <div style={{ fontSize: 12, fontWeight: 700, color: '#2c4a60' }}>
                                  {doerName}
                                </div>
                                <div style={{ fontSize: 10, color: '#8bafc4' }}>
                                  {(() => {
                                    const desig = doerUser?.designation?.designationName || doerUser?.designationName || (typeof doerUser?.designation === 'string' && doerUser?.designation !== 'Sales Executive' ? doerUser.designation : null) || task.assignedTo?.designation?.designationName;
                                    if (desig) return desig;
                                    const dept = doerUser?.department?.departmentName || doerUser?.departmentName || (typeof doerUser?.department === 'string' && doerUser?.department !== 'Management' ? doerUser.department : null) || task.assignedTo?.department?.departmentName;
                                    if (dept) return dept;
                                    const r = (doerUser?.role || task.assignedTo?.role || '').toLowerCase();
                                    if (r === 'super_admin' || r === 'superadmin') return 'Super Admin';
                                    if (r === 'admin' || r === 'company_admin') return 'Admin';
                                    if (r === 'owner' || r === 'company_owner') return 'Company Owner';
                                    if (r === 'hod') return 'HOD';
                                    if (r === 'manager' || r === 'sales_manager') return 'Manager';
                                    if (r === 'employee' || r === 'user' || r === 'sales_executive' || r === 'executive') return 'Employee';
                                    return doerUser?.roleLabel || 'Employee';
                                  })()}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Priority */}
                          <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                            <PriorityBadge priority={task.priority || 'Medium'} />
                          </td>

                          {/* Due Date */}
                          <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                            <div style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              fontSize: 12,
                              fontWeight: 600,
                              color: isDelayed ? '#dc2626' : '#2c4a60'
                            }}>
                              <Calendar size={12} color={isDelayed ? '#dc2626' : '#8bafc4'} />
                              <span>{formatDate(task.dueDate || task.revisedDate)}</span>
                            </div>
                            {Boolean(task.isRevised || Number(task.revisionCount) > 0) && (
                              <div style={{ marginTop: 2 }}>
                                <span style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  padding: '1.5px 6px',
                                  borderRadius: 4,
                                  background: '#fffbeb',
                                  color: '#b45309',
                                  border: '1px solid #fde68a',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3
                                }}>
                                  <RotateCcw size={9.5} /> Rev #{task.revisionCount || 1}
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Frequency */}
                          <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: 10.5,
                              fontWeight: 700,
                              padding: '2.5px 8px',
                              borderRadius: 6,
                              background: '#f0fdf4',
                              color: '#15803d',
                              border: '1px solid #bbf7d0'
                            }}>
                              <Clock size={10.5} />
                              {task.frequency || 'Daily'}
                            </span>
                          </td>

                          {/* Status */}
                          <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                            <TaskStatusBadge status={task.status || 'Pending'} />
                          </td>

                          {/* Action */}
                          <td style={{ padding: '12px 14px', textAlign: 'right', whiteSpace: 'nowrap', position: 'relative' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                              {/* View Button */}
                              <button
                                type="button"
                                onClick={() => navigate(`/tasks/${task.id || task._id}`)}
                                title="View Task Details"
                                style={{
                                  padding: '5px 10px',
                                  background: '#f8fbfe',
                                  color: BRAND,
                                  border: '1.5px solid #deeaf4',
                                  borderRadius: 7,
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  transition: 'all 0.15s'
                                }}
                                onMouseEnter={e => { e.currentTarget.style.background = BRAND; e.currentTarget.style.color = '#fff'; }}
                                onMouseLeave={e => { e.currentTarget.style.background = '#f8fbfe'; e.currentTarget.style.color = BRAND; }}
                              >
                                <Eye size={13} />
                                <span>View</span>
                              </button>

                              {/* Edit Button (Unified Form) */}
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(`/tasks/${task._id || task.id}/edit`);
                                  }}
                                  title="Edit Task"
                                  style={{
                                    padding: '5px 10px',
                                    background: '#f8fafc',
                                    color: '#0f172a',
                                    border: '1.5px solid #cbd5e1',
                                    borderRadius: 7,
                                    fontSize: 11.5,
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    transition: 'all 0.15s'
                                  }}
                                  onMouseEnter={e => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.borderColor = BRAND; }}
                                  onMouseLeave={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
                                >
                                  <Edit3 size={13} color={BRAND} />
                                  <span>Edit</span>
                                </button>
                              )}

                              {/* Delete Button */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setTaskToDelete(task);
                                }}
                                title="Delete Task"
                                style={{
                                  padding: '5px 8px',
                                  background: '#fef2f2',
                                  color: '#dc2626',
                                  border: '1.5px solid #fecaca',
                                  borderRadius: 7,
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  transition: 'all 0.15s'
                                }}
                                onMouseEnter={e => { e.currentTarget.style.background = '#dc2626'; e.currentTarget.style.color = '#fff'; }}
                                onMouseLeave={e => { e.currentTarget.style.background = '#fef2f2'; e.currentTarget.style.color = '#dc2626'; }}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    }))}
                </tbody>
              </table>
            </div>

            {/* ── Mobile Card View (Strictly visible on <= 768px screens) ── */}
            <div className="task-mobile-only" style={{ padding: '12px 14px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {filteredTasks.length === 0 ? (
                  <div style={{
                    padding: '40px 16px',
                    textAlign: 'center',
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1.5px dashed #cbd5e1'
                  }}>
                    <Clock size={32} color="#94a3b8" style={{ margin: '0 auto 10px' }} />
                    <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>
                      {filterStatus !== 'all' ? `No ${filterStatus} Tasks Found` : 'No Tasks Found'}
                    </div>
                    <p style={{ fontSize: 12, color: '#64748b', margin: '0 auto 14px', maxWidth: 300 }}>
                      {filterStatus !== 'all'
                        ? `There are currently no tasks matching the "${filterStatus}" filter.`
                        : 'No tasks match your active filters.'}
                    </p>
                    {filterStatus !== 'all' && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        style={{
                          padding: '7px 14px',
                          background: BRAND,
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: 8,
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        View All Tasks
                      </button>
                    )}
                  </div>
                ) : (
                  paginatedTasks.map((task) => {
                    const doerUser = users.find(u => (u.id || u._id) === (task.doerId || task.assignedTo?._id || task.assignedTo));
                    const doerName = task.doerName || doerUser?.name || 'Rahul Sharma';
                    const initial = doerName ? doerName[0].toUpperCase() : 'U';

                    const isDone = task.status === 'Completed' || task.status === 'completed';
                    const isDelayed = isTaskOverdue(task);
                    const isCompulsoryProof = task.requiresAttachment || task.isProofRequired;

                    const isMyTask = (
                      task.doerId === currentUser?.id ||
                      task.doerId === currentUser?._id ||
                      task.assignedTo?._id === currentUser?.id ||
                      task.assignedTo?._id === currentUser?._id ||
                      (currentUser?.email && task.assignedTo?.email && task.assignedTo.email.toLowerCase() === currentUser.email.toLowerCase())
                    );

                    const currentUid = currentUser?.id || currentUser?._id;
                    const isSuperAdmin = role === 'super_admin' || currentUser?.backendRole === 'super_admin';
                    const isOwner = currentUser?.isCompanyOwner || currentUser?.isCompanyAccount || role === 'owner';
                    const isUnrestricted = isSuperAdmin || isOwner;
                    const hasCustomPerms = userPerms.length > 0;
                    const canComplete = !isDone && (isUnrestricted || (hasCustomPerms ? userPerms.includes('complete_task') : (isAdmin || isManager || isMyTask)));
                    const canDelete = isUnrestricted || (hasCustomPerms ? (userPerms.includes('delete_task') || userPerms.includes('cancel_task')) : (isAdmin || (isManager && (task.assignedBy === currentUid || task.assignedBy?._id === currentUid))));
                    const canEdit = isUnrestricted || (hasCustomPerms ? userPerms.includes('edit_task') : (isAdmin || (isManager && (task.assignedBy === currentUid || task.assignedBy?._id === currentUid))));

                    const statusBorderColor = isDone ? '#10b981' : isDelayed ? '#ef4444' : (task.status === 'In Progress' ? '#0284c7' : BRAND);

                    return (
                      <div
                        key={task.id || task._id}
                        style={{
                          background: '#ffffff',
                          borderRadius: 12,
                          border: '1px solid #e2e8f0',
                          borderLeft: `4px solid ${statusBorderColor}`,
                          padding: '14px 14px',
                          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10
                        }}
                      >
                        {/* Top Badges Row */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{
                              fontSize: 10.5,
                              fontWeight: 800,
                              padding: '2px 7px',
                              borderRadius: 6,
                              background: '#eef5fa',
                              color: BRAND,
                              border: '1px solid #deeaf4',
                              letterSpacing: '0.02em'
                            }}>
                              {task.code || 'TSK'}
                            </span>
                            <PriorityBadge priority={task.priority || 'Medium'} />
                            {isCompulsoryProof && (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3,
                                  fontSize: 9.5,
                                  fontWeight: 800,
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                  background: '#fef3c7',
                                  color: '#b45309',
                                  border: '1px solid #fde68a'
                                }}
                              >
                                <Paperclip size={9} /> Proof
                              </span>
                            )}
                          </div>
                          <TaskStatusBadge status={task.status || 'Pending'} />
                        </div>

                        {/* Title & Description */}
                        <div>
                          <div
                            style={{
                              fontSize: 14,
                              fontWeight: 700,
                              color: '#0d2137',
                              lineHeight: 1.35,
                              cursor: 'pointer'
                            }}
                            onClick={() => navigate(`/tasks/${task.id || task._id}`)}
                          >
                            {task.title}
                          </div>
                          {task.description && (
                            <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 3, lineHeight: 1.3 }}>
                              {task.description}
                            </div>
                          )}
                        </div>

                        {/* Meta Information: Assignee, Due Date, Frequency */}
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 10px',
                          background: '#f8fafc',
                          borderRadius: 8,
                          fontSize: 11.5,
                          flexWrap: 'wrap',
                          gap: 8
                        }}>
                          {/* Assignee */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div style={{
                              width: 22,
                              height: 22,
                              borderRadius: '50%',
                              background: BRAND,
                              color: '#ffffff',
                              fontSize: 10,
                              fontWeight: 800,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0
                            }}>
                              {initial}
                            </div>
                            <span style={{ fontWeight: 700, color: '#1e293b' }}>{doerName}</span>
                          </div>

                          {/* Frequency */}
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            fontWeight: 700,
                            color: '#15803d',
                            background: '#f0fdf4',
                            padding: '2px 6px',
                            borderRadius: 5,
                            border: '1px solid #bbf7d0',
                            fontSize: 10.5
                          }}>
                            <Clock size={10} /> {task.frequency || 'Daily'}
                          </span>

                          {/* Due Date */}
                          <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontWeight: 700,
                            color: isDelayed ? '#dc2626' : '#475569'
                          }}>
                            <Calendar size={11} color={isDelayed ? '#dc2626' : '#64748b'} />
                            <span>{formatDate(task.dueDate || task.revisedDate)}</span>
                            {Boolean(task.isRevised || Number(task.revisionCount) > 0) && (
                              <span style={{
                                fontSize: 9,
                                padding: '1px 4px',
                                borderRadius: 4,
                                background: '#fffbeb',
                                color: '#b45309',
                                border: '1px solid #fde68a'
                              }}>
                                Rev #{task.revisionCount || 1}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Mobile Actions Bar */}
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          paddingTop: 4,
                          borderTop: '1px solid #f1f5f9'
                        }}>
                          <button
                            type="button"
                            onClick={() => navigate(`/tasks/${task.id || task._id}`)}
                            style={{
                              flex: 1,
                              padding: '8px 12px',
                              background: '#f8fbfe',
                              color: BRAND,
                              border: '1.5px solid #deeaf4',
                              borderRadius: 8,
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 5
                            }}
                          >
                            <Eye size={13} />
                            <span>View Details</span>
                          </button>

                          {canComplete && (
                              <button
                                type="button"
                                onClick={() => setSelectedTaskForCompletion(task)}
                                title="Complete Task"
                                style={{
                                  flex: 1,
                                  padding: '8px 12px',
                                  background: '#16a34a',
                                  color: '#ffffff',
                                  border: 'none',
                                  borderRadius: 8,
                                  fontSize: 12,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: 5
                                }}
                              >
                                <CheckCircle2 size={13} />
                                <span>Complete</span>
                              </button>
                          )}

                          {canEdit && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/tasks/${task._id || task.id}/edit`);
                              }}
                              style={{
                                padding: '8px 12px',
                                background: '#f8fafc',
                                color: '#0f172a',
                                border: '1.5px solid #cbd5e1',
                                borderRadius: 8,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              title="Edit Task"
                            >
                              <Edit3 size={13} color={BRAND} />
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setTaskToDelete(task);
                              }}
                              style={{
                                padding: '8px 12px',
                                background: '#fef2f2',
                                color: '#dc2626',
                                border: '1.5px solid #fecaca',
                                borderRadius: 8,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              title="Delete Task"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  }))}
              </div>
            </div>

            {/* Redesigned Modern Pagination Controls Bar */}
            {totalTasks > 0 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 24px',
                  borderTop: '1px solid #eef2f6',
                  background: '#ffffff',
                  flexWrap: 'wrap',
                  gap: 14
                }}
              >
                {/* Left: Summary and Page Size */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 12.5, color: '#64748b', fontWeight: 500 }}>
                    Showing <strong style={{ color: '#0f172a', fontWeight: 700 }}>{totalTasks === 0 ? 0 : startIndex + 1}</strong>–<strong style={{ color: '#0f172a', fontWeight: 700 }}>{Math.min(startIndex + pageSize, totalTasks)}</strong> of{' '}
                    <strong style={{ color: '#0f172a', fontWeight: 700 }}>{totalTasks}</strong> tasks
                  </span>

                  <div style={{ width: 1, height: 16, background: '#e2e8f0' }} />

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>Rows per page:</span>
                    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                      <select
                        value={pageSize}
                        onChange={(e) => {
                          setPageSize(Number(e.target.value));
                          setCurrentPage(1);
                        }}
                        style={{
                          appearance: 'none',
                          WebkitAppearance: 'none',
                          MozAppearance: 'none',
                          padding: '5px 28px 5px 10px',
                          borderRadius: 7,
                          border: '1px solid #e2e8f0',
                          background: '#f8fafc',
                          fontSize: 12,
                          fontWeight: 600,
                          color: '#0f172a',
                          cursor: 'pointer',
                          outline: 'none',
                          transition: 'border-color 0.15s ease, background 0.15s ease'
                        }}
                        onFocus={(e) => { e.currentTarget.style.borderColor = BRAND; e.currentTarget.style.background = '#ffffff'; }}
                        onBlur={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.background = '#f8fafc'; }}
                      >
                        <option value={5}>5</option>
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                      </select>
                      <ChevronDown
                        size={13}
                        color="#64748b"
                        style={{ position: 'absolute', right: 8, pointerEvents: 'none' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Right: Page Navigation Buttons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={safeCurrentPage <= 1}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '6px 12px',
                      borderRadius: 7,
                      border: '1px solid #e2e8f0',
                      background: safeCurrentPage <= 1 ? '#f8fafc' : '#ffffff',
                      color: safeCurrentPage <= 1 ? '#94a3b8' : '#334155',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: safeCurrentPage <= 1 ? 'not-allowed' : 'pointer',
                      opacity: safeCurrentPage <= 1 ? 0.6 : 1,
                      boxShadow: safeCurrentPage <= 1 ? 'none' : '0 1px 2px rgba(0, 0, 0, 0.03)',
                      transition: 'all 0.15s ease',
                      userSelect: 'none'
                    }}
                    onMouseEnter={(e) => {
                      if (safeCurrentPage > 1) {
                        e.currentTarget.style.background = '#f1f5f9';
                        e.currentTarget.style.borderColor = '#cbd5e1';
                        e.currentTarget.style.color = '#0f172a';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (safeCurrentPage > 1) {
                        e.currentTarget.style.background = '#ffffff';
                        e.currentTarget.style.borderColor = '#e2e8f0';
                        e.currentTarget.style.color = '#334155';
                      }
                    }}
                  >
                    <ChevronLeft size={14} strokeWidth={2.2} />
                    <span>Previous</span>
                  </button>

                  {/* Page numbers */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter(p => p === 1 || p === totalPages || Math.abs(p - safeCurrentPage) <= 1)
                      .map((pageNum, idx, arr) => {
                        const prevPage = arr[idx - 1];
                        const isEllipsis = prevPage && pageNum - prevPage > 1;
                        const isActive = pageNum === safeCurrentPage;

                        return (
                          <React.Fragment key={pageNum}>
                            {isEllipsis && (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  width: 26,
                                  height: 32,
                                  color: '#94a3b8',
                                  fontSize: 13,
                                  fontWeight: 600,
                                  userSelect: 'none'
                                }}
                              >
                                •••
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => setCurrentPage(pageNum)}
                              style={{
                                minWidth: 32,
                                height: 32,
                                padding: '0 8px',
                                borderRadius: 7,
                                border: isActive ? `1px solid ${BRAND}` : '1px solid transparent',
                                background: isActive ? BRAND : 'transparent',
                                color: isActive ? '#ffffff' : '#475569',
                                fontSize: 12,
                                fontWeight: isActive ? 700 : 600,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: isActive ? '0 1px 3px rgba(46, 111, 160, 0.28)' : 'none',
                                transition: 'all 0.15s ease',
                                userSelect: 'none'
                              }}
                              onMouseEnter={(e) => {
                                if (!isActive) {
                                  e.currentTarget.style.background = '#f1f5f9';
                                  e.currentTarget.style.color = '#0f172a';
                                }
                              }}
                              onMouseLeave={(e) => {
                                if (!isActive) {
                                  e.currentTarget.style.background = 'transparent';
                                  e.currentTarget.style.color = '#475569';
                                }
                              }}
                            >
                              {pageNum}
                            </button>
                          </React.Fragment>
                        );
                      })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={safeCurrentPage >= totalPages}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '6px 12px',
                      borderRadius: 7,
                      border: '1px solid #e2e8f0',
                      background: safeCurrentPage >= totalPages ? '#f8fafc' : '#ffffff',
                      color: safeCurrentPage >= totalPages ? '#94a3b8' : '#334155',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: safeCurrentPage >= totalPages ? 'not-allowed' : 'pointer',
                      opacity: safeCurrentPage >= totalPages ? 0.6 : 1,
                      boxShadow: safeCurrentPage >= totalPages ? 'none' : '0 1px 2px rgba(0, 0, 0, 0.03)',
                      transition: 'all 0.15s ease',
                      userSelect: 'none'
                    }}
                    onMouseEnter={(e) => {
                      if (safeCurrentPage < totalPages) {
                        e.currentTarget.style.background = '#f1f5f9';
                        e.currentTarget.style.borderColor = '#cbd5e1';
                        e.currentTarget.style.color = '#0f172a';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (safeCurrentPage < totalPages) {
                        e.currentTarget.style.background = '#ffffff';
                        e.currentTarget.style.borderColor = '#e2e8f0';
                        e.currentTarget.style.color = '#334155';
                      }
                    }}
                  >
                    <span>Next</span>
                    <ChevronRight size={14} strokeWidth={2.2} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Complete Task Modal */}
      <CompleteTaskModal
        isOpen={!!selectedTaskForCompletion}
        onClose={() => setSelectedTaskForCompletion(null)}
        task={selectedTaskForCompletion}
        onComplete={handleCompleteSubmit}
      />

      {/* Custom Professional Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={!!taskToDelete}
        onClose={() => setTaskToDelete(null)}
        task={taskToDelete}
        onConfirm={async (target) => {
          await deleteTask(target._id || target.backendId || target.id || target);
          setTaskToDelete(null);
        }}
      />

      {/* Edit Task Modal */}
      <EditTaskModal
        isOpen={!!taskToEdit}
        onClose={() => setTaskToEdit(null)}
        task={taskToEdit}
        onSave={async (taskId, updatedData) => {
          await updateTask(taskId, updatedData);
          setTaskToEdit(null);
          addToast('Task updated successfully!', 'success');
        }}
      />

      {/* Revise Task Modal */}
      <ReviseTaskModal
        isOpen={!!taskToRevise}
        onClose={() => setTaskToRevise(null)}
        task={taskToRevise}
        onRevise={async (taskId, revData) => {
          if (reviseTask) {
            await reviseTask(taskId, revData);
          }
          setTaskToRevise(null);
        }}
      />

      {/* Import Tasks from Excel Modal */}
      <ImportTasksModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />
    </div>
  );
};
