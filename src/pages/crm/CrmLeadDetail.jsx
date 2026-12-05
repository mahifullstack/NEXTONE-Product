import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCrm } from '../../context/CrmContext.jsx';
import { leadApi } from '../../api/leadApi.js';
import { CrmPipeline } from '../../components/crm/common/CrmPipeline.jsx';
import { CrmStatusBadge } from '../../components/crm/common/CrmStatusBadge.jsx';
import { StatusChangeModal } from '../../components/crm/leads/StatusChangeModal.jsx';
import { AddFollowupModal } from '../../components/crm/followups/AddFollowupModal.jsx';
import { CreateQuotationModal } from '../../components/crm/quotations/CreateQuotationModal.jsx';
import { RequestSampleModal } from '../../components/crm/samples/RequestSampleModal.jsx';
import { CreateOrderModal } from '../../components/crm/orders/CreateOrderModal.jsx';
import { ConvertCustomerModal } from '../../components/crm/leads/ConvertCustomerModal.jsx';
import { EditLeadModal } from '../../components/crm/leads/EditLeadModal.jsx';
import { AddLeadModal } from '../../components/crm/leads/AddLeadModal.jsx';
import { CrmConfirmDialog } from '../../components/crm/common/CrmConfirmDialog.jsx';
import {
  ArrowLeft,
  Building2,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Clock,
  FileText,
  Package,
  ShoppingCart,
  CreditCard,
  History,
  ArrowRightLeft,
  Plus,
  Navigation,
  CheckCircle2,
  ArrowUpRight,
  IndianRupee,
  Trash2,
  UserCheck,
  Edit3,
  AlertCircle,
  Globe,
  Paperclip,
  Upload,
  Download,
  ExternalLink,
  RefreshCw
} from 'lucide-react';

const PRIORITY_CONFIG = {
  Low: { color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0', dot: '#4ade80' },
  Medium: { color: '#d97706', bg: '#fffbeb', border: '#fde68a', dot: '#fbbf24' },
  High: { color: '#dc2626', bg: '#fef2f2', border: '#fecaca', dot: '#f87171' },
  Critical: { color: '#7c3aed', bg: '#faf5ff', border: '#e9d5ff', dot: '#c084fc' },
};

const PriorityBadge = ({ priority }) => {
  const p = priority || 'Medium';
  const cfg = PRIORITY_CONFIG[p] || PRIORITY_CONFIG.Medium;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 9px', borderRadius: 99,
      fontSize: 11, fontWeight: 700,
      color: cfg.color, backgroundColor: cfg.bg,
      border: `1px solid ${cfg.border}`,
      whiteSpace: 'nowrap'
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: cfg.dot, display: 'inline-block' }} />
      {p}
    </span>
  );
};

