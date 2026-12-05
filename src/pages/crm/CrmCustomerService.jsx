import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCrm } from '../../context/CrmContext.jsx';
import { CrmDataTable } from '../../components/crm/common/CrmDataTable.jsx';
import { CrmStatusBadge } from '../../components/crm/common/CrmStatusBadge.jsx';
import { QualityCallModal } from '../../components/crm/customerService/QualityCallModal.jsx';
import { TicketDetailModal } from '../../components/crm/customerService/TicketDetailModal.jsx';
import { CrmModal } from '../../components/crm/common/CrmModal.jsx';
import { complaintApi } from '../../api/complaintApi.js';
import { ticketApi } from '../../api/ticketApi.js';
import { customerApi } from '../../api/customerApi.js';
import {
  Headphones,
  PhoneCall,
  Plus,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Trash2,
  TrendingUp,
  LifeBuoy,
  RefreshCw,
  Search,
  Download
} from 'lucide-react';

export const cleanCustomerName = (val, fallback = 'Valued Customer') => {
  if (!val) return fallback;
  if (typeof val === 'object') {
    const name = val.companyName || val.customerName || val.company || val.name;
    if (name && typeof name === 'string' && !name.match(/^[0-9a-fA-F]{24}$/)) return name;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed || trimmed === 'Customer Account' || trimmed === 'Enterprise Client' || trimmed.match(/^[0-9a-fA-F]{24}$/)) return fallback;
    return trimmed;
  }
  return fallback;
};

