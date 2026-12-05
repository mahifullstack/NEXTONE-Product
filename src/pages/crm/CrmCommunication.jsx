import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCrm } from '../../context/CrmContext.jsx';
import { communicationApi } from '../../api/communicationApi.js';
import {
  Phone,
  MessageSquare,
  Mail,
  Users,
  Video,
  Plus,
  Search,
  Calendar,
  Clock,
  Trash2,
  Building2,
  ExternalLink,
  X,
  RefreshCw,
  MessageCircle,
  PhoneCall,
  Download,
  Edit3,
  Eye,
  CalendarDays
} from 'lucide-react';

const STORAGE_KEY = 'niltone_crm_communications_v2';

const INITIAL_COMMUNICATIONS = [
  {
    id: 'COM-501',
    leadId: 'LEAD-101',
    company: 'Apex Precision Engineering Ltd',
    contactPerson: 'Manish Trivedi',
    phone: '+91 98251 44520',
    email: 'm.trivedi@apexprecision.in',
    channel: 'Call',
    direction: 'Outbound',
    status: 'Connected',
    subject: 'Sample batch review & next order discussion',
    content: 'Spoke with Mr. Manish Trivedi. Confirmed delivery acceptance of the sample batch (Batch #NIL-SMP-882). Client expressed extreme satisfaction with coating adhesion quality. Next order requirement of ~500 units expected by next week.',
    loggedBy: 'Amit Patel',
    timestamp: '2026-09-24 14:30',
    nextFollowupScheduled: true,
    nextFollowupDate: '2026-10-02',
    nextFollowupNote: 'Confirm purchase order release for 500 units'
  },
  {
    id: 'COM-502',
    leadId: 'LEAD-102',
    company: 'Sterling Pharma Machinery Pvt Ltd',
    contactPerson: 'Ketan Shah',
    phone: '+91 98980 12345',
    email: 'k.shah@sterlingpharma.com',
    channel: 'WhatsApp',
    direction: 'Inbound',
    status: 'Connected',
    subject: 'Invoice & dispatch tracking copy shared',
    content: 'Customer reached out requesting the LR (Lorry Receipt) copy and commercial invoice draft via WhatsApp for their internal accounts clearance before unloading.',
    loggedBy: 'Amit Patel',
    timestamp: '2026-09-23 11:15',
    nextFollowupScheduled: false
  },
  {
    id: 'COM-503',
    leadId: 'LEAD-103',
    company: 'Zenith Heavy Hydraulics Corp',
    contactPerson: 'Dinesh Patel',
    phone: '+91 97240 88990',
    email: 'dinesh.p@zenithhydraulics.com',
    channel: 'Meeting',
    direction: 'Outbound',
    status: 'Meeting Concluded',
    subject: 'Technical discussion at Surat plant',
    content: 'Visited client facility in Surat GIDC. Discussed custom high-temperature PTFE powder coating specifications with Technical Director. Revised quotation requested with bulk quantity tier pricing.',
    loggedBy: 'Rahul Sharma',
    timestamp: '2026-09-22 16:45',
    nextFollowupScheduled: true,
    nextFollowupDate: '2026-09-29',
    nextFollowupNote: 'Present revised quote with bulk tier rates'
  },
  {
    id: 'COM-504',
    leadId: 'LEAD-104',
    company: 'Titan Fasteners & Forgings',
    contactPerson: 'Suresh Parmar',
    phone: '+91 99099 55667',
    email: 'procurement@titanfasteners.in',
    channel: 'Email',
    direction: 'Outbound',
    status: 'Sent',
    subject: 'Formal Quotation Q-2026-004 sent with test reports',
    content: 'Sent technical proposal and terms of delivery via formal email to procurement committee. Attached salt spray 1000-hour test certification reports.',
    loggedBy: 'Jayesh Dave',
    timestamp: '2026-09-21 09:20',
    nextFollowupScheduled: false
  }
];

