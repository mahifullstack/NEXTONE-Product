import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Search,
  Bell,
  CheckCircle2,
  AlertTriangle,
  Clock,
  RefreshCw,
  LogOut,
  ChevronDown,
  ChevronRight,
  Shield,
  Sparkles,
  ExternalLink,
  Check,
  Trash2,
  X,
  Menu,
  Layers,
  Calendar,
  Phone,
  MessageSquare,
  Users,
  Package
} from 'lucide-react';
import { useCrm } from '../../../context/CrmContext.jsx';
import { useTaskContext } from '../../../context/TaskContext.jsx';
import { formatTime12 } from '../../../utils/dataMappers.js';


const BRAND = '#2E6FA0';
const BRAND_LIGHT = '#eef5fa';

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

export const CrmHeader = ({ onToggleMobileMenu }) => {
  const navigate = useNavigate();
  const { currentUser: crmUser, offlineQueue, visibleFollowups = [], followups = [] } = useCrm();
  const taskCtx = useTaskContext();

  // Prefer authenticated TaskContext user, fallback to CRM user
  const currentUser = taskCtx?.currentUser || crmUser || {
    name: 'Rajesh Mehta',
    email: 'admin@niltone.com',
    role: 'admin',
    roleLabel: 'Administrator'
  };

  const tasks = taskCtx?.tasks || [];
  const notifications = taskCtx?.notifications || [];
  const markNotificationAsRead = taskCtx?.markNotificationAsRead || (() => { });
  const markAllNotificationsAsRead = taskCtx?.markAllNotificationsAsRead || (() => { });
  const clearAllNotifications = taskCtx?.clearAllNotifications || (() => { });
  const removeNotification = taskCtx?.removeNotification || (() => { });

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState('all'); // 'all' | 'followups' | 'alerts'
  const [searchQuery, setSearchQuery] = useState('');

  const [dismissedTaskAlerts, setDismissedTaskAlerts] = useState(() => {
    try {
      const saved = localStorage.getItem('niltone_dismissed_task_alerts');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [readAlertIds, setReadAlertIds] = useState(() => {
    try {
      const saved = localStorage.getItem('niltone_read_alerts');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  // Escape listener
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

  // Click-outside listener
  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setIsProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setIsNotificationsOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    try {
      if (taskCtx?.logout) {
        await taskCtx.logout();
      }
    } catch (err) {
      console.warn('Logout error:', err);
    }
    try {
      localStorage.removeItem('niltone_token');
      localStorage.removeItem('niltone_user');
      localStorage.removeItem('niltone_task_user_v1');
      localStorage.removeItem('crm_current_user');
      sessionStorage.clear();
    } catch { }
    navigate('/login');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/crm/leads?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  // ── Unified Notifications (Follow-ups + Task SLA Alerts + In-App Notifications) ──────
  const todayStr = new Date().toISOString().slice(0, 10);
  const delayedTasks = tasks.filter(t => t.status === 'Delayed' || t.status === 'Overdue');
  const todayTasks = tasks.filter(t => t.dueDate?.startsWith(todayStr) && t.status !== 'Completed');

  const rawFollowups = useMemo(() => {
    return (visibleFollowups && visibleFollowups.length > 0) ? visibleFollowups : (followups || []);
  }, [visibleFollowups, followups]);

  const notificationsList = useMemo(() => {
    const list = [];

    // 1. Live CRM Overdue Follow-ups (Urgent action required)
    const overdueFollowups = rawFollowups.filter(f => f.status !== 'Completed' && f.scheduledDate && f.scheduledDate < todayStr);
    overdueFollowups.forEach(f => {
      const fid = f.id || f._id;
      const notifId = `crm-fu-overdue-${fid}`;
      if (!dismissedTaskAlerts.includes(notifId)) {
        const isRead = readAlertIds.includes(notifId);
        const companyName = f.company || f.contactPerson || 'Client Follow-up';
        const contactSub = f.contactPerson && f.company ? f.contactPerson : '';
        const channelType = f.type || 'Interaction';

        let overdueDays = 0;
        try {
          overdueDays = Math.round((new Date(todayStr).getTime() - new Date(f.scheduledDate).getTime()) / (1000 * 60 * 60 * 24));
        } catch { }
        const overdueText = overdueDays > 0 ? `${overdueDays}d overdue` : 'Overdue';

        list.push({
          id: notifId,
          followupId: fid,
          leadId: f.leadId || null,
          title: `Overdue: ${companyName}`,
          subtitle: contactSub,
          message: f.agenda || f.remarks || `Scheduled ${channelType} interaction is past due date (${f.scheduledDate}). Action required urgently.`,
          code: fid,
          type: 'danger',
          category: 'alerts',
          isFollowup: true,
          badge: 'Overdue',
          channel: channelType,
          time: `${f.scheduledDate}${f.scheduledTime ? ' • ' + f.scheduledTime : ''} (${overdueText})`,
          timestamp: `${f.scheduledDate}T${f.scheduledTime ? (f.scheduledTime.includes(':') ? f.scheduledTime : '12:00:00') : '09:00:00'}`,
          icon: AlertTriangle,
          read: isRead,
          link: `/crm/followups?id=${fid}`
        });
      }
    });

    // 2. CRM Today's Follow-ups
    const todaysFollowups = rawFollowups.filter(f => f.status !== 'Completed' && f.scheduledDate === todayStr);
    todaysFollowups.forEach(f => {
      const fid = f.id || f._id;
      const notifId = `crm-fu-today-${fid}`;
      if (!dismissedTaskAlerts.includes(notifId)) {
        const isRead = readAlertIds.includes(notifId);
        const companyName = f.company || f.contactPerson || 'Client Follow-up';
        const contactSub = f.contactPerson && f.company ? f.contactPerson : '';
        const channelType = f.type || 'Interaction';

        list.push({
          id: notifId,
          followupId: fid,
          leadId: f.leadId || null,
          title: `Today's Follow-up: ${companyName}`,
          subtitle: contactSub,
          message: f.agenda || f.remarks || `Scheduled ${channelType} interaction for today. Stay on top of this lead!`,
          code: fid,
          type: 'warning',
          category: 'alerts',
          isFollowup: true,
          badge: 'Today',
          channel: channelType,
          time: f.scheduledTime ? `Today • ${f.scheduledTime}` : 'Today',
          timestamp: `${f.scheduledDate}T${f.scheduledTime ? (f.scheduledTime.includes(':') ? f.scheduledTime : '12:00:00') : '10:00:00'}`,
          icon: Clock,
          read: isRead,
          link: `/crm/followups?id=${fid}`
        });
      }
    });

    // 3. CRM Upcoming Follow-ups (Future scheduled interactions)
    const upcomingFollowups = rawFollowups.filter(f => f.status !== 'Completed' && f.scheduledDate && f.scheduledDate > todayStr);
    upcomingFollowups.forEach(f => {
      const fid = f.id || f._id;
      const notifId = `crm-fu-upcoming-${fid}`;
      if (!dismissedTaskAlerts.includes(notifId)) {
        const isRead = readAlertIds.includes(notifId);
        const companyName = f.company || f.contactPerson || 'Client Follow-up';
        const contactSub = f.contactPerson && f.company ? f.contactPerson : '';
        const channelType = f.type || 'Interaction';

        let relativeLabel = f.scheduledDate;
        try {
          const diffDays = Math.round((new Date(f.scheduledDate).getTime() - new Date(todayStr).getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays === 1) relativeLabel = 'Tomorrow';
          else if (diffDays > 1) relativeLabel = `In ${diffDays} days`;
        } catch { }

        list.push({
          id: notifId,
          followupId: fid,
          leadId: f.leadId || null,
          title: `Upcoming: ${companyName}`,
          subtitle: contactSub,
          message: f.agenda || f.remarks || `Scheduled ${channelType} pipeline interaction.`,
          code: fid,
          type: 'info',
          category: 'updates',
          isFollowup: true,
          badge: 'Upcoming',
          channel: channelType,
          time: `${relativeLabel}${f.scheduledTime ? ' • ' + f.scheduledTime : ''}`,
          timestamp: `${f.scheduledDate}T${f.scheduledTime ? (f.scheduledTime.includes(':') ? f.scheduledTime : '12:00:00') : '11:00:00'}`,
          icon: Calendar,
          read: isRead,
          link: `/crm/followups?id=${fid}`
        });
      }
    });

    // 4. Live Task SLA Alerts
    delayedTasks.forEach(t => {
      const id = `sla-delayed-${t.id || t._id}`;
      if (!dismissedTaskAlerts.includes(id)) {
        list.push({
          id,
          taskId: t.id || t._id,
          title: `Delayed SLA: ${t.title}`,
          message: 'Deliverable overdue. Negative deficit scoring active.',
          code: t.code,
          type: 'danger',
          category: 'alerts',
          time: 'Overdue Penalty',
          timestamp: t.dueDate || new Date().toISOString(),
          icon: AlertTriangle,
          read: readAlertIds.includes(id)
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
          read: readAlertIds.includes(id)
        });
      }
    });

    // 5. Persistent In-App Notifications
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

    return list.sort((a, b) => {
      if (!a.read && b.read) return -1;
      if (a.read && !b.read) return 1;
      const priorityMap = { danger: 3, warning: 2, info: 1 };
      const pA = priorityMap[a.type] || 0;
      const pB = priorityMap[b.type] || 0;
      if (pA !== pB) return pB - pA;
      return new Date(b.timestamp) - new Date(a.timestamp);
    });
  }, [delayedTasks, todayTasks, notifications, dismissedTaskAlerts, readAlertIds, rawFollowups, todayStr]);

  const filteredNotifications = useMemo(() => {
    if (notifFilter === 'all') return notificationsList;
    if (notifFilter === 'followups') return notificationsList.filter(n => n.isFollowup);
    if (notifFilter === 'alerts') return notificationsList.filter(n => n.category === 'alerts');
    return notificationsList;
  }, [notificationsList, notifFilter]);

  const unreadCount = useMemo(() => {
    return notificationsList.filter(n => !n.read).length;
  }, [notificationsList]);

  const overdueFollowupCount = useMemo(() => {
    return rawFollowups.filter(f => f.status !== 'Completed' && f.scheduledDate && f.scheduledDate < todayStr).length;
  }, [rawFollowups, todayStr]);

  // ── User display meta ───────────────────────────────────────
  const role = currentUser?.role || currentUser?.backendRole || 'admin';
  const isAdmin = role === 'admin';
  const isManager = role === 'manager' || role === 'sales_manager';
  const avatarBg = isAdmin ? '#dc2626' : isManager ? '#7c3aed' : '#059669';
  const displayName = currentUser?.name?.replace(/\s*\([^)]*\)/, '') || 'User';
  const initials = displayName
    ? displayName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U';
  const roleTag = currentUser?.roleLabel || (isAdmin ? 'Administrator' : isManager ? 'Sales Manager' : 'Sales Executive');

  return (
    <header
      style={{
        height: 60,
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        padding: '0 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 90
      }}
    >
      {/* Left: Mobile Toggle & Global CRM Search */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
        <button
          type="button"
          className="mobile-hamburger-btn"
          onClick={onToggleMobileMenu}
          title="Open Menu"
          aria-label="Toggle navigation menu"
        >
          <Menu size={20} />
        </button>

        <form className="crm-search-form" onSubmit={handleSearchSubmit} style={{ display: 'flex', alignItems: 'center', width: 340, maxWidth: '100%' }}>
          <div style={{ position: 'relative', width: '100%' }}>
            <Search
              size={16}
              color="#94a3b8"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              placeholder="Search CRM leads, orders, customers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 36px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                fontSize: 12.5,
                outline: 'none',
                color: '#0f172a'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = BRAND;
                e.currentTarget.style.backgroundColor = '#ffffff';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = '#cbd5e1';
                e.currentTarget.style.backgroundColor = '#f8fafc';
              }}
            />
          </div>
        </form>
      </div>

      {/* Right Controls: Offline Sync, Online Pill, Task Switcher, Notifications & User Profile */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>

        {/* Offline Queue Indicator */}
        {offlineQueue && offlineQueue.length > 0 && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 10px',
              borderRadius: 99,
              backgroundColor: '#fffbeb',
              color: '#b45309',
              border: '1px solid #fde68a',
              fontSize: 11.5,
              fontWeight: 700
            }}
            title={`${offlineQueue.length} follow-up location records awaiting internet synchronization`}
          >
            <RefreshCw size={12} className="spin" />
            <span>{offlineQueue.length} Queued</span>
          </div>
        )}


        {/* ── Notification Bell Center ── */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            type="button"
            title="Notifications"
            onClick={() => { setIsNotificationsOpen(p => !p); setIsProfileOpen(false); }}
            style={{
              position: 'relative',
              width: 36,
              height: 36,
              borderRadius: 8,
              border: `1.5px solid ${isNotificationsOpen ? BRAND : '#cbd5e1'}`,
              background: isNotificationsOpen ? BRAND_LIGHT : '#ffffff',
              color: isNotificationsOpen ? BRAND : '#475569',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              boxShadow: isNotificationsOpen ? '0 0 0 3px rgba(46,111,160,0.12)' : 'none'
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = BRAND; e.currentTarget.style.color = BRAND; e.currentTarget.style.background = BRAND_LIGHT; }}
            onMouseLeave={e => { if (!isNotificationsOpen) { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.color = '#475569'; e.currentTarget.style.background = '#ffffff'; } }}
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute',
                top: -3,
                right: -3,
                minWidth: 17,
                height: 17,
                borderRadius: 99,
                background: '#e11d48',
                color: '#ffffff',
                border: '2px solid #ffffff',
                fontSize: 9.5,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 3px',
                boxShadow: '0 2px 5px rgba(225,29,72,0.35)'
              }}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {isNotificationsOpen && (
            <div style={{
              position: 'absolute',
              right: 0,
              top: 'calc(100% + 8px)',
              width: 'min(420px, calc(100vw - 20px))',
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: 12,
              boxShadow: '0 12px 36px -8px rgba(15,23,42,0.15), 0 4px 12px rgba(0,0,0,0.05)',
              zIndex: 9999,
              overflow: 'hidden',
              animation: 'fadeInDown 0.18s ease-out'
            }}>
              {/* Dropdown Header */}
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
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '2px 7px',
                        borderRadius: 10,
                        background: '#e0f2fe',
                        color: '#0284c7',
                        border: '1px solid #bae6fd',
                        whiteSpace: 'nowrap',
                        lineHeight: 1.2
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
                          setReadAlertIds(prev => {
                            const merged = Array.from(new Set([...prev, ...allIds])).slice(-500);
                            try { localStorage.setItem('niltone_read_alerts', JSON.stringify(merged)); } catch { }
                            return merged;
                          });
                        }}
                        style={{
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          fontSize: 11,
                          fontWeight: 600,
                          color: '#0284c7',
                          cursor: 'pointer',
                          padding: '3px 8px',
                          borderRadius: 6,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          whiteSpace: 'nowrap',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = '#e0f2fe'; e.currentTarget.style.borderColor = '#bae6fd'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                        title="Mark all as read"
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
                            try { localStorage.setItem('niltone_dismissed_task_alerts', JSON.stringify(merged)); } catch { }
                            return merged;
                          });
                        }}
                        style={{
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          fontSize: 11,
                          fontWeight: 600,
                          color: '#64748b',
                          cursor: 'pointer',
                          padding: '3px 8px',
                          borderRadius: 6,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          whiteSpace: 'nowrap',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={e => { e.currentTarget.style.color = '#e11d48'; e.currentTarget.style.background = '#fff1f2'; e.currentTarget.style.borderColor = '#fecdd3'; }}
                        onMouseLeave={e => { e.currentTarget.style.color = '#64748b'; e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                        title="Clear all"
                      >
                        <Trash2 size={11} />
                        <span>Clear all</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Tabs */}
                <div style={{
                  display: 'flex',
                  background: '#f1f5f9',
                  padding: 2.5,
                  borderRadius: 8,
                  marginTop: 10,
                  gap: 3
                }}>
                  {[
                    { key: 'all', label: 'All', count: notificationsList.length },
                    { key: 'followups', label: 'Follow-ups', count: notificationsList.filter(n => n.isFollowup).length },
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
                          padding: '4px 6px',
                          borderRadius: 6,
                          fontSize: 11.5,
                          fontWeight: isActive ? 700 : 550,
                          border: 'none',
                          background: isActive ? '#ffffff' : 'transparent',
                          color: isActive ? '#0f172a' : '#64748b',
                          boxShadow: isActive ? '0 1px 2px rgba(15,23,42,0.06)' : 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 5
                        }}
                      >
                        <span>{tab.label}</span>
                        <span style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '1px 5px',
                          borderRadius: 999,
                          background: isActive ? '#eff6ff' : 'rgba(100,116,139,0.12)',
                          color: isActive ? '#2563eb' : '#64748b'
                        }}>
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Items List */}
              <div style={{ maxHeight: 340, overflowY: 'auto' }}>
                {filteredNotifications.length === 0 ? (
                  <div style={{ padding: '36px 20px', textAlign: 'center' }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: '#ecfdf5',
                      color: '#10b981',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 10px',
                      border: '1px solid #d1fae5'
                    }}>
                      <CheckCircle2 size={22} strokeWidth={2.3} />
                    </div>
                    <p style={{ fontSize: 13, fontWeight: 750, color: '#0f172a', margin: 0 }}>
                      {notifFilter === 'followups' ? 'No follow-up alerts' : notifFilter === 'alerts' ? 'No urgent alerts' : 'All caught up!'}
                    </p>
                    <p style={{ fontSize: 11.5, color: '#64748b', margin: '4px 0 0' }}>
                      {notifFilter === 'followups'
                        ? 'All scheduled client interactions are up to date.'
                        : notifFilter === 'alerts'
                          ? 'No overdue follow-ups or critical SLA delays.'
                          : 'No unread notifications at the moment.'}
                    </p>
                  </div>
                ) : (
                  filteredNotifications.map(item => {
                    const Icon = item.icon || CheckCircle2;
                    let iconBg = '#eff6ff';
                    let iconColor = '#2563eb';
                    let iconBorder = '#dbeafe';

                    if (item.type === 'danger') {
                      iconBg = '#fff1f2';
                      iconColor = '#e11d48';
                      iconBorder = '#fecdd3';
                    } else if (item.type === 'warning') {
                      iconBg = '#fffbeb';
                      iconColor = '#d97706';
                      iconBorder = '#fef3c7';
                    }

                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          if (item.isPersistent) {
                            markNotificationAsRead(item.id);
                          } else {
                            setReadAlertIds(prev => {
                              const next = Array.from(new Set([...prev, item.id]));
                              try { localStorage.setItem('niltone_read_alerts', JSON.stringify(next)); } catch { }
                              return next;
                            });
                          }
                          setIsNotificationsOpen(false);
                          if (item.link) {
                            navigate(item.link);
                          } else if (item.taskId) {
                            navigate(`/tasks/${item.taskId}`);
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
                        onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f1f5f9'; }}
                        onMouseLeave={e => { e.currentTarget.style.backgroundColor = item.read ? '#ffffff' : '#f8fbfe'; }}
                      >
                        <div style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          background: iconBg,
                          color: iconColor,
                          border: `1px solid ${iconBorder}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          marginTop: 1
                        }}>
                          <Icon size={15} strokeWidth={2.2} />
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                              {item.badge && (
                                <span style={{
                                  fontSize: 9.5,
                                  fontWeight: 800,
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                  background: item.type === 'danger' ? '#fee2e2' : item.type === 'warning' ? '#fef3c7' : '#e0f2fe',
                                  color: item.type === 'danger' ? '#b91c1c' : item.type === 'warning' ? '#b45309' : '#0369a1',
                                  border: `1px solid ${item.type === 'danger' ? '#fca5a5' : item.type === 'warning' ? '#fde68a' : '#bae6fd'}`,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.03em'
                                }}>
                                  {item.badge}
                                </span>
                              )}
                              {item.channel && (
                                <span style={{
                                  fontSize: 9.5,
                                  fontWeight: 600,
                                  padding: '1px 5px',
                                  borderRadius: 4,
                                  background: '#f1f5f9',
                                  color: '#475569',
                                  border: '1px solid #e2e8f0'
                                }}>
                                  {item.channel}
                                </span>
                              )}
                              <span style={{
                                fontSize: 12.5,
                                fontWeight: item.read ? 600 : 750,
                                color: item.read ? '#334155' : '#0f172a'
                              }}>
                                {item.title}
                              </span>
                            </div>
                            <span style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 500, flexShrink: 0 }}>
                              {item.time}
                            </span>
                          </div>

                          {item.subtitle && (
                            <div style={{ fontSize: 11, color: '#64748b', marginTop: 2, fontWeight: 500 }}>
                              Contact: {item.subtitle}
                            </div>
                          )}

                          {item.message && (
                            <p style={{
                              fontSize: 11.5,
                              color: item.read ? '#64748b' : '#475569',
                              margin: '3px 0 0',
                              lineHeight: 1.35
                            }}>
                              {item.message}
                            </p>
                          )}

                          {(item.taskId || item.link) && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 5 }}>
                              <span style={{ fontSize: 10.5, fontWeight: 700, color: BRAND, display: 'flex', alignItems: 'center', gap: 3 }}>
                                {item.isFollowup ? 'Take Action in Follow-ups' : 'View Details'} <ExternalLink size={10} />
                              </span>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (item.isPersistent) removeNotification(item.id);
                            setDismissedTaskAlerts(prev => {
                              const next = Array.from(new Set([...prev, item.id])).slice(-500);
                              try { localStorage.setItem('niltone_dismissed_task_alerts', JSON.stringify(next)); } catch { }
                              return next;
                            });
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#94a3b8',
                            cursor: 'pointer',
                            padding: 3,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: 4
                          }}
                          onMouseEnter={e => { e.currentTarget.style.color = '#e11d48'; e.currentTarget.style.backgroundColor = '#fee2e2'; }}
                          onMouseLeave={e => { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.backgroundColor = 'transparent'; }}
                          title="Dismiss"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Dropdown Footer */}
              <div style={{
                padding: '10px 16px',
                background: '#f8fafc',
                borderTop: '1px solid #f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <Link
                  to="/tasks/all"
                  onClick={() => setIsNotificationsOpen(false)}
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: BRAND,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3
                  }}
                >
                  <span>Task Register</span>
                  <ChevronRight size={12} strokeWidth={2.5} />
                </Link>
                <Link
                  to="/crm/followups"
                  onClick={() => setIsNotificationsOpen(false)}
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: overdueFollowupCount > 0 ? '#dc2626' : '#64748b',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4
                  }}
                >
                  <span>CRM Follow-ups</span>
                  {overdueFollowupCount > 0 && (
                    <span style={{
                      fontSize: 9.5,
                      fontWeight: 800,
                      padding: '1px 6px',
                      borderRadius: 99,
                      background: '#fee2e2',
                      color: '#b91c1c',
                      border: '1px solid #fca5a5'
                    }}>
                      {overdueFollowupCount} Overdue
                    </span>
                  )}
                  <ChevronRight size={12} strokeWidth={2.5} />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* ── Authenticated User Profile Pill ── */}
        <div style={{ position: 'relative' }} ref={profileRef}>
          <button
            type="button"
            onClick={() => { setIsProfileOpen(p => !p); setIsNotificationsOpen(false); }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '4px 10px 4px 5px',
              borderRadius: 22,
              border: `1px solid ${isProfileOpen ? BRAND : '#cbd5e1'}`,
              backgroundColor: isProfileOpen ? BRAND_LIGHT : '#ffffff',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = BRAND; }}
            onMouseLeave={e => { if (!isProfileOpen) e.currentTarget.style.borderColor = '#cbd5e1'; }}
          >
            {/* Avatar Circle */}
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                backgroundColor: avatarBg,
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 11.5,
                fontWeight: 800,
                flexShrink: 0
              }}
            >
              {initials}
            </div>

            {/* User Name & Role Label */}
            <div style={{ textAlign: 'left', lineHeight: 1.2 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                {displayName}
              </div>
              <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>
                {roleTag}
              </div>
            </div>

            <ChevronDown
              size={13}
              color="#64748b"
              style={{ transform: isProfileOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }}
            />
          </button>

          {/* User Profile Dropdown */}
          {isProfileOpen && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 8px)',
                width: 270,
                backgroundColor: '#ffffff',
                borderRadius: 14,
                border: '1px solid #e2e8f0',
                boxShadow: '0 16px 40px rgba(15,23,42,0.14)',
                zIndex: 999,
                overflow: 'hidden'
              }}
            >
              {/* Hero Profile Info */}
              <div
                style={{
                  padding: '16px 18px',
                  background: `linear-gradient(145deg, ${BRAND_LIGHT} 0%, #ffffff 100%)`,
                  borderBottom: '1px solid #f1f5f9',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    backgroundColor: avatarBg,
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: 16,
                    boxShadow: `0 3px 8px ${avatarBg}40`,
                    flexShrink: 0
                  }}
                >
                  {initials}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{
                    fontSize: 13.5,
                    fontWeight: 800,
                    color: '#0f172a',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {displayName}
                  </div>
                  <div style={{
                    fontSize: 11,
                    color: '#64748b',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    marginTop: 1
                  }}>
                    {currentUser?.email || 'admin@niltone.com'}
                  </div>
                  <div style={{ marginTop: 6 }}>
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
                  </div>
                </div>
              </div>

              {/* Department & Status */}
              <div style={{ padding: '10px 16px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 9.5, color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Department
                  </div>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#1e293b', marginTop: 1 }}>
                    {currentUser?.department || (isAdmin ? 'Head Office' : 'Sales')}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 9.5, color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Status
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} />
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: '#059669' }}>Active</span>
                  </div>
                </div>
              </div>

              {/* Navigation to Task Management */}
              <div style={{ padding: '6px 8px' }}>
                <Link
                  to="/tasks/dashboard"
                  onClick={() => setIsProfileOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: 8,
                    textDecoration: 'none',
                    color: '#475569',
                    fontSize: 12,
                    fontWeight: 650,
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f1f5f9'; e.currentTarget.style.color = BRAND; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#475569'; }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Layers size={14} color={BRAND} />
                    <span>Open Task Management</span>
                  </div>
                  <ChevronRight size={13} color="#94a3b8" />
                </Link>
              </div>

              {/* Sign Out Button */}
              <div style={{ padding: '4px 8px 8px', borderTop: '1px solid #f1f5f9' }}>
                <button
                  type="button"
                  onClick={handleLogout}
                  style={{
                    width: '100%',
                    padding: '9px 10px',
                    borderRadius: 8,
                    border: 'none',
                    background: 'transparent',
                    color: '#dc2626',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#fef2f2';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <div
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 6,
                      background: '#fee2e2',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#dc2626'
                    }}
                  >
                    <LogOut size={13} strokeWidth={2.4} />
                  </div>
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </header>
  );
};

export default CrmHeader;
