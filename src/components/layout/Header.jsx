import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import {
  Bell, ChevronDown, ChevronRight,
  LogOut, Home, AlertTriangle, Clock, CheckCircle2,
  Shield, Check, Trash2, ExternalLink, Sparkles, X, Menu, Briefcase, Package,
  Building2, Calendar, MapPin, Database, Cloud, Search
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { formatTime12 } from '../../utils/dataMappers.js';


const BRAND = '#2E6FA0';
const BRAND_LIGHT = '#eef5fa';
const BRAND_TINT = '#deeaf4';

const formatRelativeTime = (isoString) => {
  if (!isoString) return 'Just now';
  try {
    const diff = Date.now() - new Date(isoString).getTime();
    if (diff < 45000) return 'Just now';
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  } catch {
    return 'Recently';
  }
};

const getRouteInfo = (pathname) => {
  if (pathname.includes('/tasks/doer-score')) return { title: 'Doer Score', section: 'Nextone Tasks' };
  if (pathname.includes('/tasks/companies')) return { title: 'Company Management', section: 'Enterprise' };
  if (pathname.includes('/tasks/task-list')) return { title: 'Daily Execution Checklist', section: 'Nextone Tasks' };
  if (pathname.includes('/tasks/users')) return { title: 'User Management', section: 'Administration' };
  if (pathname.includes('/tasks/master-sheet')) return { title: 'Master Task Register', section: 'Nexton Tasks' };
  if (pathname.includes('/tasks/doer-list')) return { title: 'Doer Directory', section: 'Nexton Tasks' };
  if (pathname.includes('/tasks/dashboard')) return { title: 'Task Dashboard', section: 'Tasks' };
  if (pathname.includes('/tasks/my-tasks')) return { title: 'My Assigned Tasks', section: 'Tasks' };
  if (pathname.includes('/tasks/team')) return { title: 'Team Tasks & Roster', section: 'Tasks' };
  if (pathname.includes('/tasks/all')) return { title: 'Master Task Register', section: 'Tasks' };
  if (pathname.includes('/tasks/create')) return { title: 'Create Task', section: 'Tasks' };
  if (pathname.includes('/tasks/calendar')) return { title: 'Task Calendar', section: 'Tasks' };
  if (pathname.includes('/tasks/types')) return { title: 'Task Types & Deliverables', section: 'Configuration' };
  if (pathname.includes('/tasks/holidays')) return { title: 'Holidays & Weekly Offs', section: 'Configuration' };
  if (pathname.includes('/tasks/performance')) return { title: 'Doer Performance', section: 'Analytics' };
  if (pathname.includes('/tasks/score-history')) return { title: 'Score Audit Register', section: 'Analytics' };
  if (pathname.includes('/tasks/reports')) return { title: 'SLA Intelligence Reports', section: 'Analytics' };
  if (pathname.includes('/tasks/settings')) return { title: 'Task Settings & Roles', section: 'Administration' };
  if (pathname.includes('/tasks/admin')) return { title: 'Admin Panel', section: 'Administration' };
  if (pathname.startsWith('/tasks/')) return { title: 'Task Details', section: 'Tasks' };
  if (pathname.includes('/crm/dashboard')) return { title: 'CRM Dashboard', section: 'CRM Operations' };
  if (pathname.includes('/crm/customers')) return { title: 'Customers', section: 'CRM Operations' };
  if (pathname.includes('/crm/leads')) return { title: 'Leads Pipeline', section: 'CRM Operations' };
  if (pathname.includes('/crm/followups')) return { title: 'Schedule Follow-up', section: 'CRM Operations' };
  if (pathname.includes('/crm/orders')) return { title: 'Stage 5 Place Order', section: 'CRM Operations' };
  if (pathname.includes('/crm/quotations')) return { title: 'Quotations', section: 'CRM Operations' };
  if (pathname.includes('/crm/payments')) return { title: 'Payment Collection', section: 'CRM Operations' };
  if (pathname.includes('/crm/customer-service') || pathname.includes('/crm/service')) return { title: 'Customer Service', section: 'CRM Operations' };
  if (pathname.includes('/crm/reports')) return { title: 'CRM Reports', section: 'CRM Operations' };
  if (pathname.includes('/crm/tickets')) return { title: 'Service Tickets', section: 'CRM Operations' };
  if (pathname.includes('/crm/history')) return { title: 'Customer Payment History', section: 'CRM Operations' };
  if (pathname.includes('/crm/settings')) return { title: 'CRM Master Settings', section: 'CRM Operations' };
  if (pathname.startsWith('/crm')) return { title: 'CRM Operations', section: 'CRM Operations' };
  return { title: 'Enterprise Portal', section: 'Home' };
};

export const Header = ({ onToggleMobileMenu } = {}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    currentUser,
    logout,
    tasks = [],
    notifications = [],
    markNotificationAsRead,
    markAllNotificationsAsRead,
    clearAllNotifications,
    removeNotification,
    activeCompanyContext,
    clearCompanyContext,
    openCompanySearchModal
  } = useTaskContext();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCompanyDetailsModalOpen, setIsCompanyDetailsModalOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState('all'); // 'all' | 'alerts' | 'updates'
  const [dismissedTaskAlerts, setDismissedTaskAlerts] = useState(() => {
    try {
      const saved = localStorage.getItem('nexton_dismissed_task_alerts');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  // Close on Escape
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setIsNotificationsOpen(false);
        setIsProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);


  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setIsProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setIsNotificationsOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const route = getRouteInfo(location.pathname);

  // ── Unified Notifications (Live Task Alerts + System Event Updates) ──────
  const todayStr = new Date().toISOString().slice(0, 10);
  const delayedTasks = tasks.filter(t => t.status === 'Delayed' || t.status === 'Overdue');
  const todayTasks = tasks.filter(t => t.dueDate?.startsWith(todayStr) && t.status !== 'Completed');

  const notificationsList = useMemo(() => {
    const list = [];

    // 0. CRM Overdue Follow-ups from localStorage
    try {
      const raw = localStorage.getItem('crm_followups');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const overdue = parsed.filter(f => f.status !== 'Completed' && f.scheduledDate && f.scheduledDate < todayStr);
          overdue.forEach(f => {
            const fid = f.id || f._id;
            const notifId = `crm-fu-overdue-${fid}`;
            if (!dismissedTaskAlerts.includes(notifId)) {
              list.push({
                id: notifId,
                title: `CRM Overdue: ${f.company || f.contactPerson || 'Client Follow-up'}`,
                message: f.agenda || f.remarks || `Scheduled ${f.type || 'interaction'} is overdue (${f.scheduledDate}). Action required.`,
                code: fid,
                type: 'danger',
                category: 'alerts',
                time: `Due ${f.scheduledDate}`,
                timestamp: `${f.scheduledDate}T09:00:00`,
                icon: AlertTriangle,
                read: false,
                link: `/crm/followups?id=${fid}`
              });
            }
          });
        }
      }
    } catch {}

    // 1. Live Task SLA Alerts
    delayedTasks.forEach(t => {
      const id = `sla-delayed-${t.id || t._id}`;
      if (!dismissedTaskAlerts.includes(id)) {
        list.push({
          id,
          taskId: t.id || t._id,
          title: `Delayed SLA: ${t.title}`,
          message: `Deliverable overdue. Negative deficit scoring active.`,
          code: t.code,
          type: 'danger',
          category: 'alerts',
          time: 'Overdue Penalty',
          timestamp: t.dueDate || new Date().toISOString(),
          icon: AlertTriangle,
          read: false
        });
      }
    });

    todayTasks.forEach(t => {
      const id = `sla-today-${t.id || t._id}`;
      if (!dismissedTaskAlerts.includes(id)) {
        list.push({
          id,
          taskId: t.id || t._id,
          title: `Due Today: ${t.title}`,
          message: `Submission deadline scheduled for ${formatTime12(t.dueTime || '18:00')}.`,
          code: t.code,
          type: 'warning',
          category: 'alerts',
          time: `Due ${formatTime12(t.dueTime || '18:00')}`,

          timestamp: t.dueDate || new Date().toISOString(),
          icon: Clock,
          read: false
        });
      }
    });

    // 2. Persistent In-App Notifications (Permission updates, task creations, status updates)
    notifications.forEach(n => {
      let icon = Bell;
      let notifType = n.type || 'info';
      const lower = ((n.title || '') + ' ' + (n.message || '')).toLowerCase();
      if (lower.includes('challan') || lower.includes('order') || lower.includes('item') || lower.includes('material')) {
        icon = Package;
        if (!n.type) notifType = 'warning';
      } else if (lower.includes('reminder') || lower.includes('due') || lower.includes('tomorrow') || lower.includes('deadline')) {
        icon = Clock;
        if (!n.type) notifType = 'warning';
      } else if (n.type === 'danger' || lower.includes('alert') || lower.includes('overdue') || lower.includes('delayed')) {
        icon = AlertTriangle;
        notifType = 'danger';
      } else if (lower.includes('permission') || lower.includes('access') || lower.includes('role')) {
        icon = Shield;
      } else if (lower.includes('created') || lower.includes('assigned')) {
        icon = Sparkles;
      } else if (lower.includes('completed') || lower.includes('success') || lower.includes('approved')) {
        icon = CheckCircle2;
        notifType = 'success';
      }

      list.push({
        id: n.id,
        taskId: n.taskId || null,
        title: n.title,
        message: n.message,
        code: n.code || null,
        type: notifType,
        category: notifType === 'danger' || notifType === 'warning' ? 'alerts' : 'updates',
        time: formatRelativeTime(n.timestamp),
        timestamp: n.timestamp,
        icon,
        read: !!n.read,
        link: n.link || null,
        isPersistent: true
      });
    });

    // Sort newest first
    return list.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }, [delayedTasks, todayTasks, notifications, dismissedTaskAlerts]);

  // Filtered Notifications based on selected tab
  const filteredNotifications = useMemo(() => {
    if (notifFilter === 'all') return notificationsList;
    return notificationsList.filter(n => n.category === notifFilter);
  }, [notificationsList, notifFilter]);

  const unreadCount = useMemo(() => {
    return notificationsList.filter(n => !n.read).length;
  }, [notificationsList]);

  // ── Role / Avatar ──────────────────────────────────────────
  const rawRole = (currentUser?.role || currentUser?.backendRole || currentUser?.roleName || 'employee').toLowerCase();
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

  let roleTag = 'Employee';
  if (isSuperAdmin) {
    roleTag = 'Super Admin';
  } else if (isCompanyOwner) {
    roleTag = 'Company Owner';
  } else if (isCompanyAdmin) {
    roleTag = 'Company Admin';
  } else if (isHod) {
    roleTag = 'HOD';
  } else if (isManager) {
    roleTag = 'Manager';
  } else {
    roleTag = 'Employee';
  }

  const avatarBg = isSuperAdmin
    ? '#7c3aed'
    : isCompanyOwner
      ? '#0284c7'
      : isCompanyAdmin
        ? '#2563eb'
        : isHod
          ? '#d97706'
          : isManager
            ? '#0891b2'
            : '#059669';

  const initials = currentUser?.name
    ? currentUser.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U';
  const displayName = currentUser?.name?.replace(/\s*\([^)]*\)/, '') || 'User';

  return (
    <header style={{
      background: '#ffffff',
      borderBottom: '1px solid #e8edf3',
      boxShadow: '0 1px 3px rgba(15,23,42,0.03)',
      height: 60,
      padding: '0 24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      gap: 20,
    }}>

      {/* ──────── LEFT: Hamburger Toggle + Breadcrumbs + Title ──────── */}
      <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          type="button"
          className="mobile-hamburger-btn"
          onClick={onToggleMobileMenu}
          title="Open Menu"
          aria-label="Toggle navigation menu"
        >
          <Menu size={20} />
        </button>

        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          {/* Breadcrumbs */}
          <div className="header-breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 2 }}>
            <Link
              to="/tasks/dashboard"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                color: '#64748b', textDecoration: 'none',
                fontSize: 11, fontWeight: 500, transition: 'color 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.color = BRAND}
              onMouseLeave={e => e.currentTarget.style.color = '#64748b'}
            >
              <Home size={11} />
              <span>Home</span>
            </Link>
            <ChevronRight size={10} color="#cbd5e1" />
            <span style={{ fontSize: 11, color: '#64748b', fontWeight: 500 }}>{route.section}</span>
            <ChevronRight size={10} color="#cbd5e1" />
            <span style={{ fontSize: 11, color: BRAND, fontWeight: 650 }}>{route.title}</span>
          </div>

          {/* Page Title & Active Company Pill */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className="header-page-title" style={{
              margin: 0, fontSize: 15, fontWeight: 700,
              color: '#0f172a', letterSpacing: '-0.015em', lineHeight: 1.25,
            }}>
              {route.title}
            </h1>

            {activeCompanyContext && (
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '3px 8px 3px 10px',
                borderRadius: 99,
                backgroundColor: '#eff6ff',
                border: '1px solid #bfdbfe',
                color: '#1d4ed8',
                fontSize: 11.5,
                fontWeight: 650
              }}>
                <Building2 size={13} color="#2563eb" />
                <span title={`Viewing workspace for ${activeCompanyContext.name}`}>
                  {activeCompanyContext.name}
                </span>
                <button
                  type="button"
                  onClick={openCompanySearchModal}
                  title="Switch to another company workspace"
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#2563eb',
                    cursor: 'pointer',
                    fontSize: 11,
                    fontWeight: 700,
                    textDecoration: 'underline',
                    padding: '0 4px'
                  }}
                >
                  Switch
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await clearCompanyContext();
                    navigate('/tasks/companies');
                  }}
                  title="Exit company view (Return to Company Management)"
                  style={{
                    border: 'none',
                    background: '#dbeafe',
                    color: '#1e40af',
                    cursor: 'pointer',
                    borderRadius: '50%',
                    width: 16,
                    height: 16,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 0,
                    marginLeft: 2
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#fecaca'; e.currentTarget.style.color = '#dc2626'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#dbeafe'; e.currentTarget.style.color = '#1e40af'; }}
                >
                  <X size={10} strokeWidth={3} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ──────── CENTER: Super Admin Company Search Button ──────── */}
      {isSuperAdmin && (
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', padding: '0 16px' }}>
          <button
            type="button"
            onClick={openCompanySearchModal}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 16px',
              borderRadius: 20,
              border: '1.5px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              color: '#334155',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = BRAND;
              e.currentTarget.style.backgroundColor = '#ffffff';
              e.currentTarget.style.boxShadow = '0 2px 8px rgba(46, 111, 160, 0.12)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = '#cbd5e1';
              e.currentTarget.style.backgroundColor = '#f8fafc';
              e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.04)';
            }}
            title="Search company workspace"
          >
            <Search size={14} color={BRAND} />
            <span>Search Company Workspace...</span>
            <kbd style={{
              fontSize: 9.5,
              fontWeight: 800,
              padding: '2px 5px',
              borderRadius: 4,
              backgroundColor: '#e2e8f0',
              color: '#64748b',
              border: '1px solid #cbd5e1'
            }}>
              Ctrl + K
            </kbd>
          </button>
        </div>
      )}

      {/* ──────── RIGHT: Notification + Profile ──────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>

        {/* ── Notification Bell Center ── */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            type="button"
            title="Notifications"
            onClick={() => { setIsNotificationsOpen(p => !p); setIsProfileOpen(false); }}
            style={{
              position: 'relative',
              width: 36, height: 36,
              borderRadius: 8,
              border: `1px solid ${isNotificationsOpen ? '#0284c7' : '#cbd5e1'}`,
              background: isNotificationsOpen ? '#f0f9ff' : '#ffffff',
              color: isNotificationsOpen ? '#0284c7' : '#475569',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', transition: 'all 0.15s ease',
              boxShadow: isNotificationsOpen ? '0 0 0 3px rgba(2,132,199,0.12)' : 'none'
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#0284c7'; e.currentTarget.style.color = '#0284c7'; e.currentTarget.style.background = '#f0f9ff'; }}
            onMouseLeave={e => { if (!isNotificationsOpen) { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.color = '#475569'; e.currentTarget.style.background = '#ffffff'; } }}
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: -4, right: -4,
                minWidth: 17, height: 17, borderRadius: 99,
                background: '#e11d48', color: '#ffffff',
                border: '2px solid #ffffff',
                fontSize: 9.5, fontWeight: 800,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '0 3px',
                boxShadow: '0 1px 3px rgba(225,29,72,0.3)',
                whiteSpace: 'nowrap'
              }}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {isNotificationsOpen && (
            <div
              className="notif-dropdown"
              style={{
                position: 'absolute', right: 0, top: 'calc(100% + 8px)',
                width: 'min(420px, calc(100vw - 20px))',
                maxWidth: 'calc(100vw - 20px)',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 12,
                boxShadow: '0 12px 36px -8px rgba(15,23,42,0.15), 0 4px 12px rgba(0,0,0,0.05)',
                zIndex: 9999, overflow: 'hidden',
                animation: 'fadeInDown 0.18s ease-out'
              }}>

              {/* Header */}
              <div style={{
                padding: '12px 16px 10px',
                background: '#ffffff',
                borderBottom: '1px solid #f1f5f9'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                    <span style={{ fontSize: 14.5, fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <span style={{
                        fontSize: 11, fontWeight: 700, padding: '2px 7px',
                        borderRadius: 10, background: '#e0f2fe', color: '#0284c7',
                        border: '1px solid #bae6fd', whiteSpace: 'nowrap', lineHeight: 1.2
                      }}>
                        {unreadCount} new
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          markAllNotificationsAsRead();
                          const allIds = notificationsList.map(n => n.id);
                          setDismissedTaskAlerts(allIds);
                          try { localStorage.setItem('nexton_dismissed_task_alerts', JSON.stringify(allIds)); } catch { }
                        }}
                        style={{
                          background: '#f8fafc', border: '1px solid #e2e8f0',
                          fontSize: 11, fontWeight: 600,
                          color: '#0284c7', cursor: 'pointer', padding: '3px 8px',
                          borderRadius: 6, transition: 'all 0.15s ease',
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          whiteSpace: 'nowrap'
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = '#e0f2fe'; e.currentTarget.style.borderColor = '#bae6fd'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                        title="Mark all notifications as read"
                      >
                        <Check size={11} strokeWidth={2.5} />
                        <span>Mark read</span>
                      </button>
                    )}
                    {notificationsList.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          clearAllNotifications();
                          const allIds = notificationsList.map(n => n.id);
                          setDismissedTaskAlerts(prev => {
                            const merged = Array.from(new Set([...prev, ...allIds])).slice(-500);
                            try { localStorage.setItem('nexton_dismissed_task_alerts', JSON.stringify(merged)); } catch { }
                            return merged;
                          });
                        }}
                        style={{
                          background: '#f8fafc', border: '1px solid #e2e8f0',
                          fontSize: 11, fontWeight: 600,
                          color: '#64748b', cursor: 'pointer', padding: '3px 8px',
                          borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4,
                          transition: 'all 0.15s ease', whiteSpace: 'nowrap'
                        }}
                        onMouseEnter={e => { e.currentTarget.style.color = '#e11d48'; e.currentTarget.style.background = '#fff1f2'; e.currentTarget.style.borderColor = '#fecdd3'; }}
                        onMouseLeave={e => { e.currentTarget.style.color = '#64748b'; e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                        title="Clear all notifications"
                      >
                        <Trash2 size={11} />
                        <span>Clear all</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Segmented Control for Tabs */}
                <div style={{
                  display: 'flex',
                  background: '#f1f5f9',
                  padding: 3,
                  borderRadius: 8,
                  marginTop: 10,
                  gap: 3
                }}>
                  {[
                    { key: 'all', label: 'All', count: notificationsList.length },
                    { key: 'alerts', label: 'Alerts', count: notificationsList.filter(n => n.category === 'alerts').length }
                  ].map(tab => {
                    const isActive = notifFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setNotifFilter(tab.key)}
                        style={{
                          flex: 1,
                          padding: '5px 8px',
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: isActive ? 700 : 500,
                          border: 'none',
                          background: isActive ? '#ffffff' : 'transparent',
                          color: isActive ? '#0f172a' : '#64748b',
                          boxShadow: isActive ? '0 1px 2px rgba(15,23,42,0.06)' : 'none',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6
                        }}
                      >
                        <span>{tab.label}</span>
                        <span style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: 10,
                          background: isActive ? '#e0f2fe' : 'rgba(100,116,139,0.12)',
                          color: isActive ? '#0284c7' : '#64748b',
                          lineHeight: 1.2
                        }}>
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Items List */}
              <div style={{ maxHeight: 370, overflowY: 'auto' }} className="custom-scrollbar">
                {filteredNotifications.length === 0 ? (
                  <div style={{ padding: '36px 20px', textAlign: 'center' }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 12,
                      background: '#ecfdf5', color: '#10b981',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      margin: '0 auto 10px',
                      border: '1px solid #d1fae5'
                    }}>
                      <CheckCircle2 size={22} strokeWidth={2.2} />
                    </div>
                    <p style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a', margin: 0 }}>All caught up!</p>
                    <p style={{ fontSize: 12, color: '#94a3b8', margin: '4px 0 0' }}>
                      {notifFilter === 'all'
                        ? 'No unread notifications or alerts right now.'
                        : `No ${notifFilter} available at the moment.`}
                    </p>
                  </div>
                ) : (
                  filteredNotifications.map(item => {
                    const Icon = item.icon || Bell;
                    let iconBg = '#f0f9ff';
                    let iconColor = '#0284c7';
                    let iconBorder = '#e0f2fe';

                    if (item.type === 'danger') {
                      iconBg = '#fef2f2';
                      iconColor = '#e11d48';
                      iconBorder = '#fee2e2';
                    } else if (item.type === 'warning') {
                      iconBg = '#fffbeb';
                      iconColor = '#d97706';
                      iconBorder = '#fef3c7';
                    } else if (item.type === 'success' || item.title?.toLowerCase().includes('success') || item.title?.toLowerCase().includes('completed')) {
                      iconBg = '#ecfdf5';
                      iconColor = '#059669';
                      iconBorder = '#d1fae5';
                    }

                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          if (item.isPersistent) markNotificationAsRead(item.id);
                          if (item.taskId) {
                            navigate(`/tasks/${item.taskId}`);
                            setIsNotificationsOpen(false);
                          } else if (item.link) {
                            navigate(item.link);
                            setIsNotificationsOpen(false);
                          }
                        }}
                        style={{
                          padding: '11px 16px',
                          borderBottom: '1px solid #f1f5f9',
                          cursor: (item.taskId || item.link) ? 'pointer' : 'default',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 11,
                          background: item.read ? '#ffffff' : '#f8fbfe',
                          transition: 'background-color 0.15s ease',
                          position: 'relative'
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.backgroundColor = '#f1f5f9';
                          const btn = e.currentTarget.querySelector('.notif-dismiss-btn');
                          if (btn) btn.style.opacity = '1';
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.backgroundColor = item.read ? '#ffffff' : '#f8fbfe';
                          const btn = e.currentTarget.querySelector('.notif-dismiss-btn');
                          if (btn) btn.style.opacity = '0';
                        }}
                      >
                        {/* Icon Container */}
                        <div style={{
                          width: 32, height: 32, borderRadius: 8,
                          background: iconBg, color: iconColor,
                          border: `1px solid ${iconBorder}`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          flexShrink: 0, marginTop: 1
                        }}>
                          <Icon size={15} strokeWidth={2.2} />
                        </div>

                        {/* Content */}
                        <div style={{ flex: 1, minWidth: 0, paddingRight: 16 }}>
                          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
                            <span style={{
                              fontSize: 12.5,
                              fontWeight: item.read ? 500 : 700,
                              color: item.read ? '#334155' : '#0f172a',
                              lineHeight: 1.35
                            }}>
                              {item.title}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0, marginTop: 1 }}>
                              <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500, whiteSpace: 'nowrap' }}>
                                {item.time}
                              </span>
                              {!item.read && (
                                <span
                                  style={{
                                    width: 6, height: 6, borderRadius: '50%',
                                    background: '#0284c7', display: 'inline-block', flexShrink: 0
                                  }}
                                  title="Unread"
                                />
                              )}
                            </div>
                          </div>

                          {item.message && (
                            <p style={{
                              fontSize: 11.5,
                              color: item.read ? '#64748b' : '#475569',
                              margin: '3px 0 0',
                              lineHeight: 1.45,
                              wordBreak: 'break-word'
                            }}>
                              {item.message}
                            </p>
                          )}

                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 5 }}>
                            {item.code && (
                              <span style={{
                                fontSize: 10, fontWeight: 700,
                                color: '#0284c7', background: '#e0f2fe',
                                padding: '1px 6px', borderRadius: 4,
                                fontFamily: 'monospace'
                              }}>
                                {item.code}
                              </span>
                            )}
                            {(item.taskId || item.link) && (
                              <span style={{ fontSize: 11, fontWeight: 600, color: '#0284c7', display: 'flex', alignItems: 'center', gap: 3 }}>
                                View Details <ExternalLink size={10} />
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Dismiss button */}
                        <button
                          type="button"
                          className="notif-dismiss-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (item.isPersistent) {
                              removeNotification(item.id);
                            }
                            setDismissedTaskAlerts(prev => {
                              const next = Array.from(new Set([...prev, item.id])).slice(-500);
                              try { localStorage.setItem('nexton_dismissed_task_alerts', JSON.stringify(next)); } catch { }
                              return next;
                            });
                          }}
                          style={{
                            background: 'none', border: 'none',
                            color: '#94a3b8', cursor: 'pointer',
                            padding: 3, borderRadius: 5,
                            position: 'absolute', top: 9, right: 9,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            opacity: 0,
                            transition: 'opacity 0.15s ease'
                          }}
                          onMouseEnter={e => { e.currentTarget.style.color = '#e11d48'; e.currentTarget.style.background = '#fee2e2'; }}
                          onMouseLeave={e => { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.background = 'none'; }}
                          title="Dismiss"
                        >
                          <X size={13} strokeWidth={2.2} />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div style={{
                padding: '9px 16px',
                background: '#f8fafc',
                borderTop: '1px solid #f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <Link
                  to={isAdmin ? '/tasks/all' : '/tasks/my-tasks'}
                  onClick={() => setIsNotificationsOpen(false)}
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#0284c7',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    transition: 'color 0.15s ease'
                  }}
                  onMouseEnter={e => e.currentTarget.style.color = '#0369a1'}
                  onMouseLeave={e => e.currentTarget.style.color = '#0284c7'}
                >
                  <span>View all tasks</span>
                  <ChevronRight size={12} strokeWidth={2.5} />
                </Link>

                {isAdmin && (
                  <Link
                    to="/tasks/settings"
                    onClick={() => setIsNotificationsOpen(false)}
                    style={{
                      fontSize: 11.5,
                      fontWeight: 500,
                      color: '#64748b',
                      textDecoration: 'none',
                      transition: 'color 0.15s ease'
                    }}
                    onMouseEnter={e => e.currentTarget.style.color = '#0f172a'}
                    onMouseLeave={e => e.currentTarget.style.color = '#64748b'}
                  >
                    Task Settings
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── User Profile Pill ── */}
        <div style={{ position: 'relative' }} ref={profileRef}>
          <button
            type="button"
            onClick={() => { setIsProfileOpen(p => !p); setIsNotificationsOpen(false); }}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '4px 10px 4px 5px',
              borderRadius: 22,
              border: `1px solid ${isProfileOpen ? BRAND : '#e8edf3'}`,
              background: isProfileOpen ? BRAND_LIGHT : '#fafbfc',
              cursor: 'pointer', transition: 'all 0.15s', fontFamily: 'inherit',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.background = '#f0f4f8'; }}
            onMouseLeave={e => { if (!isProfileOpen) { e.currentTarget.style.borderColor = '#e8edf3'; e.currentTarget.style.background = '#fafbfc'; } }}
          >
            {/* Avatar */}
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              background: avatarBg, color: '#ffffff',
              fontSize: 11, fontWeight: 800,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0, letterSpacing: '0.02em',
            }}>
              {initials}
            </div>
            {/* Name + Role */}
            <div style={{ textAlign: 'left', lineHeight: 1.2 }}>
              <div className="header-user-name" style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                {displayName}
              </div>
              <div className="header-user-role" style={{ fontSize: 9.5, color: BRAND, fontWeight: 600 }}>
                {roleTag}
              </div>
            </div>
            <ChevronDown
              size={12} color="#94a3b8"
              style={{ transform: isProfileOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}
            />
          </button>

          {/* ── Professional User Profile Dropdown ── */}
          {isProfileOpen && (
            <div
              className="profile-dropdown"
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 10px)',
                width: 285,
                maxWidth: 'calc(100vw - 20px)',
                background: '#ffffff',
                border: '1px solid rgba(226, 232, 240, 0.95)',
                borderRadius: 16,
                boxShadow: '0 20px 45px -10px rgba(15,23,42,0.14), 0 4px 16px rgba(15,23,42,0.04)',
                zIndex: 60,
                overflow: 'hidden',
                animation: 'fadeInDown 0.18s cubic-bezier(0.16, 1, 0.3, 1)'
              }}
            >
              {/* Identity Header */}
              <div style={{
                padding: '16px 18px 14px',
                background: 'linear-gradient(180deg, #f8fbfe 0%, #ffffff 100%)',
                borderBottom: '1px solid #f1f5f9',
                display: 'flex',
                alignItems: 'center',
                gap: 12
              }}>
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <div style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: `linear-gradient(135deg, ${avatarBg} 0%, ${avatarBg}cc 100%)`,
                    color: '#ffffff',
                    fontSize: 16,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: `0 4px 12px ${avatarBg}30`,
                    letterSpacing: '0.02em'
                  }}>
                    {initials}
                  </div>
                  <span style={{
                    position: 'absolute',
                    bottom: -1,
                    right: -1,
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: '#10b981',
                    border: '2px solid #ffffff'
                  }} />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 14,
                    fontWeight: 750,
                    color: '#0f172a',
                    letterSpacing: '-0.015em',
                    lineHeight: 1.25,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {displayName}
                  </div>
                  <div style={{
                    fontSize: 11.5,
                    color: '#64748b',
                    marginTop: 2,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {currentUser?.email}
                  </div>
                  <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 6,
                      background: isAdmin ? '#eff6ff' : isManager ? '#ede9fe' : '#ecfdf5',
                      color: isAdmin ? '#1d4ed8' : isManager ? '#7c3aed' : '#059669',
                      border: `1px solid ${isAdmin ? '#bfdbfe' : isManager ? '#ddd6fe' : '#a7f3d0'}`,
                      letterSpacing: '0.02em'
                    }}>
                      <span style={{
                        width: 5,
                        height: 5,
                        borderRadius: '50%',
                        background: isAdmin ? '#2563eb' : isManager ? '#7c3aed' : '#059669'
                      }} />
                      {roleTag}
                    </span>
                    {currentUser?.company?.name && (
                      <span style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 6,
                        background: '#f1f5f9',
                        color: '#475569',
                        border: '1px solid #e2e8f0',
                        maxWidth: 130,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        {currentUser.company.name}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Company Info & Status Strip (Department removed) */}
              <div style={{
                padding: '11px 18px',
                background: '#fafbfc',
                borderBottom: '1px solid #f1f5f9',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12
              }}>
                <div>
                  <div style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    color: '#94a3b8',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em'
                  }}>
                    Company
                  </div>
                  <div style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#1e293b',
                    marginTop: 2,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {currentUser?.company?.name || 'Nextone Tenant'}
                  </div>
                </div>
                <div>
                  <div style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    color: '#94a3b8',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em'
                  }}>
                    Status
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#059669' }}>Active</span>
                  </div>
                </div>
              </div>

              {/* View Company Details Action */}
              {currentUser?.company && (
                <div style={{ padding: '6px 8px 2px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false);
                      setIsCompanyDetailsModalOpen(true);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      cursor: 'pointer',
                      color: '#1e293b',
                      fontSize: 12.5,
                      fontWeight: 650,
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#eef5fa'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                  >
                    <div style={{
                      width: 26,
                      height: 26,
                      borderRadius: 6,
                      background: '#e0f2fe',
                      color: '#0284c7',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Building2 size={13} strokeWidth={2.4} />
                    </div>
                    <span style={{ flex: 1, textAlign: 'left' }}>Company Details</span>
                    <ChevronRight size={13} color="#94a3b8" />
                  </button>
                </div>
              )}

              {/* Sign Out Action */}
              <div style={{ padding: '4px 8px 8px', borderTop: '1px solid #f1f5f9' }}>
                <button
                  type="button"
                  onClick={() => { logout(); navigate('/login', { replace: true }); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#dc2626',
                    fontSize: 12.5,
                    fontWeight: 650,
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = '#fef2f2'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <div style={{
                    width: 26,
                    height: 26,
                    borderRadius: 6,
                    background: '#fee2e2',
                    color: '#dc2626',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <LogOut size={13} strokeWidth={2.4} />
                  </div>
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* ── MODAL: COMPANY PROFILE & DETAILS ── */}
      {isCompanyDetailsModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '20px',
          }}
          onClick={() => setIsCompanyDetailsModalOpen(false)}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              width: '100%',
              maxWidth: '680px',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '20px 24px',
                borderBottom: '1px solid #e2e8f0',
                backgroundColor: '#f8fafc',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    backgroundColor: `${BRAND}18`,
                    color: BRAND,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Building2 size={24} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>
                      {currentUser?.company?.name || 'Company Profile'}
                    </h3>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 99,
                        fontSize: '11px',
                        fontWeight: 700,
                        backgroundColor: '#ecfdf5',
                        color: '#059669',
                        border: '1px solid #a7f3d0',
                      }}
                    >
                      ● Active
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
                    {currentUser?.company?.email || currentUser?.email}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCompanyDetailsModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: 6,
                  borderRadius: 6,
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* Section 1: Contact Information */}
              <div>
                <div style={{ fontSize: '12px', fontWeight: 800, color: BRAND, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Building2 size={15} />
                  <span>1. Contact & Identity Information</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                  <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Company Name</div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#1e293b', marginTop: 2 }}>
                      {currentUser?.company?.name || '—'}
                    </div>
                  </div>
                  <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Official Email</div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#1e293b', marginTop: 2 }}>
                      {currentUser?.company?.email || currentUser?.email || '—'}
                    </div>
                  </div>
                  <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Mobile Number</div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#1e293b', marginTop: 2 }}>
                      {currentUser?.company?.mobile || currentUser?.mobile || '—'}
                    </div>
                  </div>
                  <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Status</div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#059669', marginTop: 2 }}>Active</div>
                  </div>
                </div>
              </div>

              {/* Section 2: Validity & Subscription */}
              <div>
                <div style={{ fontSize: '12px', fontWeight: 800, color: BRAND, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={15} />
                  <span>2. Subscription & Validity Period</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                  <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Start Date</div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#1e293b', marginTop: 2 }}>
                      {currentUser?.company?.startDate ? new Date(currentUser.company.startDate).toLocaleDateString() : '—'}
                    </div>
                  </div>
                  <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>End Date (Inclusive)</div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#1e293b', marginTop: 2 }}>
                      {currentUser?.company?.endDate ? new Date(currentUser.company.endDate).toLocaleDateString() : '—'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Registered Address */}
              <div>
                <div style={{ fontSize: '12px', fontWeight: 800, color: BRAND, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={15} />
                  <span>3. Registered Address</span>
                </div>
                <div style={{ padding: '12px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 6, fontSize: '13px', color: '#334155' }}>
                  <div>
                    <span style={{ fontWeight: 600, color: '#64748b' }}>Address: </span>
                    <span>
                      {currentUser?.company?.addressLine1 || ''} {currentUser?.company?.addressLine2 || ''}
                      {!currentUser?.company?.addressLine1 && !currentUser?.company?.addressLine2 ? '—' : ''}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontWeight: 600, color: '#64748b' }}>City / State: </span>
                    <span>{currentUser?.company?.city || '—'}, {currentUser?.company?.state || '—'}</span>
                  </div>
                  <div>
                    <span style={{ fontWeight: 600, color: '#64748b' }}>Country / PIN: </span>
                    <span>{currentUser?.company?.country || 'India'} - {currentUser?.company?.postalCode || '—'}</span>
                  </div>
                </div>
              </div>

              {/* Section 4: Storage & Tenant DB */}
              <div>
                <div style={{ fontSize: '12px', fontWeight: 800, color: BRAND, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Database size={15} />
                  <span>4. Storage & Tenant Identifier</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                  <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Database Identifier</div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b', marginTop: 2 }}>
                      {currentUser?.company?.mongoDbIdentifier || 'Default Tenant DB'}
                    </div>
                  </div>
                  <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Cloudinary Storage</div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b', marginTop: 2 }}>
                      {currentUser?.company?.cloudinaryCloudName || 'Configured'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{ padding: '14px 24px', borderTop: '1px solid #e2e8f0', backgroundColor: '#f8fafc', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setIsCompanyDetailsModalOpen(false)}
                style={{
                  padding: '8px 18px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#475569',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