export const CrmCommunication = () => {
  const navigate = useNavigate();
  const { leads = [], currentUser, addCustomerHistory, addToast, addFollowup, hasPermission } = useCrm();

  const [communications, setCommunications] = useState([]);

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState('All');

  // Modals
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [viewingItem, setViewingItem] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);

  // Form State
  const [formLeadId, setFormLeadId] = useState('');
  const [formCustomCompany, setFormCustomCompany] = useState('');
  const [formContactPerson, setFormContactPerson] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formChannel, setFormChannel] = useState('Call');
  const [formDirection, setFormDirection] = useState('Outbound');
  const [formStatus, setFormStatus] = useState('Connected');
  const [formSubject, setFormSubject] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formTimestamp, setFormTimestamp] = useState('');
  const [formScheduleFollowup, setFormScheduleFollowup] = useState(false);
  const [formFollowupDate, setFormFollowupDate] = useState('');
  const [formFollowupNote, setFormFollowupNote] = useState('');

  // Fetch from MongoDB backend
  const fetchBackendCommunications = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await communicationApi.getAll();
      if (res && res.success && Array.isArray(res.data)) {
        setCommunications(res.data);
      }
    } catch (err) {
      console.warn('Fetch note:', err?.message || err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBackendCommunications();
  }, [fetchBackendCommunications]);


  // Handle lead select
  const handleLeadSelect = (leadId) => {
    setFormLeadId(leadId);
    if (!leadId || leadId === 'custom') return;
    const targetLead = leads.find((l) => (l.id || l._id) === leadId);
    if (targetLead) {
      setFormCustomCompany(targetLead.company || '');
      setFormContactPerson(targetLead.contactPerson1 || targetLead.contactPerson || '');
      setFormPhone(targetLead.phone || targetLead.mobile || targetLead.contact1 || '');
      setFormEmail(targetLead.email || '');
    }
  };

  // Open Log Modal (Create)
  const handleOpenLogModal = () => {
    setEditingItem(null);
    if (leads.length > 0) {
      const first = leads[0];
      const fId = first.id || first._id || 'LEAD-101';
      setFormLeadId(fId);
      setFormCustomCompany(first.company || '');
      setFormContactPerson(first.contactPerson1 || first.contactPerson || '');
      setFormPhone(first.phone || first.mobile || '');
      setFormEmail(first.email || '');
    } else {
      setFormLeadId('custom');
      setFormCustomCompany('');
      setFormContactPerson('');
      setFormPhone('');
      setFormEmail('');
    }
    setFormChannel('Call');
    setFormDirection('Outbound');
    setFormStatus('Connected');
    setFormSubject('');
    setFormContent('');
    setFormScheduleFollowup(false);
    setFormFollowupNote('');
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    setFormTimestamp(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`);
    const nextD = new Date(Date.now() + 3 * 86400000);
    setFormFollowupDate(nextD.toISOString().split('T')[0]);
    setIsLogModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (item) => {
    setEditingItem(item);
    setFormLeadId(item.leadId || 'custom');
    setFormCustomCompany(item.company || '');
    setFormContactPerson(item.contactPerson || '');
    setFormPhone(item.phone || '');
    setFormEmail(item.email || '');
    setFormChannel(item.channel || 'Call');
    setFormDirection(item.direction || 'Outbound');
    setFormStatus(item.status || 'Connected');
    setFormSubject(item.subject || '');
    setFormContent(item.content || '');
    setFormScheduleFollowup(Boolean(item.nextFollowupScheduled));
    setFormFollowupDate(item.nextFollowupDate || new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0]);
    setFormFollowupNote(item.nextFollowupNote || '');

    const t = item.timestamp ? new Date(item.timestamp) : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    setFormTimestamp(`${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}T${pad(t.getHours())}:${pad(t.getMinutes())}`);
    setIsLogModalOpen(true);
  };

  // Save / Update
  const handleLogSubmit = async (e) => {
    e.preventDefault();

    let targetCompany = formCustomCompany.trim();
    let leadRefId = formLeadId;

    if (formLeadId && formLeadId !== 'custom') {
      const targetLead = leads.find((l) => (l.id || l._id) === formLeadId);
      if (targetLead) targetCompany = targetLead.company;
    }

    if (!targetCompany) {
      if (addToast) addToast('Please enter customer company name.', 'warning');
      return;
    }

    const formattedTime = formTimestamp.replace('T', ' ');

    const payload = {
      lead_id: leadRefId && leadRefId !== 'custom' ? leadRefId : undefined,
      leadId: leadRefId && leadRefId !== 'custom' ? leadRefId : undefined,
      company: targetCompany,
      contactPerson: formContactPerson.trim() || 'Client Representative',
      phone: formPhone.trim() || '',
      email: formEmail.trim() || '',
      channel: formChannel,
      direction: formDirection,
      status: formStatus,
      subject: formSubject.trim() || `${formChannel} with ${targetCompany}`,
      content: formContent.trim(),
      timestamp: formattedTime,
      nextFollowupScheduled: Boolean(formScheduleFollowup),
      nextFollowupDate: formScheduleFollowup ? formFollowupDate : undefined,
      nextFollowupNote: formFollowupNote.trim()
    };

    setIsSubmitting(true);

    if (editingItem) {
      const targetId = editingItem.id || editingItem._id;
      try {
        await communicationApi.update(targetId, payload);
      } catch (err) {
        console.warn('Update note:', err);
      } finally {
        setIsSubmitting(false);
      }

      setCommunications((prev) =>
        prev.map((c) =>
          c.id === targetId || c._id === targetId
            ? { ...c, ...payload, id: targetId, _id: targetId, loggedBy: editingItem.loggedBy || currentUser?.name }
            : c
        )
      );

      if (addToast) addToast('Communication updated successfully ✓', 'success');
    } else {
      let createdDoc = null;
      try {
        const res = await communicationApi.create(payload);
        if (res?.success && res?.data) {
          createdDoc = res.data;
        }
      } catch (err) {
        console.warn('Create note:', err);
      } finally {
        setIsSubmitting(false);
      }

      const localNewComm = createdDoc || {
        id: `COM-${Math.floor(520 + Math.random() * 900)}`,
        ...payload,
        loggedBy: currentUser?.name || 'Sales Desk'
      };

      setCommunications((prev) => [
        localNewComm,
        ...prev.filter((c) => c.id !== localNewComm.id && c._id !== localNewComm._id)
      ]);

      if (addCustomerHistory) {
        try {
          addCustomerHistory({
            customerId: targetCompany,
            leadId: leadRefId,
            event: `Communication: ${formChannel}`,
            details: `${localNewComm.subject} — ${localNewComm.content}`
          });
        } catch { }
      }

      if (formScheduleFollowup && addFollowup) {
        try {
          addFollowup({
            leadId: leadRefId,
            company: targetCompany,
            follow_up_type: formChannel === 'Meeting' ? 'Personal Meeting' : formChannel,
            scheduledDate: formFollowupDate,
            scheduledTime: '11:00',
            notes: formFollowupNote.trim() || `Follow-up: ${localNewComm.subject}`,
            assignedTo: currentUser?.name || 'Sales Operations'
          });
        } catch { }
      }

      if (addToast) addToast(`Interaction logged successfully ✓`, 'success');
    }

    setIsLogModalOpen(false);
    setEditingItem(null);
  };

  // Delete
  const handleDeleteItem = async (id) => {
    setCommunications((prev) => prev.filter((c) => c.id !== id && c._id !== id));
    setItemToDelete(null);

    try {
      await communicationApi.delete(id);
    } catch (delErr) {
      console.warn('Delete note:', delErr);
    }

    if (addToast) addToast('Interaction deleted ✓', 'info');
  };

  // Export CSV
  const handleExportCSV = () => {
    if (!filteredCommunications.length) {
      if (addToast) addToast('No records to export.', 'warning');
      return;
    }
    const headers = ['ID', 'Date', 'Customer', 'Contact Person', 'Phone', 'Channel', 'Subject', 'Notes', 'Logged By'];
    const rows = filteredCommunications.map((c) => [
      c.id || c._id || '',
      `"${c.timestamp || ''}"`,
      `"${(c.company || '').replace(/"/g, '""')}"`,
      `"${(c.contactPerson || '').replace(/"/g, '""')}"`,
      `"${(c.phone || '').replace(/"/g, '""')}"`,
      `"${c.channel || ''}"`,
      `"${(c.subject || '').replace(/"/g, '""')}"`,
      `"${(c.content || '').replace(/"/g, '""')}"`,
      `"${(c.loggedBy || '').replace(/"/g, '""')}"`
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Customer_Communications_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    if (addToast) addToast('CSV exported successfully ✓', 'success');
  };

  // Computed metrics (clean 4 counts)
  const metrics = useMemo(() => {
    const total = communications.length;
    const calls = communications.filter((c) => c.channel === 'Call').length;
    const whatsapps = communications.filter((c) => c.channel === 'WhatsApp').length;
    const other = communications.filter((c) => c.channel === 'Email' || c.channel === 'Meeting' || c.channel === 'Video Call').length;
    const meetings = communications.filter((c) => c.channel === 'Meeting' || c.channel === 'Video Call').length;
    const emails = communications.filter((c) => c.channel === 'Email').length;
    return { total, calls, whatsapps, emails, meetings, other };
  }, [communications]);

  // Filtered communications
  const filteredCommunications = useMemo(() => {
    return communications.filter((item) => {
      if (channelFilter !== 'All') {
        if (channelFilter === 'Meeting') {
          if (item.channel !== 'Meeting' && item.channel !== 'Video Call') return false;
        } else if (item.channel !== channelFilter) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const comp = (item.company || '').toLowerCase();
        const subj = (item.subject || '').toLowerCase();
        const cont = (item.content || '').toLowerCase();
        const contPerson = (item.contactPerson || '').toLowerCase();
        const ph = (item.phone || '').toLowerCase();
        if (!comp.includes(q) && !subj.includes(q) && !cont.includes(q) && !contPerson.includes(q) && !ph.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [communications, channelFilter, searchQuery]);

  // Channel helper
  const getChannelConfig = (channel) => {
    switch (channel) {
      case 'Call':
        return {
          icon: Phone,
          color: '#0284c7',
          bg: '#e0f2fe',
          border: '#bae6fd',
          label: 'Phone Call'
        };
      case 'WhatsApp':
        return {
          icon: MessageCircle,
          color: '#059669',
          bg: '#ecfdf5',
          border: '#a7f3d0',
          label: 'WhatsApp'
        };
      case 'Email':
        return {
          icon: Mail,
          color: '#7c3aed',
          bg: '#f5f3ff',
          border: '#ddd6fe',
          label: 'Email'
        };
      case 'Meeting':
      case 'Video Call':
        return {
          icon: Users,
          color: '#d97706',
          bg: '#fffbeb',
          border: '#fde68a',
          label: 'Meeting'
        };
      default:
        return {
          icon: MessageSquare,
          color: '#475569',
          bg: '#f1f5f9',
          border: '#cbd5e1',
          label: channel || 'Note'
        };
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ── Responsive CSS Overrides ── */}
      <style>{`
        .crm-comm-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
          margin-bottom: 20px;
        }
        .crm-comm-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .crm-comm-stat-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 20px;
        }
        .crm-comm-stat-card {
          background-color: #ffffff;
          border-radius: 10px;
          padding: 16px 20px;
          border: 1px solid #e2e8f0;
          box-shadow: 0 1px 3px rgba(0,0,0,0.02);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .crm-comm-stat-title {
          font-size: 12px;
          font-weight: 700;
          color: #64748b;
        }
        .crm-comm-stat-value {
          font-size: 24px;
          font-weight: 800;
          margin-top: 4px;
        }
        .crm-comm-stat-icon {
          width: 40px;
          height: 40px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .crm-comm-filter-bar {
          background-color: #ffffff;
          border-radius: 10px;
          padding: 12px 16px;
          border: 1px solid #e2e8f0;
          box-shadow: 0 1px 2px rgba(0,0,0,0.02);
          margin-bottom: 18px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
        }
        .crm-comm-search-box {
          display: flex;
          align-items: center;
          gap: 8px;
          background-color: #f8fafc;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 7px 12px;
          min-width: 260px;
          flex: 1;
        }
        .crm-comm-tabs-container {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .crm-comm-card {
          background-color: #ffffff;
          border-radius: 10px;
          border: 1px solid #e2e8f0;
          box-shadow: 0 1px 2px rgba(0,0,0,0.02);
          padding: 16px 18px;
          transition: all 0.12s ease;
          display: flex;
          gap: 14px;
        }
        .crm-comm-card-icon {
          width: 38px;
          height: 38px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        @media (max-width: 900px) {
          .crm-comm-stat-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 10px !important;
          }
        }

        @media (max-width: 640px) {
          .crm-comm-header {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 12px !important;
            margin-bottom: 16px !important;
          }
          .crm-comm-actions {
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            gap: 8px !important;
            width: 100% !important;
          }
          .crm-comm-actions .btn-log {
            grid-column: span 2 !important;
            justify-content: center !important;
            padding: 10px 14px !important;
            width: 100% !important;
          }
          .crm-comm-actions .btn-refresh,
          .crm-comm-actions .btn-export {
            justify-content: center !important;
            padding: 8px 10px !important;
            font-size: 12px !important;
            width: 100% !important;
          }
          .crm-comm-stat-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
            margin-bottom: 14px !important;
          }
          .crm-comm-stat-card {
            padding: 10px 12px !important;
          }
          .crm-comm-stat-title {
            font-size: 11px !important;
            line-height: 1.2 !important;
          }
          .crm-comm-stat-value {
            font-size: 19px !important;
            margin-top: 2px !important;
          }
          .crm-comm-stat-icon {
            width: 32px !important;
            height: 32px !important;
          }
          .crm-comm-stat-icon svg {
            width: 15px !important;
            height: 15px !important;
          }
          .crm-comm-filter-bar {
            flex-direction: column !important;
            align-items: stretch !important;
            padding: 10px 12px !important;
            gap: 10px !important;
            margin-bottom: 14px !important;
          }
          .crm-comm-search-box {
            width: 100% !important;
            min-width: 0 !important;
            flex: none !important;
            box-sizing: border-box !important;
          }
          .crm-comm-tabs-container {
            overflow-x: auto !important;
            flex-wrap: nowrap !important;
            padding-bottom: 4px !important;
            -webkit-overflow-scrolling: touch !important;
            scrollbar-width: none !important;
            width: 100% !important;
          }
          .crm-comm-tabs-container::-webkit-scrollbar {
            display: none !important;
          }
          .crm-comm-tabs-container button {
            flex-shrink: 0 !important;
            white-space: nowrap !important;
            padding: 5px 10px !important;
            font-size: 12px !important;
          }
          .crm-comm-card {
            padding: 12px 14px !important;
            gap: 10px !important;
          }
          .crm-comm-card-icon {
            width: 32px !important;
            height: 32px !important;
          }
          .crm-comm-card-icon svg {
            width: 15px !important;
            height: 15px !important;
          }
          .crm-form-grid-2 {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

      {/* ── Page Header ── */}
      <div className="crm-comm-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: 9 }}>
            <MessageSquare size={22} color="#2E6FA0" />
            Customer Communication
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>
            Record and view all phone calls, WhatsApp messages, emails, and meetings with customers
          </p>
        </div>

        {/* Action Buttons */}
        <div className="crm-comm-actions">
          <button
            type="button"
            className="btn-refresh"
            onClick={() => fetchBackendCommunications(false)}
            disabled={isLoading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 8,
              backgroundColor: '#ffffff',
              border: '1px solid #cbd5e1',
              color: '#475569',
              fontSize: 13,
              fontWeight: 600,
              cursor: isLoading ? 'wait' : 'pointer'
            }}
            title="Refresh list"
          >
            <RefreshCw size={14} style={{ animation: isLoading ? 'spin 1s linear infinite' : 'none' }} />
            <span>{isLoading ? 'Loading...' : 'Refresh'}</span>
          </button>

          {hasPermission('communication', 'export') && (
            <button
              type="button"
              className="btn-export"
              onClick={handleExportCSV}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 8,
                backgroundColor: '#ffffff',
                border: '1px solid #cbd5e1',
                color: '#334155',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <Download size={14} />
              <span>Export CSV</span>
            </button>
          )}

          {hasPermission('communication', 'create') && (
            <button
              type="button"
              className="btn-log"
              onClick={handleOpenLogModal}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                padding: '9px 18px',
                borderRadius: 8,
                backgroundColor: '#2E6FA0',
                color: '#ffffff',
                fontSize: 13.5,
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(46,111,160,0.22)'
              }}
            >
              <Plus size={16} strokeWidth={2.5} />
              <span>Log Interaction</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Exactly 4 Clean, Balanced Overview Cards in Responsive Grid ── */}
      <div className="crm-comm-stat-grid">
        {/* Total Card */}
        <div className="crm-comm-stat-card">
          <div>
            <div className="crm-comm-stat-title">Total Interactions</div>
            <div className="crm-comm-stat-value" style={{ color: '#0f172a' }}>{metrics.total}</div>
          </div>
          <div className="crm-comm-stat-icon" style={{ backgroundColor: '#eef5fa', color: '#2E6FA0' }}>
            <MessageSquare size={19} />
          </div>
        </div>

        {/* Calls Card */}
        <div className="crm-comm-stat-card">
          <div>
            <div className="crm-comm-stat-title">Phone Calls</div>
            <div className="crm-comm-stat-value" style={{ color: '#0284c7' }}>{metrics.calls}</div>
          </div>
          <div className="crm-comm-stat-icon" style={{ backgroundColor: '#e0f2fe', color: '#0284c7' }}>
            <Phone size={19} />
          </div>
        </div>

        {/* WhatsApp Card */}
        <div className="crm-comm-stat-card">
          <div>
            <div className="crm-comm-stat-title">WhatsApp Chats</div>
            <div className="crm-comm-stat-value" style={{ color: '#059669' }}>{metrics.whatsapps}</div>
          </div>
          <div className="crm-comm-stat-icon" style={{ backgroundColor: '#ecfdf5', color: '#059669' }}>
            <MessageCircle size={19} />
          </div>
        </div>

        {/* Emails & Meetings Card */}
        <div className="crm-comm-stat-card">
          <div>
            <div className="crm-comm-stat-title">Emails & Meetings</div>
            <div className="crm-comm-stat-value" style={{ color: '#7c3aed' }}>{metrics.other}</div>
          </div>
          <div className="crm-comm-stat-icon" style={{ backgroundColor: '#f5f3ff', color: '#7c3aed' }}>
            <Mail size={19} />
          </div>
        </div>
      </div>

      {/* ── Search & Clean Filter Bar ── */}
      <div
        className="crm-comm-filter-bar"
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 10,
          padding: '12px 16px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
          marginBottom: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        {/* Search Input */}
        <div
          className="crm-comm-search-box"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            backgroundColor: '#f8fafc',
            border: '1px solid #cbd5e1',
            borderRadius: 8,
            padding: '7px 12px',
            minWidth: 260,
            flex: 1
          }}
        >
          <Search size={15} color="#94a3b8" />
          <input
            type="text"
            placeholder="Search by customer, phone, or notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              border: 'none',
              backgroundColor: 'transparent',
              outline: 'none',
              width: '100%',
              fontSize: 13,
              color: '#1e293b'
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#94a3b8' }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Clean Filter Tabs */}
        <div className="crm-comm-tabs-container" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {[
            { id: 'All', label: `All (${communications.length})` },
            { id: 'Call', label: `Calls (${metrics.calls})` },
            { id: 'WhatsApp', label: `WhatsApp (${metrics.whatsapps})` },
            { id: 'Email', label: `Emails (${metrics.emails})` },
            { id: 'Meeting', label: `Meetings (${metrics.meetings})` }
          ].map((tab) => {
            const isActive = channelFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setChannelFilter(tab.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 6,
                  fontSize: 12.5,
                  fontWeight: 700,
                  border: isActive ? '1px solid #2E6FA0' : '1px solid #e2e8f0',
                  backgroundColor: isActive ? '#eef5fa' : '#ffffff',
                  color: isActive ? '#2E6FA0' : '#475569',
                  cursor: 'pointer',
                  transition: 'all 0.12s'
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Communication Cards List ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filteredCommunications.length === 0 ? (
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 10,
              padding: '40px 20px',
              textAlign: 'center',
              border: '1px solid #e2e8f0'
            }}
          >
            <MessageSquare size={32} color="#94a3b8" style={{ marginBottom: 8 }} />
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#1e293b', margin: '0 0 4px' }}>
              No Communication Records Found
            </h3>
            <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 14px' }}>
              {searchQuery || channelFilter !== 'All'
                ? 'No interactions match your filter criteria.'
                : 'Log your first client call or WhatsApp message.'}
            </p>
            {searchQuery || channelFilter !== 'All' ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setChannelFilter('All');
                }}
                style={{
                  padding: '7px 14px',
                  borderRadius: 6,
                  backgroundColor: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  color: '#334155',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Reset Filter
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenLogModal}
                style={{
                  padding: '8px 16px',
                  borderRadius: 6,
                  backgroundColor: '#2E6FA0',
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                + Log Communication
              </button>
            )}
          </div>
        ) : (
          filteredCommunications.map((item) => {
            const chCfg = getChannelConfig(item.channel);
            const Icon = chCfg.icon;
            return (
              <div
                key={item.id || item._id}
                className="crm-comm-card"
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 10,
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  padding: '16px 18px',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  gap: 14
                }}
              >
                {/* Channel Icon */}
                <div style={{ flexShrink: 0, paddingTop: 2 }}>
                  <div
                    className="crm-comm-card-icon"
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 10,
                      backgroundColor: chCfg.bg,
                      color: chCfg.color,
                      border: `1.5px solid ${chCfg.border}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
                    }}
                    title={chCfg.label}
                  >
                    <Icon size={20} strokeWidth={2.2} />
                  </div>
                </div>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  {/* Top Row: Customer & Date */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 8,
                      marginBottom: 8
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {/* Customer Name */}
                      <span
                        onClick={() => {
                          if (item.leadId) navigate(`/crm/leads/${item.leadId}`);
                        }}
                        style={{
                          fontSize: 15,
                          fontWeight: 800,
                          color: item.leadId ? '#2E6FA0' : '#0f172a',
                          cursor: item.leadId ? 'pointer' : 'default',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5
                        }}
                        title={item.leadId ? 'View customer details' : undefined}
                      >
                        {item.company || 'Customer Account'}
                        {item.leadId && <ExternalLink size={13} color="#2E6FA0" />}
                      </span>

                      {/* Channel Badge */}
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '2.5px 9px',
                          borderRadius: 6,
                          backgroundColor: chCfg.bg,
                          color: chCfg.color,
                          border: `1px solid ${chCfg.border}`,
                          textTransform: 'uppercase',
                          letterSpacing: '0.03em'
                        }}
                      >
                        {item.channel}
                      </span>
                    </div>

                    {/* Date Time */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#64748b', fontWeight: 600, backgroundColor: '#f8fafc', padding: '3px 8px', borderRadius: 6, border: '1px solid #f1f5f9' }}>
                      <Clock size={12} color="#64748b" />
                      <span>{item.timestamp}</span>
                    </div>
                  </div>

                  {/* Subject Title */}
                  {item.subject && item.subject.trim().length > 2 && (
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: '#1e293b', marginBottom: 6 }}>
                      {item.subject}
                    </div>
                  )}

                  {/* Discussion Notes Box */}
                  <div
                    style={{
                      fontSize: 13,
                      color: '#334155',
                      lineHeight: 1.55,
                      backgroundColor: '#f8fafc',
                      padding: '10px 14px',
                      borderRadius: 8,
                      border: '1px solid #e2e8f0',
                      borderLeft: '3.5px solid #2E6FA0',
                      marginBottom: 10,
                      wordBreak: 'break-word',
                      whiteSpace: 'pre-wrap'
                    }}
                  >
                    {item.content || 'No detailed notes recorded.'}
                  </div>

                  {/* Footer Row: Meta & Quick Action Buttons */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 8,
                      fontSize: 12,
                      color: '#64748b'
                    }}
                  >
                    {/* Meta info */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      {item.contactPerson && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          👤 Person: <strong style={{ color: '#0f172a' }}>{item.contactPerson}</strong>
                        </span>
                      )}
                      {item.phone && (
                        <a
                          href={`tel:${item.phone}`}
                          style={{ color: '#2E6FA0', textDecoration: 'none', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <Phone size={11} color="#2E6FA0" />
                          <span>{item.phone}</span>
                        </a>
                      )}
                      <span>
                        Logged by: <strong style={{ color: '#475569' }}>{item.loggedBy}</strong>
                      </span>
                      {item.nextFollowupScheduled && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            backgroundColor: '#fffbeb',
                            color: '#b45309',
                            padding: '2px 8px',
                            borderRadius: 6,
                            border: '1px solid #fef3c7',
                            fontWeight: 700,
                            fontSize: 11
                          }}
                        >
                          <CalendarDays size={12} /> Next follow-up: {item.nextFollowupDate}
                        </span>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {hasPermission('communication', 'edit') && (
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(item)}
                          title="Edit communication log"
                          style={{
                            padding: '4px 8px',
                            borderRadius: 6,
                            backgroundColor: '#fff7ed',
                            border: '1px solid #fed7aa',
                            color: '#ea580c',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          <Edit3 size={12} />
                          <span>Edit</span>
                        </button>
                      )}

                      {hasPermission('communication', 'delete') && (
                        <button
                          type="button"
                          onClick={() => setItemToDelete(item)}
                          title="Delete note"
                          style={{
                            padding: '4px 7px',
                            borderRadius: 6,
                            backgroundColor: '#fef2f2',
                            border: '1px solid #fecaca',
                            color: '#dc2626',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer'
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ── SIMPLE & INTUITIVE LOG / EDIT MODAL ── */}
      {isLogModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 16
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsLogModalOpen(false);
              setEditingItem(null);
            }
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 12,
              width: '100%',
              maxWidth: 560,
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15)',
              border: '1px solid #e2e8f0'
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid #f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                {editingItem ? 'Edit Communication' : 'Log Customer Communication'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsLogModalOpen(false);
                  setEditingItem(null);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#64748b',
                  cursor: 'pointer',
                  padding: 4
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleLogSubmit} style={{ padding: '18px 20px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Select Customer */}
                <div>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Customer / Company *
                  </label>
                  <select
                    value={formLeadId}
                    onChange={(e) => handleLeadSelect(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      outline: 'none',
                      backgroundColor: '#fff'
                    }}
                  >
                    {leads.map((l) => (
                      <option key={l.id || l._id} value={l.id || l._id}>
                        {l.company} {l.contactPerson1 ? `(${l.contactPerson1})` : ''}
                      </option>
                    ))}
                    <option value="custom">+ Other Customer Name</option>
                  </select>
                </div>

                {/* Custom Customer Name */}
                {(formLeadId === 'custom' || leads.length === 0) && (
                  <div>
                    <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      Company Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Apex Precision Ltd"
                      value={formCustomCompany}
                      onChange={(e) => setFormCustomCompany(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 6,
                        border: '1px solid #cbd5e1',
                        fontSize: 13,
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                )}

                {/* Person & Phone */}
                <div className="crm-form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      Contact Person
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Manish Trivedi"
                      value={formContactPerson}
                      onChange={(e) => setFormContactPerson(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 6,
                        border: '1px solid #cbd5e1',
                        fontSize: 13,
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      pattern="\d{10}"
                      placeholder="10-digit mobile (e.g. 9825144520)"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 6,
                        border: '1px solid #cbd5e1',
                        fontSize: 13,
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                </div>

                {/* Channel & Date Time */}
                <div className="crm-form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      Communication Type *
                    </label>
                    <select
                      value={formChannel}
                      onChange={(e) => setFormChannel(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 6,
                        border: '1px solid #cbd5e1',
                        fontSize: 13,
                        backgroundColor: '#fff'
                      }}
                    >
                      <option value="Call">Phone Call</option>
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Email">Email</option>
                      <option value="Meeting">Meeting</option>
                      <option value="Video Call">Video Call</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      Date & Time *
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={formTimestamp}
                      onChange={(e) => setFormTimestamp(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '7px 10px',
                        borderRadius: 6,
                        border: '1px solid #cbd5e1',
                        fontSize: 12.5,
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                </div>

                {/* Subject */}
                <div>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Subject / Topic *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sample review and next order discussion"
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                {/* Notes */}
                <div>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Discussion Notes *
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Enter what you discussed with the customer..."
                    value={formContent}
                    onChange={(e) => setFormContent(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                      resize: 'vertical'
                    }}
                  />
                </div>

                {/* Schedule Next Follow-up Checkbox */}
                <div style={{ backgroundColor: '#f8fafc', padding: '10px 12px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 700, color: '#1e293b', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={formScheduleFollowup}
                      onChange={(e) => setFormScheduleFollowup(e.target.checked)}
                      style={{ cursor: 'pointer' }}
                    />
                    <span>Set a next follow-up reminder for this customer</span>
                  </label>

                  {formScheduleFollowup && (
                    <div style={{ marginTop: 8, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <div>
                        <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#64748b', marginBottom: 3 }}>
                          Next Follow-up Date *
                        </label>
                        <input
                          type="date"
                          required={formScheduleFollowup}
                          value={formFollowupDate}
                          onChange={(e) => setFormFollowupDate(e.target.value)}
                          style={{ width: '100%', padding: '6px 8px', borderRadius: 5, border: '1px solid #cbd5e1', fontSize: 12, boxSizing: 'border-box' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#64748b', marginBottom: 3 }}>
                          Reminder Note
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Call to confirm PO"
                          value={formFollowupNote}
                          onChange={(e) => setFormFollowupNote(e.target.value)}
                          style={{ width: '100%', padding: '6px 8px', borderRadius: 5, border: '1px solid #cbd5e1', fontSize: 12, boxSizing: 'border-box' }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsLogModalOpen(false);
                    setEditingItem(null);
                  }}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#fff',
                    color: '#475569',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    padding: '8px 18px',
                    borderRadius: 6,
                    border: 'none',
                    backgroundColor: isSubmitting ? '#94a3b8' : '#2E6FA0',
                    color: '#fff',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: isSubmitting ? 'wait' : 'pointer'
                  }}
                >
                  {isSubmitting ? 'Saving...' : editingItem ? 'Save Changes' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── DELETE CONFIRMATION MODAL ── */}
      {itemToDelete && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: 16
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setItemToDelete(null);
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 12,
              width: '100%',
              maxWidth: 400,
              padding: 20,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15)',
              border: '1px solid #e2e8f0'
            }}
          >
            <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 6px' }}>
              Delete Communication?
            </h3>
            <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 14px' }}>
              Are you sure you want to remove this interaction record for <strong>{itemToDelete.company}</strong>?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                style={{
                  padding: '7px 12px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#fff',
                  color: '#475569',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteItem(itemToDelete.id || itemToDelete._id)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 6,
                  border: 'none',
                  backgroundColor: '#dc2626',
                  color: '#fff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CrmCommunication;
