import React, { useState, useEffect, useMemo } from 'react';
import {
  BarChart3, Download, CheckCircle2, Clock,
  AlertTriangle, TrendingUp, RefreshCw, FileText, Users, Zap,
  Calendar, Layers, Filter, Search, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, RotateCcw, X, Briefcase, Award, ChevronDown
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { reportApi } from '../../utils/api.js';
import { USERS } from '../../data/users.js';
import { TaskStatusBadge } from '../../components/common/TaskStatusBadge.jsx';
import { PriorityBadge } from '../../components/common/PriorityBadge.jsx';
import { calculateMinusScore, isTaskCompletedDelayed } from '../../utils/score.js';
import { getLocalDateStr, isTaskOverdue } from '../../utils/dataMappers.js';

const BRAND = '#2E6FA0';
const BRAND_LIGHT = '#eef5fa';
const BRAND_TINT = '#deeaf4';

const StatCard = ({ label, value, sub, color, bg, border, icon: Icon }) => (
  <div style={{
    background: '#ffffff',
    border: `1.5px solid ${border}`,
    borderRadius: 14,
    padding: '16px 18px',
    boxShadow: '0 1px 3px rgba(15,23,42,0.04)',
    transition: 'all 0.15s',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between'
  }}>
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
      <span style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#94a3b8' }}>
        {label}
      </span>
      <div style={{
        width: 34,
        height: 34,
        borderRadius: 10,
        background: bg,
        color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <Icon size={17} strokeWidth={2.3} />
      </div>
    </div>
    <div>
      <div style={{ fontSize: 26, fontWeight: 900, color, letterSpacing: '-0.03em', lineHeight: 1, marginBottom: 4 }}>
        {value}
      </div>
      <div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 500 }}>{sub}</div>
    </div>
  </div>
);

export const Reports = () => {
  const { tasks = [], currentUser, users = USERS, addToast, isLiveBackend } = useTaskContext();

  // Documentation defined tabs:
  // All Tasks | Pending Tasks | Completed Tasks | Delayed Tasks | User Performance | Doer Score
  const [reportType, setReportType] = useState('all'); 
  const [liveReport, setLiveReport] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);

  // Filters: [Executive] [Priority] [Frequency] [Date] [Search]
  const [filterExecutive, setFilterExecutive] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterFrequency, setFilterFrequency] = useState('all');
  const [filterDate, setFilterDate] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // ── Pagination State ──
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const todayStr = getLocalDateStr();

  // Reset pagination on tab or filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [reportType, filterExecutive, filterPriority, filterFrequency, filterDate, searchQuery, pageSize]);

  /* ── Fetch live report from backend ── */
  const fetchReport = async (type) => {
    const token = localStorage.getItem('nexton_token');
    if (!token) return;
    setLoadingReport(true);
    try {
      let data = null;
      if (type === 'pending') {
        const res = await reportApi.getPending();
        data = res?.data || null;
      } else if (type === 'completed') {
        const res = await reportApi.getCompleted();
        data = res?.data || null;
      } else if (type === 'delayed') {
        const res = await reportApi.getDelayed();
        data = res?.data || null;
      } else if (type === 'performance') {
        const res = await reportApi.getUserPerformance();
        data = res?.data || null;
      } else if (type === 'scores') {
        const res = await reportApi.getDoerScore();
        data = res?.data || null;
      }
      setLiveReport(data);
    } catch (err) {
      console.warn('Could not load live report:', err.message);
    } finally {
      setLoadingReport(false);
    }
  };

  useEffect(() => {
    fetchReport(reportType);
  }, [reportType]);

  // Filtered Tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q ||
        t.title?.toLowerCase().includes(q) ||
        t.code?.toLowerCase().includes(q) ||
        t.doerName?.toLowerCase().includes(q) ||
        t.category?.toLowerCase().includes(q);

      const doerId = t.doerId || t.assignedTo?._id || t.assignedTo;
      const matchExec = filterExecutive === 'all' || doerId === filterExecutive;

      const st = (t.status || 'Pending').toLowerCase();
      const isPastDue = isTaskOverdue(t);
      const isDone = st === 'completed' || st === 'cancelled';

      let matchTab = true;
      if (reportType === 'pending') matchTab = st === 'pending' || st === 'in progress' || st === 'in_progress';
      else if (reportType === 'completed') matchTab = st === 'completed';
      else if (reportType === 'delayed') matchTab = isPastDue;

      const matchPriority = filterPriority === 'all' || (t.priority && t.priority.toLowerCase() === filterPriority.toLowerCase());
      const matchFreq = filterFrequency === 'all' || (t.frequency && t.frequency.toLowerCase() === filterFrequency.toLowerCase());

      let matchDate = true;
      if (filterDate === 'today') matchDate = t.dueDate && t.dueDate.startsWith(todayStr);
      else if (filterDate === 'overdue') matchDate = isTaskOverdue(t);

      return matchSearch && matchExec && matchTab && matchPriority && matchFreq && matchDate;
    });
  }, [tasks, searchQuery, filterExecutive, reportType, filterPriority, filterFrequency, filterDate, todayStr]);

  // Overall Statistics
  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(t => (t.status || '').toLowerCase() === 'completed').length;
    const pending = tasks.filter(t => {
      const s = (t.status || '').toLowerCase();
      return s === 'pending' || s === 'in progress' || s === 'in_progress';
    }).length;
    const delayed = tasks.filter(t => isTaskOverdue(t)).length;
    const onTime = tasks.filter(t => (t.status || '').toLowerCase() === 'completed' && (t.isOnTime || !t.scoreStatus || t.scoreStatus === 'onTime')).length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const onTimeRate = completed > 0 ? Math.round((onTime / completed) * 100) : 100;
    return { total, completed, pending, delayed, onTime, rate, onTimeRate };
  }, [tasks, todayStr]);

  // User Performance Data (Exact Doer Scoring Formula: On-time 1.0, Delayed 0.5, Pending 0.0)
  const performanceRows = useMemo(() => {
    const userList = (users && users.length > 0) ? users : USERS;
    return userList.map(u => {
      const uId = u.id || u._id;
      const uTasks = tasks.filter(t => (t.doerId || t.assignedTo?._id || t.assignedTo) === uId);
      const activeTasks = uTasks.filter(t => (t.status || '').toLowerCase() !== 'cancelled');
      const totalAssigned = activeTasks.length;
      const completedTasks = activeTasks.filter(t => (t.status || '').toLowerCase() === 'completed');
      const delayed = completedTasks.filter(isTaskCompletedDelayed).length;
      const onTime = completedTasks.length - delayed;
      const done = completedTasks.length;
      const pending = Math.max(0, totalAssigned - done);

      const earned = (onTime * 1.0) + (delayed * 0.5);
      const rate = totalAssigned > 0 ? (earned / totalAssigned) * 100 : 100;
      const deficit = totalAssigned > 0 ? Math.min(0, Math.round((rate - 100) * 100) / 100) : 0;
      const scoreStr = deficit === 0 ? '0.00%' : (deficit % 1 === 0 ? `${deficit.toFixed(0)}%` : `${deficit.toFixed(2)}%`);

      return {
        id: uId,
        name: u.name,
        role: u.role,
        department: u.department || 'Sales Operations',
        assigned: totalAssigned,
        done,
        onTime,
        delayed,
        pending,
        score: scoreStr,
        scoreNum: deficit
      };
    });
  }, [users, tasks, todayStr]);

  // Filtered performance rows if searching
  const filteredPerformanceRows = useMemo(() => {
    if (!searchQuery.trim()) return performanceRows;
    const q = searchQuery.toLowerCase().trim();
    return performanceRows.filter(r => 
      r.name.toLowerCase().includes(q) ||
      r.department.toLowerCase().includes(q) ||
      (r.role || '').toLowerCase().includes(q)
    );
  }, [performanceRows, searchQuery]);

  // ── Pagination Calculation ──
  const activeDataset = (reportType === 'performance' || reportType === 'scores')
    ? filteredPerformanceRows
    : filteredTasks;

  const totalItems = activeDataset.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedTasks = useMemo(() => {
    if (reportType === 'performance' || reportType === 'scores') return [];
    const startIndex = (safeCurrentPage - 1) * pageSize;
    return filteredTasks.slice(startIndex, startIndex + pageSize);
  }, [filteredTasks, safeCurrentPage, pageSize, reportType]);

  const paginatedPerformance = useMemo(() => {
    if (reportType !== 'performance' && reportType !== 'scores') return [];
    const startIndex = (safeCurrentPage - 1) * pageSize;
    return filteredPerformanceRows.slice(startIndex, startIndex + pageSize);
  }, [filteredPerformanceRows, safeCurrentPage, pageSize, reportType]);

  const isFilterActive = searchQuery || filterExecutive !== 'all' || filterPriority !== 'all' || filterFrequency !== 'all' || filterDate !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setFilterExecutive('all');
    setFilterPriority('all');
    setFilterFrequency('all');
    setFilterDate('all');
  };

  /* ── Export (CSV) ── */
  const handleExportCSV = () => {
    if (reportType === 'performance' || reportType === 'scores') {
      const headers = ['Employee', 'Role', 'Department', 'Assigned', 'Done', 'On-Time', 'Delayed', 'Pending', 'Doer Score'];
      const rows = filteredPerformanceRows.map(r => [
        `"${r.name}"`,
        r.role,
        `"${r.department}"`,
        r.assigned,
        r.done,
        r.onTime,
        r.delayed,
        r.pending,
        `"${r.score}"`
      ]);
      const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      downloadCsv(csv, `nexton-doer-performance-${new Date().toISOString().slice(0, 10)}.csv`);
      return;
    }

    const headers = ['Code', 'Title', 'Assigned To', 'Priority', 'Due Date', 'Frequency', 'Status'];
    const rows = filteredTasks.map(t => [
      t.code || t.id,
      `"${(t.title || '').replace(/"/g, '""')}"`,
      `"${t.doerName || ''}"`,
      t.priority || 'Medium',
      t.dueDate || '',
      t.frequency || 'Daily',
      t.status || 'Pending'
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    downloadCsv(csv, `nexton-task-report-${reportType}-${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const downloadCsv = (content, filename) => {
    const blob = new Blob([content], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    addToast('Report exported successfully as CSV!', 'success');
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 60, maxWidth: 1280, margin: '0 auto' }}>
      
      {/* ── TOP HEADER BANNER ── */}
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
            <BarChart3 size={24} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 style={{ fontSize: 22, fontWeight: 900, color: '#0d2137', letterSpacing: '-0.02em', margin: 0 }}>
                Task Reports & SLA Intelligence
              </h1>
            </div>
            <p style={{ fontSize: 12.5, color: '#5a7d96', margin: '4px 0 0', fontWeight: 500 }}>
              Audit-ready intelligence for task completion, SLA adherence, and team doer score benchmarks
            </p>
          </div>
        </div>

        {/* Export & Sync Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => fetchReport(reportType)}
            disabled={loadingReport}
            style={{
              padding: '9px 16px',
              background: '#ffffff',
              color: '#475569',
              border: '1.5px solid #d0e3ef',
              borderRadius: 10,
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              transition: 'all 0.15s'
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#f8fbfe'}
            onMouseLeave={e => e.currentTarget.style.background = '#ffffff'}
          >
            <RefreshCw size={14} className={loadingReport ? "animate-spin" : ""} color={BRAND} />
            <span>{loadingReport ? 'Fetching...' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            style={{
              padding: '9px 18px',
              background: '#059669',
              color: '#ffffff',
              border: 'none',
              borderRadius: 10,
              fontSize: 12.5,
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 4px 14px rgba(5,150,105,0.3)',
              transition: 'all 0.15s'
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#047857'}
            onMouseLeave={e => e.currentTarget.style.background = '#059669'}
          >
            <Download size={15} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* ── KPI STATS CARDS ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
        <StatCard label="Total Tasks" value={stats.total} sub="All assigned deliverables" color={BRAND} bg="#eef5fa" border="#deeaf4" icon={FileText} />
        <StatCard label="Completed" value={stats.completed} sub="Successfully closed" color="#059669" bg="#ecfdf5" border="#bbf7d0" icon={CheckCircle2} />
        <StatCard label="Pending" value={stats.pending} sub="Awaiting completion" color="#0284c7" bg="#f0f9ff" border="#bae6fd" icon={Clock} />
        <StatCard label="Delayed" value={stats.delayed} sub="Crossed SLA deadline" color="#dc2626" bg="#fef2f2" border="#fca5a5" icon={AlertTriangle} />
        <StatCard label="On-Time Rate" value={`${stats.onTimeRate}%`} sub={`${stats.onTime} closed on-time`} color="#0d9488" bg="#f0fdfa" border="#99f6e4" icon={Zap} />
      </div>

      {/* ── CATEGORY TABS & FILTER BAR ── */}
      <div style={{
        background: '#ffffff',
        borderRadius: 16,
        border: '1.5px solid #e0edf5',
        boxShadow: '0 1px 4px rgba(46,111,160,0.04)',
        padding: '16px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: 14
      }}>
        {/* Tab Selector with Dynamic Counts */}
        <div
          className="no-scrollbar touch-scroll-row"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            overflowX: 'auto',
            WebkitOverflowScrolling: 'touch',
            paddingBottom: 4
          }}
        >
          {[
            { id: 'all', label: 'All Tasks', count: stats.total },
            { id: 'pending', label: 'Pending Tasks', count: stats.pending },
            { id: 'completed', label: 'Completed Tasks', count: stats.completed },
            { id: 'delayed', label: 'Delayed Tasks', count: stats.delayed },
            { id: 'performance', label: 'User Performance', count: users.length },
            { id: 'scores', label: 'Doer Score', count: users.length },
          ].map(tab => {
            const isActive = reportType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReportType(tab.id)}
                style={{
                  padding: '7px 16px',
                  borderRadius: 10,
                  fontSize: 12.5,
                  fontWeight: isActive ? 800 : 650,
                  cursor: 'pointer',
                  border: isActive ? `1.5px solid ${BRAND}` : '1.5px solid #e2e8f0',
                  background: isActive ? BRAND : '#ffffff',
                  color: isActive ? '#ffffff' : '#475569',
                  transition: 'all 0.15s',
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7
                }}
              >
                <span>{tab.label}</span>
                <span style={{
                  fontSize: 10.5,
                  fontWeight: 800,
                  padding: '1px 6px',
                  borderRadius: 99,
                  background: isActive ? '#ffffff33' : '#f1f5f9',
                  color: isActive ? '#ffffff' : '#64748b'
                }}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* ── RESPONSIVE COMPACT FILTER TOOLBAR (FIXES FULL-WIDTH DROPDOWNS) ── */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '12px 14px',
          background: '#f8fbfe',
          borderRadius: 12,
          border: '1.5px solid #e0edf5'
        }}>
          {/* Left Controls: Search + Inline Dropdowns */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, flex: 1, minWidth: 260 }}>
            {/* Search Input */}
            <div style={{ position: 'relative', width: 220, minWidth: 180, flex: '0 0 auto' }}>
              <Search size={14} color="#8bafc4" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder={reportType === 'performance' || reportType === 'scores' ? 'Search employee...' : 'Search task title or code...'}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '7px 10px 7px 32px',
                  fontSize: 12,
                  fontWeight: 600,
                  borderRadius: 8,
                  border: '1.5px solid #deeaf4',
                  background: '#ffffff',
                  outline: 'none',
                  color: '#0d2137'
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    padding: 2
                  }}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Task specific dropdowns */}
            {reportType !== 'performance' && reportType !== 'scores' && (
              <>
                {/* Executive Select */}
                <select
                  value={filterExecutive}
                  onChange={e => setFilterExecutive(e.target.value)}
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    padding: '7px 12px',
                    background: '#ffffff',
                    border: '1.5px solid #deeaf4',
                    borderRadius: 8,
                    color: '#0d2137',
                    cursor: 'pointer',
                    width: 'auto',
                    minWidth: 140,
                    maxWidth: 170,
                    flex: '0 0 auto'
                  }}
                >
                  <option value="all">All Executives</option>
                  {users.map(u => (
                    <option key={u.id || u._id} value={u.id || u._id}>{u.name}</option>
                  ))}
                </select>

                {/* Priority Select */}
                <select
                  value={filterPriority}
                  onChange={e => setFilterPriority(e.target.value)}
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    padding: '7px 12px',
                    background: '#ffffff',
                    border: '1.5px solid #deeaf4',
                    borderRadius: 8,
                    color: '#0d2137',
                    cursor: 'pointer',
                    width: 'auto',
                    minWidth: 120,
                    maxWidth: 140,
                    flex: '0 0 auto'
                  }}
                >
                  <option value="all">All Priorities</option>
                  <option value="Urgent">Urgent</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>

                {/* Frequency Select */}
                <select
                  value={filterFrequency}
                  onChange={e => setFilterFrequency(e.target.value)}
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    padding: '7px 12px',
                    background: '#ffffff',
                    border: '1.5px solid #deeaf4',
                    borderRadius: 8,
                    color: '#0d2137',
                    cursor: 'pointer',
                    width: 'auto',
                    minWidth: 120,
                    maxWidth: 140,
                    flex: '0 0 auto'
                  }}
                >
                  <option value="all">All Frequencies</option>
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Monthly">Monthly</option>
                  <option value="One Time">One Time / Once</option>
                </select>

                {/* Date Select */}
                <select
                  value={filterDate}
                  onChange={e => setFilterDate(e.target.value)}
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    padding: '7px 12px',
                    background: '#ffffff',
                    border: '1.5px solid #deeaf4',
                    borderRadius: 8,
                    color: '#0d2137',
                    cursor: 'pointer',
                    width: 'auto',
                    minWidth: 110,
                    maxWidth: 130,
                    flex: '0 0 auto'
                  }}
                >
                  <option value="all">All Dates</option>
                  <option value="today">Due Today</option>
                  <option value="overdue">Overdue</option>
                </select>
              </>
            )}

            {/* Clear Filters Button */}
            {isFilterActive && (
              <button
                type="button"
                onClick={resetFilters}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: '1px solid #fed7aa',
                  background: '#fff7ed',
                  color: '#c2410c',
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                  transition: 'all 0.15s'
                }}
              >
                <RotateCcw size={12} />
                <span>Reset Filters</span>
              </button>
            )}
          </div>

          {/* Right Controls: Page Size Selector & Total Records Count */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>
              Showing {totalItems === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1}–{Math.min(safeCurrentPage * pageSize, totalItems)} of {totalItems}
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>Rows:</span>
              <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                <select
                  value={pageSize}
                  onChange={e => setPageSize(Number(e.target.value))}
                  style={{
                    appearance: 'none',
                    WebkitAppearance: 'none',
                    MozAppearance: 'none',
                    fontSize: 12,
                    fontWeight: 600,
                    padding: '5px 26px 5px 10px',
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: 7,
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
                </select>
                <ChevronDown
                  size={13}
                  color="#64748b"
                  style={{ position: 'absolute', right: 8, pointerEvents: 'none' }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── DATA TABLE CONTAINER ── */}
      <div style={{
        background: '#ffffff',
        borderRadius: 16,
        border: '1.5px solid #e0edf5',
        boxShadow: '0 2px 10px rgba(46,111,160,0.06)',
        overflow: 'hidden'
      }}>
        {/* User Performance / Doer Score Table */}
        {(reportType === 'performance' || reportType === 'scores') ? (
          <>
            <div
              className="clean-table-container no-scrollbar task-desktop-only"
              style={{
                width: '100%',
                overflowX: 'auto',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none'
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8fbfe', borderBottom: '2px solid #e0edf5' }}>
                    <th style={{ padding: '14px 20px', textAlign: 'left', fontSize: 11.5, fontWeight: 850, color: '#475569', textTransform: 'uppercase' }}>
                      Employee
                    </th>
                    <th style={{ padding: '14px 18px', textAlign: 'center', fontSize: 11.5, fontWeight: 850, color: '#475569', textTransform: 'uppercase' }}>
                      Assigned
                    </th>
                    <th style={{ padding: '14px 18px', textAlign: 'center', fontSize: 11.5, fontWeight: 850, color: '#059669', textTransform: 'uppercase' }}>
                      Done
                    </th>
                    <th style={{ padding: '14px 18px', textAlign: 'center', fontSize: 11.5, fontWeight: 850, color: '#0284c7', textTransform: 'uppercase' }}>
                      On-Time
                    </th>
                    <th style={{ padding: '14px 18px', textAlign: 'center', fontSize: 11.5, fontWeight: 850, color: '#dc2626', textTransform: 'uppercase' }}>
                      Delayed
                    </th>
                    <th style={{ padding: '14px 18px', textAlign: 'center', fontSize: 11.5, fontWeight: 850, color: '#b45309', textTransform: 'uppercase' }}>
                      Pending
                    </th>
                    <th style={{ padding: '14px 20px', textAlign: 'right', fontSize: 11.5, fontWeight: 850, color: '#475569', textTransform: 'uppercase' }}>
                      Doer Score (-Deficit)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedPerformance.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: 48, textAlign: 'center', color: '#8bafc4' }}>
                        <Users size={32} color="#cbd5e1" style={{ margin: '0 auto 10px' }} />
                        <div style={{ fontSize: 14, fontWeight: 800, color: '#0d2137' }}>No records found</div>
                        <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>Try clearing the search query.</div>
                      </td>
                    </tr>
                  ) : (
                    paginatedPerformance.map((row, idx) => (
                      <tr
                        key={row.id}
                        style={{
                          borderBottom: '1px solid #eef5fa',
                          background: idx % 2 === 0 ? '#ffffff' : '#fafcfd',
                          transition: 'background 0.12s'
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f0f7fc'}
                        onMouseLeave={e => e.currentTarget.style.background = idx % 2 === 0 ? '#ffffff' : '#fafcfd'}
                      >
                        <td style={{ padding: '14px 20px' }}>
                          <div style={{ fontWeight: 800, color: '#0d2137', fontSize: 13.5 }}>{row.name}</div>
                          <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                            {row.role === 'super_admin' ? 'Super Admin' : row.role === 'admin' ? 'Administrator' : row.role === 'hod' ? 'HOD' : row.role === 'manager' ? 'Manager' : 'Employee'} • {row.department}
                          </div>
                        </td>
                        <td style={{ padding: '14px 18px', textAlign: 'center', fontWeight: 800, color: '#0d2137' }}>
                          {row.assigned}
                        </td>
                        <td style={{ padding: '14px 18px', textAlign: 'center', fontWeight: 800, color: '#059669' }}>
                          {row.done}
                        </td>
                        <td style={{ padding: '14px 18px', textAlign: 'center', fontWeight: 700, color: '#0284c7' }}>
                          {row.onTime}
                        </td>
                        <td style={{ padding: '14px 18px', textAlign: 'center', fontWeight: 700, color: row.delayed > 0 ? '#dc2626' : '#94a3b8' }}>
                          {row.delayed}
                        </td>
                        <td style={{ padding: '14px 18px', textAlign: 'center', fontWeight: 700, color: '#b45309' }}>
                          {row.pending}
                        </td>
                        <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                          <span style={{
                            fontSize: 12.5,
                            fontWeight: 900,
                            padding: '4px 12px',
                            borderRadius: 8,
                            background: row.scoreNum === 0 ? '#ecfdf5' : '#fef2f2',
                            color: row.scoreNum === 0 ? '#059669' : '#dc2626',
                            border: `1px solid ${row.scoreNum === 0 ? '#a7f3d0' : '#fecaca'}`,
                            fontFamily: 'monospace'
                          }}>
                            {row.score}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Employee Performance Cards View */}
            <div className="task-mobile-only" style={{ padding: '12px 14px' }}>
              {paginatedPerformance.length === 0 ? (
                <div style={{ padding: '36px 16px', textAlign: 'center', color: '#8bafc4' }}>
                  <Users size={28} color="#cbd5e1" style={{ margin: '0 auto 8px' }} />
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0d2137' }}>No records found</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {paginatedPerformance.map((row) => (
                    <div
                      key={row.id}
                      style={{
                        background: '#ffffff',
                        borderRadius: 12,
                        border: '1px solid #e2e8f0',
                        borderLeft: `4px solid ${row.scoreNum === 0 ? '#10b981' : '#ef4444'}`,
                        padding: '14px',
                        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10
                      }}
                    >
                      {/* Top: Name, Department & Score */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <div>
                          <div style={{ fontWeight: 800, color: '#0d2137', fontSize: 13.5 }}>{row.name}</div>
                          <div style={{ fontSize: 11, color: '#64748b', marginTop: 1 }}>
                            {row.role === 'super_admin' ? 'Super Admin' : row.role === 'admin' ? 'Admin' : row.role === 'manager' ? 'Manager' : 'Executive'} • {row.department}
                          </div>
                        </div>
                        <span style={{
                          fontSize: 12,
                          fontWeight: 900,
                          padding: '3px 8px',
                          borderRadius: 6,
                          background: row.scoreNum === 0 ? '#ecfdf5' : '#fef2f2',
                          color: row.scoreNum === 0 ? '#059669' : '#dc2626',
                          border: `1px solid ${row.scoreNum === 0 ? '#a7f3d0' : '#fecaca'}`,
                          fontFamily: 'monospace'
                        }}>
                          {row.score}
                        </span>
                      </div>

                      {/* Metrics Grid */}
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(5, 1fr)',
                        gap: 6,
                        padding: '8px 10px',
                        background: '#f8fafc',
                        borderRadius: 8,
                        textAlign: 'center'
                      }}>
                        <div>
                          <div style={{ fontSize: 9.5, color: '#64748b', fontWeight: 600 }}>Assigned</div>
                          <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0d2137' }}>{row.assigned}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 9.5, color: '#64748b', fontWeight: 600 }}>Done</div>
                          <div style={{ fontSize: 12.5, fontWeight: 800, color: '#059669' }}>{row.done}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 9.5, color: '#64748b', fontWeight: 600 }}>On-Time</div>
                          <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0284c7' }}>{row.onTime}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 9.5, color: '#64748b', fontWeight: 600 }}>Delayed</div>
                          <div style={{ fontSize: 12.5, fontWeight: 800, color: row.delayed > 0 ? '#dc2626' : '#94a3b8' }}>{row.delayed}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 9.5, color: '#64748b', fontWeight: 600 }}>Pending</div>
                          <div style={{ fontSize: 12.5, fontWeight: 800, color: '#b45309' }}>{row.pending}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          /* Task Listing Table */
          <>
            <div
              className="clean-table-container no-scrollbar task-desktop-only"
              style={{
                width: '100%',
                overflowX: 'auto',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none'
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8fbfe', borderBottom: '2px solid #e0edf5' }}>
                    <th style={{ padding: '14px 20px', textAlign: 'left', fontSize: 11.5, fontWeight: 850, color: '#475569', textTransform: 'uppercase', width: '38%' }}>
                      Task Title & Code
                    </th>
                    <th style={{ padding: '14px 18px', textAlign: 'left', fontSize: 11.5, fontWeight: 850, color: '#475569', textTransform: 'uppercase', width: '20%' }}>
                      Assigned To
                    </th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 11.5, fontWeight: 850, color: '#475569', textTransform: 'uppercase', width: '12%' }}>
                      Priority
                    </th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 11.5, fontWeight: 850, color: '#475569', textTransform: 'uppercase', width: '12%' }}>
                      Due Date
                    </th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 11.5, fontWeight: 850, color: '#475569', textTransform: 'uppercase', width: '10%' }}>
                      Frequency
                    </th>
                    <th style={{ padding: '14px 20px', textAlign: 'right', fontSize: 11.5, fontWeight: 850, color: '#475569', textTransform: 'uppercase', width: '8%' }}>
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedTasks.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: '52px 20px', textAlign: 'center' }}>
                        <Filter size={32} color="#cbd5e1" style={{ margin: '0 auto 10px' }} />
                        <div style={{ fontSize: 14, fontWeight: 800, color: '#0d2137' }}>No tasks found</div>
                        <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                          Try adjusting your filters or search keywords.
                        </div>
                        {isFilterActive && (
                          <button
                            type="button"
                            onClick={resetFilters}
                            style={{
                              marginTop: 14,
                              padding: '6px 14px',
                              borderRadius: 8,
                              background: BRAND_LIGHT,
                              color: BRAND,
                              border: '1px solid #deeaf4',
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Clear all filters
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    paginatedTasks.map((t, idx) => {
                      const doer = users.find(u => (u.id || u._id) === (t.doerId || t.assignedTo?._id || t.assignedTo));
                      const doerName = t.doerName || doer?.name || 'Executive';
                      const isDelayed = isTaskOverdue(t);

                      return (
                        <tr
                          key={t.id || t._id}
                          style={{
                            borderBottom: '1px solid #eef5fa',
                            background: idx % 2 === 0 ? '#ffffff' : '#fafcfd',
                            transition: 'background 0.12s'
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = '#f0f7fc'}
                          onMouseLeave={e => e.currentTarget.style.background = idx % 2 === 0 ? '#ffffff' : '#fafcfd'}
                        >
                          <td style={{ padding: '14px 20px' }}>
                            <div style={{ fontWeight: 800, color: '#0d2137', fontSize: 13.5 }}>{t.title}</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3 }}>
                              <span style={{ fontSize: 11, color: BRAND, fontWeight: 800, fontFamily: 'monospace' }}>
                                {t.code || 'TSK-AUTO'}
                              </span>
                              {t.category && (
                                <span style={{ fontSize: 10.5, color: '#8bafc4', fontWeight: 600 }}>
                                  • {t.category}
                                </span>
                              )}
                            </div>
                          </td>

                          <td style={{ padding: '14px 18px' }}>
                            <div style={{ color: '#0d2137', fontWeight: 700, fontSize: 13 }}>
                              {doerName}
                            </div>
                            <div style={{ fontSize: 11, color: '#8bafc4' }}>
                              {doer?.department || 'Sales'}
                            </div>
                          </td>

                          <td style={{ padding: '14px 16px' }}>
                            <PriorityBadge priority={t.priority || 'Medium'} />
                          </td>

                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ color: isDelayed ? '#dc2626' : '#475569', fontWeight: 700, fontSize: 12.5 }}>
                              {formatDate(t.dueDate)}
                            </div>
                            {isDelayed && (
                              <div style={{ fontSize: 10, fontWeight: 800, color: '#dc2626' }}>
                                SLA Penalty
                              </div>
                            )}
                          </td>

                          <td style={{ padding: '14px 16px' }}>
                            <span style={{
                              fontSize: 11.5,
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: 6,
                              background: '#f8fafc',
                              color: '#475569',
                              border: '1px solid #e2e8f0'
                            }}>
                              {t.frequency || 'Daily'}
                            </span>
                          </td>

                          <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                            <TaskStatusBadge status={t.status || 'Pending'} />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Task Report Cards View */}
            <div className="task-mobile-only" style={{ padding: '12px 14px' }}>
              {paginatedTasks.length === 0 ? (
                <div style={{ padding: '36px 16px', textAlign: 'center' }}>
                  <Filter size={28} color="#cbd5e1" style={{ margin: '0 auto 8px' }} />
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0d2137' }}>No tasks found</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {paginatedTasks.map((t) => {
                    const doer = users.find(u => (u.id || u._id) === (t.doerId || t.assignedTo?._id || t.assignedTo));
                    const doerName = t.doerName || doer?.name || 'Executive';
                    const isDelayed = isTaskOverdue(t);

                    return (
                      <div
                        key={t.id || t._id}
                        style={{
                          background: '#ffffff',
                          borderRadius: 12,
                          border: '1px solid #e2e8f0',
                          borderLeft: `4px solid ${isDelayed ? '#ef4444' : BRAND}`,
                          padding: '14px',
                          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10
                        }}
                      >
                        {/* Top: Code, Priority & Status */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontSize: 11, color: BRAND, fontWeight: 800, fontFamily: 'monospace' }}>
                              {t.code || 'TSK-AUTO'}
                            </span>
                            <PriorityBadge priority={t.priority || 'Medium'} />
                          </div>
                          <TaskStatusBadge status={t.status || 'Pending'} />
                        </div>

                        {/* Title */}
                        <div style={{ fontWeight: 800, color: '#0d2137', fontSize: 13.5 }}>
                          {t.title}
                        </div>

                        {/* Details: Assignee, Due Date, Frequency */}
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
                          <div>
                            <span style={{ color: '#64748b' }}>Assigned: </span>
                            <strong style={{ color: '#0d2137' }}>{doerName}</strong>
                          </div>
                          <div style={{ color: isDelayed ? '#dc2626' : '#475569', fontWeight: 700 }}>
                            Due: {formatDate(t.dueDate)}
                          </div>
                          <span style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            padding: '2px 6px',
                            borderRadius: 4,
                            background: '#ffffff',
                            color: '#475569',
                            border: '1px solid #e2e8f0'
                          }}>
                            {t.frequency || 'Daily'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* ── PROFESSIONAL PAGINATION FOOTER ── */}
        {totalPages > 1 && (
          <div style={{
            padding: '12px 24px',
            background: '#ffffff',
            borderTop: '1px solid #eef2f6',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14
          }}>
            {/* Left summary */}
            <div style={{ fontSize: 12.5, color: '#64748b', fontWeight: 500 }}>
              Showing <strong style={{ color: '#0f172a', fontWeight: 700 }}>{totalItems === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1}</strong>–<strong style={{ color: '#0f172a', fontWeight: 700 }}>{Math.min(safeCurrentPage * pageSize, totalItems)}</strong> of{' '}
              <strong style={{ color: '#0f172a', fontWeight: 700 }}>{totalItems}</strong> entries
            </div>

            {/* Pagination Controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {/* First Page */}
              <button
                type="button"
                onClick={() => setCurrentPage(1)}
                disabled={safeCurrentPage === 1}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 7,
                  border: '1px solid #e2e8f0',
                  background: safeCurrentPage === 1 ? '#f8fafc' : '#ffffff',
                  color: safeCurrentPage === 1 ? '#94a3b8' : '#334155',
                  cursor: safeCurrentPage === 1 ? 'not-allowed' : 'pointer',
                  opacity: safeCurrentPage === 1 ? 0.6 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s ease'
                }}
                title="First Page"
              >
                <ChevronsLeft size={15} />
              </button>

              {/* Prev Page */}
              <button
                type="button"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={safeCurrentPage === 1}
                style={{
                  padding: '6px 12px',
                  borderRadius: 7,
                  border: '1px solid #e2e8f0',
                  background: safeCurrentPage === 1 ? '#f8fafc' : '#ffffff',
                  color: safeCurrentPage === 1 ? '#94a3b8' : '#334155',
                  cursor: safeCurrentPage === 1 ? 'not-allowed' : 'pointer',
                  opacity: safeCurrentPage === 1 ? 0.6 : 1,
                  fontSize: 12,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  boxShadow: safeCurrentPage === 1 ? 'none' : '0 1px 2px rgba(0, 0, 0, 0.03)',
                  transition: 'all 0.15s ease',
                  userSelect: 'none'
                }}
              >
                <ChevronLeft size={14} strokeWidth={2.2} />
                <span>Previous</span>
              </button>

              {/* Page Number Pills */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(page => {
                    return (
                      page === 1 ||
                      page === totalPages ||
                      Math.abs(page - safeCurrentPage) <= 1
                    );
                  })
                  .map((page, idx, arr) => {
                    const isCurrent = page === safeCurrentPage;
                    const prevPage = arr[idx - 1];
                    const hasGap = prevPage && page - prevPage > 1;

                    return (
                      <React.Fragment key={page}>
                        {hasGap && (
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
                          onClick={() => setCurrentPage(page)}
                          style={{
                            minWidth: 32,
                            height: 32,
                            padding: '0 8px',
                            borderRadius: 7,
                            border: isCurrent ? `1px solid ${BRAND}` : '1px solid transparent',
                            background: isCurrent ? BRAND : 'transparent',
                            color: isCurrent ? '#ffffff' : '#475569',
                            fontSize: 12,
                            fontWeight: isCurrent ? 700 : 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: isCurrent ? '0 1px 3px rgba(46, 111, 160, 0.28)' : 'none',
                            transition: 'all 0.15s ease',
                            userSelect: 'none'
                          }}
                        >
                          {page}
                        </button>
                      </React.Fragment>
                    );
                  })}
              </div>

              {/* Next Page */}
              <button
                type="button"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={safeCurrentPage === totalPages}
                style={{
                  padding: '6px 12px',
                  borderRadius: 7,
                  border: '1px solid #e2e8f0',
                  background: safeCurrentPage === totalPages ? '#f8fafc' : '#ffffff',
                  color: safeCurrentPage === totalPages ? '#94a3b8' : '#334155',
                  cursor: safeCurrentPage === totalPages ? 'not-allowed' : 'pointer',
                  opacity: safeCurrentPage === totalPages ? 0.6 : 1,
                  fontSize: 12,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  boxShadow: safeCurrentPage === totalPages ? 'none' : '0 1px 2px rgba(0, 0, 0, 0.03)',
                  transition: 'all 0.15s ease',
                  userSelect: 'none'
                }}
              >
                <span>Next</span>
                <ChevronRight size={14} strokeWidth={2.2} />
              </button>

              {/* Last Page */}
              <button
                type="button"
                onClick={() => setCurrentPage(totalPages)}
                disabled={safeCurrentPage === totalPages}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 7,
                  border: '1px solid #e2e8f0',
                  background: safeCurrentPage === totalPages ? '#f8fafc' : '#ffffff',
                  color: safeCurrentPage === totalPages ? '#94a3b8' : '#334155',
                  cursor: safeCurrentPage === totalPages ? 'not-allowed' : 'pointer',
                  opacity: safeCurrentPage === totalPages ? 0.6 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s ease'
                }}
                title="Last Page"
              >
                <ChevronsRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
