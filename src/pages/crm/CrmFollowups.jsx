import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useCrm } from '../../context/CrmContext.jsx';
import { AddFollowupModal } from '../../components/crm/followups/AddFollowupModal.jsx';
import { EditFollowupModal } from '../../components/crm/followups/EditFollowupModal.jsx';
import { CompleteFollowupModal } from '../../components/crm/followups/CompleteFollowupModal.jsx';
import { LeadOverviewModal } from '../../components/crm/leads/LeadOverviewModal.jsx';
import { CrmConfirmDialog } from '../../components/crm/common/CrmConfirmDialog.jsx';
import {
  Clock, Calendar, Navigation, Plus, CheckCircle2, AlertCircle,
  Phone, MessageSquare, Video, ExternalLink, Search, Filter,
  Edit3, Check, Eye, Paperclip, Mic, User, Trash2, Building2,
  Mail, Users, CheckCircle, Sparkles, X, PhoneCall, MessageCircle,
  ArrowRight, ShieldCheck, Layers, CalendarDays
} from 'lucide-react';
import { CRM_MAIN_STAGES } from '../../components/crm/common/CrmPipeline.jsx';
import { useFollowupReminder } from '../../hooks/useFollowupReminder.js';

// Safely convert potentially-object fields from backend into renderable strings
const safeStr = (val, fallback = '') => {
  if (!val && val !== 0) return fallback;
  if (typeof val === 'string') return val;
  if (typeof val === 'number') return String(val);
  if (typeof val === 'object') return val.name || val.label || val.title || val._id || fallback;
  return fallback;
};