export const CrmCustomerService = () => {
  const navigate = useNavigate();
  const {
    visibleTickets,
    orders,
    leads,
    createTicket,
    deleteTicket,
    addCustomerHistory,
    addToast,
    refreshCrmData,
    isLoadingBackend,
    hasPermission
  } = useCrm();

  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'OPEN' | 'IN_PROGRESS' | 'RESOLVED'
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const [viewSection, setViewSection] = useState('TICKETS'); // 'TICKETS' | 'QUALITY_CALLS' | 'REJECTIONS'
  const [qualityCallsList, setQualityCallsList] = useState([]);
  const [rejectionsList, setRejectionsList] = useState([]);

  const [isQualityCallModalOpen, setIsQualityCallModalOpen] = useState(false);
  const [isRejectionModalOpen, setIsRejectionModalOpen] = useState(false);
  const [isCreateTicketModalOpen, setIsCreateTicketModalOpen] = useState(false);
  const [selectedTicketForDetail, setSelectedTicketForDetail] = useState(null);

  // Backend live metrics & tickets loader
  const [liveMetrics, setLiveMetrics] = useState(null);
  const [isMetricsLoading, setIsMetricsLoading] = useState(false);

  // Fetch live backend service tickets, complaints, quality calls, rejections, and metrics on mount
  const fetchServiceData = async () => {
    try {
      setIsMetricsLoading(true);
      await Promise.allSettled([
        ticketApi.getAll(),
        complaintApi.getAll(),
        ticketApi.getMetrics().then(res => {
          if (res?.data) setLiveMetrics(res.data);
        }),
        complaintApi.getQualityCalls().then(res => {
          const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
          setQualityCallsList(list);
        }),
        complaintApi.getMaterialRejections().then(res => {
          const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
          setRejectionsList(list);
        }),
        customerApi.getAll({ limit: 500 }).then(res => {
          const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
          setCustomerList(list);
        }),
        refreshCrmData ? refreshCrmData() : Promise.resolve()
      ]);
    } catch (e) {
      console.warn('[CRM Service] Error fetching live service data:', e);
    } finally {
      setIsMetricsLoading(false);
    }
  };

  useEffect(() => {
    fetchServiceData();
  }, []);

  const [customerList, setCustomerList] = useState([]);

  // Create Ticket Form state
  const [newTicketForm, setNewTicketForm] = useState({
    title: '',
    customer: cleanCustomerName(orders[0]?.customer || orders[0]?.company || leads[0]?.company, ''),
    orderId: orders[0]?.id || '',
    priority: 'High',
    assignedTo: 'Vikram Singh (Service Engineer)',
    description: '',
    expectedResolutionDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0]
  });

  // Unique list of customers from master, orders & leads for dropdown
  const customerOptions = useMemo(() => {
    const map = new Map();

    (customerList || []).forEach(c => {
      const name = c.company_name || c.customer_name || c.name || c.company;
      if (name && typeof name === 'string' && name.trim()) {
        const trimmed = name.trim();
        if (!map.has(trimmed.toLowerCase())) {
          map.set(trimmed.toLowerCase(), {
            id: c._id || c.id || trimmed,
            name: trimmed
          });
        }
      }
    });

    (orders || []).forEach(o => {
      const name = cleanCustomerName(o.customer || o.company, '');
      if (name && !map.has(name.toLowerCase())) {
        map.set(name.toLowerCase(), {
          id: o.customerId || o.customer_id || o.id || name,
          name: name
        });
      }
    });

    (leads || []).forEach(l => {
      const name = cleanCustomerName(l.company || l.name, '');
      if (name && !map.has(name.toLowerCase())) {
        map.set(name.toLowerCase(), {
          id: l.id || l._id || name,
          name: name
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [customerList, orders, leads]);

  // Orders filtered by selected customer
  const availableOrders = useMemo(() => {
    if (!newTicketForm.customer) return orders || [];
    const custLower = newTicketForm.customer.toLowerCase().trim();
    const matched = (orders || []).filter(o => {
      const oCust = cleanCustomerName(o.customer || o.company, '').toLowerCase().trim();
      return oCust === custLower;
    });
    return matched.length > 0 ? matched : (orders || []);
  }, [orders, newTicketForm.customer]);

  // Material Rejection Form state
  const [rejectionForm, setRejectionForm] = useState({
    orderId: orders[0]?.id || '',
    customer: cleanCustomerName(orders[0]?.customer || orders[0]?.company, 'Valued Customer'),
    stage: 'Incoming Quality Inspection',
    reason: '',
    actionRequired: 'Rework and Replacement'
  });

  const handleOpenCreateTicketModal = () => {
    const defaultCust = customerOptions[0]?.name || cleanCustomerName(orders[0]?.customer || orders[0]?.company || leads[0]?.company, '');
    const matchingOrd = (orders || []).find(o => cleanCustomerName(o.customer || o.company, '').toLowerCase() === defaultCust.toLowerCase());
    setNewTicketForm({
      title: '',
      customer: defaultCust,
      orderId: matchingOrd?.id || orders[0]?.id || '',
      priority: 'High',
      assignedTo: 'Vikram Singh (Service Engineer)',
      description: '',
      expectedResolutionDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0]
    });
    setIsCreateTicketModalOpen(true);
  };

  const handleOpenRejectionModal = () => {
    const firstOrd = orders[0];
    const initialCust = cleanCustomerName(firstOrd?.customer || firstOrd?.company, 'Valued Customer');
    setRejectionForm({
      orderId: firstOrd?.id || '',
      customer: initialCust,
      stage: 'Incoming Quality Inspection',
      reason: '',
      actionRequired: 'Rework and Replacement'
    });
    setIsRejectionModalOpen(true);
  };

  const handleCreateTicketSubmit = async (e) => {
    e.preventDefault();
    if (!newTicketForm.title.trim()) {
      addToast('Ticket Title / Complaint statement is required.', 'error');
      return;
    }
    if (!newTicketForm.customer?.trim()) {
      addToast('Please select a customer account.', 'error');
      return;
    }

    try {
      await createTicket({
        title: newTicketForm.title.trim(),
        complaint: newTicketForm.title.trim(),
        customer: newTicketForm.customer.trim(),
        orderId: newTicketForm.orderId || undefined,
        priority: newTicketForm.priority,
        assignedTo: newTicketForm.assignedTo,
        description: newTicketForm.description.trim(),
        expectedResolutionDate: newTicketForm.expectedResolutionDate
      });
      setIsCreateTicketModalOpen(false);
      const defaultCust = customerOptions[0]?.name || '';
      setNewTicketForm({
        title: '',
        customer: defaultCust,
        orderId: '',
        priority: 'High',
        assignedTo: 'Vikram Singh (Service Engineer)',
        description: '',
        expectedResolutionDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0]
      });
      fetchServiceData();
    } catch (err) {
      addToast('Failed to create ticket: ' + (err.message || 'Unknown error'), 'error');
    }
  };

  const handleRejectionSubmit = async (e) => {
    e.preventDefault();
    if (!rejectionForm.reason.trim()) {
      addToast('Rejection reason is mandatory.', 'error');
      return;
    }

    try {
      await complaintApi.recordMaterialRejection({
        orderId: rejectionForm.orderId,
        stage: rejectionForm.stage,
        rejectedByType: 'Customer',
        customer: rejectionForm.customer,
        reason: rejectionForm.reason,
        actionRequired: rejectionForm.actionRequired
      });

      addCustomerHistory({
        customerId: rejectionForm.customer,
        event: 'Material Rejection Logged',
        details: `Material rejected for Order ${rejectionForm.orderId} at stage "${rejectionForm.stage}". Reason: "${rejectionForm.reason}". Action: ${rejectionForm.actionRequired}`
      });

      addToast(`Material rejection registered for Order ${rejectionForm.orderId}. Rejection log synced.`, 'warning');
      setIsRejectionModalOpen(false);
      setRejectionForm({
        orderId: orders[0]?.id || '',
        customer: orders[0]?.customer || '',
        stage: 'Incoming Quality Inspection',
        reason: '',
        actionRequired: 'Rework and Replacement'
      });
      refreshCrmData();
    } catch (err) {
      addToast('Error logging rejection: ' + (err.message || 'Network issue'), 'error');
    }
  };

  const handleDeleteTicket = async (e, row) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete ticket ${row.id}?`)) {
      await deleteTicket(row.id);
      fetchServiceData();
    }
  };

  const handleExportCSV = () => {
    let dataToExport = [];
    let filename = 'customer_service_tickets.csv';

    if (viewSection === 'TICKETS') {
      dataToExport = filteredTickets.map(t => ({
        Ticket_ID: t.id || t.ticket_id,
        Complaint: t.complaint || t.title || t.issue,
        Customer: t.customer || t.company,
        Order_Ref: t.orderId || 'Direct',
        Priority: t.priority,
        Assigned_To: t.assignedTo || t.assignedPerson,
        Status: t.status,
        Description: t.description || ''
      }));
      filename = 'customer_service_tickets.csv';
    } else if (viewSection === 'QUALITY_CALLS') {
      dataToExport = qualityCallsList.map(qc => ({
        Call_ID: qc.call_id || qc.id,
        Customer: cleanCustomerName(qc.customer_id || qc.customer || qc.customerName),
        Order_Ref: qc.order_id?.order_id || qc.order_id?.orderNumber || qc.orderId || 'Direct',
        Outcome: qc.result || (qc.quality_ok !== false && qc.quantity_ok !== false ? 'Happy Call' : 'Issue Reported'),
        Quality_OK: qc.quality_ok !== false ? 'YES' : 'NO',
        Quantity_OK: qc.quantity_ok !== false ? 'YES' : 'NO',
        Feedback: qc.feedback_remarks || qc.feedback || '',
        Date: new Date(qc.call_date || qc.createdAt || Date.now()).toLocaleDateString()
      }));
      filename = 'quality_calls_log.csv';
    } else if (viewSection === 'REJECTIONS') {
      dataToExport = rejectionsList.map(r => ({
        Rejection_ID: r.complaint_id || r.id,
        Issue: r.issue || r.title,
        Customer: cleanCustomerName(r.customer_id || r.customer || r.customerName),
        Order_Ref: r.order_id?.order_id || r.order_id?.orderNumber || r.orderId || 'Direct',
        Stage: r.stage || 'Inspection',
        Action_Required: r.action_required || r.actionRequired,
        Date: new Date(r.raised_date || r.createdAt || Date.now()).toLocaleDateString()
      }));
      filename = 'material_rejections_log.csv';
    }

    if (dataToExport.length === 0) {
      addToast('No records available to export.', 'warning');
      return;
    }

    const headers = Object.keys(dataToExport[0]).join(',');
    const rows = dataToExport.map(row =>
      Object.values(row)
        .map(val => `"${String(val ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast(`Exported ${dataToExport.length} records to ${filename}`, 'success');
  };

  // Filtered tickets
  const filteredTickets = useMemo(() => {
    return visibleTickets.filter(row => {
      // Tab filter
      if (activeTab === 'OPEN' && !['Open', 'Follow-up'].includes(row.status)) return false;
      if (activeTab === 'IN_PROGRESS' && !['In Progress', 'Resolution in Progress', 'Escalated'].includes(row.status)) return false;
      if (activeTab === 'RESOLVED' && !['Resolved', 'Closed'].includes(row.status)) return false;

      // Priority filter
      if (priorityFilter !== 'ALL' && row.priority !== priorityFilter) return false;

      // Search term
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const idMatch = (row.id || '').toLowerCase().includes(query);
        const compMatch = (row.complaint || row.title || row.issue || '').toLowerCase().includes(query);
        const custMatch = (row.customer || row.company || '').toLowerCase().includes(query);
        const ordMatch = (row.orderId || '').toLowerCase().includes(query);
        if (!idMatch && !compMatch && !custMatch && !ordMatch) return false;
      }

      return true;
    });
  }, [visibleTickets, activeTab, priorityFilter, searchTerm]);

  // Aggregate stats
  const totalCount = liveMetrics?.totalTickets ?? visibleTickets.length;
  const openCount = liveMetrics?.openTickets ?? visibleTickets.filter(t => ['Open', 'Follow-up'].includes(t.status)).length;
  const inProgressCount = liveMetrics?.inProgressTickets ?? visibleTickets.filter(t => ['In Progress', 'Resolution in Progress', 'Escalated'].includes(t.status)).length;
  const resolvedCount = liveMetrics?.resolvedTickets ?? visibleTickets.filter(t => ['Resolved', 'Closed'].includes(t.status)).length;

  const columns = [
    {
      key: 'id',
      label: 'Ticket ID & Complaint',
      sortable: true,
      width: '32%',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 13.5 }}>
            {row.id} — {row.complaint || row.title || row.issue}
          </div>
          <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2, lineClamp: 2, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {row.description || 'Customer logged service request for quality/spec verification.'}
          </div>
        </div>
      )
    },
    {
      key: 'customer',
      label: 'Customer & Order',
      sortable: true,
      width: '24%',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0f172a' }}>{row.customer || row.company}</div>
          <div style={{ fontSize: 11.5, color: '#64748b' }}>Order Ref: <b>{row.orderId || 'Direct'}</b></div>
        </div>
      )
    },
    {
      key: 'priority',
      label: 'Priority',
      sortable: true,
      width: '12%',
      render: (row) => (
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            padding: '3px 8px',
            borderRadius: 5,
            backgroundColor: row.priority === 'High' || row.priority === 'Critical' ? '#fee2e2' : (row.priority === 'Low' ? '#f1f5f9' : '#fef3c7'),
            color: row.priority === 'High' || row.priority === 'Critical' ? '#dc2626' : (row.priority === 'Low' ? '#475569' : '#b45309')
          }}
        >
          {row.priority || 'Medium'}
        </span>
      )
    },
    {
      key: 'assignedTo',
      label: 'Assigned Resolver',
      sortable: true,
      width: '15%',
      render: (row) => (
        <span style={{ fontSize: 12, fontWeight: 600, color: '#334155' }}>
          {row.assignedTo || row.assignedPerson || 'Service Desk'}
        </span>
      )
    },
    {
      key: 'status',
      label: 'SLA Status',
      sortable: true,
      width: '14%',
      render: (row) => <CrmStatusBadge status={row.status} />
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      width: '16%',
      render: (row) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6, whiteSpace: 'nowrap' }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedTicketForDetail(row);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '6px 12px',
              borderRadius: 6,
              border: '1px solid #c0d8ec',
              backgroundColor: '#edf5fb',
              color: '#2E6FA0',
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              lineHeight: 1.2
            }}
            onMouseEnter={e => e.currentTarget.style.backgroundColor = '#e0effa'}
            onMouseLeave={e => e.currentTarget.style.backgroundColor = '#edf5fb'}
          >
            View / Resolve
          </button>
          {hasPermission('service', 'delete') && (
            <button
              type="button"
              title="Delete Ticket"
              onClick={(e) => handleDeleteTicket(e, row)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '6px 8px',
                borderRadius: 6,
                border: '1px solid #fee2e2',
                backgroundColor: '#fff5f5',
                color: '#ef4444',
                cursor: 'pointer',
                flexShrink: 0
              }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = '#fee2e2'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = '#fff5f5'}
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      )
    }
  ];

  const qualityCallColumns = [
    {
      key: 'call_id',
      label: 'Call ID & Outcome',
      sortable: true,
      width: '25%',
      render: (row) => {
        const happy = row.result === 'Happy Call' || (row.quality_ok !== false && row.quantity_ok !== false);
        return (
          <div>
            <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>{row.call_id || row.id || `QC-${String(row._id || '').slice(-4).toUpperCase()}`}</span>
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 800,
                  padding: '2px 7px',
                  borderRadius: 5,
                  backgroundColor: happy ? '#ecfdf5' : '#fef2f2',
                  color: happy ? '#047857' : '#dc2626',
                  border: `1px solid ${happy ? '#a7f3d0' : '#fecaca'}`
                }}
              >
                {happy ? '✓ Happy Call' : '⚠ Issue Reported'}
              </span>
            </div>
            <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
              Date: <b>{new Date(row.call_date || row.createdAt || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</b>
            </div>
          </div>
        );
      }
    },
    {
      key: 'customer',
      label: 'Customer Account & Order Ref',
      sortable: true,
      width: '30%',
      render: (row) => {
        const custName = cleanCustomerName(row.customer_id || row.customer || row.customerName, 'Valued Customer');
        const ordRef = row.order_id?.order_id || row.order_id?.orderNumber || row.orderId || 'Direct';
        return (
          <div>
            <div style={{ fontWeight: 700, color: '#0f172a' }}>{custName}</div>
            <div style={{ fontSize: 11.5, color: '#64748b' }}>Order Ref: <b>{ordRef}</b></div>
          </div>
        );
      }
    },
    {
      key: 'checks',
      label: 'Quality & Quantity Check',
      sortable: false,
      width: '20%',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 4, backgroundColor: row.quality_ok !== false ? '#eff6ff' : '#fef2f2', color: row.quality_ok !== false ? '#1d4ed8' : '#dc2626', border: `1px solid ${row.quality_ok !== false ? '#bfdbfe' : '#fecaca'}` }}>
            Quality: {row.quality_ok !== false ? 'OK' : 'NOK'}
          </span>
          <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 4, backgroundColor: row.quantity_ok !== false ? '#eff6ff' : '#fef2f2', color: row.quantity_ok !== false ? '#1d4ed8' : '#dc2626', border: `1px solid ${row.quantity_ok !== false ? '#bfdbfe' : '#fecaca'}` }}>
            Quantity: {row.quantity_ok !== false ? 'OK' : 'NOK'}
          </span>
        </div>
      )
    },
    {
      key: 'feedback',
      label: 'Customer Feedback / Remarks',
      sortable: false,
      width: '25%',
      render: (row) => (
        <div style={{ fontSize: 12, color: '#334155' }}>
          {row.feedback_remarks || row.feedback || row.remarks || 'Customer confirmed post-dispatch satisfaction.'}
        </div>
      )
    }
  ];

  const rejectionColumns = [
    {
      key: 'rejection_id',
      label: 'Rejection ID & Issue',
      sortable: true,
      width: '30%',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 800, color: '#dc2626', fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>{row.complaint_id || row.id || `REJ-${String(row._id || '').slice(-4).toUpperCase()}`}</span>
            <span style={{ fontSize: 10.5, fontWeight: 800, padding: '2px 7px', borderRadius: 5, backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>
              Material Rejected
            </span>
          </div>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', marginTop: 3 }}>
            {row.issue || row.title}
          </div>
        </div>
      )
    },
    {
      key: 'customer',
      label: 'Customer & Order Ref',
      sortable: true,
      width: '25%',
      render: (row) => {
        const custName = cleanCustomerName(row.customer_id || row.customer || row.customerName, 'Valued Customer');
        const ordRef = row.order_id?.order_id || row.order_id?.orderNumber || row.orderId || 'Direct';
        return (
          <div>
            <div style={{ fontWeight: 700, color: '#0f172a' }}>{custName}</div>
            <div style={{ fontSize: 11.5, color: '#64748b' }}>Order Ref: <b>{ordRef}</b></div>
          </div>
        );
      }
    },
    {
      key: 'stage_action',
      label: 'Stage & Required Action',
      sortable: true,
      width: '25%',
      render: (row) => (
        <div>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#b45309' }}>
            {row.stage || 'Quality Inspection'}
          </div>
          <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>
            Action: <b>{row.action_required || row.actionRequired || 'Rework & Replacement'}</b>
          </div>
        </div>
      )
    },
    {
      key: 'date',
      label: 'Logged Date',
      sortable: true,
      width: '20%',
      render: (row) => (
        <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>
          {new Date(row.raised_date || row.createdAt || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </div>
      )
    }
  ];

  const inputStyle = {
    width: '100%',
    padding: '8px 12px',
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    fontSize: 13,
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      
      {/* Header with Title and Action Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h1 style={{ fontSize: 21, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
              Customer Service & Quality Governance
            </h1>
            <button
              type="button"
              onClick={fetchServiceData}
              title="Refresh Data from Backend"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#64748b',
                display: 'flex',
                alignItems: 'center',
                padding: 4
              }}
            >
              <RefreshCw size={15} className={isLoadingBackend ? 'spin' : ''} />
            </button>
          </div>
          <p style={{ fontSize: 13, color: '#64748b', margin: '3px 0 0' }}>
            Live complaint ticketing, mandatory post-dispatch quality check-ins, and material rejection audit logs
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {/* Create Service Ticket Button */}
          {hasPermission('service', 'create') && (
            <button
              type="button"
              onClick={() => setIsCreateTicketModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 8,
                backgroundColor: '#2E6FA0',
                color: '#ffffff',
                border: 'none',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(46,111,160,0.25)'
              }}
            >
              <Plus size={15} />
              <span>+ Log Service Ticket</span>
            </button>
          )}

          {/* Post-Dispatch Quality Call Button */}
          {hasPermission('service', 'create') && (
            <button
              type="button"
              onClick={() => setIsQualityCallModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 8,
                backgroundColor: '#ecfdf5',
                color: '#059669',
                border: '1px solid #a7f3d0',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <PhoneCall size={14} />
              <span>Post-Dispatch Quality Call</span>
            </button>
          )}

          {/* Reject Material UI */}
          {hasPermission('service', 'create') && (
            <button
              type="button"
              onClick={() => setIsRejectionModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 8,
                backgroundColor: '#fee2e2',
                color: '#dc2626',
                border: '1px solid #fecaca',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <AlertTriangle size={14} />
              <span>Reject Material</span>
            </button>
          )}

          {/* Export CSV Button (Top Row) */}
          <button
            type="button"
            onClick={handleExportCSV}
            title="Export current view to CSV"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              borderRadius: 8,
              backgroundColor: '#ffffff',
              color: '#334155',
              border: '1px solid #cbd5e1',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.borderColor = '#94a3b8'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
          >
            <Download size={14} color="#2E6FA0" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Real-time Customer Service Metrics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        {/* Total Tickets */}
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Tickets</span>
            <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#edf5fb', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2E6FA0' }}>
              <LifeBuoy size={16} />
            </div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginTop: 8 }}>
            {totalCount}
          </div>
          <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
            All registered support tickets
          </div>
        </div>

        {/* Open / Pending */}
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Open & Triage</span>
            <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#b45309' }}>
              <Clock size={16} />
            </div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#b45309', marginTop: 8 }}>
            {openCount}
          </div>
          <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
            Awaiting triage or technician allocation
          </div>
        </div>

        {/* In Progress */}
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>In Investigation</span>
            <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0369a1' }}>
              <TrendingUp size={16} />
            </div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0369a1', marginTop: 8 }}>
            {inProgressCount}
          </div>
          <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
            Active diagnosis & technical resolution
          </div>
        </div>

        {/* Resolved / Closed */}
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Resolved / Closed</span>
            <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669' }}>
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#059669', marginTop: 8 }}>
            {resolvedCount}
          </div>
          <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
            Flawless resolution & verified satisfaction
          </div>
        </div>
      </div>

      {/* Main View Section Tabs: Tickets | Post-Dispatch Quality Calls | Material Rejections */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '2px solid #e2e8f0', paddingBottom: 2 }}>
        <button
          type="button"
          onClick={() => setViewSection('TICKETS')}
          style={{
            padding: '8px 16px',
            fontSize: 13,
            fontWeight: 800,
            color: viewSection === 'TICKETS' ? '#2E6FA0' : '#64748b',
            borderBottom: viewSection === 'TICKETS' ? '3px solid #2E6FA0' : '3px solid transparent',
            backgroundColor: 'transparent',
            borderTop: 'none',
            borderLeft: 'none',
            borderRight: 'none',
            cursor: 'pointer',
            marginBottom: -2
          }}
        >
          Support Tickets ({visibleTickets.length})
        </button>
        <button
          type="button"
          onClick={() => setViewSection('QUALITY_CALLS')}
          style={{
            padding: '8px 16px',
            fontSize: 13,
            fontWeight: 800,
            color: viewSection === 'QUALITY_CALLS' ? '#059669' : '#64748b',
            borderBottom: viewSection === 'QUALITY_CALLS' ? '3px solid #059669' : '3px solid transparent',
            backgroundColor: 'transparent',
            borderTop: 'none',
            borderLeft: 'none',
            borderRight: 'none',
            cursor: 'pointer',
            marginBottom: -2
          }}
        >
          Post-Dispatch Quality Calls Log ({qualityCallsList.length})
        </button>
        <button
          type="button"
          onClick={() => setViewSection('REJECTIONS')}
          style={{
            padding: '8px 16px',
            fontSize: 13,
            fontWeight: 800,
            color: viewSection === 'REJECTIONS' ? '#dc2626' : '#64748b',
            borderBottom: viewSection === 'REJECTIONS' ? '3px solid #dc2626' : '3px solid transparent',
            backgroundColor: 'transparent',
            borderTop: 'none',
            borderLeft: 'none',
            borderRight: 'none',
            cursor: 'pointer',
            marginBottom: -2
          }}
        >
          Material Rejections Audit Log ({rejectionsList.length})
        </button>
      </div>

      {/* Filter and Tab Bar (for Tickets view) */}
      {viewSection === 'TICKETS' && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, backgroundColor: '#ffffff', padding: '10px 14px', borderRadius: 10, border: '1px solid #e2e8f0' }}>
          
          {/* Status Tabs */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'ALL', label: `All Tickets (${visibleTickets.length})` },
              { id: 'OPEN', label: `Open (${openCount})` },
              { id: 'IN_PROGRESS', label: `In Progress (${inProgressCount})` },
              { id: 'RESOLVED', label: `Resolved (${resolvedCount})` }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 7,
                  border: activeTab === tab.id ? '1px solid #2E6FA0' : '1px solid #e2e8f0',
                  backgroundColor: activeTab === tab.id ? '#edf5fb' : '#ffffff',
                  color: activeTab === tab.id ? '#2E6FA0' : '#475569',
                  fontSize: 12,
                  fontWeight: activeTab === tab.id ? 700 : 500,
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Priority Filter & Search Bar - Side by Side */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'nowrap', flexShrink: 0 }}>
            <select
              value={priorityFilter}
              onChange={e => setPriorityFilter(e.target.value)}
              style={{
                height: 36,
                padding: '0 12px',
                borderRadius: 7,
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                fontSize: 12.5,
                fontWeight: 600,
                color: '#334155',
                cursor: 'pointer',
                outline: 'none',
                minWidth: 130,
                boxSizing: 'border-box'
              }}
            >
              <option value="ALL">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <div style={{ position: 'relative', width: 230, flexShrink: 0 }}>
              <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
              <input
                type="text"
                placeholder="Search tickets..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  height: 36,
                  padding: '0 10px 0 32px',
                  borderRadius: 7,
                  border: '1px solid #cbd5e1',
                  fontSize: 12.5,
                  color: '#0f172a',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Render Tables Based on Selected View Section */}
      {viewSection === 'TICKETS' && (
        <CrmDataTable
          columns={columns}
          data={filteredTickets}
          onRowClick={(row) => setSelectedTicketForDetail(row)}
          showSearch={false}
          emptyMessage="No customer service tickets match the criteria."
        />
      )}

      {viewSection === 'QUALITY_CALLS' && (
        <CrmDataTable
          columns={qualityCallColumns}
          data={qualityCallsList}
          showSearch={true}
          searchPlaceholder="Search quality calls..."
          emptyMessage="No post-dispatch quality calls logged yet. Click '+ Post-Dispatch Quality Call' above to log one."
        />
      )}

      {viewSection === 'REJECTIONS' && (
        <CrmDataTable
          columns={rejectionColumns}
          data={rejectionsList}
          showSearch={true}
          searchPlaceholder="Search material rejections..."
          emptyMessage="No material rejections logged yet. Click 'Reject Material' above to log a rejection."
        />
      )}

      {/* Ticket Detail / Resolution Modal */}
      {selectedTicketForDetail && (
        <TicketDetailModal
          isOpen={Boolean(selectedTicketForDetail)}
          onClose={() => {
            setSelectedTicketForDetail(null);
            fetchServiceData();
          }}
          ticket={selectedTicketForDetail}
        />
      )}

      {/* Quality Call Modal */}
      <QualityCallModal
        isOpen={isQualityCallModalOpen}
        onClose={() => {
          setIsQualityCallModalOpen(false);
          fetchServiceData();
        }}
      />

      {/* Create Ticket Modal */}
      <CrmModal
        isOpen={isCreateTicketModalOpen}
        onClose={() => setIsCreateTicketModalOpen(false)}
        title="Log Customer Service & Spec Ticket"
        maxWidth={580}
      >
        <form onSubmit={handleCreateTicketSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4, textTransform: 'uppercase' }}>
              Issue / Complaint Statement *
            </label>
            <input
              required
              type="text"
              placeholder="e.g. Barrel thermocouple temperature fluctuation"
              value={newTicketForm.title}
              onChange={e => setNewTicketForm({ ...newTicketForm, title: e.target.value })}
              style={inputStyle}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4, textTransform: 'uppercase' }}>
                Customer Account *
              </label>
              <select
                required
                value={newTicketForm.customer}
                onChange={e => {
                  const selCustomer = e.target.value;
                  const matchingOrd = (orders || []).find(o => cleanCustomerName(o.customer || o.company, '').toLowerCase() === selCustomer.toLowerCase());
                  setNewTicketForm(prev => ({
                    ...prev,
                    customer: selCustomer,
                    orderId: matchingOrd ? matchingOrd.id : ''
                  }));
                }}
                style={{ ...inputStyle, cursor: 'pointer' }}
              >
                <option value="">-- Select Customer Account --</option>
                {customerOptions.map(c => (
                  <option key={c.id || c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4, textTransform: 'uppercase' }}>
                Linked Order Ref (Optional)
              </label>
              <select
                value={newTicketForm.orderId}
                onChange={e => {
                  const selOrdId = e.target.value;
                  const selOrd = (orders || []).find(o => o.id === selOrdId);
                  const ordCust = selOrd ? cleanCustomerName(selOrd.customer || selOrd.company, '') : '';
                  setNewTicketForm(prev => ({
                    ...prev,
                    orderId: selOrdId,
                    customer: ordCust || prev.customer
                  }));
                }}
                style={{ ...inputStyle, cursor: 'pointer' }}
              >
                <option value="">-- No Specific Order --</option>
                {availableOrders.map(o => (
                  <option key={o.id} value={o.id}>
                    {o.id} — {cleanCustomerName(o.customer || o.company, 'Customer')}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4, textTransform: 'uppercase' }}>
                Priority *
              </label>
              <select
                value={newTicketForm.priority}
                onChange={e => setNewTicketForm({ ...newTicketForm, priority: e.target.value })}
                style={{ ...inputStyle, cursor: 'pointer' }}
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4, textTransform: 'uppercase' }}>
                Assigned Resolver *
              </label>
              <input
                type="text"
                placeholder="Engineer or technician name"
                value={newTicketForm.assignedTo}
                onChange={e => setNewTicketForm({ ...newTicketForm, assignedTo: e.target.value })}
                style={inputStyle}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4, textTransform: 'uppercase' }}>
              Problem Description & Initial Diagnostics
            </label>
            <textarea
              rows={3}
              placeholder="Provide exact machine zone, variance readings, or client feedback..."
              value={newTicketForm.description}
              onChange={e => setNewTicketForm({ ...newTicketForm, description: e.target.value })}
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
            <button
              type="button"
              onClick={() => setIsCreateTicketModalOpen(false)}
              style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontSize: 13, fontWeight: 600, color: '#475569', cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{ padding: '8px 20px', borderRadius: 8, border: 'none', backgroundColor: '#2E6FA0', color: '#ffffff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
            >
              Create Service Ticket
            </button>
          </div>
        </form>
      </CrmModal>

      {/* Material Rejection Modal */}
      <CrmModal isOpen={isRejectionModalOpen} onClose={() => setIsRejectionModalOpen(false)} title="Formal Material Rejection Record" maxWidth={560}>
        <form onSubmit={handleRejectionSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4, textTransform: 'uppercase' }}>
              Select Impacted Order *
            </label>
            <select
              value={rejectionForm.orderId}
              onChange={e => {
                const order = orders.find(o => o.id === e.target.value);
                setRejectionForm({
                  ...rejectionForm,
                  orderId: e.target.value,
                  customer: order?.customer || rejectionForm.customer
                });
              }}
              style={{ ...inputStyle, cursor: 'pointer' }}
            >
              {orders.map(o => (
                <option key={o.id} value={o.id}>{o.id} — {o.customer}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4, textTransform: 'uppercase' }}>
              Inspection Stage *
            </label>
            <select
              value={rejectionForm.stage}
              onChange={e => setRejectionForm({ ...rejectionForm, stage: e.target.value })}
              style={{ ...inputStyle, cursor: 'pointer' }}
            >
              <option value="Incoming Quality Inspection">Incoming Quality Inspection</option>
              <option value="In-Process Production Defect">In-Process Production Defect</option>
              <option value="Post-Dispatch Customer Site Rejection">Post-Dispatch Customer Site Rejection</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4, textTransform: 'uppercase' }}>
              Reason for Rejection *
            </label>
            <textarea
              required
              rows={3}
              placeholder="Dimensional mismatch, metallurgical hardness variance, seal leakage..."
              value={rejectionForm.reason}
              onChange={e => setRejectionForm({ ...rejectionForm, reason: e.target.value })}
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4, textTransform: 'uppercase' }}>
              Corrective Action Mandate
            </label>
            <select
              value={rejectionForm.actionRequired}
              onChange={e => setRejectionForm({ ...rejectionForm, actionRequired: e.target.value })}
              style={{ ...inputStyle, cursor: 'pointer' }}
            >
              <option value="Rework and Replacement">Rework and Replacement</option>
              <option value="Commercial Credit Note Issued">Commercial Credit Note Issued</option>
              <option value="Engineering Tolerance Concession">Engineering Tolerance Concession</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
            <button
              type="button"
              onClick={() => setIsRejectionModalOpen(false)}
              style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontSize: 13, fontWeight: 600, color: '#475569', cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{ padding: '8px 20px', borderRadius: 8, border: 'none', backgroundColor: '#dc2626', color: '#ffffff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
            >
              Log Formal Rejection
            </button>
          </div>
        </form>
      </CrmModal>

    </div>
  );
};

export default CrmCustomerService;
