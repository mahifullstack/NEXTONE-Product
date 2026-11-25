import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2, Clock, AlertTriangle, TrendingUp, TrendingDown,
  Plus, Calendar, ArrowRight, Layers, Award, FileCheck,
  Zap, BarChart3, Users, Activity, RefreshCw, ChevronRight,
  Target, Shield, Star, Flame, Eye, PlayCircle,
  CircleCheck, Timer, ShieldAlert, Sparkles, Filter, Search,
  ArrowUpRight, AlertCircle, CheckSquare, Paperclip, ChevronDown
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { CompleteTaskModal } from '../../components/task/CompleteTaskModal.jsx';
import { calculateMinusScore, formatScore, isTaskCompletedDelayed } from '../../utils/score.js';
import { taskApi, reportApi, scoreApi, getStoredToken } from '../../utils/api.js';
import { formatTime12, isTaskOverdue, getDaysOverdue, getLocalDateStr } from '../../utils/dataMappers.js';


const BRAND = '#2E6FA0';
const B = '#2E6FA0';
const BD = '#1a5a8a';
const BL = '#eef5fa';
const BT = '#deeaf4';

// ── Top Summary KPI Card Component ───────────────────────────────────────────
const SummaryKpiCard = ({
  label,
  value,
  sub,
  icon,
  accentColor,
  iconBg,
  iconColor,
  iconBorder,
  gradient,
  pulse,
  badge,
  badgeBg,
  badgeColor,
  badgeBorder,
  progress,
  progressColor,
  subDot,
  onClick
}) => {
  const [hov, setHov] = useState(false);
  const accent = accentColor || (gradient ? gradient[2] : BRAND);
  const bgIcon = iconBg || (gradient ? gradient[0] : '#f8fafc');
  const clrIcon = iconColor || (gradient ? gradient[2] : '#475569');
  const bdrIcon = iconBorder || (gradient ? gradient[1] : '#e2e8f0');

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: '#ffffff',
        border: `1px solid ${hov ? accent : '#e2e8f0'}`,
        borderRadius: 12,
        padding: '11px 12px 10px 12px',
        boxShadow: hov
          ? `0 10px 24px -4px ${accent}22, 0 3px 8px -2px rgba(15,23,42,0.05)`
          : '0 1px 3px rgba(15,23,42,0.03), 0 1px 2px rgba(15,23,42,0.02)',
        transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        transform: hov ? 'translateY(-2px)' : 'translateY(0)',
        cursor: onClick ? 'pointer' : 'default',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        minHeight: 96,
        minWidth: 0
      }}
    >
      {/* Permanent Soft Top Accent Stripe (Glows on hover) */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 2.5,
          background: hov ? accent : `${accent}55`,
          transition: 'all 0.2s ease'
        }}
      />

      {/* Card Top: Category Label & Compact Icon */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4, minWidth: 0 }}>
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: hov ? accent : '#64748b',
              transition: 'color 0.15s ease',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
            title={label}
          >
            {label}
          </span>
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 7,
              background: bgIcon,
              color: clrIcon,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: `1px solid ${bdrIcon}`,
              flexShrink: 0,
              boxShadow: `0 2px 5px ${accent}12`,
              transform: hov ? 'scale(1.06)' : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            {React.isValidElement(icon) ? React.cloneElement(icon, { size: 13, strokeWidth: 2.2 }) : icon}
          </div>
        </div>

        {/* Card Middle: Metric Value + Badge next to it */}
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 4, marginTop: 4, marginBottom: 2 }}>
          <div
            style={{
              fontSize: 21,
              fontWeight: 700,
              color: '#0f172a',
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
              fontVariantNumeric: 'tabular-nums',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {value}
          </div>
          {badge && (
            <span
              style={{
                fontSize: 9.5,
                fontWeight: 600,
                padding: '1.5px 5px',
                borderRadius: 4,
                background: badgeBg || `${accent}14`,
                color: badgeColor || accent,
                border: `1px solid ${badgeBorder || `${accent}30`}`,
                display: 'inline-flex',
                alignItems: 'center',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}
            >
              {badge}
            </span>
          )}
        </div>

        {/* Optional Micro Progress Bar */}
        {progress !== undefined && (
          <div style={{ width: '100%', height: 3, background: '#f1f5f9', borderRadius: 999, margin: '3px 0 2px 0', overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.min(100, Math.max(0, progress))}%`,
                height: '100%',
                background: progressColor || accent,
                borderRadius: 999,
                transition: 'width 0.4s ease'
              }}
            />
          </div>
        )}
      </div>

      {/* Card Bottom: Subtext & Interactive Hover Indicator */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 4,
        paddingTop: 5,
        borderTop: '1px solid #f8fafc',
        marginTop: 2,
        minWidth: 0
      }}>
        <div style={{
          fontSize: 10.5,
          color: '#64748b',
          fontWeight: 500,
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap'
        }}
          title={sub}
        >
          {subDot && (
            <span
              style={{
                width: 5,
                height: 5,
                borderRadius: '50%',
                background: subDot,
                display: 'inline-block',
                flexShrink: 0,
                boxShadow: `0 0 0 2px ${subDot}20`
              }}
            />
          )}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sub}</span>
        </div>
        {onClick && (
          <div
            style={{
              width: 16,
              height: 16,
              borderRadius: 4,
              background: hov ? `${accent}18` : 'transparent',
              color: hov ? accent : '#94a3b8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
              flexShrink: 0
            }}
          >
            <ArrowUpRight size={11} strokeWidth={2.5} />
          </div>
        )}
      </div>
    </div>
  );
};

export const TaskDashboard = () => {
  const navigate = useNavigate();
  const {
    currentUser,
    activeCompanyContext,
    tasks,
    users,
    scores,
    isLiveBackend,
    refreshData,
    isLoadingData,
    addToast,
    updateTask,
    completeTask: contextCompleteTask,
    pendingRegistrations = [],
    departments = [],
    checkPermission
  } = useTaskContext();

  // Role resolution
  const rawRole = (currentUser?.role || currentUser?.backendRole || currentUser?.roleName || 'employee').toLowerCase();
  const role = currentUser?.role || 'user';
  const isSuperAdmin = rawRole === 'super_admin' || rawRole === 'superadmin' || rawRole === 'super admin';
  const isCompanyOwner = Boolean(
    !isSuperAdmin && (
      currentUser?.isCompanyAccount === true ||
      currentUser?.isCompanyOwner === true ||
      currentUser?.companyRole === 'owner' ||
      rawRole === 'owner' ||
      rawRole === 'company_owner' ||
      (currentUser?.company?.adminUser && (
        String(currentUser.company.adminUser) === String(currentUser._id || currentUser.id) ||
        String(currentUser.company.adminUser?._id) === String(currentUser._id || currentUser.id)
      )) ||
      (currentUser?.company?.email && currentUser?.email && (
        currentUser.company.email.toLowerCase() === currentUser.email.toLowerCase()
      ))
    )
  );
  const isCompanyAdmin = Boolean(
    !isSuperAdmin && !isCompanyOwner && (
      rawRole === 'admin' ||
      rawRole === 'company_admin' ||
      rawRole === 'company admin'
    )
  );
  const isHod = Boolean(
    !isSuperAdmin && !isCompanyOwner && !isCompanyAdmin && (
      currentUser?.isHod === true ||
      currentUser?.isHOD === true ||
      rawRole.includes('hod') ||
      (currentUser?.roleName || '').toLowerCase().includes('hod')
    )
  );
  const isManager = Boolean(
    !isSuperAdmin && !isCompanyOwner && !isCompanyAdmin && !isHod && (
      rawRole === 'manager' ||
      rawRole === 'sales_manager' ||
      (currentUser?.roleName || '').toLowerCase().includes('manager')
    )
  );
  const isAdmin = isSuperAdmin || isCompanyOwner || isCompanyAdmin;

  const isUnrestrictedAdmin = isSuperAdmin || isCompanyOwner;
  const userPerms = Array.isArray(currentUser?.permissions)
    ? currentUser.permissions
    : (Array.isArray(currentUser?.permissionsList) ? currentUser.permissionsList : []);
  const hasCustomPerms = userPerms.length > 0;

  const canCreateTask = Boolean(
    isUnrestrictedAdmin ||
    (hasCustomPerms
      ? userPerms.includes('create_task')
      : (isAdmin || currentUser?.permissions?.canCreateTask || (typeof checkPermission === 'function' && checkPermission('create_task'))))
  );

  const canViewTasks = Boolean(
    isUnrestrictedAdmin ||
    (hasCustomPerms
      ? userPerms.includes('view_task')
      : true)
  );

  const canViewScore = Boolean(
    isUnrestrictedAdmin ||
    (hasCustomPerms
      ? userPerms.includes('view_doer_score')
      : true)
  );

  // If user only has Doer Score permission and no task view permission, smoothly direct to Doer Score
  useEffect(() => {
    if (currentUser && !canViewTasks && canViewScore) {
      navigate('/tasks/doer-score', { replace: true });
    }
  }, [currentUser, canViewTasks, canViewScore, navigate]);

  const isExec = !isAdmin && !isManager && !isHod;


  // Super Admin with no active company workspace must redirect to company management
  if (isSuperAdmin && !activeCompanyContext) {
    return <Navigate to="/tasks/companies" replace />;
  }
  const currentUid = currentUser?.id || currentUser?._id;

  // Live Backend State (with instant cache hydration for zero-latency login)
  const [liveDashboard, setLiveDashboard] = useState(() => {
    try {
      const uId = currentUser?.id || currentUser?._id;
      if (!uId) return null;
      const cached = localStorage.getItem(`nexton_cached_dash_${uId}`);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [userPerformance, setUserPerformance] = useState([]);
  const [isFetchingLive, setIsFetchingLive] = useState(false);
  const [selectedTaskForModal, setSelectedTaskForModal] = useState(null);
  const [activeTodayTab, setActiveTodayTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch Live Backend Data (Dashboard summary & User Performance in PARALLEL)
  const fetchBackendMetrics = useCallback(async () => {
    setIsFetchingLive(true);
    try {
      const [dashResSettled, perfResSettled] = await Promise.allSettled([
        taskApi.getDashboard(),
        getStoredToken() ? reportApi.getUserPerformance() : Promise.resolve(null)
      ]);

      // 1. Process Dashboard summary
      if (dashResSettled.status === 'fulfilled' && dashResSettled.value?.success && dashResSettled.value.data) {
        setLiveDashboard(dashResSettled.value.data);
        try {
          const uId = currentUser?.id || currentUser?._id;
          if (uId) {
            localStorage.setItem(`nexton_cached_dash_${uId}`, JSON.stringify(dashResSettled.value.data));
          }
        } catch (e) { }
      }

      // 2. Process User Performance Report
      if (perfResSettled.status === 'fulfilled' && perfResSettled.value?.success && Array.isArray(perfResSettled.value.data)) {
        try {
          const rawPerf = perfResSettled.value.data;

          // Map existing backend performance by user ID & email & name
          const perfMap = new Map();
          rawPerf.forEach((item) => {
            if (item.userId) perfMap.set(String(item.userId), item);
            if (item._id) perfMap.set(String(item._id), item);
            if (item.email) perfMap.set(String(item.email).toLowerCase(), item);
            if (item.name) perfMap.set(String(item.name).toLowerCase(), item);
          });

          const currentUidStr = String(currentUser?.id || currentUser?._id || '');
          const currentEmail = String(currentUser?.email || '').toLowerCase();
          const compAdminId = String(currentUser?.company?.adminUser?._id || currentUser?.company?.adminUser || '');
          const compEmail = String(currentUser?.company?.email || '').toLowerCase();

          const myDeptIds = [
            currentUser?.department?._id || currentUser?.department,
            ...(Array.isArray(currentUser?.departmentIds) ? currentUser.departmentIds.map((d) => (d?._id || d)) : []),
            ...(Array.isArray(currentUser?.managedDepartments) ? currentUser.managedDepartments.map((d) => (d?._id || d)) : []),
            ...(Array.isArray(departments) ? departments.filter(d => String(d.hodId || d.hod?._id || d.hod || '') === currentUidStr).map(d => String(d._id || d.id)) : [])
          ].filter(Boolean).map(String);

          // All member IDs in any department where current user is HOD
          const myDeptMemberIds = new Set();
          if (Array.isArray(departments)) {
            departments.forEach(d => {
              const dId = String(d._id || d.id);
              if (myDeptIds.includes(dId) && Array.isArray(d.users)) {
                d.users.forEach(uid => myDeptMemberIds.add(String(uid?._id || uid)));
              }
            });
          }

          // 5-tier role hierarchy filtering helper:
          const isUserAuthorized = (uId, uEmail, uRole, uDeptIds = [], uRepMgrId = '', uObj = null) => {
            const isSelf = (uId && uId === currentUidStr) || (currentEmail && uEmail && uEmail === currentEmail);

            if (isSuperAdmin) return true;
            if (isCompanyOwner) return true;

            if (isCompanyAdmin) {
              const isOwner =
                uObj?.isCompanyAccount === true ||
                uObj?.isCompanyOwner === true ||
                uObj?.companyRole === 'owner' ||
                (compAdminId && uId === compAdminId) ||
                (compEmail && uEmail === compEmail) ||
                uRole === 'super_admin';
              return !isOwner;
            }

            if (isHod) {
              if (isSelf) return true;
              const isOwnerOrAdmin =
                uObj?.isCompanyAccount === true ||
                uObj?.isCompanyOwner === true ||
                uObj?.companyRole === 'owner' ||
                uRole === 'admin' ||
                uRole === 'super_admin' ||
                (compAdminId && uId === compAdminId) ||
                (compEmail && uEmail === compEmail);
              if (isOwnerOrAdmin) return false;

              // Member in HOD's department
              if (myDeptMemberIds.has(String(uId))) return true;
              if (uDeptIds.some((dId) => myDeptIds.includes(String(dId)))) return true;
              return false;
            }

            if (isManager) {
              if (isSelf) return true;
              const isSub = (uRepMgrId && uRepMgrId === currentUidStr) ||
                (Array.isArray(currentUser?.subordinates) && currentUser.subordinates.map(String).includes(uId));
              return isSub;
            }

            // Employee: ONLY self
            return isSelf;
          };

          const initialPerf = rawPerf.filter((item) => {
            const itemUid = String(item.userId || item._id || '');
            const itemEmail = String(item.email || '').toLowerCase();
            const itemRole = String(item.role || '').toLowerCase();
            const repMgr = String(item.reportingManager?._id || item.reportingManager || '');
            const itemDepts = [
              item.department?._id || item.department,
              ...(Array.isArray(item.departmentIds) ? item.departmentIds.map((d) => d?._id || d) : [])
            ].filter(Boolean).map(String);
            
            // For HOD, if backend report API already returned this record for HOD, it is authorized
            if (isHod) {
              const isOwnerOrAdmin =
                item.isCompanyAccount === true ||
                item.isCompanyOwner === true ||
                itemRole === 'owner' ||
                itemRole === 'admin' ||
                itemRole === 'super_admin';
              if (isOwnerOrAdmin) return false;
              return true;
            }

            return isUserAuthorized(itemUid, itemEmail, itemRole, itemDepts, repMgr, item);
          });

          let targetUsers = (users || []).filter((u) => {
            const uId = String(u.id || u._id || '');
            const uEmail = String(u.email || '').toLowerCase();
            const uRole = String(u.backendRole || u.role || '').toLowerCase();
            const repMgr = String(u.reportingManager?._id || u.reportingManager || '');
            const uDepts = [
              u.department?._id || u.department,
              ...(Array.isArray(u.departmentIds) ? u.departmentIds.map((d) => d?._id || d) : [])
            ].filter(Boolean).map(String);
            return isUserAuthorized(uId, uEmail, uRole, uDepts, repMgr, u);
          });

          // Sync existing performance items with live tasks in context to ensure instant real-time numbers
          const merged = initialPerf.map((item) => {
            const itemUid = String(item.userId || item._id || '');
            const itemEmail = String(item.email || '').toLowerCase();
            const itemName = String(item.name || '').toLowerCase();

            const empTasks = (tasks || []).filter((t) => {
              const doerId = t.doerId || (typeof t.assignedTo === 'object' ? t.assignedTo?._id || t.assignedTo?.id : t.assignedTo);
              const doerEmail = t.doerEmail || (typeof t.assignedTo === 'object' ? t.assignedTo?.email : null);
              const doerName = t.doerName || (typeof t.assignedTo === 'object' ? t.assignedTo?.name : null);
              return (
                (itemUid && (doerId === itemUid || String(doerId) === itemUid)) ||
                (itemEmail && doerEmail && doerEmail.toLowerCase() === itemEmail) ||
                (itemName && doerName && doerName.toLowerCase() === itemName)
              );
            });

            if (empTasks.length > 0) {
              const completedTasks = empTasks.filter((t) => t.status === 'Completed' || t.status === 'completed');
              const delayed = completedTasks.filter(isTaskCompletedDelayed).length;
              const onTime = completedTasks.length - delayed;
              const totalDone = completedTasks.length;
              const pending = empTasks.filter((t) => ['Pending', 'pending', 'In Progress', 'in_progress'].includes(t.status)).length;
              const totalAssigned = Math.max(item.totalAssigned || 0, empTasks.length);
              const effDone = Math.max(item.totalDone || 0, totalDone);
              const effOnTime = Math.max(item.onTime || 0, onTime);
              const effDelayed = Math.max(item.delayed || 0, delayed);
              const effPending = Math.max(item.pending || 0, pending);

              return {
                ...item,
                totalAssigned,
                totalDone: effDone,
                onTime: effOnTime,
                delayed: effDelayed,
                pending: effPending,
                completionRate: totalAssigned > 0 ? Math.round((effDone / totalAssigned) * 100) : 0,
                onTimeRate: effDone > 0 ? Math.round((effOnTime / effDone) * 100) : 0,
              };
            }
            return item;
          });

          targetUsers.forEach((u) => {
            const uid = String(u.id || u._id || '');
            const uemail = String(u.email || '').toLowerCase();
            const uname = String(u.name || '').toLowerCase();

            const alreadyPresent = (uid && perfMap.has(uid)) || (uemail && perfMap.has(uemail)) || (uname && perfMap.has(uname));

            if (!alreadyPresent) {
              // Compute from live tasks in context if available
              const empTasks = (tasks || []).filter((t) => {
                const doerId = t.doerId || (typeof t.assignedTo === 'object' ? t.assignedTo?._id || t.assignedTo?.id : t.assignedTo);
                const doerEmail = t.doerEmail || (typeof t.assignedTo === 'object' ? t.assignedTo?.email : null);
                const doerName = t.doerName || (typeof t.assignedTo === 'object' ? t.assignedTo?.name : null);
                return (
                  (uid && (doerId === uid || String(doerId) === uid)) ||
                  (uemail && doerEmail && doerEmail.toLowerCase() === uemail) ||
                  (uname && doerName && doerName.toLowerCase() === uname)
                );
              });

              const totalAssigned = empTasks.length;
              const completedTasks = empTasks.filter((t) => t.status === 'Completed' || t.status === 'completed');
              const delayed = completedTasks.filter(isTaskCompletedDelayed).length;
              const onTime = completedTasks.length - delayed;
              const totalDone = completedTasks.length;
              const pending = empTasks.filter((t) => ['Pending', 'pending', 'In Progress', 'in_progress'].includes(t.status)).length;

              const revCount = empTasks.reduce((acc, t) => {
                if (typeof t.revisionCount === 'number' && t.revisionCount > 0) return acc + t.revisionCount;
                if (Array.isArray(t.revisions) && t.revisions.length > 0) return acc + t.revisions.length;
                if (t.isRevised || t.revisedDate) return acc + 1;
                return acc;
              }, 0);

              merged.push({
                _id: u.id || u._id,
                userId: u.id || u._id,
                name: u.name,
                email: u.email,
                role: u.backendRole || u.role || 'sales_executive',
                totalAssigned,
                totalDone,
                onTime,
                delayed,
                pending,
                cancelled: 0,
                completionRate: totalAssigned > 0 ? Math.round((totalDone / totalAssigned) * 100) : 0,
                onTimeRate: totalDone > 0 ? Math.round((onTime / totalDone) * 100) : 0,
                revisedTotal: revCount
              });
            }
          });

          setUserPerformance(merged);
        } catch (err) {
          console.warn('User performance report notice:', err.message);
        }
      }
    } finally {
      setIsFetchingLive(false);
    }
  }, [isSuperAdmin, isCompanyOwner, isCompanyAdmin, isHod, isManager, isAdmin, users, tasks, currentUser, activeCompanyContext]);

  // Ref to prevent wiping dashboard on internal re-renders
  const lastFetchedContextKey = React.useRef('');

  // Refetch live metrics when user or company context actually changes (Never wipe to null!)
  useEffect(() => {
    const currentKey = `${currentUser?.id || currentUser?._id}_${activeCompanyContext?._id || 'default'}`;
    if (lastFetchedContextKey.current !== currentKey) {
      lastFetchedContextKey.current = currentKey;
      setUserPerformance([]);
    }
    fetchBackendMetrics();
  }, [currentUser?.id, currentUser?._id, activeCompanyContext?._id, fetchBackendMetrics]);

  // Combined metrics from live dashboard or instant fallback to context tasks
  const summary = useMemo(() => {
    if (liveDashboard?.summary) {
      return liveDashboard.summary;
    }

    // Instant zero-delay computation from context tasks
    const myId = String(currentUid || '');
    const myEmail = String(currentUser?.email || '').toLowerCase();
    const userSubordinates = Array.isArray(currentUser?.subordinates) ? currentUser.subordinates.map(String) : [];

    const relevantTasks = isAdmin
      ? tasks
      : isManager
        ? tasks.filter(t => {
          const doerId = String(t.doerId || t.assignedTo?._id || t.assignedTo?.id || t.assignedTo || '');
          const doerEmail = String(t.doerEmail || t.assignedTo?.email || '').toLowerCase();
          return (doerId && doerId === myId) || (myEmail && doerEmail === myEmail) || userSubordinates.includes(doerId);
        })
        : tasks.filter(t => {
          const doerId = String(t.doerId || t.assignedTo?._id || t.assignedTo?.id || t.assignedTo || '');
          const doerEmail = String(t.doerEmail || t.assignedTo?.email || '').toLowerCase();
          return (doerId && doerId === myId) || (myEmail && doerEmail === myEmail);
        });

    const total = relevantTasks.length;
    const pending = relevantTasks.filter(t => t.status === 'Pending' || t.status === 'pending').length;
    const inProgress = relevantTasks.filter(t => t.status === 'In Progress' || t.status === 'in_progress').length;
    const completed = relevantTasks.filter(t => t.status === 'Completed' || t.status === 'completed').length;
    const delayed = relevantTasks.filter(t => t.status === 'Delayed' || t.status === 'delayed' || t.status === 'Overdue').length;
    const cancelled = relevantTasks.filter(t => t.status === 'Cancelled' || t.status === 'cancelled').length;

    const completionRate = total > 0 ? Math.round((completed / total) * 100 * 10) / 10 : 0;
    const onTimeCompleted = relevantTasks.filter(t => (t.status === 'Completed' || t.status === 'completed') && (t.isOnTime || !t.scoreStatus || t.scoreStatus === 'onTime')).length;
    const onTimeRate = completed > 0 ? Math.round((onTimeCompleted / completed) * 100 * 10) / 10 : 0;

    return {
      total,
      pending,
      inProgress,
      completed,
      delayed,
      cancelled,
      completionRate,
      onTimeRate
    };
  }, [liveDashboard, tasks, isAdmin, isManager, currentUid, currentUser]);

  // Today & Overdue tasks
  const todayStr = getLocalDateStr();
  const nowTime = new Date();

  const myScopedTasks = useMemo(() => {
    if (isAdmin) return tasks;
    const myId = String(currentUid || '');
    const myEmail = String(currentUser?.email || '').toLowerCase();
    const userSubordinates = Array.isArray(currentUser?.subordinates) ? currentUser.subordinates.map(String) : [];

    if (isManager) {
      return tasks.filter(t => {
        const doerId = String(t.doerId || t.assignedTo?._id || t.assignedTo?.id || t.assignedTo || '');
        const doerEmail = String(t.doerEmail || t.assignedTo?.email || '').toLowerCase();
        return (doerId && doerId === myId) || (myEmail && doerEmail === myEmail) || userSubordinates.includes(doerId);
      });
    }
    return tasks.filter(t => {
      const doerId = String(t.doerId || t.assignedTo?._id || t.assignedTo?.id || t.assignedTo || '');
      const doerEmail = String(t.doerEmail || t.assignedTo?.email || '').toLowerCase();
      return (doerId && doerId === myId) || (myEmail && doerEmail === myEmail);
    });
  }, [tasks, isAdmin, isManager, currentUid, currentUser]);

  const todayDueTasks = useMemo(() => {
    return myScopedTasks.filter(t => {
      if (!t.dueDate) return false;
      return t.dueDate.startsWith(todayStr);
    });
  }, [myScopedTasks, todayStr]);

  const overdueTasks = useMemo(() => {
    return myScopedTasks.filter(t => isTaskOverdue(t, nowTime));
  }, [myScopedTasks, nowTime]);

  // Start Task Action (for Executive)
  const handleStartTask = async (task) => {
    try {
      const taskId = task.id || task._id;
      await updateTask(taskId, { status: 'In Progress' });
      addToast(`Task "${task.title}" started! Status is now In Progress.`, 'success');
      fetchBackendMetrics();
    } catch (err) {
      addToast('Could not start task. Please try again.', 'error');
    }
  };

  // Complete Task Submission (handles modal submit)
  const handleCompleteSubmit = async (completionData) => {
    try {
      await contextCompleteTask(completionData);
      addToast(`Task successfully completed! Score updated.`, 'success');
      fetchBackendMetrics();
    } catch (err) {
      addToast(err?.message || 'Failed to complete task.', 'error');
    }
  };

  // Average Score Computation (Minus deficit format with exact Doer scoring: On-time 1.0, Delayed 0.5)
  const averageMinusScore = useMemo(() => {
    if (userPerformance && userPerformance.length > 0) {
      const totalAssignedAll = userPerformance.reduce((acc, u) => acc + (u.totalAssigned || 0), 0);
      const onTimeAll = userPerformance.reduce((acc, u) => acc + (u.onTime || 0), 0);
      const delayedAll = userPerformance.reduce((acc, u) => acc + (u.delayed || 0), 0);
      return calculateMinusScore(totalAssignedAll, onTimeAll, delayedAll);
    }
    const completedTasks = myScopedTasks.filter(t => t.status === 'Completed' || t.status === 'completed');
    const delayed = completedTasks.filter(isTaskCompletedDelayed).length;
    const onTime = completedTasks.length - delayed;
    return calculateMinusScore(summary.total, onTime, delayed);
  }, [userPerformance, summary, myScopedTasks]);

  // Executive's Personal Deficit Score
  const myPersonalMinusScore = useMemo(() => {
    const myTasksCount = myScopedTasks.length;
    const completedTasks = myScopedTasks.filter(t => t.status === 'Completed' || t.status === 'completed');
    const myDelayed = completedTasks.filter(isTaskCompletedDelayed).length;
    const myOnTime = completedTasks.length - myDelayed;
    return calculateMinusScore(myTasksCount, myOnTime, myDelayed);
  }, [myScopedTasks]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingBottom: 48 }}>
      {/* ── Top Header Banner (White Clean SaaS Style) ── */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: 14,
          padding: '14px 20px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(15,23,42,0.03), 0 1px 2px rgba(15,23,42,0.02)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: '1 1 0' }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #f0f6fb 0%, #e0edf5 100%)',
              border: '1px solid #cce0ef',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: BRAND,
              boxShadow: '0 2px 6px rgba(46,111,160,0.08)',
              flexShrink: 0
            }}
          >
            {isAdmin ? <Shield size={20} strokeWidth={2.3} /> : isManager ? <Users size={20} strokeWidth={2.3} /> : <Target size={20} strokeWidth={2.3} />}
          </div>
          <div style={{ minWidth: 0, overflow: 'hidden' }}>
            <h1 style={{
              fontSize: 'clamp(14px, 3vw, 18px)',
              fontWeight: 700,
              color: '#0d2137',
              letterSpacing: '-0.01em',
              margin: 0,
              whiteSpace: 'normal',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              lineHeight: 1.3
            }}>
              {activeCompanyContext
                ? `${activeCompanyContext.name} • Task Management`
                : `${currentUser?.name || (isAdmin ? 'Admin' : 'User')} Task Console`}
            </h1>
            <p style={{
              fontSize: 12,
              color: '#64748b',
              margin: '2px 0 0',
              fontWeight: 400,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}>
              {activeCompanyContext
                ? `Viewing tasks and operations for ${activeCompanyContext.name} (${activeCompanyContext.code || 'Workspace'})`
                : isAdmin
                  ? 'Full enterprise governance & deficit scoring'
                  : isManager
                    ? 'Team governance, task monitoring & sales targets'
                    : 'Daily action list & SLA score optimization'}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        {canCreateTask && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => navigate('/tasks/create')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '8px 16px',
                borderRadius: 9,
                background: BRAND,
                border: 'none',
                color: '#ffffff',
                fontSize: 12.5,
                fontWeight: 500,
                cursor: 'pointer',
                fontFamily: 'inherit',
                boxShadow: '0 3px 10px rgba(46,111,160,0.22)',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#245a84';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = BRAND;
                e.currentTarget.style.transform = 'none';
              }}
            >
              <Plus size={15} strokeWidth={2.5} />
              <span>Create New Task</span>
            </button>
          </div>
        )}
      </div>

      {/* ── TOP SUMMARY CARDS (Role Specific) ── */}
      {isAdmin ? (
        /* ADMIN: 8 Summary Cards (Sleek Single Line Grid) */
        <div className="kpi-cards-grid-8">
          <SummaryKpiCard
            label="Total Tasks"
            value={summary.total || 0}
            sub="All active workflows"
            icon={<Layers size={14} />}
            accentColor="#2563eb"
            iconBg="#eff6ff"
            iconColor="#2563eb"
            iconBorder="#dbeafe"
            badge="Total"
            badgeBg="#eff6ff"
            badgeColor="#2563eb"
            badgeBorder="#bfdbfe"
            subDot="#2563eb"
            onClick={() => navigate('/tasks/all')}
          />
          <SummaryKpiCard
            label="Pending"
            value={summary.pending || 0}
            sub="Awaiting initiation"
            icon={<Clock size={14} />}
            accentColor="#0284c7"
            iconBg="#f0f9ff"
            iconColor="#0284c7"
            iconBorder="#e0f2fe"
            badge={summary.pending > 0 ? `${summary.pending} due` : "Queue"}
            badgeBg="#f0f9ff"
            badgeColor="#0284c7"
            badgeBorder="#bae6fd"
            subDot={summary.pending > 0 ? "#0284c7" : "#94a3b8"}
            onClick={() => navigate('/tasks/all?status=pending')}
          />
          <SummaryKpiCard
            label="In Progress"
            value={summary.inProgress || 0}
            sub="Under execution"
            icon={<Activity size={14} />}
            accentColor="#7c3aed"
            iconBg="#faf5ff"
            iconColor="#7c3aed"
            iconBorder="#f3e8ff"
            badge={summary.inProgress > 0 ? `${summary.inProgress} active` : "Standby"}
            badgeBg="#faf5ff"
            badgeColor="#7c3aed"
            badgeBorder="#e9d5ff"
            subDot={summary.inProgress > 0 ? "#7c3aed" : "#94a3b8"}
            onClick={() => navigate('/tasks/all?status=in_progress')}
          />
          <SummaryKpiCard
            label="Completed"
            value={summary.completed || 0}
            sub={`${summary.completionRate || 0}% Completion`}
            icon={<CheckCircle2 size={14} />}
            accentColor="#16a34a"
            iconBg="#f0fdf4"
            iconColor="#16a34a"
            iconBorder="#dcfce7"
            badge={`${summary.completionRate || 0}%`}
            badgeBg="#ecfdf5"
            badgeColor="#059669"
            badgeBorder="#a7f3d0"
            progress={summary.completionRate || 0}
            progressColor="#16a34a"
            subDot="#16a34a"
            onClick={() => navigate('/tasks/all?status=completed')}
          />
          <SummaryKpiCard
            label="Delayed"
            value={summary.delayed || 0}
            sub={summary.delayed > 0 ? "Past SLA target" : "All on Track"}
            icon={<AlertTriangle size={14} />}
            accentColor={summary.delayed > 0 ? "#e11d48" : "#10b981"}
            iconBg={summary.delayed > 0 ? "#fff1f2" : "#f0fdf4"}
            iconColor={summary.delayed > 0 ? "#e11d48" : "#16a34a"}
            iconBorder={summary.delayed > 0 ? "#fecdd3" : "#dcfce7"}
            badge={summary.delayed > 0 ? `${summary.delayed} Overdue` : "On Track"}
            badgeBg={summary.delayed > 0 ? "#fff1f2" : "#ecfdf5"}
            badgeColor={summary.delayed > 0 ? "#e11d48" : "#059669"}
            badgeBorder={summary.delayed > 0 ? "#fecdd3" : "#a7f3d0"}
            subDot={summary.delayed > 0 ? '#e11d48' : '#10b981'}
            onClick={() => navigate('/tasks/all?status=delayed')}
          />
          <SummaryKpiCard
            label="Cancelled"
            value={summary.cancelled || 0}
            sub="Voided requests"
            icon={<ShieldAlert size={14} />}
            accentColor="#64748b"
            iconBg="#f8fafc"
            iconColor="#64748b"
            iconBorder="#e2e8f0"
            badge={summary.cancelled > 0 ? "Void" : undefined}
            badgeBg="#f8fafc"
            badgeColor="#64748b"
            badgeBorder="#e2e8f0"
            subDot="#94a3b8"
            onClick={() => navigate('/tasks/all?status=cancelled')}
          />
          <SummaryKpiCard
            label="Employees"
            value={users?.length || 8}
            sub="Active team members"
            icon={<Users size={14} />}
            accentColor="#4f46e5"
            iconBg="#eef2ff"
            iconColor="#4f46e5"
            iconBorder="#e0e7ff"
            badge="Team"
            badgeBg="#eef2ff"
            badgeColor="#4f46e5"
            badgeBorder="#c7d2fe"
            subDot="#4f46e5"
            onClick={() => navigate('/tasks/doer-score')}
          />
          <SummaryKpiCard
            label="Avg Deficit"
            value={averageMinusScore}
            sub="Overall performance gap"
            icon={<Award size={14} />}
            accentColor={averageMinusScore === '0.00%' ? "#16a34a" : "#ea580c"}
            iconBg={averageMinusScore === '0.00%' ? "#f0fdf4" : "#fff7ed"}
            iconColor={averageMinusScore === '0.00%' ? "#16a34a" : "#ea580c"}
            iconBorder={averageMinusScore === '0.00%' ? "#dcfce7" : "#ffedd5"}
            badge={averageMinusScore === '0.00%' ? 'Zero' : 'Deficit'}
            badgeBg={averageMinusScore === '0.00%' ? '#ecfdf5' : '#fff7ed'}
            badgeColor={averageMinusScore === '0.00%' ? '#059669' : '#ea580c'}
            badgeBorder={averageMinusScore === '0.00%' ? '#a7f3d0' : '#fed7aa'}
            subDot={averageMinusScore === '0.00%' ? '#10b981' : '#ea580c'}
            onClick={() => navigate('/tasks/doer-score')}
          />
        </div>
      ) : isManager ? (
        /* SALES MANAGER: 6 Summary Cards (Clean Single Line Grid) */
        <div className="kpi-cards-grid-6">
          <SummaryKpiCard
            label="My Team Tasks"
            value={summary.total || 0}
            sub="Assigned across team"
            icon={<Layers size={14} />}
            accentColor="#2563eb"
            iconBg="#eff6ff"
            iconColor="#2563eb"
            iconBorder="#dbeafe"
            badge="Team"
            badgeBg="#eff6ff"
            badgeColor="#2563eb"
            badgeBorder="#bfdbfe"
            onClick={() => navigate('/tasks/team')}
          />
          <SummaryKpiCard
            label="Pending"
            value={summary.pending || 0}
            sub="Team pending backlog"
            icon={<Clock size={14} />}
            accentColor="#0284c7"
            iconBg="#f0f9ff"
            iconColor="#0284c7"
            iconBorder="#e0f2fe"
            badge={summary.pending > 0 ? `${summary.pending} due` : "Queue"}
            badgeBg="#f0f9ff"
            badgeColor="#0284c7"
            badgeBorder="#bae6fd"
            onClick={() => navigate('/tasks/team?status=pending')}
          />
          <SummaryKpiCard
            label="In Progress"
            value={summary.inProgress || 0}
            sub="Active team deliverables"
            icon={<Activity size={14} />}
            accentColor="#7c3aed"
            iconBg="#faf5ff"
            iconColor="#7c3aed"
            iconBorder="#f3e8ff"
            badge={summary.inProgress > 0 ? `${summary.inProgress} active` : "Standby"}
            badgeBg="#faf5ff"
            badgeColor="#7c3aed"
            badgeBorder="#e9d5ff"
            onClick={() => navigate('/tasks/team?status=in_progress')}
          />
          <SummaryKpiCard
            label="Completed"
            value={summary.completed || 0}
            sub={`${summary.completionRate || 0}% Completion`}
            icon={<CheckCircle2 size={14} />}
            accentColor="#16a34a"
            iconBg="#f0fdf4"
            iconColor="#16a34a"
            iconBorder="#dcfce7"
            badge={`${summary.completionRate || 0}%`}
            badgeBg="#ecfdf5"
            badgeColor="#059669"
            badgeBorder="#a7f3d0"
            progress={summary.completionRate || 0}
            progressColor="#16a34a"
            onClick={() => navigate('/tasks/team?status=completed')}
          />
          <SummaryKpiCard
            label="Delayed"
            value={summary.delayed || 0}
            sub={summary.delayed > 0 ? "SLA breach alerts" : "All within SLA"}
            icon={<AlertTriangle size={14} />}
            accentColor={summary.delayed > 0 ? "#e11d48" : "#64748b"}
            iconBg={summary.delayed > 0 ? "#fff1f2" : "#f8fafc"}
            iconColor={summary.delayed > 0 ? "#e11d48" : "#94a3b8"}
            iconBorder={summary.delayed > 0 ? "#fecdd3" : "#e2e8f0"}
            badge={summary.delayed > 0 ? 'Overdue' : undefined}
            badgeBg="#fff1f2"
            badgeColor="#e11d48"
            badgeBorder="#fecdd3"
            subDot={summary.delayed > 0 ? '#e11d48' : '#10b981'}
            onClick={() => navigate('/tasks/team?status=delayed')}
          />
          <SummaryKpiCard
            label="Team Score"
            value={averageMinusScore}
            sub="Minus deficit index"
            icon={<Award size={14} />}
            accentColor={averageMinusScore === '0.00%' ? "#16a34a" : "#ea580c"}
            iconBg={averageMinusScore === '0.00%' ? "#f0fdf4" : "#fff7ed"}
            iconColor={averageMinusScore === '0.00%' ? "#16a34a" : "#ea580c"}
            iconBorder={averageMinusScore === '0.00%' ? "#dcfce7" : "#ffedd5"}
            badge="Deficit"
            badgeBg="#fff7ed"
            badgeColor="#ea580c"
            badgeBorder="#fed7aa"
            onClick={() => navigate('/tasks/doer-score')}
          />
        </div>
      ) : (
        /* SALES EXECUTIVE: 6 Personal Cards (Clean Single Line Grid) */
        <div className="kpi-cards-grid-6">
          <SummaryKpiCard
            label="My Total Tasks"
            value={myScopedTasks.length}
            sub="All assigned to me"
            icon={<Layers size={14} />}
            accentColor="#2563eb"
            iconBg="#eff6ff"
            iconColor="#2563eb"
            iconBorder="#dbeafe"
            badge="Total"
            badgeBg="#eff6ff"
            badgeColor="#2563eb"
            badgeBorder="#bfdbfe"
            onClick={() => navigate('/tasks/my-tasks')}
          />
          <SummaryKpiCard
            label="Pending"
            value={myScopedTasks.filter(t => t.status === 'Pending' || t.status === 'pending').length}
            sub="Ready to start"
            icon={<Clock size={14} />}
            accentColor="#0284c7"
            iconBg="#f0f9ff"
            iconColor="#0284c7"
            iconBorder="#e0f2fe"
            badge="Queue"
            badgeBg="#f0f9ff"
            badgeColor="#0284c7"
            badgeBorder="#bae6fd"
            onClick={() => navigate('/tasks/my-tasks?tab=pending')}
          />
          <SummaryKpiCard
            label="In Progress"
            value={myScopedTasks.filter(t => t.status === 'In Progress' || t.status === 'in_progress').length}
            sub="Currently working on"
            icon={<Activity size={14} />}
            accentColor="#7c3aed"
            iconBg="#faf5ff"
            iconColor="#7c3aed"
            iconBorder="#f3e8ff"
            badge="Active"
            badgeBg="#faf5ff"
            badgeColor="#7c3aed"
            badgeBorder="#e9d5ff"
            onClick={() => navigate('/tasks/my-tasks?tab=active')}
          />
          <SummaryKpiCard
            label="Completed"
            value={myScopedTasks.filter(t => t.status === 'Completed' || t.status === 'completed').length}
            sub="Successfully delivered"
            icon={<CheckCircle2 size={14} />}
            accentColor="#16a34a"
            iconBg="#f0fdf4"
            iconColor="#16a34a"
            iconBorder="#dcfce7"
            progress={myScopedTasks.length > 0 ? Math.round((myScopedTasks.filter(t => t.status === 'Completed' || t.status === 'completed').length / myScopedTasks.length) * 100) : 0}
            progressColor="#16a34a"
            badge={myScopedTasks.length > 0 ? `${Math.round((myScopedTasks.filter(t => t.status === 'Completed' || t.status === 'completed').length / myScopedTasks.length) * 100)}%` : '0%'}
            badgeBg="#ecfdf5"
            badgeColor="#059669"
            badgeBorder="#a7f3d0"
            onClick={() => navigate('/tasks/my-tasks?tab=completed')}
          />
          <SummaryKpiCard
            label="Delayed"
            value={myScopedTasks.filter(t => t.status === 'Delayed' || t.status === 'delayed' || t.status === 'Overdue').length}
            sub={overdueTasks.length > 0 ? "Past scheduled SLA" : "All on schedule"}
            icon={<AlertTriangle size={14} />}
            accentColor={overdueTasks.length > 0 ? "#e11d48" : "#64748b"}
            iconBg={overdueTasks.length > 0 ? "#fff1f2" : "#f8fafc"}
            iconColor={overdueTasks.length > 0 ? "#e11d48" : "#94a3b8"}
            iconBorder={overdueTasks.length > 0 ? "#fecdd3" : "#e2e8f0"}
            badge={overdueTasks.length > 0 ? `${overdueTasks.length} due` : undefined}
            badgeBg="#fff1f2"
            badgeColor="#e11d48"
            badgeBorder="#fecdd3"
            subDot={overdueTasks.length > 0 ? '#e11d48' : '#10b981'}
            onClick={() => navigate('/tasks/my-tasks?tab=delayed')}
          />
          <SummaryKpiCard
            label="My Deficit Score"
            value={myPersonalMinusScore}
            sub="Target completion: 0.00%"
            icon={<Award size={14} />}
            accentColor={myPersonalMinusScore === '0.00%' ? "#16a34a" : "#ea580c"}
            iconBg={myPersonalMinusScore === '0.00%' ? "#f0fdf4" : "#fff7ed"}
            iconColor={myPersonalMinusScore === '0.00%' ? "#16a34a" : "#ea580c"}
            iconBorder={myPersonalMinusScore === '0.00%' ? "#dcfce7" : "#ffedd5"}
            badge="Doer Score"
            badgeBg="#fff7ed"
            badgeColor="#ea580c"
            badgeBorder="#fed7aa"
            onClick={() => navigate('/tasks/doer-score')}
          />
        </div>
      )}


      {/* ── SECTION C & D: TODAY'S TASKS & OVERDUE TASKS (Admin & Manager) ── */}
      <div
        className="dashboard-two-col-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          gap: 16
        }}
      >
        {/* Today's Tasks Overview */}
        <div style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: 18, overflow: 'hidden', boxShadow: '0 2px 8px rgba(15,23,42,0.04)' }}>
          <div style={{ padding: '14px 16px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Calendar size={18} color={B} />
              <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: 0 }}>Today's Tasks</h3>
              <span style={{ fontSize: 11, fontWeight: 700, background: '#e0edf5', color: B, padding: '2px 8px', borderRadius: 99 }}>
                {todayDueTasks.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/tasks/all?filter=today')}
              style={{ background: 'none', border: 'none', color: B, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              View All
            </button>
          </div>

          <div style={{ padding: 16 }}>
            {todayDueTasks.length === 0 ? (
              <div style={{ padding: '24px 16px', textAlign: 'center', color: '#64748b' }}>
                <CheckCircle2 size={28} color="#059669" style={{ margin: '0 auto 6px' }} />
                <div style={{ fontSize: 13, fontWeight: 600 }}>No tasks due today</div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>All scheduled items are up to date</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {todayDueTasks.slice(0, 5).map(task => {
                  const taskId = task.id || task._id || task.code;
                  return (
                    <div
                      key={task.id || task._id}
                      onClick={() => taskId && navigate(`/tasks/${taskId}`)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        background: '#f8fafc',
                        borderRadius: 10,
                        border: '1px solid #e2e8f0',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#edf5fb';
                        e.currentTarget.style.borderColor = B;
                        e.currentTarget.style.transform = 'translateY(-1px)';
                        e.currentTarget.style.boxShadow = '0 2px 6px rgba(46,111,160,0.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#f8fafc';
                        e.currentTarget.style.borderColor = '#e2e8f0';
                        e.currentTarget.style.transform = 'none';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1, paddingRight: 10 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {task.title}
                        </div>
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                          Assignee: <strong style={{ color: '#0f172a' }}>{task.doerName || task.assignedTo?.name || 'Assigned'}</strong>
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: 6,
                          background: task.status === 'Completed' ? '#dcfce7' : '#eff6ff',
                          color: task.status === 'Completed' ? '#15803d' : B,
                          flexShrink: 0
                        }}
                      >
                        {task.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Overdue Tasks Alert */}
        <div style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: 18, overflow: 'hidden', boxShadow: '0 2px 8px rgba(15,23,42,0.04)' }}>
          <div style={{ padding: '14px 16px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={18} color="#dc2626" />
              <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: 0 }}>Overdue Tasks Alert</h3>
              {overdueTasks.length > 0 && (
                <span style={{ fontSize: 11, fontWeight: 700, background: '#fee2e2', color: '#dc2626', padding: '2px 8px', borderRadius: 99 }}>
                  {overdueTasks.length} Delayed
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigate('/tasks/all?status=delayed')}
              style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              Follow Up
            </button>
          </div>

          <div style={{ padding: 16 }}>
            {overdueTasks.length === 0 ? (
              <div style={{ padding: '24px 16px', textAlign: 'center', color: '#64748b' }}>
                <CheckCircle2 size={28} color="#059669" style={{ margin: '0 auto 6px' }} />
                <div style={{ fontSize: 13, fontWeight: 600 }}>Zero Overdue Tasks</div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>100% on schedule SLA compliance</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {overdueTasks.slice(0, 5).map(task => {
                  const taskId = task.id || task._id || task.code;
                  const daysOverdue = getDaysOverdue(task, nowTime);
                  return (
                    <div
                      key={task.id || task._id}
                      onClick={() => taskId && navigate(`/tasks/${taskId}`)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        background: '#fff1f2',
                        borderRadius: 10,
                        border: '1px solid #fecdd3',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#fee2e2';
                        e.currentTarget.style.borderColor = '#dc2626';
                        e.currentTarget.style.transform = 'translateY(-1px)';
                        e.currentTarget.style.boxShadow = '0 2px 6px rgba(220,38,38,0.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#fff1f2';
                        e.currentTarget.style.borderColor = '#fecdd3';
                        e.currentTarget.style.transform = 'none';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1, paddingRight: 10 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#991b1b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {task.title}
                        </div>
                        <div style={{ fontSize: 11, color: '#b91c1c', marginTop: 2 }}>
                          {task.doerName || task.assignedTo?.name || 'Assignee'} • <span style={{ fontWeight: 700 }}>{daysOverdue}d overdue</span>
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: 800,
                          padding: '3px 8px',
                          borderRadius: 6,
                          background: '#dc2626',
                          color: '#ffffff',
                          flexShrink: 0
                        }}
                      >
                        Delayed
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
      {/* ── SALES EXECUTIVE SPECIAL WORKFLOW: TODAY'S TASKS ACTION CARDS ── */}
      {isExec && (
        <div style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: 18, padding: 22, boxShadow: '0 2px 8px rgba(15,23,42,0.04)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckSquare size={20} color={B} />
                <h2 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Today's Tasks Action Board
                </h2>
                <span style={{ fontSize: 11, fontWeight: 700, background: '#e0edf5', color: B, padding: '2px 8px', borderRadius: 99 }}>
                  {todayDueTasks.length} Scheduled Today
                </span>
              </div>
              <p style={{ fontSize: 12, color: '#64748b', margin: '3px 0 0 0' }}>
                Follow the standard action flow: Start pending tasks → execute → complete with required proof & remarks
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {['all', 'pending', 'in_progress', 'completed'].map(tab => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTodayTab(tab)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 700,
                    border: 'none',
                    cursor: 'pointer',
                    background: activeTodayTab === tab ? B : '#f1f5f9',
                    color: activeTodayTab === tab ? '#ffffff' : '#64748b',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {tab === 'all' ? 'All Today' : tab === 'pending' ? 'Pending' : tab === 'in_progress' ? 'In Progress' : 'Completed'}
                </button>
              ))}
            </div>
          </div>

          {/* Action Cards Grid */}
          {todayDueTasks.length === 0 ? (
            <div
              style={{
                padding: '36px 20px',
                textAlign: 'center',
                background: '#f8fafc',
                borderRadius: 14,
                border: '1.5px dashed #cbd5e1'
              }}
            >
              <CheckCircle2 size={36} color="#059669" style={{ margin: '0 auto 10px' }} />
              <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>All Clear for Today!</div>
              <p style={{ fontSize: 12, color: '#64748b', maxWidth: 420, margin: '4px auto 14px' }}>
                You have no pending deadlines due today. Check your full task list or review upcoming schedules.
              </p>
              <button
                type="button"
                onClick={() => navigate('/tasks/my-tasks')}
                style={{
                  padding: '8px 16px',
                  background: B,
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                View All My Tasks
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
              {todayDueTasks
                .filter(t => {
                  if (activeTodayTab === 'pending') return t.status === 'Pending' || t.status === 'pending';
                  if (activeTodayTab === 'in_progress') return t.status === 'In Progress' || t.status === 'in_progress';
                  if (activeTodayTab === 'completed') return t.status === 'Completed' || t.status === 'completed';
                  return true;
                })
                .map(task => {
                  const isPending = task.status === 'Pending' || task.status === 'pending';
                  const isInProgress = task.status === 'In Progress' || task.status === 'in_progress';
                  const isDone = task.status === 'Completed' || task.status === 'completed';
                  const isCompulsory = task.attachmentRule === 'compulsory' || task.requiresAttachment;

                  return (
                    <div
                      key={task.id || task._id}
                      style={{
                        background: '#ffffff',
                        border: `1.5px solid ${isDone ? '#bbf7d0' : isInProgress ? '#fed7aa' : '#e2e8f0'}`,
                        borderRadius: 14,
                        padding: 16,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 14,
                        boxShadow: '0 2px 6px rgba(15,23,42,0.03)',
                        position: 'relative'
                      }}
                    >
                      <div>
                        {/* Tags */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 800,
                              textTransform: 'uppercase',
                              padding: '2px 7px',
                              borderRadius: 6,
                              background:
                                task.priority === 'urgent' || task.priority === 'high'
                                  ? '#fee2e2'
                                  : task.priority === 'low'
                                    ? '#f1f5f9'
                                    : '#fef3c7',
                              color:
                                task.priority === 'urgent' || task.priority === 'high'
                                  ? '#dc2626'
                                  : task.priority === 'low'
                                    ? '#475569'
                                    : '#b45309'
                            }}
                          >
                            Priority: {task.priority || 'Medium'}
                          </span>

                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: '2px 7px',
                              borderRadius: 6,
                              background: isDone ? '#dcfce7' : isInProgress ? '#fffbeb' : '#f1f5f9',
                              color: isDone ? '#15803d' : isInProgress ? '#b45309' : '#475569'
                            }}
                          >
                            {task.status || 'Pending'}
                          </span>
                        </div>

                        {/* Title */}
                        <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', lineHeight: 1.35, marginBottom: 6 }}>
                          {task.title}
                        </div>

                        {/* Due & Attachment Rule */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, color: '#64748b' }}>
                          <div>
                            Due: <strong style={{ color: '#0f172a' }}>Today {formatTime12(task.dueTime || '18:00')}</strong>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Paperclip size={12} color={isCompulsory ? '#dc2626' : '#64748b'} />
                            <span style={{ color: isCompulsory ? '#dc2626' : '#64748b', fontWeight: isCompulsory ? 700 : 500 }}>
                              {isCompulsory ? 'Compulsory Proof Required' : 'Attachment Optional'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Action Button */}
                      <div>
                        <button
                          type="button"
                          onClick={() => navigate(`/tasks/${task.id || task._id}`)}
                          style={{
                            width: '100%',
                            padding: '8px 12px',
                            borderRadius: 9,
                            background: '#f8fbfe',
                            color: B,
                            border: '1.5px solid #deeaf4',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                            transition: 'all 0.15s ease'
                          }}
                          onMouseEnter={e => { e.currentTarget.style.background = B; e.currentTarget.style.color = '#ffffff'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = '#f8fbfe'; e.currentTarget.style.color = B; }}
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
        </div>
      )}

      {/* ── SECTION B: EMPLOYEE / TEAM PERFORMANCE TABLE (All Roles Scoped by RBAC) ── */}
      <div style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: 18, overflow: 'hidden', boxShadow: '0 2px 8px rgba(15,23,42,0.04)' }}>
        {/* Header */}
        <div style={{ padding: '18px 22px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: '#e0edf5', color: B, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Users size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 600, color: '#0f172a', margin: 0 }}>
                {isSuperAdmin || isCompanyOwner || isCompanyAdmin
                  ? 'Employee Performance Register'
                  : isHod
                  ? 'Department Performance Register'
                  : isManager
                  ? 'Team Performance Register'
                  : 'My Performance Register'}
              </h2>
                <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 1 }}>
                  Live metrics directly synced from Render live database • Minus deficit scoring enabled
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                onClick={() => navigate('/tasks/doer-score')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 14px',
                  borderRadius: 8,
                  background: BL,
                  border: `1px solid ${BT}`,
                  color: B,
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer'
                }}
              >
                <span>Full Score Analysis</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {/* Table */}
          <div
            className="clean-table-container no-scrollbar"
            style={{
              overflowX: 'auto',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none'
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1.5px solid #e2e8f0', color: '#475569', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '12px 18px' }}>{isSuperAdmin || isCompanyOwner || isCompanyAdmin ? 'Employee' : isHod ? 'Department Member' : isManager ? 'Team Member' : 'Member / Self'}</th>
                  <th style={{ padding: '12px 14px', textAlign: 'center' }}>Assigned</th>
                  <th style={{ padding: '12px 14px', textAlign: 'center' }}>Done</th>
                  <th style={{ padding: '12px 14px', textAlign: 'center' }}>On-Time</th>
                  <th style={{ padding: '12px 14px', textAlign: 'center' }}>Delayed</th>
                  <th style={{ padding: '12px 14px', textAlign: 'center' }} title="Total times tasks were revised">Revised</th>
                  <th style={{ padding: '12px 14px', textAlign: 'center' }}>Pending</th>
                  <th style={{ padding: '12px 18px', textAlign: 'right' }}>Score (Deficit)</th>
                </tr>
              </thead>
              <tbody>
                {userPerformance.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: '36px 18px', textAlign: 'center', color: '#64748b' }}>
                      <Users size={32} color="#cbd5e1" style={{ margin: '0 auto 8px' }} />
                      <div style={{ fontWeight: 600 }}>{!isAdmin && !isHod && !isManager ? 'No performance records found for your account' : 'No employee performance records found'}</div>
                      <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>{!isAdmin && !isHod && !isManager ? 'Your completed tasks will appear here once tracked' : 'Add employees in User Management to track performance metrics'}</div>
                    </td>
                  </tr>
                ) : (
                  userPerformance.map((row) => {
                    // Calculate total revisions count for this employee and live tasks
                    const uId = row.userId || row._id || row.id;
                    const empTasks = (tasks || []).filter((t) => {
                      const doerId = t.doerId || (typeof t.assignedTo === 'object' ? t.assignedTo?._id || t.assignedTo?.id : t.assignedTo);
                      const doerEmail = t.doerEmail || (typeof t.assignedTo === 'object' ? t.assignedTo?.email : null);
                      const doerName = t.doerName || (typeof t.assignedTo === 'object' ? t.assignedTo?.name : null);
                      return (
                        (uId && (doerId === uId || String(doerId) === String(uId))) ||
                        (row.email && doerEmail && doerEmail.toLowerCase() === row.email.toLowerCase()) ||
                        (row.name && doerName && doerName.toLowerCase() === row.name.toLowerCase())
                      );
                    });

                    const empCompleted = empTasks.filter((t) => t.status === 'Completed' || t.status === 'completed');
                    const empDelayed = empCompleted.filter(isTaskCompletedDelayed).length;
                    const empOnTime = empCompleted.length - empDelayed;
                    const empPending = empTasks.filter((t) => ['Pending', 'pending', 'In Progress', 'in_progress'].includes(t.status)).length;

                    const effectiveAssigned = Math.max(Number(row.totalAssigned) || 0, empTasks.length);
                    const effectiveDone = Math.max(Number(row.totalDone) || 0, empCompleted.length);
                    const effectiveOnTime = Math.max(Number(row.onTime) || 0, empOnTime);
                    const effectiveDelayed = Math.max(Number(row.delayed) || 0, empDelayed);
                    const effectivePending = Math.max(Number(row.pending) || 0, empPending);

                    const minusScoreStr = calculateMinusScore(effectiveAssigned, effectiveOnTime, effectiveDelayed);
                    const deficitNum = parseFloat(minusScoreStr);
                    const isZeroDeficit = deficitNum === 0;

                    const taskRevs = empTasks.reduce((acc, t) => {
                      if (typeof t.revisionCount === 'number' && t.revisionCount > 0) return acc + t.revisionCount;
                      if (Array.isArray(t.revisions) && t.revisions.length > 0) return acc + t.revisions.length;
                      if (Array.isArray(t.revisionHistory) && t.revisionHistory.length > 0) return acc + t.revisionHistory.length;
                      if (typeof t.rescheduleCount === 'number' && t.rescheduleCount > 0) return acc + t.rescheduleCount;
                      if (t.isRevised || t.revisedDate || t.rescheduledDate || t.rescheduled) return acc + 1;
                      if (t._raw?.revisionCount) return acc + Number(t._raw.revisionCount);
                      if (Array.isArray(t._raw?.revisions)) return acc + t._raw.revisions.length;
                      if (t._raw?.isRevised || t._raw?.revisedDate) return acc + 1;
                      if (t.remarks && Array.isArray(t.remarks)) {
                        const count = t.remarks.filter((r) => {
                          const txt = typeof r === 'string' ? r : (r.text || r.note || '');
                          return txt.toLowerCase().includes('revise') || txt.toLowerCase().includes('reschedul');
                        }).length;
                        if (count > 0) return acc + count;
                      } else if (typeof t.remarks === 'string' && (t.remarks.toLowerCase().includes('revised') || t.remarks.toLowerCase().includes('rescheduled'))) {
                        return acc + 1;
                      }
                      return acc;
                    }, 0);

                    const backendRev =
                      row.revisedTotal ??
                      row.revisedCount ??
                      row.revisedTask ??
                      row.revisedTasks ??
                      row.revised ??
                      row.totalRevised ??
                      row.revisions ??
                      row.revisionCount;

                    const revisedTotal = Math.max(
                      (backendRev !== undefined && backendRev !== null && !isNaN(Number(backendRev))) ? Number(backendRev) : 0,
                      taskRevs
                    );

                    return (
                      <tr
                        key={row.userId || row._id}
                        style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.12s' }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fbfe')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                      >
                        {/* Employee Details */}
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: 10,
                                background: B,
                                color: '#ffffff',
                                fontSize: 12,
                                fontWeight: 800,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                              }}
                            >
                              {(row.name || 'U')[0]}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: '#0f172a' }}>{row.name}</div>
                              <div style={{ fontSize: 11, color: '#64748b' }}>{row.email}</div>
                            </div>
                          </div>
                        </td>

                        {/* Assigned */}
                        <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: 700, color: '#0f172a' }}>
                          {effectiveAssigned}
                        </td>

                        {/* Done */}
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 6, background: '#f0fdf4', color: '#15803d', fontWeight: 700 }}>
                            {effectiveDone}
                          </span>
                        </td>

                        {/* On-Time */}
                        <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: 700, color: '#16a34a' }}>
                          {effectiveOnTime}
                        </td>

                        {/* Delayed */}
                        <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: 700, color: effectiveDelayed > 0 ? '#dc2626' : '#64748b' }}>
                          {effectiveDelayed}
                        </td>

                        {/* Revised Total */}
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              minWidth: 26,
                              padding: '2px 8px',
                              borderRadius: 6,
                              background: revisedTotal > 0 ? '#fffbeb' : '#f8fafc',
                              color: revisedTotal > 0 ? '#b45309' : '#94a3b8',
                              border: `1px solid ${revisedTotal > 0 ? '#fde68a' : '#f1f5f9'}`,
                              fontWeight: 700,
                              fontSize: 12
                            }}
                            title={`Revised ${revisedTotal} time${revisedTotal === 1 ? '' : 's'}`}
                          >
                            {revisedTotal}
                          </span>
                        </td>

                        {/* Pending */}
                        <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: 700, color: '#0284c7' }}>
                          {effectivePending}
                        </td>

                        {/* Score (Minus deficit system) */}
                        <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '4px 10px',
                              borderRadius: 8,
                              fontSize: 12,
                              fontWeight: 900,
                              background: isZeroDeficit ? '#dcfce7' : '#fee2e2',
                              color: isZeroDeficit ? '#15803d' : '#dc2626'
                            }}
                            title={isZeroDeficit ? (effectiveAssigned > 0 ? '100% Target Achieved (Zero Deficit / No Penalty)' : 'No tasks assigned') : `${minusScoreStr} Deficit from 100% target`}
                          >
                            {minusScoreStr} {isZeroDeficit && effectiveAssigned > 0 ? '(100%)' : ''}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>


      {/* Complete Task Modal */}
      {selectedTaskForModal && (
        <CompleteTaskModal
          isOpen={true}
          task={selectedTaskForModal}
          onClose={() => setSelectedTaskForModal(null)}
          onComplete={handleCompleteSubmit}
        />
      )}
    </div>
  );
};
export default TaskDashboard;