export const CrmFollowups = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { visibleFollowups, leads, deleteFollowup, updateFollowup, hasPermission } = useCrm();

  const [viewMode, setViewMode] = useState('date'); // 'date' | 'stage'
  const [statusTab, setStatusTab] = useState('active'); // 'active' | 'completed' | 'all'
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingFollowup, setEditingFollowup] = useState(null);
  const [completingFollowup, setCompletingFollowup] = useState(null);
  const [selectedLeadForOverview, setSelectedLeadForOverview] = useState(null);
  const [followupToDelete, setFollowupToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // ── Drag & Drop state ────────────────────────────────────
  const dragItem = useRef(null);          // { followup, fromCol }
  const [dragOverCol, setDragOverCol] = useState(null); // 'overdue' | 'today' | 'upcoming'
  // Local date overrides so moves reflect immediately without backend
  const [localDateOverrides, setLocalDateOverrides] = useState({}); // { [id]: dateStr }

  // Auto-open target followup if passed from header notification
  useEffect(() => {
    const targetId = searchParams.get('id');
    if (targetId && visibleFollowups && visibleFollowups.length > 0) {
      const match = visibleFollowups.find(f => (f.id || f._id) === targetId);
      if (match) {
        setEditingFollowup(match);
      }
    }
  }, [searchParams, visibleFollowups]);

  // Reminder banner state
  const [reminderDismissed, setReminderDismissed] = useState(false);
  const [notifPermission, setNotifPermission] = useState(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'denied'
  );

  const todayStr = new Date().toISOString().split('T')[0];

  // Base counts calculation
  const stats = useMemo(() => {
    let overdue = 0;
    let today = 0;
    let upcoming = 0;
    let completed = 0;

    visibleFollowups.forEach(f => {
      const isDone = safeStr(f.status, '') === 'Completed';
      if (isDone) {
        completed++;
      } else if (f.scheduledDate < todayStr) {
        overdue++;
      } else if (f.scheduledDate === todayStr) {
        today++;
      } else {
        upcoming++;
      }
    });

    return { overdue, today, upcoming, completed, total: visibleFollowups.length };
  }, [visibleFollowups, todayStr]);

  // Filtered followups
  const filteredFollowups = useMemo(() => {
    return visibleFollowups.filter(f => {
      // Status filter
      const status = safeStr(f.status, '');
      if (statusTab === 'active' && status === 'Completed') return false;
      if (statusTab === 'completed' && status !== 'Completed') return false;

      // Type filter
      if (typeFilter !== 'all' && safeStr(f.type, '').toLowerCase() !== typeFilter.toLowerCase()) return false;

      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesCompany = safeStr(f.company, '').toLowerCase().includes(q);
        const matchesContact = safeStr(f.contactPerson, '').toLowerCase().includes(q);
        const matchesRemarks = safeStr(f.remarks, '').toLowerCase().includes(q);
        const matchesMobile = safeStr(f.mobile, '').toLowerCase().includes(q);
        if (!matchesCompany && !matchesContact && !matchesRemarks && !matchesMobile) return false;
      }

      return true;
    });
  }, [visibleFollowups, statusTab, typeFilter, searchTerm]);

  // Date-wise classification — apply localDateOverrides so drag-and-drop moves reflect immediately
  const resolvedFollowups = useMemo(() =>
    filteredFollowups.map(f => {
      const id = f.id || f._id;
      return localDateOverrides[id] ? { ...f, scheduledDate: localDateOverrides[id] } : f;
    }),
    [filteredFollowups, localDateOverrides]
  );

  const overdueList = useMemo(() =>
    resolvedFollowups.filter(f => f.scheduledDate < todayStr && safeStr(f.status, '') !== 'Completed'),
    [resolvedFollowups, todayStr]
  );

  const todaysList = useMemo(() =>
    resolvedFollowups.filter(f => f.scheduledDate === todayStr && safeStr(f.status, '') !== 'Completed'),
    [resolvedFollowups, todayStr]
  );

  const upcomingList = useMemo(() =>
    resolvedFollowups.filter(f => f.scheduledDate > todayStr && safeStr(f.status, '') !== 'Completed'),
    [resolvedFollowups, todayStr]
  );

  const completedList = useMemo(() =>
    resolvedFollowups.filter(f => safeStr(f.status, '') === 'Completed'),
    [resolvedFollowups]
  );

  // ── Drag & Drop Handlers ─────────────────────────────────
  const handleDragStart = (e, followup, fromCol) => {
    dragItem.current = { followup, fromCol };
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, col) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverCol(col);
  };

  const handleDragLeave = () => {
    setDragOverCol(null);
  };

  const handleDrop = (e, toCol) => {
    e.preventDefault();
    setDragOverCol(null);
    if (!dragItem.current) return;
    const { followup, fromCol } = dragItem.current;
    dragItem.current = null;
    if (fromCol === toCol) return;

    // Compute new date based on target column
    let newDate = todayStr;
    if (toCol === 'overdue') {
      // Move to yesterday
      const yd = new Date(todayStr);
      yd.setDate(yd.getDate() - 1);
      newDate = yd.toISOString().split('T')[0];
    } else if (toCol === 'today') {
      newDate = todayStr;
    } else if (toCol === 'upcoming') {
      // Move to tomorrow
      const tm = new Date(todayStr);
      tm.setDate(tm.getDate() + 1);
      newDate = tm.toISOString().split('T')[0];
    }
    const id = followup.id || followup._id;
    setLocalDateOverrides(prev => ({ ...prev, [id]: newDate }));
    if (updateFollowup) {
      updateFollowup(id, { scheduledDate: newDate, next_follow_up_date: newDate });
    }
  };

  // ── Reminder System ────────────────────────────────────────
  const { requestPermission, fireReminders, notificationSupported } = useFollowupReminder({
    overdueCount: stats.overdue,
    todayCount: stats.today,
    followups: visibleFollowups,
  });

  const handleEnableNotifications = useCallback(async () => {
    const perm = await requestPermission();
    setNotifPermission(perm);
    if (perm === 'granted') fireReminders();
  }, [requestPermission, fireReminders]);

  // Stage-wise classification with date-wise scheduled follow-up grouping
  const stageGroups = useMemo(() => {
    return CRM_MAIN_STAGES.map(stage => {
      const stageKey = stage.toLowerCase().split(' ')[0];
      const items = filteredFollowups.filter(f => (f.stage || '').toLowerCase().includes(stageKey));
      const overdue = items.filter(f => f.status !== 'Completed' && f.scheduledDate < todayStr);
      const today = items.filter(f => f.status !== 'Completed' && f.scheduledDate === todayStr);
      const upcoming = items.filter(f => f.status !== 'Completed' && f.scheduledDate > todayStr);
      const completed = items.filter(f => f.status === 'Completed');
      return {
        stage,
        followups: items,
        dateWise: {
          overdue,
          today,
          upcoming,
          completed
        }
      };
    });
  }, [filteredFollowups, todayStr]);

  const handleOpenLead = (f, e) => {
    e?.stopPropagation?.();
    const lead = leads.find(l => l.id === f.leadId || l._id === f.leadId);
    if (lead) {
      setSelectedLeadForOverview(lead);
    } else if (f.leadId) {
      navigate(`/crm/leads/${f.leadId}`);
    }
  };

  // Helper for channel icons & styling
  const getChannelBadge = (type) => {
    const t = safeStr(type, '').toLowerCase();
    if (t.includes('call') || t.includes('phone')) {
      return {
        icon: <Phone size={11} strokeWidth={2.4} />,
        bg: '#eff6ff',
        color: '#1d4ed8',
        border: '#bfdbfe',
        label: 'Call'
      };
    }
    if (t.includes('whatsapp') || t.includes('chat')) {
      return {
        icon: <MessageCircle size={11} strokeWidth={2.4} />,
        bg: '#ecfdf5',
        color: '#047857',
        border: '#a7f3d0',
        label: 'WhatsApp'
      };
    }
    if (t.includes('email') || t.includes('mail')) {
      return {
        icon: <Mail size={11} strokeWidth={2.4} />,
        bg: '#f5f3ff',
        color: '#6d28d9',
        border: '#ddd6fe',
        label: 'Email'
      };
    }
    if (t.includes('virtual') || t.includes('video') || t.includes('zoom')) {
      return {
        icon: <Video size={11} strokeWidth={2.4} />,
        bg: '#eef2ff',
        color: '#4338ca',
        border: '#c7d2fe',
        label: 'Virtual'
      };
    }
    // Default meeting
    return {
      icon: <Users size={11} strokeWidth={2.4} />,
      bg: '#f0fdf4',
      color: '#15803d',
      border: '#bbf7d0',
      label: safeStr(type, 'Meeting')
    };
  };

  // Relative date string helper
  const getRelativeDateLabel = (dateStr) => {
    const d = safeStr(dateStr, '');
    if (!d) return '';
    if (d === todayStr) return 'Today';
    const d1 = new Date(d);
    const d2 = new Date(todayStr);
    const diffDays = Math.round((d1 - d2) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays === -1) return 'Yesterday';
    if (diffDays > 1) return `In ${diffDays} days`;
    return `${Math.abs(diffDays)}d overdue`;
  };

  const renderFollowupCard = (f, isOverdue = false, colKey = null) => {
    const isCompleted = f.status === 'Completed';
    const channel = getChannelBadge(f.type);
    const relativeTime = getRelativeDateLabel(f.scheduledDate);

    return (
      <div
        key={f.id || f._id}
        draggable={!isCompleted}
        onDragStart={e => handleDragStart(e, f, colKey)}
        onClick={() => setEditingFollowup(f)}
        style={{
          padding: '13px 15px',
          borderRadius: 10,
          backgroundColor: '#ffffff',
          border: `1px solid ${isOverdue ? '#fca5a5' : isCompleted ? '#86efac' : '#e2e8f0'}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 9,
          boxShadow: isOverdue
            ? '0 2px 6px rgba(239, 68, 68, 0.05)'
            : '0 1px 3px rgba(15, 23, 42, 0.03)',
          cursor: isCompleted ? 'pointer' : 'grab',
          transition: 'all 0.15s ease',
          position: 'relative',
          userSelect: 'none'
        }}
        onMouseEnter={e => {
          e.currentTarget.style.borderColor = isOverdue ? '#f87171' : isCompleted ? '#4ade80' : '#2E6FA0';
          e.currentTarget.style.boxShadow = '0 6px 16px -2px rgba(46, 111, 160, 0.12)';
          e.currentTarget.style.transform = 'translateY(-1px)';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.borderColor = isOverdue ? '#fca5a5' : isCompleted ? '#86efac' : '#e2e8f0';
          e.currentTarget.style.boxShadow = isOverdue
            ? '0 2px 6px rgba(239, 68, 68, 0.05)'
            : '0 1px 3px rgba(15, 23, 42, 0.03)';
          e.currentTarget.style.transform = 'translateY(0)';
        }}
      >
        {/* Top Header: Company Name & Channel Badge */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              onClick={(e) => handleOpenLead(f, e)}
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: '#0f172a',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                cursor: 'pointer',
                transition: 'color 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.color = '#2E6FA0'; }}
              onMouseLeave={e => { e.currentTarget.style.color = '#0f172a'; }}
              title="Click to view Lead details"
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {safeStr(f.company, 'Customer')}
              </span>
              <ExternalLink size={11} style={{ opacity: 0.6, flexShrink: 0 }} />
            </div>

            {/* Contact Details */}
            <div style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 500, color: '#334155' }}>{safeStr(f.contactPerson, 'Key Contact')}</span>
              {safeStr(f.mobile) && (
                <>
                  <span style={{ color: '#cbd5e1' }}>•</span>
                  <span style={{ color: '#475569', fontWeight: 500 }}>{safeStr(f.mobile)}</span>
                </>
              )}
            </div>
          </div>

          {/* Channel Badge */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 11,
              fontWeight: 600,
              padding: '2.5px 8px',
              borderRadius: 6,
              backgroundColor: isCompleted ? '#ecfdf5' : channel.bg,
              color: isCompleted ? '#059669' : channel.color,
              border: `1px solid ${isCompleted ? '#a7f3d0' : channel.border}`,
              flexShrink: 0
            }}
          >
            {isCompleted ? <CheckCircle2 size={11} /> : channel.icon}
            <span>{isCompleted ? 'Completed' : channel.label}</span>
          </div>
        </div>

        {/* Remarks / Discussion Notes (clean note block, shown only if remarks exist) */}
        {safeStr(f.remarks) && (
          <div
            style={{
              fontSize: 12,
              lineHeight: 1.4,
              color: '#475569',
              backgroundColor: '#f8fafc',
              borderLeft: '3px solid #cbd5e1',
              padding: '6px 10px',
              borderRadius: '0 6px 6px 0',
              wordBreak: 'break-word'
            }}
          >
            {safeStr(f.remarks)}
          </div>
        )}

        {/* Metadata Strip: Date/Time + Relative tag & Stage pill + Badges */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 6,
            fontSize: 11.5,
            paddingTop: 1
          }}
        >
          {/* Date & Time */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Calendar size={12} color="#64748b" />
            <span style={{ color: '#334155', fontWeight: 600 }}>{safeStr(f.scheduledDate)}</span>
            {safeStr(f.scheduledTime) && <span style={{ color: '#94a3b8' }}>{safeStr(f.scheduledTime)}</span>}

            {relativeTime && (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '1px 6px',
                  borderRadius: 4,
                  backgroundColor: isOverdue ? '#fee2e2' : isCompleted ? '#f1f5f9' : '#e0f2fe',
                  color: isOverdue ? '#b91c1c' : isCompleted ? '#64748b' : '#0369a1'
                }}
              >
                {relativeTime}
              </span>
            )}
          </div>

          {/* Stage & Meta Icons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            {f.stage && (
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  padding: '1.5px 6px',
                  borderRadius: 4,
                  backgroundColor: '#f1f5f9',
                  color: '#475569'
                }}
              >
                {safeStr(f.stage)}
              </span>
            )}

            {f.attachment && (
              <span style={{ color: '#2E6FA0', display: 'inline-flex' }} title={String(f.attachment)}>
                <Paperclip size={11} />
              </span>
            )}
          </div>
        </div>

        {/* Card Actions Footer Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #f1f5f9',
            paddingTop: 8,
            marginTop: 2
          }}
          onClick={e => e.stopPropagation()}
        >
          {/* Left: Mark Done or Completed Status */}
          {isCompleted ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                fontWeight: 700,
                color: '#16a34a',
                backgroundColor: '#f0fdf4',
                padding: '3px 8px',
                borderRadius: 5,
                border: '1px solid #bbf7d0'
              }}
            >
              <CheckCircle2 size={12} />
              <span>Completed</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setCompletingFollowup(f)}
              style={{
                padding: '4px 10px',
                borderRadius: 6,
                border: '1px solid #86efac',
                backgroundColor: '#ecfdf5',
                color: '#15803d',
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.backgroundColor = '#16a34a';
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.borderColor = '#16a34a';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.backgroundColor = '#ecfdf5';
                e.currentTarget.style.color = '#15803d';
                e.currentTarget.style.borderColor = '#86efac';
              }}
              title="Mark follow-up as completed"
            >
              <CheckCircle2 size={12} />
              <span>Mark Done</span>
            </button>
          )}

          {/* Right actions: Lead Info, Edit, Delete */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              onClick={(e) => handleOpenLead(f, e)}
              style={{
                padding: '4px 8px',
                borderRadius: 6,
                border: '1px solid #e2e8f0',
                backgroundColor: '#ffffff',
                color: '#475569',
                fontSize: 11.5,
                fontWeight: 500,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.backgroundColor = '#f8fafc';
                e.currentTarget.style.color = '#0f172a';
                e.currentTarget.style.borderColor = '#cbd5e1';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.backgroundColor = '#ffffff';
                e.currentTarget.style.color = '#475569';
                e.currentTarget.style.borderColor = '#e2e8f0';
              }}
              title="Open Lead Profile"
            >
              <Eye size={12} />
              <span>Lead</span>
            </button>

            {hasPermission('followups', 'edit') && (
              <button
                type="button"
                onClick={() => setEditingFollowup(f)}
                style={{
                  padding: '4px 7px',
                  borderRadius: 6,
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  color: '#475569',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.backgroundColor = '#f1f5f9';
                  e.currentTarget.style.color = '#0f172a';
                  e.currentTarget.style.borderColor = '#cbd5e1';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.backgroundColor = '#ffffff';
                  e.currentTarget.style.color = '#475569';
                  e.currentTarget.style.borderColor = '#e2e8f0';
                }}
                title="Edit follow-up details"
              >
                <Edit3 size={12} />
              </button>
            )}

            {hasPermission('followups', 'delete') && (
              <button
                type="button"
                onClick={() => setFollowupToDelete(f)}
                style={{
                  padding: '4px 7px',
                  borderRadius: 6,
                  border: '1px solid #fee2e2',
                  backgroundColor: '#ffffff',
                  color: '#dc2626',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.backgroundColor = '#fee2e2';
                  e.currentTarget.style.borderColor = '#fca5a5';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.backgroundColor = '#ffffff';
                  e.currentTarget.style.borderColor = '#fee2e2';
                }}
                title="Delete this follow-up"
              >
                <Trash2 size={12} />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minHeight: '100%' }}>
      <style>{`
        @media (max-width: 640px) {
          .crm-followups-header-box {
            padding: 12px 14px !important;
            gap: 12px !important;
          }
          .crm-followups-actions {
            width: 100% !important;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 8px !important;
          }
          .crm-followups-actions > div {
            width: 100% !important;
            display: flex !important;
          }
          .crm-followups-actions > div > button {
            flex: 1 !important;
            justify-content: center !important;
          }
          .crm-followups-actions > button {
            width: 100% !important;
            justify-content: center !important;
          }
          .crm-followups-metrics-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
          }
          .crm-followups-metrics-card {
            padding: 10px 12px !important;
          }
          .crm-followups-metrics-card .metric-val {
            font-size: 18px !important;
          }
          .crm-followups-metrics-card .metric-icon {
            width: 32px !important;
            height: 32px !important;
          }
          .crm-followups-metrics-card .metric-icon svg {
            width: 16px !important;
            height: 16px !important;
          }
        }
      `}</style>

      {/* ── TOP HEADER ────────────────────────────────────────── */}
      <div
        className="crm-followups-header-box"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
          backgroundColor: '#ffffff',
          padding: '16px 22px',
          borderRadius: 14,
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}
      >
        <div style={{ flex: '1 1 320px', minWidth: 260 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
              Customer Follow-up Center
            </h1>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 99,
                backgroundColor: '#edf5fb',
                color: '#2E6FA0',
                border: '1px solid #c0d8ec'
              }}
            >
              Live Tracking
            </span>
          </div>
          <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0', maxWidth: 600 }}>
            Schedule interactions, stay ahead of overdue tasks, and move leads through the sales pipeline.
          </p>
        </div>

        {/* Header Right: View Switcher & CTA firmly pushed to the right */}
        <div
          className="crm-followups-actions"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 12,
            flexWrap: 'wrap',
            marginLeft: 'auto'
          }}
        >
          {/* Mode Switcher */}
          <div
            style={{
              display: 'flex',
              padding: 4,
              backgroundColor: '#f1f5f9',
              borderRadius: 10,
              border: '1px solid #e2e8f0'
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('date')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 14px',
                borderRadius: 7,
                border: 'none',
                backgroundColor: viewMode === 'date' ? '#ffffff' : 'transparent',
                color: viewMode === 'date' ? '#2E6FA0' : '#64748b',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: viewMode === 'date' ? '0 2px 5px rgba(0,0,0,0.08)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <CalendarDays size={14} />
              <span>Date Schedule</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('stage')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 14px',
                borderRadius: 7,
                border: 'none',
                backgroundColor: viewMode === 'stage' ? '#ffffff' : 'transparent',
                color: viewMode === 'stage' ? '#2E6FA0' : '#64748b',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: viewMode === 'stage' ? '0 2px 5px rgba(0,0,0,0.08)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <Layers size={14} />
              <span>Pipeline Stages</span>
            </button>
          </div>

          {/* Schedule Follow-up CTA Button */}
          {hasPermission('followups', 'create') && (
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '9px 18px',
                borderRadius: 10,
                background: 'linear-gradient(135deg, #2E6FA0 0%, #1d4e75 100%)',
                color: '#ffffff',
                border: 'none',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(46, 111, 160, 0.3)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-1px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(46, 111, 160, 0.4)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(46, 111, 160, 0.3)';
              }}
            >
              <Plus size={16} strokeWidth={2.6} />
              <span>Schedule Follow-up</span>
            </button>
          )}
        </div>
      </div>

      {/* ── KPI METRICS OVERVIEW BAR ───────────────────────────── */}
      <div className="crm-followups-metrics-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: 12 }}>

        {/* Overdue Card */}
        <div
          onClick={() => {
            setViewMode('date');
            setStatusTab('active');
          }}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            border: stats.overdue > 0 ? '1.5px solid #fecaca' : '1px solid #e2e8f0',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#dc2626', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Overdue
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', marginTop: 2 }}>
              {stats.overdue}
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
              {stats.overdue > 0 ? 'Action required urgently' : 'Clean & on time'}
            </div>
          </div>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 10,
              backgroundColor: '#fee2e2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#dc2626'
            }}
          >
            <AlertCircle size={22} />
          </div>
        </div>

        {/* Today's Card */}
        <div
          onClick={() => {
            setViewMode('date');
            setStatusTab('active');
          }}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            border: stats.today > 0 ? '1.5px solid #bbf7d0' : '1px solid #e2e8f0',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Today's Schedule
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', marginTop: 2 }}>
              {stats.today}
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
              Scheduled for today
            </div>
          </div>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 10,
              backgroundColor: '#dcfce7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#16a34a'
            }}
          >
            <Clock size={22} />
          </div>
        </div>

        {/* Upcoming Card */}
        <div
          onClick={() => {
            setViewMode('date');
            setStatusTab('active');
          }}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            border: '1px solid #e2e8f0',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#2E6FA0', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Upcoming
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', marginTop: 2 }}>
              {stats.upcoming}
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
              Future planned meetings
            </div>
          </div>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 10,
              backgroundColor: '#edf5fb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#2E6FA0'
            }}
          >
            <Calendar size={22} />
          </div>
        </div>

        {/* Completed Card */}
        <div
          onClick={() => setStatusTab('completed')}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            border: statusTab === 'completed' ? '1.5px solid #cbd5e1' : '1px solid #e2e8f0',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Completed
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', marginTop: 2 }}>
              {stats.completed}
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
              Closed interactions
            </div>
          </div>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 10,
              backgroundColor: '#f1f5f9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#475569'
            }}
          >
            <CheckCircle size={22} />
          </div>
        </div>

      </div>

      {/* ── REMINDER BANNER ────────────────────────────────────── */}
      {!reminderDismissed && (stats.overdue > 0 || stats.today > 0) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 18px',
            borderRadius: 12,
            background: stats.overdue > 0
              ? 'linear-gradient(135deg, #fff1f2 0%, #fff7f0 100%)'
              : 'linear-gradient(135deg, #f0fdf4 0%, #eff6ff 100%)',
            border: `1px solid ${stats.overdue > 0 ? '#fca5a5' : '#86efac'}`,
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
            flexWrap: 'wrap'
          }}
        >
          {/* Icon */}
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              backgroundColor: stats.overdue > 0 ? '#fee2e2' : '#dcfce7',
              color: stats.overdue > 0 ? '#dc2626' : '#16a34a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            {stats.overdue > 0 ? <AlertCircle size={17} /> : <Clock size={17} />}
          </div>

          {/* Message */}
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
              {stats.overdue > 0 && stats.today > 0
                ? `⚠️ ${stats.overdue} overdue + ${stats.today} today's follow-up${stats.today > 1 ? 's' : ''} pending`
                : stats.overdue > 0
                  ? `⚠️ ${stats.overdue} follow-up${stats.overdue > 1 ? 's' : ''} overdue — take action!`
                  : `📅 ${stats.today} follow-up${stats.today > 1 ? 's' : ''} scheduled for today`
              }
            </div>
            <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 1 }}>
              {stats.overdue > 0
                ? 'These follow-ups are past their scheduled date. Mark complete or reschedule.'
                : 'Stay on top of your sales pipeline. Complete today\'s interactions.'
              }
            </div>
          </div>

          {/* Badges */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {stats.overdue > 0 && (
              <span
                onClick={() => { setStatusTab('active'); setReminderDismissed(false); }}
                style={{
                  fontSize: 12,
                  fontWeight: 800,
                  padding: '4px 10px',
                  borderRadius: 20,
                  backgroundColor: '#fee2e2',
                  color: '#dc2626',
                  border: '1px solid #fca5a5',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                {stats.overdue} Overdue
              </span>
            )}
            {stats.today > 0 && (
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 800,
                  padding: '4px 10px',
                  borderRadius: 20,
                  backgroundColor: '#dcfce7',
                  color: '#16a34a',
                  border: '1px solid #86efac',
                  whiteSpace: 'nowrap'
                }}
              >
                {stats.today} Today
              </span>
            )}
          </div>

          {/* Enable Notifications button (if not granted) */}
          {notificationSupported && notifPermission !== 'granted' && notifPermission !== 'denied' && (
            <button
              type="button"
              onClick={handleEnableNotifications}
              style={{
                padding: '5px 12px',
                borderRadius: 8,
                border: '1px solid #2E6FA0',
                backgroundColor: '#edf5fb',
                color: '#2E6FA0',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                flexShrink: 0,
                whiteSpace: 'nowrap'
              }}
            >
              <Sparkles size={12} /> Enable Notifications
            </button>
          )}

          {/* Re-fire browser notification button */}
          {notifPermission === 'granted' && (
            <button
              type="button"
              onClick={() => { sessionStorage.removeItem('niltone_followup_reminder_last'); fireReminders(); }}
              title="Resend browser notification"
              style={{
                padding: '5px 10px',
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                backgroundColor: '#ffffff',
                color: '#475569',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                flexShrink: 0
              }}
            >
              <Navigation size={11} /> Notify
            </button>
          )}

          {/* Dismiss */}
          <button
            type="button"
            onClick={() => setReminderDismissed(true)}
            title="Dismiss"
            style={{
              padding: '4px 6px',
              borderRadius: 6,
              border: '1px solid #e2e8f0',
              backgroundColor: 'transparent',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              flexShrink: 0
            }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ── SEARCH & FILTER CONTROLS BAR ──────────────────────── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          backgroundColor: '#ffffff',
          padding: '12px 18px',
          borderRadius: 12,
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
        }}
      >
        {/* Search input with clear button */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flex: 1,
            minWidth: 260,
            maxWidth: 420,
            backgroundColor: '#f8fafc',
            padding: '7px 12px',
            borderRadius: 8,
            border: '1px solid #e2e8f0'
          }}
        >
          <Search size={15} color="#64748b" />
          <input
            type="text"
            placeholder="Search company, contact person, or notes..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{
              border: 'none',
              outline: 'none',
              fontSize: 13,
              width: '100%',
              backgroundColor: 'transparent',
              color: '#0f172a'
            }}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              style={{
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                color: '#94a3b8',
                padding: 0
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Right side filters: Status Tabs & Channel Select */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>

          {/* Status Tabs */}
          <div
            style={{
              display: 'flex',
              backgroundColor: '#f1f5f9',
              padding: 3,
              borderRadius: 8,
              border: '1px solid #e2e8f0'
            }}
          >
            <button
              type="button"
              onClick={() => setStatusTab('active')}
              style={{
                padding: '5px 12px',
                border: 'none',
                borderRadius: 6,
                backgroundColor: statusTab === 'active' ? '#ffffff' : 'transparent',
                color: statusTab === 'active' ? '#2E6FA0' : '#64748b',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: statusTab === 'active' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none'
              }}
            >
              Active ({stats.overdue + stats.today + stats.upcoming})
            </button>

            <button
              type="button"
              onClick={() => setStatusTab('completed')}
              style={{
                padding: '5px 12px',
                border: 'none',
                borderRadius: 6,
                backgroundColor: statusTab === 'completed' ? '#ffffff' : 'transparent',
                color: statusTab === 'completed' ? '#2E6FA0' : '#64748b',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: statusTab === 'completed' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none'
              }}
            >
              Completed ({stats.completed})
            </button>

            <button
              type="button"
              onClick={() => setStatusTab('all')}
              style={{
                padding: '5px 12px',
                border: 'none',
                borderRadius: 6,
                backgroundColor: statusTab === 'all' ? '#ffffff' : 'transparent',
                color: statusTab === 'all' ? '#2E6FA0' : '#64748b',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: statusTab === 'all' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none'
              }}
            >
              All ({stats.total})
            </button>
          </div>

          {/* Channel Filter Select */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <select
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                fontSize: 12,
                fontWeight: 600,
                color: '#334155',
                cursor: 'pointer',
                outline: 'none'
              }}
            >
              <option value="all">All Channels</option>
              <option value="Personal Meeting">Personal Meeting</option>
              <option value="Call">Phone Call</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Email">Email</option>
              <option value="Virtual Meeting">Virtual Meeting</option>
            </select>
          </div>

        </div>
      </div>

      {/* ── MODE 1: DATE-WISE SCHEDULE COLUMNS ────────────────── */}
      {viewMode === 'date' && (
        <>
          {/* Completed tab → full-width completed grid */}
          {statusTab === 'completed' ? (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CheckCircle2 size={17} />
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a' }}>Completed Interactions</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>All closed follow-ups</div>
                </div>
                <span style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 800, padding: '3px 10px', borderRadius: 20, backgroundColor: '#dcfce7', color: '#16a34a', border: '1px solid #86efac' }}>
                  {completedList.length}
                </span>
              </div>

              {completedList.length === 0 ? (
                <div style={{ padding: '48px 16px', textAlign: 'center', backgroundColor: '#ffffff', borderRadius: 14, border: '1px dashed #e2e8f0' }}>
                  <div style={{ width: 52, height: 52, borderRadius: '50%', backgroundColor: '#f1f5f9', color: '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                    <CheckCircle2 size={26} />
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>No completed follow-ups yet</div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>Mark follow-ups as complete to see them here.</div>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))', gap: 14 }}>
                  {completedList.map(f => renderFollowupCard(f, false))}
                </div>
              )}
            </div>
          ) : (
            /* Active / All tab → 3-column date view */
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: 16, alignItems: 'flex-start' }}>

              {/* Column 1: Overdue Follow-ups */}
              <div
                style={{
                  backgroundColor: '#fbfcfd',
                  borderRadius: 14,
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column'
                }}
              >
                {/* Column Header */}
                <div
                  style={{
                    padding: '14px 18px',
                    backgroundColor: '#ffffff',
                    borderBottom: '1px solid #e2e8f0',
                    borderTop: '3px solid #ef4444',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <AlertCircle size={15} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a' }}>Overdue Follow-ups</div>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>Past due scheduled date</div>
                    </div>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 800, padding: '2px 9px', borderRadius: 20, backgroundColor: overdueList.length > 0 ? '#fee2e2' : '#f1f5f9', color: overdueList.length > 0 ? '#dc2626' : '#64748b', border: `1px solid ${overdueList.length > 0 ? '#fca5a5' : '#e2e8f0'}` }}>
                    {overdueList.length}
                  </span>
                </div>

                {/* Column Body — Drop Zone for Overdue */}
                <div
                  onDragOver={e => handleDragOver(e, 'overdue')}
                  onDragLeave={handleDragLeave}
                  onDrop={e => handleDrop(e, 'overdue')}
                  style={{
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    minHeight: 120,
                    borderRadius: '0 0 14px 14px',
                    transition: 'background 0.15s ease',
                    backgroundColor: dragOverCol === 'overdue' ? '#fff1f2' : 'transparent',
                    border: dragOverCol === 'overdue' ? '2px dashed #fca5a5' : '2px dashed transparent',
                  }}
                >
                  {dragOverCol === 'overdue' && (
                    <div style={{ textAlign: 'center', fontSize: 12, fontWeight: 700, color: '#ef4444', padding: '6px 0 2px', letterSpacing: '0.02em' }}>
                      📌 Drop here — move to Overdue
                    </div>
                  )}
                  {overdueList.length === 0 && dragOverCol !== 'overdue' ? (
                    <div style={{ padding: '36px 16px', textAlign: 'center', backgroundColor: '#ffffff', borderRadius: 10, border: '1px dashed #e2e8f0' }}>
                      <div style={{ width: 44, height: 44, borderRadius: '50%', backgroundColor: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
                        <ShieldCheck size={22} />
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>No Overdue Tasks</div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>You are completely up to date with customer touchpoints!</div>
                    </div>
                  ) : (
                    overdueList.map(f => renderFollowupCard(f, true, 'overdue'))
                  )}
                </div>
              </div>

              {/* Column 2: Today's Follow-ups */}
              <div
                style={{
                  backgroundColor: '#fbfcfd',
                  borderRadius: 14,
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column'
                }}
              >
                <div
                  style={{
                    padding: '14px 18px',
                    backgroundColor: '#ffffff',
                    borderBottom: '1px solid #e2e8f0',
                    borderTop: '3px solid #10b981',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Clock size={15} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a' }}>Today's Follow-ups</div>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>Scheduled for today</div>
                    </div>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 800, padding: '2px 9px', borderRadius: 20, backgroundColor: todaysList.length > 0 ? '#dcfce7' : '#f1f5f9', color: todaysList.length > 0 ? '#16a34a' : '#64748b', border: `1px solid ${todaysList.length > 0 ? '#86efac' : '#e2e8f0'}` }}>
                    {todaysList.length}
                  </span>
                </div>

                {/* Column Body — Drop Zone for Today */}
                <div
                  onDragOver={e => handleDragOver(e, 'today')}
                  onDragLeave={handleDragLeave}
                  onDrop={e => handleDrop(e, 'today')}
                  style={{
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    minHeight: 120,
                    borderRadius: '0 0 14px 14px',
                    transition: 'background 0.15s ease',
                    backgroundColor: dragOverCol === 'today' ? '#f0fdf4' : 'transparent',
                    border: dragOverCol === 'today' ? '2px dashed #86efac' : '2px dashed transparent',
                  }}
                >
                  {dragOverCol === 'today' && (
                    <div style={{ textAlign: 'center', fontSize: 12, fontWeight: 700, color: '#16a34a', padding: '6px 0 2px', letterSpacing: '0.02em' }}>
                      📅 Drop here — move to Today
                    </div>
                  )}
                  {todaysList.length === 0 && dragOverCol !== 'today' ? (
                    <div style={{ padding: '36px 16px', textAlign: 'center', backgroundColor: '#ffffff', borderRadius: 10, border: '1px dashed #e2e8f0' }}>
                      <div style={{ width: 44, height: 44, borderRadius: '50%', backgroundColor: '#eff6ff', color: '#2E6FA0', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
                        <Calendar size={22} />
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Nothing on the agenda for today</div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>Use the button above to schedule a new customer interaction.</div>
                    </div>
                  ) : (
                    todaysList.map(f => renderFollowupCard(f, false, 'today'))
                  )}
                </div>
              </div>

              {/* Column 3: Upcoming Follow-ups */}
              <div
                style={{
                  backgroundColor: '#fbfcfd',
                  borderRadius: 14,
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column'
                }}
              >
                <div
                  style={{
                    padding: '14px 18px',
                    backgroundColor: '#ffffff',
                    borderBottom: '1px solid #e2e8f0',
                    borderTop: '3px solid #2E6FA0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: '#edf5fb', color: '#2E6FA0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Calendar size={15} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a' }}>Upcoming Schedule</div>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>Future pipeline interactions</div>
                    </div>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 800, padding: '2px 9px', borderRadius: 20, backgroundColor: '#edf5fb', color: '#2E6FA0', border: '1px solid #c0d8ec' }}>
                    {upcomingList.length}
                  </span>
                </div>

                {/* Column Body — Drop Zone for Upcoming */}
                <div
                  onDragOver={e => handleDragOver(e, 'upcoming')}
                  onDragLeave={handleDragLeave}
                  onDrop={e => handleDrop(e, 'upcoming')}
                  style={{
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    minHeight: 120,
                    borderRadius: '0 0 14px 14px',
                    transition: 'background 0.15s ease',
                    backgroundColor: dragOverCol === 'upcoming' ? '#eff6ff' : 'transparent',
                    border: dragOverCol === 'upcoming' ? '2px dashed #93c5fd' : '2px dashed transparent',
                  }}
                >
                  {dragOverCol === 'upcoming' && (
                    <div style={{ textAlign: 'center', fontSize: 12, fontWeight: 700, color: '#2E6FA0', padding: '6px 0 2px', letterSpacing: '0.02em' }}>
                      🗓 Drop here — move to Upcoming
                    </div>
                  )}
                  {upcomingList.length === 0 && dragOverCol !== 'upcoming' ? (
                    <div style={{ padding: '36px 16px', textAlign: 'center', backgroundColor: '#ffffff', borderRadius: 10, border: '1px dashed #e2e8f0' }}>
                      <div style={{ width: 44, height: 44, borderRadius: '50%', backgroundColor: '#f1f5f9', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
                        <CalendarDays size={22} />
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>No upcoming follow-ups</div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>Keep the sales momentum going by planning future touchpoints.</div>
                    </div>
                  ) : (
                    upcomingList.map(f => renderFollowupCard(f, false, 'upcoming'))
                  )}
                </div>
              </div>

              {/* If 'all' tab — also show completed section below */}
              {statusTab === 'all' && completedList.length > 0 && (
                <div style={{ gridColumn: '1 / -1', borderTop: '1px solid #e2e8f0', paddingTop: 18 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                    <div style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <CheckCircle2 size={15} />
                    </div>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a' }}>Completed Interactions</div>
                    <span style={{ fontSize: 12, fontWeight: 800, padding: '2px 9px', borderRadius: 20, backgroundColor: '#dcfce7', color: '#16a34a', border: '1px solid #86efac' }}>
                      {completedList.length}
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: 14 }}>
                    {completedList.map(f => renderFollowupCard(f, false))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ── MODE 2: STAGE-WISE PROGRESSION COLUMNS ───────────── */}
      {viewMode === 'stage' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16, alignItems: 'flex-start' }}>
          {stageGroups.map(group => (
            <div
              key={group.stage}
              style={{
                backgroundColor: '#fbfcfd',
                borderRadius: 12,
                border: '1px solid #e2e8f0',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column'
              }}
            >
              <div
                style={{
                  padding: '12px 14px',
                  backgroundColor: '#ffffff',
                  borderBottom: '1px solid #e2e8f0',
                  borderTop: '3px solid #2E6FA0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>
                  {group.stage}
                </div>
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: 99,
                    backgroundColor: '#edf5fb',
                    color: '#2E6FA0',
                    border: '1px solid #c0d8ec'
                  }}
                >
                  {group.followups.length}
                </span>
              </div>

              <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {group.followups.length === 0 ? (
                  <div style={{ padding: '24px 8px', textAlign: 'center', color: '#94a3b8', fontSize: 12 }}>
                    No interactions in this stage
                  </div>
                ) : (
                  <>
                    {/* Date-wise Section: Overdue */}
                    {group.dateWise?.overdue?.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800, color: '#dc2626', textTransform: 'uppercase' }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#dc2626' }} />
                          Overdue ({group.dateWise.overdue.length})
                        </div>
                        {group.dateWise.overdue.map(f => renderFollowupCard(f, true))}
                      </div>
                    )}

                    {/* Date-wise Section: Today */}
                    {group.dateWise?.today?.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800, color: '#16a34a', textTransform: 'uppercase' }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#16a34a' }} />
                          Today ({group.dateWise.today.length})
                        </div>
                        {group.dateWise.today.map(f => renderFollowupCard(f, false))}
                      </div>
                    )}

                    {/* Date-wise Section: Upcoming Schedule */}
                    {group.dateWise?.upcoming?.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800, color: '#2E6FA0', textTransform: 'uppercase' }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#2E6FA0' }} />
                          Upcoming Schedule ({group.dateWise.upcoming.length})
                        </div>
                        {group.dateWise.upcoming.map(f => renderFollowupCard(f, false))}
                      </div>
                    )}

                    {/* Date-wise Section: Completed */}
                    {group.dateWise?.completed?.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, opacity: 0.9 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#94a3b8' }} />
                          Completed ({group.dateWise.completed.length})
                        </div>
                        {group.dateWise.completed.map(f => renderFollowupCard(f, false))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Modals ───────────────────────────────────────────── */}
      <AddFollowupModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />

      <EditFollowupModal
        isOpen={Boolean(editingFollowup)}
        onClose={() => setEditingFollowup(null)}
        followup={editingFollowup}
      />

      <CompleteFollowupModal
        isOpen={Boolean(completingFollowup)}
        onClose={() => setCompletingFollowup(null)}
        followup={completingFollowup}
      />

      {selectedLeadForOverview && (
        <LeadOverviewModal
          lead={selectedLeadForOverview}
          isOpen={Boolean(selectedLeadForOverview)}
          onClose={() => setSelectedLeadForOverview(null)}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <CrmConfirmDialog
        isOpen={Boolean(followupToDelete)}
        onClose={() => setFollowupToDelete(null)}
        onConfirm={async () => {
          if (!followupToDelete) return;
          setIsDeleting(true);
          try {
            await deleteFollowup(followupToDelete.id || followupToDelete._id);
            setFollowupToDelete(null);
          } finally {
            setIsDeleting(false);
          }
        }}
        title="Delete Follow-up"
        itemName={`${followupToDelete?.type || 'Follow-up'} — ${followupToDelete?.company || 'Customer'}`}
        message="Are you sure you want to permanently delete this follow-up record?"
        confirmText="Delete Follow-up"
        cancelText="Cancel"
        type="danger"
        isLoading={isDeleting}
      />

    </div>
  );
};

export default CrmFollowups;
