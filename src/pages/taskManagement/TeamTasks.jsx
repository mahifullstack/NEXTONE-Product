import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, Filter, Plus, ShieldCheck, CheckCircle2, Clock,
  Layers, ChevronRight, Calendar, AlertCircle, Eye,
  Paperclip, ArrowRight, UserCheck, BarChart2, ChevronDown,
  Activity, Award, Sparkles, CheckSquare, AlertTriangle,
  Flame, TrendingUp, Search, CalendarClock
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { TaskTable } from '../../components/task/TaskTable.jsx';
import { CompleteTaskModal } from '../../components/task/CompleteTaskModal.jsx';
import { ReviseTaskModal } from '../../components/task/ReviseTaskModal.jsx';
import { TaskStatusBadge } from '../../components/common/TaskStatusBadge.jsx';
import { PriorityBadge } from '../../components/common/PriorityBadge.jsx';
import { USERS } from '../../data/users.js';
import { calculateDoerScore, isTaskCompletedDelayed } from '../../utils/score.js';

const BRAND        = '#2E6FA0';
const BRAND_HOVER  = '#245a84';
const BRAND_LIGHT  = '#f0f6fa';
const BRAND_BORDER = '#e2e8f0';
const FONT         = "'Poppins', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

export const TeamTasks = () => {
  const navigate = useNavigate();
  const { tasks, currentUser, completeTask, reviseTask, deleteTask, users = USERS, addToast, checkPermission } = useTaskContext();

  const [filterMember, setFilterMember] = useState('all');
  const [viewMode, setViewMode] = useState('hierarchy'); // 'hierarchy' | 'table'
  const [selectedTaskForCompletion, setSelectedTaskForCompletion] = useState(null);
  const [selectedTaskForRevision, setSelectedTaskForRevision] = useState(null);

  const currentId = currentUser?.id || currentUser?._id;
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'super_admin' || currentUser?.backendRole === 'admin' || currentUser?.backendRole === 'super_admin';

  const userPerms = Array.isArray(currentUser?.permissions)
    ? currentUser.permissions
    : (Array.isArray(currentUser?.permissionsList) ? currentUser.permissionsList : []);
  const canCreateTask = Boolean(
    isAdmin ||
    (userPerms.length > 0
      ? userPerms.includes('create_task')
      : (currentUser?.permissions?.canCreateTask || (typeof checkPermission === 'function' && checkPermission('create_task'))))
  );

  // Subordinates of current user, or all if admin
  const teamMembers = useMemo(() => {
    const allUsersList = (users && users.length > 0) ? users : USERS;

    if (isAdmin) {
      return allUsersList.filter(u => (u.id || u._id) !== currentId);
    }
    return allUsersList.filter(u => {
      const uId = u.id || u._id;
      return (
        uId !== currentId &&
        (u.role === 'user' ||
         u.backendRole === 'sales_executive' ||
         u.reportingManager === currentId ||
         u.reportingManager?._id === currentId ||
         (currentUser?.subordinates && currentUser.subordinates.includes(uId)))
      );
    });
  }, [currentUser, users, isAdmin, currentId]);

  const teamMemberIds = useMemo(() => teamMembers.map(m => m.id || m._id), [teamMembers]);

  // Tasks for team
  const teamTasks = useMemo(() => {
    return tasks.filter(t => {
      const doer = t.doerId || t.assignedTo?._id || t.assignedTo;
      const isTeam = teamMemberIds.includes(doer);
      const matchesMember = filterMember === 'all' || doer === filterMember;
      return isTeam && matchesMember;
    });
  }, [tasks, teamMemberIds, filterMember]);

  // Overall Team Stats
  const teamOverview = useMemo(() => {
    const total = teamTasks.length;
    const completed = teamTasks.filter(t => t.status === 'Completed' || t.status === 'completed').length;
    const pending = teamTasks.filter(t => t.status === 'Pending' || t.status === 'pending' || t.status === 'In Progress').length;
    const delayed = teamTasks.filter(t => t.status === 'Delayed' || t.status === 'delayed' || t.status === 'Overdue').length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 100;
    return { total, completed, pending, delayed, rate };
  }, [teamTasks]);

  // Group tasks by team member
  const memberGroups = useMemo(() => {
    return teamMembers
      .filter(m => filterMember === 'all' || (m.id || m._id) === filterMember)
      .map(member => {
        const mId = member.id || member._id;
        const memberTasks = tasks.filter(t => {
          const doer = t.doerId || t.assignedTo?._id || t.assignedTo;
          return doer === mId;
        });

        const activeTasks = memberTasks.filter(t => (t.status || '').toLowerCase() !== 'cancelled');
        const totalAssigned = activeTasks.length;
        const completedTasks = activeTasks.filter(t => (t.status || '').toLowerCase() === 'completed');
        const delayedCompleted = completedTasks.filter(isTaskCompletedDelayed).length;
        const onTimeCompleted = completedTasks.length - delayedCompleted;
        const completed = completedTasks.length;
        const pending = Math.max(0, totalAssigned - completed);
        const delayed = memberTasks.filter(t => t.status === 'Delayed' || t.status === 'delayed' || t.status === 'Overdue').length;

        const scoreMetrics = calculateDoerScore(totalAssigned, onTimeCompleted, delayedCompleted);
        const score = Math.round(scoreMetrics.performanceRate);
        const deficitScore = scoreMetrics.deficitScore;
        const deficitScoreString = scoreMetrics.scoreString;

        return {
          member,
          tasks: memberTasks,
          stats: { totalAssigned, completed, onTime: onTimeCompleted, delayedCompleted, pending, delayed, score, deficitScore, deficitScoreString }
        };
      });
  }, [teamMembers, tasks, filterMember]);

  const handleCompleteSubmit = async (completionData) => {
    try {
      await completeTask(completionData);
      addToast('Team task approved and completed!', 'success');
    } catch (err) {
      addToast(err?.message || 'Failed to complete task', 'error');
    }
  };

  const handleReviseSubmit = async (arg1, arg2) => {
    const revisionPayload = (arg2 && typeof arg2 === 'object') ? arg2 : (typeof arg1 === 'object' ? arg1 : {});
    const targetId = (arg2 && typeof arg2 === 'object') ? arg1 : (selectedTaskForRevision?.id || selectedTaskForRevision?._id);
    if (!targetId) return;
    try {
      await reviseTask(targetId, revisionPayload);
      setSelectedTaskForRevision(null);
    } catch (err) {
      addToast(err?.message || 'Failed to revise task', 'error');
    }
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
    <div style={{ paddingBottom: 48, display: 'flex', flexDirection: 'column', gap: 18, fontFamily: FONT }}>

      {/* ── Top Header Card ── */}
      <div style={{
        background: '#ffffff',
        padding: '20px 24px',
        borderRadius: 16,
        border: '1px solid #e2e8f0',
        boxShadow: '0 2px 12px -2px rgba(15,23,42,0.06), 0 1px 3px rgba(15,23,42,0.04)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
      }}>
        {/* Left: Title & Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 46,
            height: 46,
            borderRadius: 12,
            background: BRAND_LIGHT,
            color: BRAND,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid #c8dded',
            boxShadow: '0 2px 8px rgba(46,111,160,0.12)',
            flexShrink: 0,
          }}>
            <Users size={22} strokeWidth={2.2} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 style={{ fontSize: 21, fontWeight: 900, color: '#0f172a', letterSpacing: '-0.025em', margin: 0 }}>
                Team Tasks
              </h1>
              <span style={{
                background: BRAND_LIGHT,
                color: BRAND,
                fontSize: 11.5,
                fontWeight: 800,
                padding: '2px 9px',
                borderRadius: 99,
                border: '1px solid #c8dded',
              }}>
                {teamMembers.length} Executives
              </span>
            </div>
            <p style={{ fontSize: 13, color: '#64748b', margin: '3px 0 0', fontWeight: 500 }}>
              Direct team hierarchy view — track individual workload, deliverables, and SLA execution
            </p>
          </div>
        </div>

        {/* Right: Controls & Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* View Switcher Segmented Control */}
          <div style={{
            display: 'flex',
            background: '#f1f5f9',
            padding: 3,
            borderRadius: 10,
            border: '1px solid #e2e8f0',
          }}>
            <button
              type="button"
              onClick={() => setViewMode('hierarchy')}
              style={{
                padding: '7px 14px',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                border: 'none',
                background: viewMode === 'hierarchy' ? '#ffffff' : 'transparent',
                color: viewMode === 'hierarchy' ? BRAND : '#64748b',
                boxShadow: viewMode === 'hierarchy' ? '0 1px 3px rgba(15,23,42,0.08)' : 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                transition: 'all 0.15s ease',
                fontFamily: FONT,
                whiteSpace: 'nowrap',
              }}
            >
              <Users size={14} /> Team Tree
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              style={{
                padding: '7px 14px',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                border: 'none',
                background: viewMode === 'table' ? '#ffffff' : 'transparent',
                color: viewMode === 'table' ? BRAND : '#64748b',
                boxShadow: viewMode === 'table' ? '0 1px 3px rgba(15,23,42,0.08)' : 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                transition: 'all 0.15s ease',
                fontFamily: FONT,
                whiteSpace: 'nowrap',
              }}
            >
              <Layers size={14} /> Table View
            </button>
          </div>

          {/* Member Filter Dropdown */}
          <div style={{ position: 'relative' }}>
            <select
              value={filterMember}
              onChange={(e) => setFilterMember(e.target.value)}
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                padding: '9px 34px 9px 14px',
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: 10,
                color: '#1e293b',
                outline: 'none',
                cursor: 'pointer',
                appearance: 'none',
                WebkitAppearance: 'none',
                fontFamily: FONT,
                boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
                transition: 'border-color 0.15s',
              }}
              onFocus={e => e.currentTarget.style.borderColor = BRAND}
              onBlur={e => e.currentTarget.style.borderColor = '#cbd5e1'}
            >
              <option value="all">All Team Members ({teamMembers.length})</option>
              {teamMembers.map(m => (
                <option key={m.id || m._id} value={m.id || m._id}>
                  {m.name} ({m.role === 'manager' ? 'Manager' : 'Executive'})
                </option>
              ))}
            </select>
            <div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#64748b' }}>
              <ChevronDown size={15} />
            </div>
          </div>

          {/* Assign Task Button */}
          {canCreateTask && (
            <button
              type="button"
              onClick={() => navigate('/tasks/create')}
              style={{
                padding: '9px 18px',
                background: BRAND,
                color: '#ffffff',
                border: 'none',
                borderRadius: 10,
                fontSize: 13,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 3px 12px rgba(46,111,160,0.28)',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap',
                fontFamily: FONT,
              }}
              onMouseEnter={e => e.currentTarget.style.background = BRAND_HOVER}
              onMouseLeave={e => e.currentTarget.style.background = BRAND}
            >
              <Plus size={16} strokeWidth={2.5} />
              <span>Assign Task</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Overview Summary KPI Strip ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
        gap: 14,
      }}>
        {[
          {
            label: 'Total Assigned',
            value: teamOverview.total,
            sub: `${teamMembers.length} Executives active`,
            color: BRAND,
            bg: '#ffffff',
            border: '#e2e8f0',
            icon: CheckSquare,
            iconBg: BRAND_LIGHT,
            iconColor: BRAND,
          },
          {
            label: 'Completed',
            value: teamOverview.completed,
            sub: `${teamOverview.rate}% completion rate`,
            color: '#15803d',
            bg: '#ffffff',
            border: '#e2e8f0',
            icon: CheckCircle2,
            iconBg: '#f0fdf4',
            iconColor: '#16a34a',
          },
          {
            label: 'In Progress / Pending',
            value: teamOverview.pending,
            sub: 'Active queue',
            color: '#b45309',
            bg: '#ffffff',
            border: '#e2e8f0',
            icon: Clock,
            iconBg: '#fffbeb',
            iconColor: '#d97706',
          },
          {
            label: 'Overdue / Delayed',
            value: teamOverview.delayed,
            sub: teamOverview.delayed > 0 ? 'Requires attention' : 'All tasks on schedule',
            color: teamOverview.delayed > 0 ? '#dc2626' : '#64748b',
            bg: '#ffffff',
            border: teamOverview.delayed > 0 ? '#fecaca' : '#e2e8f0',
            icon: AlertTriangle,
            iconBg: teamOverview.delayed > 0 ? '#fef2f2' : '#f8fafc',
            iconColor: teamOverview.delayed > 0 ? '#dc2626' : '#94a3b8',
          },
        ].map((kpi, idx) => {
          const IconComp = kpi.icon;
          return (
            <div
              key={idx}
              style={{
                background: kpi.bg,
                border: `1px solid ${kpi.border}`,
                borderRadius: 14,
                padding: '16px 18px',
                boxShadow: '0 1px 3px rgba(15,23,42,0.04)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', marginBottom: 4 }}>
                  {kpi.label}
                </div>
                <div style={{ fontSize: 22, fontWeight: 900, color: '#0f172a', lineHeight: 1.2 }}>
                  {kpi.value}
                </div>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: kpi.color, marginTop: 4 }}>
                  {kpi.sub}
                </div>
              </div>
              <div style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                background: kpi.iconBg,
                color: kpi.iconColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <IconComp size={20} strokeWidth={2.2} />
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Content View ── */}
      {viewMode === 'hierarchy' ? (
        /* Team Hierarchy Cards */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {memberGroups.map(({ member, tasks: memberTasks, stats }) => {
            const initial = member.name ? member.name[0].toUpperCase() : 'U';

            return (
              <div
                key={member.id || member._id}
                style={{
                  background: '#ffffff',
                  borderRadius: 16,
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 2px 10px rgba(15,23,42,0.04)',
                  overflow: 'hidden',
                }}
              >
                {/* Executive Header Banner */}
                <div style={{
                  padding: '16px 22px',
                  background: '#f8fafc',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 14,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      background: BRAND,
                      color: '#ffffff',
                      fontSize: 16,
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 2px 8px rgba(46,111,160,0.25)',
                      flexShrink: 0,
                    }}>
                      {initial}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                          {member.name}
                        </h3>
                        <span style={{
                          fontSize: 10.5,
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: 6,
                          background: member.role === 'manager' ? '#f5f3ff' : BRAND_LIGHT,
                          color: member.role === 'manager' ? '#7c3aed' : BRAND,
                          border: `1px solid ${member.role === 'manager' ? '#ddd6fe' : '#c8dded'}`,
                        }}>
                          {member.designation || member.department || (member.role === 'manager' ? 'Manager' : member.role === 'admin' ? 'Admin' : member.role === 'hod' ? 'HOD' : 'Employee')}
                        </span>
                      </div>
                      <p style={{ fontSize: 12, color: '#64748b', margin: '2px 0 0' }}>
                        {member.email}
                      </p>
                    </div>
                  </div>

                  {/* Quick KPIs for this member */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <div style={{
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      borderRadius: 8,
                      padding: '5px 12px',
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#475569',
                    }}>
                      Assigned: <strong style={{ color: '#0f172a' }}>{stats.totalAssigned}</strong>
                    </div>
                    <div style={{
                      background: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      borderRadius: 8,
                      padding: '5px 12px',
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#15803d',
                    }}>
                      Completed: <strong>{stats.completed}</strong>
                    </div>
                    <div style={{
                      background: '#fffbeb',
                      border: '1px solid #fde68a',
                      borderRadius: 8,
                      padding: '5px 12px',
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#b45309',
                    }}>
                      Pending: <strong>{stats.pending}</strong>
                    </div>
                    {stats.delayed > 0 && (
                      <div style={{
                        background: '#fef2f2',
                        border: '1px solid #fecaca',
                        borderRadius: 8,
                        padding: '5px 12px',
                        fontSize: 12,
                        fontWeight: 700,
                        color: '#dc2626',
                      }}>
                        Delayed: <strong>{stats.delayed}</strong>
                      </div>
                    )}
                    <div style={{
                      background: stats.deficitScore === 0 ? '#f0fdf4' : '#fef2f2',
                      border: `1px solid ${stats.deficitScore === 0 ? '#bbf7d0' : '#fecaca'}`,
                      borderRadius: 8,
                      padding: '5px 12px',
                      fontSize: 12,
                      fontWeight: 800,
                      color: stats.deficitScore === 0 ? '#15803d' : '#dc2626',
                    }}>
                      Score: {stats.deficitScoreString || (stats.deficitScore === 0 ? '0.00%' : `${stats.deficitScore}%`)}
                    </div>
                  </div>
                </div>

                {/* Sub-Tasks Hierarchy Tree List */}
                <div style={{ padding: '14px 22px 18px' }}>
                  {memberTasks.length === 0 ? (
                    <div style={{
                      padding: '24px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13,
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                    }}>
                      <Users size={28} strokeWidth={1.5} color="#cbd5e1" />
                      <span>No tasks currently assigned to {member.name}.</span>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {memberTasks.map((t, index) => {
                        const isDone = t.status === 'Completed' || t.status === 'completed';

                        return (
                          <div
                            key={t.id || t._id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '11px 16px',
                              borderRadius: 10,
                              background: '#ffffff',
                              border: '1px solid #e2e8f0',
                              transition: 'all 0.15s ease',
                              gap: 12,
                              flexWrap: 'wrap',
                            }}
                            onMouseEnter={e => {
                              e.currentTarget.style.background = '#f8fbfe';
                              e.currentTarget.style.borderColor = '#cbd5e1';
                              e.currentTarget.style.boxShadow = '0 2px 8px rgba(15,23,42,0.04)';
                            }}
                            onMouseLeave={e => {
                              e.currentTarget.style.background = '#ffffff';
                              e.currentTarget.style.borderColor = '#e2e8f0';
                              e.currentTarget.style.boxShadow = 'none';
                            }}
                          >
                            {/* Tree Indicator & Title */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 200, flex: '1 1 240px' }}>
                              <div style={{
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                background: isDone ? '#10b981' : BRAND,
                                flexShrink: 0,
                              }} />
                              <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <span
                                  style={{
                                    fontSize: 13.5,
                                    fontWeight: 700,
                                    color: '#0f172a',
                                    cursor: 'pointer',
                                  }}
                                  onClick={() => navigate(`/tasks/${t.id || t._id}`)}
                                >
                                  {t.title}
                                </span>
                                <span style={{
                                  fontSize: 10.5,
                                  fontWeight: 800,
                                  padding: '2px 6px',
                                  borderRadius: 5,
                                  background: '#f1f5f9',
                                  color: '#475569',
                                  fontFamily: 'monospace',
                                  border: '1px solid #e2e8f0',
                                }}>
                                  {t.code}
                                </span>
                                {(t.requiresAttachment || t.isProofRequired || t.attachmentRule === 'compulsory') && (
                                  <span style={{
                                    fontSize: 10,
                                    fontWeight: 800,
                                    padding: '2px 7px',
                                    borderRadius: 5,
                                    background: '#fef3c7',
                                    color: '#b45309',
                                    border: '1px solid #fde68a',
                                  }}>
                                    Proof Required
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Badges & Actions */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', flexShrink: 0 }}>
                              <PriorityBadge priority={t.priority || 'Medium'} />
                              <div style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                                <Calendar size={13} />
                                <span>{formatDate(t.dueDate || t.revisedDate)}</span>
                              </div>
                              <TaskStatusBadge status={t.status || 'Pending'} />

                              {t.isRevised && (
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
                                  Rev #{t.revisionCount || 1}
                                </span>
                              )}

                              {t.status !== 'Completed' && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedTaskForRevision(t)}
                                  style={{
                                    padding: '6px 11px',
                                    background: '#fffbeb',
                                    color: '#b45309',
                                    border: '1px solid #fcd34d',
                                    borderRadius: 7,
                                    fontSize: 12,
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 5,
                                    transition: 'all 0.15s',
                                    fontFamily: FONT,
                                  }}
                                  onMouseEnter={e => {
                                    e.currentTarget.style.background = '#fef3c7';
                                    e.currentTarget.style.borderColor = '#f59e0b';
                                  }}
                                  onMouseLeave={e => {
                                    e.currentTarget.style.background = '#fffbeb';
                                    e.currentTarget.style.borderColor = '#fcd34d';
                                  }}
                                >
                                  <CalendarClock size={13} /> Revise
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => navigate(`/tasks/${t.id || t._id}`)}
                                style={{
                                  padding: '6px 12px',
                                  background: '#ffffff',
                                  color: BRAND,
                                  border: '1px solid #cbd5e1',
                                  borderRadius: 7,
                                  fontSize: 12,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  transition: 'all 0.15s',
                                  fontFamily: FONT,
                                }}
                                onMouseEnter={e => {
                                  e.currentTarget.style.background = BRAND;
                                  e.currentTarget.style.color = '#ffffff';
                                  e.currentTarget.style.borderColor = BRAND;
                                }}
                                onMouseLeave={e => {
                                  e.currentTarget.style.background = '#ffffff';
                                  e.currentTarget.style.color = BRAND;
                                  e.currentTarget.style.borderColor = '#cbd5e1';
                                }}
                              >
                                <Eye size={13} /> View
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Full Table View */
        <div style={{
          background: '#ffffff',
          borderRadius: 16,
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 10px rgba(15,23,42,0.04)',
          overflow: 'hidden',
        }}>
          <TaskTable
            tasks={teamTasks}
            onViewTask={(task) => navigate(`/tasks/${task.id || task._id}`)}
            onCompleteTask={(task) => {
              if (!canCompleteTask) {
                addToast('Access Denied: You do not have permission to complete tasks. Please contact your administrator.', 'error');
                return;
              }
              setSelectedTaskForCompletion(task);
            }}
            onReviseTask={(task) => setSelectedTaskForRevision(task)}
            onDeleteTask={(taskId) => deleteTask(taskId)}
          />
        </div>
      )}

      {/* Complete Task Modal */}
      <CompleteTaskModal
        isOpen={!!selectedTaskForCompletion}
        onClose={() => setSelectedTaskForCompletion(null)}
        task={selectedTaskForCompletion}
        onComplete={handleCompleteSubmit}
      />

      {/* Revise Task Modal */}
      <ReviseTaskModal
        isOpen={!!selectedTaskForRevision}
        onClose={() => setSelectedTaskForRevision(null)}
        task={selectedTaskForRevision}
        onRevise={handleReviseSubmit}
      />
    </div>
  );
};

export default TeamTasks;