export const CrmLeadDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    leads,
    followups,
    quotations,
    samples,
    orders,
    payments,
    visiblePayments,
    customerHistories,
    hasPermission,
    quickUpdateLeadStage,
    patchLead,
    deleteLead,
    deleteFollowup,
    addToast
  } = useCrm();

  const [liveLeadData, setLiveLeadData] = useState(null);
  const [isLoadingLiveLead, setIsLoadingLiveLead] = useState(true);

  // Dynamic live API call: GET /api/leads/:id
  const fetchLeadDetails = useCallback(() => {
    setIsLoadingLiveLead(true);
    leadApi.getById(id)
      .then(res => {
        if (res?.data) {
          setLiveLeadData(res.data);
        }
      })
      .catch(err => {
        console.warn('Error loading live lead by ID:', err);
      })
      .finally(() => {
        setIsLoadingLiveLead(false);
      });
  }, [id]);

  useEffect(() => {
    fetchLeadDetails();
  }, [fetchLeadDetails]);

  const localLead = leads.find(l => String(l.id) === String(id) || String(l._id) === String(id));

  // Extract all contact persons dynamically with robust fallbacks
  const resolvedContacts = (() => {
    if (Array.isArray(liveLeadData?.contactPersons) && liveLeadData.contactPersons.length > 0) {
      return liveLeadData.contactPersons;
    }
    if (Array.isArray(liveLeadData?.sections?.contacts?.contactPersons) && liveLeadData.sections.contacts.contactPersons.length > 0) {
      return liveLeadData.sections.contacts.contactPersons;
    }
    if (Array.isArray(localLead?.contactPersons) && localLead.contactPersons.length > 0) {
      return localLead.contactPersons;
    }
    const primaryName = liveLeadData?.sections?.contacts?.primaryContactPerson?.name || liveLeadData?.contactPerson || localLead?.contactPerson1 || localLead?.contactPerson;
    const primaryMobile = liveLeadData?.mobile || localLead?.mobile || localLead?.phone || '';
    const primaryEmail = liveLeadData?.email || localLead?.email || '';
    if (primaryName) {
      const list = [{
        name: primaryName,
        designation: 'Primary Contact',
        mobile: primaryMobile,
        email: primaryEmail,
        isPrimary: true
      }];
      if (localLead?.contactPerson2) {
        list.push({
          name: localLead.contactPerson2,
          designation: 'Technical / Commercial Contact',
          mobile: localLead.mobile2 || '',
          email: localLead.email2 || '',
          isPrimary: false
        });
      }
      return list;
    }
    return [];
  })();

  const primaryPerson = resolvedContacts.find(c => c.isPrimary) || resolvedContacts[0] || null;

  const lead = liveLeadData ? {
    id: liveLeadData._id || liveLeadData.id || localLead?.id || id,
    _id: liveLeadData._id || id,
    company: liveLeadData.companyName || liveLeadData.company || localLead?.company || 'Company',
    companyName: liveLeadData.companyName || localLead?.companyName,
    contactPersons: resolvedContacts,
    contactPerson1: primaryPerson?.name || liveLeadData.sections?.contacts?.primaryContactPerson?.name || liveLeadData.contactPerson || localLead?.contactPerson1 || 'Primary Contact',
    contactPerson: primaryPerson?.name || liveLeadData.sections?.contacts?.primaryContactPerson?.name || localLead?.contactPerson,
    contactPerson2: resolvedContacts.find(c => !c.isPrimary)?.name || localLead?.contactPerson2 || '',
    mobile: primaryPerson?.mobile || liveLeadData.mobile || localLead?.mobile,
    phone: primaryPerson?.mobile || liveLeadData.mobile || localLead?.phone,
    email: primaryPerson?.email || liveLeadData.email || localLead?.email,
    city: liveLeadData.city || localLead?.city,
    country: liveLeadData.country || 'India',
    area: typeof liveLeadData.area === 'object' ? (liveLeadData.area?.area_name || liveLeadData.area?.name) : (liveLeadData.area || localLead?.area),
    stage: liveLeadData.stage || localLead?.stage || 'New Lead',
    productRequirement: liveLeadData.productRequirement || localLead?.productRequirement,
    requirement: liveLeadData.productRequirement || localLead?.requirement,
    source: liveLeadData.source || localLead?.source || 'Direct Enquiry',
    ownerName: liveLeadData.owner?.name || localLead?.ownerName,
    latitude: liveLeadData.latitude || localLead?.latitude,
    longitude: liveLeadData.longitude || localLead?.longitude,
    sections: liveLeadData.sections,
    followUps: liveLeadData.followUps,
    quotations: liveLeadData.quotations,
    orders: liveLeadData.orders,
    invoices: liveLeadData.invoices,
    customerHistory: liveLeadData.customerHistory
  } : (localLead ? { ...localLead, contactPersons: resolvedContacts } : leads[0]);

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'followups' | 'quotations' | 'samples' | 'orders' | 'history'
  const [showStageModal, setShowStageModal] = useState(false);
  const [showFollowupModal, setShowFollowupModal] = useState(false);
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [showSampleModal, setShowSampleModal] = useState(false);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedQuoteForOrder, setSelectedQuoteForOrder] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [followupToDelete, setFollowupToDelete] = useState(null);
  const [isDeletingFollowup, setIsDeletingFollowup] = useState(false);

  // Attachments state
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [attachmentToDelete, setAttachmentToDelete] = useState(null);
  const [isDeletingAttachment, setIsDeletingAttachment] = useState(false);
  const attachmentInputRef = React.useRef(null);

  const handleAttachmentUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAttachment(true);
    try {
      await leadApi.uploadAttachment(lead._id || lead.id, file);
      addToast('Document attached successfully', 'success');
      fetchLeadDetails();
    } catch (err) {
      console.error('Attachment upload failed:', err);
      addToast(err?.message || 'Failed to upload document', 'error');
    } finally {
      setIsUploadingAttachment(false);
      if (attachmentInputRef.current) attachmentInputRef.current.value = '';
    }
  };

  const handleAttachmentDelete = async () => {
    if (!attachmentToDelete) return;
    setIsDeletingAttachment(true);
    try {
      await leadApi.deleteAttachment(lead._id || lead.id, attachmentToDelete._id || attachmentToDelete.id);
      addToast('Document removed successfully', 'success');
      setAttachmentToDelete(null);
      fetchLeadDetails();
    } catch (err) {
      console.error('Attachment delete failed:', err);
      addToast(err?.message || 'Failed to remove document', 'error');
    } finally {
      setIsDeletingAttachment(false);
    }
  };

  if (isLoadingLiveLead && !localLead) {
    return (
      <div style={{ padding: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <RefreshCw size={24} className="animate-spin" color="#2E6FA0" />
        <span style={{ fontSize: 13, color: '#64748b' }}>Loading live lead details from backend...</span>
      </div>
    );
  }

  if (!lead) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <h3>Lead not found</h3>
        <button type="button" onClick={() => navigate('/crm/leads')}>Back to Leads</button>
      </div>
    );
  }

  // Helper to distinguish automated stage changes from real follow-up activities
  const isSystemStageRecord = (item) => {
    const text = `${item.remarks || ''} ${item.outcome || ''} ${item.notes || ''}`.toLowerCase();
    return text.includes('stage transition') || text.includes('stage changed to');
  };

  // Raw follow-ups from backend or context
  const allFollowups = (liveLeadData?.followUps && liveLeadData.followUps.length > 0)
    ? liveLeadData.followUps.map(f => ({
      id: f._id || f.id,
      leadId: lead.id,
      company: lead.company,
      type: f.follow_up_type || 'Call',
      stage: f.stage_at_followup || lead.stage,
      remarks: f.remarks || '',
      outcome: f.outcome || '',
      scheduledDate: f.next_follow_up_date ? f.next_follow_up_date.substring(0, 10) : (f.created_at ? f.created_at.substring(0, 10) : ''),
      scheduledTime: f.scheduled_time || '',
      status: f.next_follow_up_date && new Date(f.next_follow_up_date) < new Date() ? 'Overdue' : (f.status || 'Scheduled'),
      createdBy: f.created_by?.name || f.createdBy || 'Sales Rep',
      latitude: f.latitude,
      longitude: f.longitude,
      createdAt: f.created_at || f.createdAt || f.timestamp
    }))
    : followups.filter(f => f.leadId === lead.id || f.company === lead.company);

  // 1. Follow-ups Tab: Purely real follow-ups (Calls, Visits, Meetings, Demos)
  const leadFollowups = allFollowups.filter(f => !isSystemStageRecord(f));

  // 2. Extract stage transition notes and route them to the History Timeline
  const stageTransitionsFromFollowups = allFollowups
    .filter(f => isSystemStageRecord(f))
    .map(f => ({
      id: `STAGE-${f.id}`,
      event: 'Pipeline Stage Changed',
      details: f.remarks || f.outcome || `Stage transitioned to ${f.stage}`,
      timestamp: f.createdAt || (f.scheduledDate ? `${f.scheduledDate}T10:00:00.000Z` : new Date().toISOString()),
      performedBy: f.createdBy || 'Krisha Buha',
      performedByRole: 'Sales Executive'
    }));

  const leadQuotations = (liveLeadData?.quotations && liveLeadData.quotations.length > 0)
    ? liveLeadData.quotations
    : quotations.filter(q => q.leadId === lead.id || q.customer === lead.company);

  const leadSamples = samples.filter(s => s.leadId === lead.id || s.customer === lead.company);

  const leadOrders = (liveLeadData?.orders && liveLeadData.orders.length > 0)
    ? liveLeadData.orders
    : orders.filter(o => o.customer === lead.company);

  const backendHistory = (liveLeadData?.customerHistory && liveLeadData.customerHistory.length > 0)
    ? liveLeadData.customerHistory.map(h => ({
      id: h._id || h.id,
      event: h.title || h.action_type || 'Activity',
      details: h.description || h.details || '',
      timestamp: h.timestamp || h.createdAt || new Date().toISOString(),
      performedBy: h.performed_by?.name || h.performedBy || 'Krisha Buha',
      performedByRole: h.performed_by?.role || h.performedByRole || 'Admin'
    }))
    : [];

  const contextHistory = customerHistories.filter(h =>
    String(h.leadId) === String(lead.id) ||
    String(h.leadId) === String(lead._id) ||
    h.customerId === lead.company ||
    h.company === lead.company
  );

  const initialCreationEvent = {
    id: `INIT-${lead.id}`,
    event: 'Lead Created',
    details: `Lead created for "${lead.company}" with initial requirement: ${lead.productRequirement || 'Standard Precision Requirement'}`,
    timestamp: lead.createdAt || lead.createdDate || new Date().toISOString(),
    performedBy: lead.ownerName || 'Krisha Buha',
    performedByRole: 'Sales Executive'
  };

  // Complete, merged, chronologically sorted timeline
  const leadHistory = [
    ...stageTransitionsFromFollowups,
    ...backendHistory,
    ...contextHistory,
    initialCreationEvent
  ]
    .filter((item, index, self) =>
      index === self.findIndex(t =>
        (t.id && t.id === item.id) ||
        (t.event === item.event && t.details === item.details)
      )
    )
  // Payments recorded for this specific customer
  const allPayments = visiblePayments || payments || [];
  const leadPayments = allPayments.filter(p => {
    if (!p) return false;
    const pLeadId = String(p.leadId || p.lead_id || '');
    const currentId = String(lead?.id || lead?._id || id || '');
    if (pLeadId && currentId && pLeadId === currentId) return true;
    const pCust = String(p.customer || p.company || '').toLowerCase().trim();
    const leadCust = String(lead?.company || lead?.companyName || '').toLowerCase().trim();
    return Boolean(pCust && leadCust && pCust === leadCust);
  });

  const totalLeadInvoiced = leadPayments.reduce((sum, p) => sum + Number(p.totalAmount || 0), 0);
  const totalLeadPaid = leadPayments.reduce((sum, p) => sum + Number(p.paidAmount || 0), 0);
  const totalLeadPending = leadPayments.reduce((sum, p) => sum + (p.pendingAmount !== undefined ? Number(p.pendingAmount) : Math.max(0, Number(p.totalAmount || 0) - Number(p.paidAmount || 0))), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* ── Top Executive Header ───────────────────────────── */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'nowrap', gap: 14, overflowX: 'auto', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => navigate('/crm/leads')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 36,
              height: 36,
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              cursor: 'pointer',
              color: '#475569',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#edf5fb'; e.currentTarget.style.color = '#2E6FA0'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.color = '#475569'; }}
            title="Back to Leads List"
          >
            <ArrowLeft size={16} />
          </button>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'nowrap' }}>
              <h1 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>
                {lead.company}
              </h1>
              <CrmStatusBadge status={lead.stage} />
              <PriorityBadge priority={lead.priority} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11.5, color: '#64748b', marginTop: 3, flexWrap: 'nowrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <MapPin size={11} color="#2E6FA0" />
                <span>{lead.city || 'Ahmedabad'} • {lead.area}</span>
              </span>
              <span>•</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <UserCheck size={11} color="#059669" />
                <span>Executive: <strong style={{ color: '#0f172a' }}>{lead.ownerName || 'Sales Desk'}</strong></span>
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons Group */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'nowrap', marginLeft: 'auto', flexShrink: 0 }}>
          {/* Primary Action: Follow-up */}
          {hasPermission('followups', 'create') && (
            <button
              type="button"
              onClick={() => setShowFollowupModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6.5px 13px',
                borderRadius: 7,
                backgroundColor: '#2E6FA0',
                color: '#ffffff',
                border: 'none',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(46,111,160,0.25)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#235982'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#2E6FA0'; }}
            >
              <Clock size={13} strokeWidth={2.4} />
              <span>+ Follow-up</span>
            </button>
          )}

          {/* Convert to Customer Badge */}
          {Boolean(lead.convertedCustomerId || liveLeadData?.convertedCustomerId || lead.isConverted) ? (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6.5px 12px',
                borderRadius: 7,
                backgroundColor: '#ecfdf5',
                color: '#059669',
                border: '1.5px solid #10b981',
                fontSize: 12,
                fontWeight: 700
              }}
              title="Lead is converted"
            >
              <UserCheck size={13} />
              <span>Converted</span>
            </div>
          ) : hasPermission('leads', 'edit') ? (
            <button
              type="button"
              onClick={() => setShowConvertModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6.5px 12px',
                borderRadius: 7,
                backgroundColor: '#ecfdf5',
                color: '#059669',
                border: '1px solid #a7f3d0',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#d1fae5'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ecfdf5'; }}
              title="Convert Lead into ERP Customer Master"
            >
              <UserCheck size={13} />
              <span>Convert</span>
            </button>
          ) : null}

          {/* Edit Lead */}
          {hasPermission('leads', 'edit') && (
            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6.5px 12px',
                borderRadius: 7,
                backgroundColor: '#ffffff',
                color: '#475569',
                border: '1px solid #cbd5e1',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.color = '#0f172a'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.color = '#475569'; }}
              title="Edit Lead Information"
            >
              <Edit3 size={13} />
              <span>Edit</span>
            </button>
          )}

          {/* Quotation */}
          {hasPermission('quotations', 'create') && (
            <button
              type="button"
              onClick={() => setShowQuoteModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6.5px 12px',
                borderRadius: 7,
                backgroundColor: '#f5f3ff',
                color: '#7c3aed',
                border: '1px solid #ddd6fe',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <FileText size={13} />
              <span>Quote</span>
            </button>
          )}

          {/* Order */}
          {hasPermission('orders', 'create') && (
            <button
              type="button"
              onClick={() => {
                setSelectedQuoteForOrder(leadQuotations[0] || null);
                setShowOrderModal(true);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6.5px 12px',
                borderRadius: 7,
                backgroundColor: '#ffffff',
                color: '#059669',
                border: '1px solid #a7f3d0',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <ShoppingCart size={13} />
              <span>Order</span>
            </button>
          )}

          {/* Delete (if permitted) */}
          {hasPermission('leads', 'delete') && (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '6.5px 9px',
                borderRadius: 7,
                backgroundColor: '#ffffff',
                color: '#ef4444',
                border: '1px solid #fecaca',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              title="Delete Lead"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      {/* ── Compact Streamlined Pipeline Stepper Track ───── */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, overflowX: 'auto', padding: '2px 0' }}>
          <span style={{ fontSize: 11, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', marginRight: 4 }}>
            Stage:
          </span>
          {['New Lead', 'Qualified', 'Quotation', 'Sample', 'Order'].map((st, idx) => {
            const isCurrent = (lead.stage || '').toLowerCase().trim() === st.toLowerCase().trim();
            return (
              <button
                key={st}
                type="button"
                disabled={!hasPermission('leads', 'edit')}
                onClick={() => {
                  if (!hasPermission('leads', 'edit')) return;
                  quickUpdateLeadStage(lead.id, st);
                  setLiveLeadData(prev => prev ? { ...prev, stage: st } : prev);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 11px',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: isCurrent ? 800 : 600,
                  backgroundColor: isCurrent ? '#edf5fb' : '#ffffff',
                  color: isCurrent ? '#2E6FA0' : '#475569',
                  border: isCurrent ? '1.5px solid #2E6FA0' : '1px solid #cbd5e1',
                  cursor: hasPermission('leads', 'edit') ? 'pointer' : 'not-allowed',
                  opacity: hasPermission('leads', 'edit') ? 1 : 0.7,
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap'
                }}
              >
                <span
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    backgroundColor: isCurrent ? '#2E6FA0' : '#e2e8f0',
                    color: isCurrent ? '#ffffff' : '#64748b',
                    fontSize: 9.5,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {idx + 1}
                </span>
                <span>{st}</span>
              </button>
            );
          })}
        </div>

        {/* Terminal Quick Options */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {['Lost', 'Not Interested'].map(ts => {
            const isMatch = (lead.stage || '').toLowerCase().trim() === ts.toLowerCase().trim();
            return (
              <button
                key={ts}
                type="button"
                disabled={!hasPermission('leads', 'edit')}
                onClick={() => {
                  if (!hasPermission('leads', 'edit')) return;
                  quickUpdateLeadStage(lead.id, ts);
                  setLiveLeadData(prev => prev ? { ...prev, stage: ts } : prev);
                }}
                style={{
                  padding: '4px 9px',
                  borderRadius: 5,
                  fontSize: 11,
                  fontWeight: 600,
                  backgroundColor: isMatch ? '#fef2f2' : '#ffffff',
                  color: isMatch ? '#dc2626' : '#94a3b8',
                  border: isMatch ? '1px solid #fca5a5' : '1px solid #e2e8f0',
                  cursor: hasPermission('leads', 'edit') ? 'pointer' : 'not-allowed',
                  opacity: hasPermission('leads', 'edit') ? 1 : 0.7
                }}
              >
                {ts}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Quick Priority Changer Bar ─────────────────── */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 11, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
          Priority:
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {['Low', 'Medium', 'High'].map(p => {
            const cfg = PRIORITY_CONFIG[p];
            const isCurrent = (lead.priority || 'Medium') === p;
            return (
              <button
                key={p}
                type="button"
                disabled={!hasPermission('leads', 'edit')}
                onClick={() => {
                  if (!hasPermission('leads', 'edit')) return;
                  patchLead(lead.id, { priority: p });
                  setLiveLeadData(prev => prev ? { ...prev, priority: p } : prev);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '5px 12px',
                  borderRadius: 99,
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: hasPermission('leads', 'edit') ? 'pointer' : 'not-allowed',
                  opacity: hasPermission('leads', 'edit') ? 1 : 0.7,
                  border: isCurrent ? `2px solid ${cfg.color}` : `1.5px solid ${cfg.border}`,
                  backgroundColor: isCurrent ? cfg.bg : '#ffffff',
                  color: cfg.color,
                  transition: 'all 0.15s ease',
                  boxShadow: isCurrent ? `0 2px 6px ${cfg.color}22` : 'none',
                  transform: isCurrent ? 'scale(1.05)' : 'scale(1)'
                }}
              >
                <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: cfg.dot, display: 'inline-block' }} />
                {p}
              </button>
            );
          })}
        </div>
        <span style={{ fontSize: 11, color: '#94a3b8', fontStyle: 'italic' }}>Click to change priority instantly</span>
      </div>

      {/* ── Section Tabs Navigation ───────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, borderBottom: '1px solid #e2e8f0', overflowX: 'auto' }}>
        {[
          { id: 'overview', label: 'Overview', icon: Building2 },
          { id: 'followups', label: `Follow-ups (${leadFollowups.length})`, icon: Clock },
          { id: 'quotations', label: `Quotations (${leadQuotations.length})`, icon: FileText },
          { id: 'samples', label: `Samples (${leadSamples.length})`, icon: Package },
          { id: 'orders', label: `Orders (${leadOrders.length})`, icon: ShoppingCart },
          { id: 'history', label: `Payment History (${leadPayments.length})`, icon: CreditCard }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                padding: '9px 15px',
                border: 'none',
                borderBottom: isActive ? '2.5px solid #2E6FA0' : '2.5px solid transparent',
                backgroundColor: 'transparent',
                color: isActive ? '#2E6FA0' : '#64748b',
                fontSize: 13,
                fontWeight: isActive ? 800 : 600,
                cursor: 'pointer',
                marginBottom: -1,
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease'
              }}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── Tab 1: Professional 2-Column Overview ──────────── */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* ── 2-Column Balanced Grid ────────────────────────── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 14 }}>

            {/* ── Left Column: Company & Requirement Details ─── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

              {/* Company & Profile Info Card */}
              <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '16px 18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: 10, marginBottom: 12 }}>
                  <h3 style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Building2 size={16} color="#2E6FA0" />
                    <span>Company & Requirement Profile</span>
                  </h3>
                  {hasPermission('leads', 'edit') && (
                    <button
                      type="button"
                      onClick={() => setShowEditModal(true)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#2E6FA0',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4
                      }}
                    >
                      <Edit3 size={12} />
                      <span>Edit Profile</span>
                    </button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 13 }}>
                  <div>
                    <span style={{ color: '#64748b', fontSize: 11.5, fontWeight: 600, display: 'block' }}>Company Name</span>
                    <span style={{ fontWeight: 700, color: '#0f172a', fontSize: 14 }}>{lead.company}</span>
                  </div>

                  <div>
                    <span style={{ color: '#64748b', fontSize: 11.5, fontWeight: 600, display: 'block' }}>City / Industrial Hub</span>
                    <span style={{ fontWeight: 600, color: '#334155' }}>{lead.city || 'Ahmedabad'}</span>
                  </div>

                  <div>
                    <span style={{ color: '#64748b', fontSize: 11.5, fontWeight: 600, display: 'block' }}>Territory Area</span>
                    <span style={{ fontWeight: 600, color: '#334155' }}>{lead.area}</span>
                  </div>

                  <div>
                    <span style={{ color: '#64748b', fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Inquiry Source</span>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '3px 9px',
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#1d4ed8',
                      backgroundColor: '#eff6ff',
                      border: '1px solid #bfdbfe'
                    }}>
                      <Globe size={12} strokeWidth={2.4} />
                      <span>{lead.source || 'Website'}</span>
                    </span>
                  </div>

                  <div>
                    <span style={{ color: '#64748b', fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Lead Priority</span>
                    <PriorityBadge priority={lead.priority} />
                  </div>
                </div>

                {/* Product Requirement Callout */}
                <div style={{ marginTop: 14, padding: '12px 14px', borderRadius: 8, backgroundColor: '#f0f7fc', border: '1px solid #c0d8ec' }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#165384', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: 4 }}>
                    Product / Surface Requirement
                  </div>
                  <div style={{ fontSize: 13, color: '#0f172a', fontWeight: 600, lineHeight: 1.45 }}>
                    {lead.productRequirement || 'Standard precision components and technical requirement.'}
                  </div>
                </div>
              </div>

              {/* Recent Follow-ups / Interactions Card */}
              <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '16px 18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: 10, marginBottom: 12 }}>
                  <h3 style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={16} color="#c2410c" />
                    <span>Recent Follow-ups & Activity ({leadFollowups.length})</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowFollowupModal(true)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#2E6FA0',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    + Add Follow-up
                  </button>
                </div>

                {leadFollowups.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {leadFollowups.slice(0, 3).map((fu, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 7,
                          backgroundColor: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontSize: 12.5
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>
                            {fu.type} • <span style={{ color: '#64748b', fontWeight: 500 }}>{fu.remarks || 'Customer consultation'}</span>
                          </div>
                          <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                            By: {fu.createdBy} • Scheduled: {fu.scheduledDate || 'Logged'}
                          </div>
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 4, backgroundColor: fu.status === 'Completed' ? '#ecfdf5' : '#fff7ed', color: fu.status === 'Completed' ? '#059669' : '#c2410c' }}>
                          {fu.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '20px 12px', color: '#64748b', fontSize: 12.5 }}>
                    <p style={{ margin: '0 0 8px' }}>No interactions scheduled yet for this lead.</p>
                    <button
                      type="button"
                      onClick={() => setShowFollowupModal(true)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 7,
                        backgroundColor: '#edf5fb',
                        color: '#2E6FA0',
                        border: '1px solid #c0d8ec',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      + Schedule First Follow-up
                    </button>
                  </div>
                )}
              </div>

            </div>

            {/* ── Right Column: Contacts & Account Ownership ─── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

              {/* Contact Persons Card */}
              <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '16px 18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: 10, marginBottom: 12 }}>
                  <h3 style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Phone size={15} color="#2E6FA0" />
                    <span>Contact Persons ({resolvedContacts.length || 1})</span>
                  </h3>
                  {hasPermission('leads', 'edit') && (
                    <button
                      type="button"
                      onClick={() => setShowEditModal(true)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#2E6FA0',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4
                      }}
                    >
                      <Plus size={12} strokeWidth={2.4} />
                      <span>Manage</span>
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {resolvedContacts.length > 0 ? (
                    resolvedContacts.map((contact, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '12px 14px',
                          borderRadius: 8,
                          backgroundColor: contact.isPrimary ? '#fafcff' : '#f8fafc',
                          border: contact.isPrimary ? '1.5px solid #2E6FA0' : '1px solid #e2e8f0',
                          boxShadow: contact.isPrimary ? '0 1px 4px rgba(46,111,160,0.08)' : 'none'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                          <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13.5 }}>
                            {contact.name}
                          </div>
                          {contact.isPrimary && (
                            <span style={{ fontSize: 10.5, fontWeight: 700, backgroundColor: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0', padding: '1px 7px', borderRadius: 99 }}>
                              ★ Primary Contact
                            </span>
                          )}
                        </div>

                        <div style={{ fontSize: 11.5, color: '#64748b', marginBottom: 8 }}>
                          {contact.designation || (contact.isPrimary ? 'Primary Decision Maker' : 'Key Executive')}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', paddingTop: 6, borderTop: '1px solid #f1f5f9' }}>
                          {contact.mobile && (
                            <a
                              href={`tel:${contact.mobile}`}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                color: '#2E6FA0',
                                fontSize: 12,
                                fontWeight: 700,
                                textDecoration: 'none',
                                backgroundColor: '#edf5fb',
                                padding: '3px 8px',
                                borderRadius: 5
                              }}
                            >
                              <Phone size={11} />
                              <span>{contact.mobile}</span>
                            </a>
                          )}
                          {contact.email && (
                            <a
                              href={`mailto:${contact.email}`}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                color: '#475569',
                                fontSize: 11.5,
                                textDecoration: 'none',
                                backgroundColor: '#f1f5f9',
                                padding: '3px 8px',
                                borderRadius: 5
                              }}
                            >
                              <Mail size={11} />
                              <span>{contact.email}</span>
                            </a>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ padding: '12px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13.5 }}>{lead.contactPerson}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>Primary Decision Maker</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                        {lead.mobile && (
                          <a href={`tel:${lead.mobile}`} style={{ color: '#2E6FA0', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
                            {lead.mobile}
                          </a>
                        )}
                        {lead.email && (
                          <a href={`mailto:${lead.email}`} style={{ color: '#475569', fontSize: 12, textDecoration: 'none' }}>
                            {lead.email}
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Territory & Account Ownership Card */}
              <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '16px 18px' }}>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 6, borderBottom: '1px solid #f1f5f9', paddingBottom: 10 }}>
                  <UserCheck size={16} color="#059669" />
                  <span>Territory & Executive Ownership</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748b' }}>Assigned Sales Executive:</span>
                    <strong style={{ color: '#0f172a' }}>{lead.ownerName || 'Sales Desk'}</strong>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748b' }}>Assigned Territory:</span>
                    <strong style={{ color: '#0f172a' }}>{lead.area}</strong>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid #f1f5f9' }}>
                    <span style={{ color: '#64748b' }}>Lead Status:</span>
                    <CrmStatusBadge status={lead.stage} />
                  </div>
                </div>
              </div>

              {/* Attachments & Documents Card */}
              <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '16px 18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: 10, marginBottom: 12 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Paperclip size={15} color="#2E6FA0" />
                    <span>Documents & Attachments ({liveLeadData?.attachments?.length || 0})</span>
                  </div>
                  <div>
                    <input
                      type="file"
                      ref={attachmentInputRef}
                      onChange={handleAttachmentUpload}
                      style={{ display: 'none' }}
                    />
                    <button
                      type="button"
                      onClick={() => attachmentInputRef.current?.click()}
                      disabled={isUploadingAttachment}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '5px 10px',
                        borderRadius: 6,
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#ffffff',
                        color: '#2E6FA0',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: isUploadingAttachment ? 'not-allowed' : 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#edf5fb'; }}
                      onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
                    >
                      <Upload size={12} />
                      <span>{isUploadingAttachment ? 'Uploading...' : '+ Add File'}</span>
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {Array.isArray(liveLeadData?.attachments) && liveLeadData.attachments.length > 0 ? (
                    liveLeadData.attachments.map(att => (
                      <div
                        key={att._id || att.id || att.url}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 10px',
                          borderRadius: 7,
                          backgroundColor: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          gap: 8
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          <FileText size={15} color="#64748b" style={{ flexShrink: 0 }} />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={att.name}>
                              {att.name}
                            </div>
                            <div style={{ fontSize: 10.5, color: '#94a3b8' }}>
                              {att.fileSize ? `${Math.round(att.fileSize / 1024)} KB • ` : ''}
                              {att.uploadedAt ? String(att.uploadedAt).substring(0, 10) : ''}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                          {att.url && (
                            <a
                              href={att.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                padding: '4px 6px',
                                borderRadius: 5,
                                backgroundColor: '#edf5fb',
                                color: '#2E6FA0',
                                textDecoration: 'none',
                                fontSize: 11,
                                fontWeight: 700
                              }}
                              title="View Document"
                            >
                              <ExternalLink size={12} />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setAttachmentToDelete(att)}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: '4px',
                              cursor: 'pointer',
                              color: '#ef4444',
                              display: 'inline-flex',
                              alignItems: 'center'
                            }}
                            title="Delete attachment"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ padding: '16px', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: 7, border: '1px dashed #cbd5e1' }}>
                      <Paperclip size={18} color="#94a3b8" style={{ margin: '0 auto 4px', display: 'block' }} />
                      <div style={{ fontSize: 12, color: '#64748b' }}>No documents attached yet</div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Attach engineering drawings, specs, or cards</div>
                    </div>
                  )}
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* Tab 2: Follow-ups List */}
      {activeTab === 'followups' && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <div>
              <h3 style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Customer Follow-ups & Scheduled Interactions
              </h3>
              <p style={{ margin: '3px 0 0', fontSize: 12, color: '#64748b' }}>
                All scheduled and completed client communication logs. Stage changes and system audit trails are under the History tab.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowFollowupModal(true)}
              style={{ padding: '7px 16px', borderRadius: 7, backgroundColor: '#2E6FA0', color: '#ffffff', border: 'none', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={13} strokeWidth={2.4} />
              <span>Follow-up</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {leadFollowups.length === 0 ? (
              <div style={{ padding: '36px 20px', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: 8, border: '1px dashed #cbd5e1' }}>
                <Clock size={28} color="#94a3b8" style={{ margin: '0 auto 8px', display: 'block' }} />
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#334155' }}>No Customer Follow-ups Recorded</div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 4, maxWidth: 460, margin: '4px auto 0' }}>
                  Calls, site visits, product demos, and client meeting tasks will appear here. Pipeline stage changes are organized separately in the <strong>History</strong> tab.
                </div>
                <button
                  type="button"
                  onClick={() => setShowFollowupModal(true)}
                  style={{
                    marginTop: 14,
                    padding: '7px 16px',
                    borderRadius: 7,
                    backgroundColor: '#2E6FA0',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(46,111,160,0.25)'
                  }}
                >
                  + Schedule First Follow-up
                </button>
              </div>
            ) : (
              leadFollowups.map(f => (
                <div key={f.id} style={{ padding: '12px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 700, color: '#0f172a' }}>{f.type}</span>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 4, backgroundColor: '#eff6ff', color: '#1d4ed8' }}>{f.stage}</span>
                      {f.locationCaptured && (
                        <span style={{ fontSize: 10.5, fontWeight: 700, color: '#059669', backgroundColor: '#ecfdf5', padding: '1px 6px', borderRadius: 4 }}>
                          GPS Verified ✓
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
                      Remarks: {f.remarks || 'Standard follow-up discussion'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ textAlign: 'right', fontSize: 12, color: '#64748b' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{f.scheduledDate} {f.scheduledTime || ''}</div>
                      <div>By: {f.createdBy}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFollowupToDelete(f)}
                      style={{
                        padding: '5px 10px',
                        borderRadius: 6,
                        border: '1px solid #fecaca',
                        backgroundColor: '#fff5f5',
                        color: '#dc2626',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.backgroundColor = '#fee2e2';
                        e.currentTarget.style.borderColor = '#f87171';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.backgroundColor = '#fff5f5';
                        e.currentTarget.style.borderColor = '#fecaca';
                      }}
                      title="Delete this follow-up"
                    >
                      <Trash2 size={12} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Quotations List */}
      {activeTab === 'quotations' && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <h3 style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Quotations & Commercial Offers
            </h3>
            <button
              type="button"
              onClick={() => setShowQuoteModal(true)}
              style={{ padding: '6px 14px', borderRadius: 6, backgroundColor: '#2E6FA0', color: '#ffffff', border: 'none', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              + Create Quotation
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {leadQuotations.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: '#64748b', fontSize: 12.5 }}>No quotations prepared yet. Click above to create one.</div>
            ) : (
              leadQuotations.map(q => (
                <div key={q.id} style={{ padding: '12px 14px', borderRadius: 8, backgroundColor: '#ffffff', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 800, color: '#0f172a' }}>{q.quotationNumber}</span>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 4, backgroundColor: '#ede9fe', color: '#7c3aed' }}>Version {q.version || 1}</span>
                      <CrmStatusBadge status={q.status} />
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                      Template: {q.template} • Prepared: {q.date}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 15, fontWeight: 800, color: '#059669' }}>
                        ₹{Number(q.grandTotal).toLocaleString('en-IN')}
                      </div>
                    </div>
                    {/* Convert to Order Action right here */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedQuoteForOrder(q);
                        setShowOrderModal(true);
                      }}
                      style={{
                        padding: '5px 10px',
                        borderRadius: 6,
                        backgroundColor: '#ecfdf5',
                        color: '#047857',
                        border: '1px solid #a7f3d0',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4
                      }}
                      title="Convert this quote directly into an Order"
                    >
                      <ShoppingCart size={12} />
                      <span>Convert to Order</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Samples */}
      {activeTab === 'samples' && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <h3 style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Sample Deliverables & Trial Testing
            </h3>
            <button
              type="button"
              onClick={() => setShowSampleModal(true)}
              style={{ padding: '6px 14px', borderRadius: 6, backgroundColor: '#2E6FA0', color: '#ffffff', border: 'none', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              + Request Sample
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {leadSamples.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: '#64748b', fontSize: 12.5 }}>No samples requested yet. Click above to request a test unit.</div>
            ) : (
              leadSamples.map(s => (
                <div key={s.id} style={{ padding: '12px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{s.product}</div>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                      Tracking: <b>{s.trackingNumber || 'Pending Dispatch'}</b> • Remarks: {s.remarks}
                    </div>
                  </div>
                  <div><CrmStatusBadge status={s.status} /></div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 5: Orders */}
      {activeTab === 'orders' && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <h3 style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Customer Orders & Production Commitments
            </h3>
            <button
              type="button"
              onClick={() => {
                setSelectedQuoteForOrder(leadQuotations[0] || null);
                setShowOrderModal(true);
              }}
              style={{ padding: '6px 14px', borderRadius: 6, backgroundColor: '#2E6FA0', color: '#ffffff', border: 'none', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              + Create Order
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {leadOrders.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: '#64748b', fontSize: 12.5 }}>No orders placed yet. Create Quotation and convert to Order.</div>
            ) : (
              leadOrders.map(o => (
                <div key={o.id} style={{ padding: '12px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 800, color: '#0f172a' }}>{o.id}</div>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                      Expected Delivery: <b>{o.expectedDeliveryDate || o.deliveryDate}</b> • Terms: <b>{o.paymentTerms}</b>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 15, fontWeight: 800, color: '#059669' }}>
                      ₹{Number(o.amount || o.totalAmount || 0).toLocaleString('en-IN')}
                    </div>
                    <div style={{ marginTop: 2 }}><CrmStatusBadge status={o.productionStatus || o.status} /></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 6: Customer Payment History */}
      {activeTab === 'history' && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '20px 22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, borderBottom: '1px solid #f1f5f9', paddingBottom: 12 }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: 7 }}>
                <CreditCard size={17} color="#2E6FA0" />
                Customer Payment History & Ledger ({leadPayments.length})
              </h3>
              <p style={{ margin: '3px 0 0', fontSize: 12, color: '#64748b' }}>
                Complete transaction log of customer payments, invoice settlements, dues, and payment receipts for <strong>{lead.company}</strong>.
              </p>
            </div>
          </div>

          {/* Account Financial KPI Banner */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 16 }}>
            <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Total Invoiced Volume</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                ₹{totalLeadInvoiced.toLocaleString('en-IN')}
              </div>
            </div>

            <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0' }}>
              <div style={{ fontSize: 11, color: '#047857', fontWeight: 600 }}>Total Amount Collected</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#059669', marginTop: 2 }}>
                ₹{totalLeadPaid.toLocaleString('en-IN')}
              </div>
            </div>

            <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: totalLeadPending > 0 ? '#fff7ed' : '#f8fafc', border: `1px solid ${totalLeadPending > 0 ? '#fed7aa' : '#e2e8f0'}` }}>
              <div style={{ fontSize: 11, color: totalLeadPending > 0 ? '#c2410c' : '#64748b', fontWeight: 600 }}>Pending Outstanding</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: totalLeadPending > 0 ? '#ea580c' : '#059669', marginTop: 2 }}>
                ₹{totalLeadPending.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {/* Payment Transactions Stream */}
          {leadPayments.length === 0 ? (
            <div style={{ padding: '36px 20px', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: 8, border: '1px dashed #cbd5e1' }}>
              <CreditCard size={30} color="#94a3b8" style={{ margin: '0 auto 8px', display: 'block' }} />
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#334155' }}>No Payment History Recorded</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4, maxWidth: 420, margin: '4px auto 0' }}>
                There are no invoice payments or collections logged yet for {lead.company}. When an order invoice is issued and collected, payment receipts will show here.
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {leadPayments.map((p, idx) => {
                const invRef = typeof (p.invoiceNo || p.invoiceId || p.id) === 'object'
                  ? ((p.invoiceNo || p.invoiceId)?.invoice_number || (p.invoiceNo || p.invoiceId)?._id || 'INV')
                  : String(p.invoiceNo || p.invoiceId || p.id || 'INV');

                const ordRef = typeof p.orderId === 'object'
                  ? (p.orderId?.order_number || p.orderId?.order_no || p.orderId?._id || 'ORD')
                  : String(p.orderId || 'ORD');

                const tot = Number(p.totalAmount || 0);
                const paid = Number(p.paidAmount || 0);
                const pending = p.pendingAmount !== undefined ? Number(p.pendingAmount) : Math.max(0, tot - paid);
                const isCleared = pending === 0 && paid > 0;

                return (
                  <div
                    key={p.id || idx}
                    style={{
                      padding: '12px 16px',
                      borderRadius: 8,
                      backgroundColor: isCleared ? '#ffffff' : '#fffdfb',
                      border: `1px solid ${isCleared ? '#e2e8f0' : '#fed7aa'}`,
                      borderLeft: `4px solid ${isCleared ? '#059669' : '#ea580c'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 12
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>
                          Invoice {invRef}
                        </span>
                        <span style={{ fontSize: 11, color: '#64748b' }}>
                          (Order: <b>{ordRef}</b>)
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 3, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span>Mode: <strong style={{ color: '#334155' }}>{p.paymentMode || p.paymentTerms || 'Bank Transfer'}</strong></span>
                        <span>·</span>
                        <span>Ref: <strong style={{ color: '#334155' }}>{p.referenceNumber || `TXN-${p.id || '9801'}`}</strong></span>
                        <span>·</span>
                        <span>Due: {p.dueDate || 'Standard Terms'}</span>
                      </div>
                    </div>

                    <div style={{ textAlign: 'center', minWidth: 120 }}>
                      <div style={{ fontSize: 11, color: '#64748b' }}>Paid Amount</div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: '#059669' }}>
                        ₹{paid.toLocaleString('en-IN')}
                      </div>
                      {pending > 0 && (
                        <div style={{ fontSize: 10.5, color: '#dc2626', fontWeight: 700, marginTop: 1 }}>
                          Due: ₹{pending.toLocaleString('en-IN')}
                        </div>
                      )}
                    </div>

                    <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3 }}>
                      <CrmStatusBadge status={p.status || (isCleared ? 'Paid' : 'Pending')} />
                      <span style={{ fontSize: 10.5, color: '#94a3b8' }}>
                        {p.paymentDate || p.date || p.dueDate || 'Recent'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Connected Modals ── */}
      {showStageModal && (
        <StatusChangeModal
          isOpen={showStageModal}
          onClose={() => {
            setShowStageModal(false);
            fetchLeadDetails();
          }}
          lead={lead}
        />
      )}

      {showFollowupModal && (
        <AddFollowupModal
          isOpen={showFollowupModal}
          onClose={() => {
            setShowFollowupModal(false);
            fetchLeadDetails();
          }}
          defaultLead={lead}
        />
      )}

      {showQuoteModal && (
        <CreateQuotationModal
          isOpen={showQuoteModal}
          onClose={() => {
            setShowQuoteModal(false);
            fetchLeadDetails();
          }}
          defaultLead={lead}
        />
      )}

      {showSampleModal && (
        <RequestSampleModal
          isOpen={showSampleModal}
          onClose={() => {
            setShowSampleModal(false);
            fetchLeadDetails();
          }}
          defaultLead={lead}
        />
      )}

      {showOrderModal && (
        <CreateOrderModal
          isOpen={showOrderModal}
          onClose={() => {
            setShowOrderModal(false);
            setSelectedQuoteForOrder(null);
            fetchLeadDetails();
          }}
          defaultQuotation={selectedQuoteForOrder}
        />
      )}

      {/* Convert to Customer Modal */}
      {showConvertModal && (
        <ConvertCustomerModal
          isOpen={showConvertModal}
          onClose={() => {
            setShowConvertModal(false);
            fetchLeadDetails();
          }}
          lead={lead}
        />
      )}

      {/* Edit Lead Modal (Uses same form as Create Lead) */}
      {showEditModal && (
        <AddLeadModal
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            fetchLeadDetails();
          }}
          editLead={lead}
        />
      )}

      {/* Delete Lead Confirmation Dialog */}
      <CrmConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={async () => {
          setIsDeleting(true);
          try {
            await deleteLead(lead.id);
            navigate('/crm/leads');
          } finally {
            setIsDeleting(false);
          }
        }}
        title="Delete Lead Record"
        itemName={lead.company}
        message="Are you sure you want to delete this lead? This action will permanently remove the company, its timeline, and follow-ups from the live CRM backend."
        confirmText="Delete Lead"
        cancelText="Cancel"
        type="danger"
        isLoading={isDeleting}
      />

      {/* Delete Follow-up Confirmation Dialog */}
      <CrmConfirmDialog
        isOpen={Boolean(followupToDelete)}
        onClose={() => setFollowupToDelete(null)}
        onConfirm={async () => {
          if (!followupToDelete) return;
          setIsDeletingFollowup(true);
          try {
            await deleteFollowup(followupToDelete.id || followupToDelete._id);
            setFollowupToDelete(null);
            fetchLeadDetails();
          } finally {
            setIsDeletingFollowup(false);
          }
        }}
        title="Delete Follow-up"
        itemName={`${followupToDelete?.type || 'Follow-up'} (${followupToDelete?.scheduledDate || ''})`}
        message="Are you sure you want to delete this follow-up record?"
        confirmText="Delete Follow-up"
        cancelText="Cancel"
        type="danger"
        isLoading={isDeletingFollowup}
      />

      {/* Delete Attachment Confirmation Dialog */}
      <CrmConfirmDialog
        isOpen={Boolean(attachmentToDelete)}
        onClose={() => setAttachmentToDelete(null)}
        onConfirm={handleAttachmentDelete}
        title="Remove Document"
        itemName={attachmentToDelete?.name || 'Document'}
        message="Are you sure you want to remove this attached document from this lead?"
        confirmText="Remove Document"
        cancelText="Cancel"
        type="danger"
        isLoading={isDeletingAttachment}
      />

    </div>
  );
};

export default CrmLeadDetail;
