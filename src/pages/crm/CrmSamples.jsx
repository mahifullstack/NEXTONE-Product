import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useCrm } from '../../context/CrmContext.jsx';
import { sampleApi } from '../../api/sampleApi.js';
import { CrmDataTable } from '../../components/crm/common/CrmDataTable.jsx';
import { CrmStatusBadge } from '../../components/crm/common/CrmStatusBadge.jsx';
import { CrmModal } from '../../components/crm/common/CrmModal.jsx';
import { CrmConfirmDialog } from '../../components/crm/common/CrmConfirmDialog.jsx';
import { SampleDetailModal } from '../../components/crm/samples/SampleDetailModal.jsx';
import { DispatchSampleModal } from '../../components/crm/samples/DispatchSampleModal.jsx';
import { EditSampleModal } from '../../components/crm/samples/EditSampleModal.jsx';
import { SampleTestResultModal } from '../../components/crm/samples/SampleTestResultModal.jsx';
import {
  Plus, Package, Send, Trash2, CheckCircle2, XCircle,
  RefreshCw, AlertCircle, Loader2, Truck, Eye, Edit3, PackageCheck
} from 'lucide-react';

const createEmptyProduct = () => ({
  product: '',
  quantity: 1,
  specification: '',
  notes: ''
});

export const CrmSamples = () => {
  const { leads, addToast, hasPermission } = useCrm();

  const [samplesList, setSamplesList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Detail Modal state
  const [selectedSampleForDetail, setSelectedSampleForDetail] = useState(null);

  // Edit Modal state
  const [editModal, setEditModal] = useState({
    isOpen: false,
    sample: null
  });

  // Dispatch Modal state
  const [dispatchModal, setDispatchModal] = useState({
    isOpen: false,
    sample: null
  });

  // Test Evaluation Result Modal state (SUCCESS -> Done, FAIL -> Rejected)
  const [testModal, setTestModal] = useState({
    isOpen: false,
    sample: null,
    mode: 'Done'
  });

  // Create Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    customer: '',
    leadId: '',
    items: [createEmptyProduct()],
    notes: ''
  });

  // Delete Dialog state
  const [deleteDialog, setDeleteDialog] = useState({
    isOpen: false,
    sample: null,
    isLoading: false
  });

  // Fetch all sample requests from live backend API
  const fetchSamples = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = {};
      if (statusFilter !== 'ALL') {
        params.status = statusFilter;
      }

      const res = await sampleApi.getAll(params);
      const rawList = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
          ? res
          : res?.samples || [];

      setSamplesList(rawList);
    } catch (err) {
      console.warn('Failed to fetch samples from backend, keeping cached records:', err);
      setError(err?.message || 'Failed to load sample requests.');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchSamples();
  }, [fetchSamples]);

  // Compute KPI Statistics matching the exact user flow:
  // Requested -> Dispatched -> Delivered -> Done (Success) | Rejected (Fail)
  const stats = useMemo(() => {
    const total = samplesList.length;
    let requested = 0;
    let dispatched = 0;
    let delivered = 0;
    let done = 0;
    let rejected = 0;

    samplesList.forEach(s => {
      const st = String(s.status || '').toLowerCase().trim();
      if (st === 'requested' || st === 'pending' || st === 'new') requested += 1;
      else if (st === 'dispatched' || st === 'shipped' || st === 'in transit') dispatched += 1;
      else if (st === 'delivered' || st === 'received') delivered += 1;
      else if (st === 'done' || st === 'approved' || st === 'confirmed') done += 1;
      else if (st === 'rejected' || st === 'fail' || st === 'failed' || st === 'cancelled') rejected += 1;
    });

    return { total, requested, dispatched, delivered, done, rejected };
  }, [samplesList]);

  // Filtered samples for display if status tab active
  const filteredSamples = useMemo(() => {
    if (statusFilter === 'ALL') return samplesList;
    const target = statusFilter.toLowerCase().trim();
    return samplesList.filter(s => {
      const st = String(s.status || '').toLowerCase().trim();
      if (target === 'requested') return st === 'requested' || st === 'pending' || st === 'new';
      if (target === 'dispatched') return st === 'dispatched' || st === 'shipped' || st === 'in transit';
      if (target === 'delivered') return st === 'delivered' || st === 'received';
      if (target === 'done') return st === 'done' || st === 'approved' || st === 'confirmed';
      if (target === 'rejected') return st === 'rejected' || st === 'fail' || st === 'failed' || st === 'cancelled';
      return st === target;
    });
  }, [samplesList, statusFilter]);

  const handleOpenModal = () => {
    const defaultLead = leads && leads.length > 0 ? leads[0] : null;
    const defaultComp = defaultLead ? (defaultLead.company || defaultLead.companyName || '') : '';
    const defaultLeadId = defaultLead ? String(defaultLead.id || defaultLead._id || '') : '';
    setForm({
      customer: defaultComp,
      leadId: defaultLeadId,
      items: [createEmptyProduct()],
      notes: ''
    });
    setIsModalOpen(true);
  };

  const handleAddProduct = () => {
    setForm(prev => ({
      ...prev,
      items: [...prev.items, createEmptyProduct()]
    }));
  };

  const handleRemoveProduct = (index) => {
    if (form.items.length <= 1) return;
    setForm(prev => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== index)
    }));
  };

  const handleProductChange = (index, field, value) => {
    setForm(prev => ({
      ...prev,
      items: prev.items.map((it, idx) => (idx === index ? { ...it, [field]: value } : it))
    }));
  };

  // 1. CREATE -> Initial Status: Requested
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.customer.trim()) {
      addToast?.('Customer / Lead Account is required.', 'error');
      return;
    }

    const validItems = form.items.filter(it => it.product && it.product.trim());
    if (validItems.length === 0) {
      addToast?.('Please enter at least one sample product.', 'error');
      return;
    }

    const formattedItems = validItems.map(it => ({
      product: it.product.trim(),
      quantity: Number(it.quantity) || 1,
      specification: (it.specification || '').trim(),
      notes: (it.notes || '').trim()
    }));

    const totalQty = formattedItems.reduce((sum, it) => sum + it.quantity, 0);
    const primaryProduct = formattedItems[0].product;

    setIsSubmitting(true);
    try {
      await sampleApi.create({
        customer: form.customer.trim(),
        customerName: form.customer.trim(),
        companyName: form.customer.trim(),
        customerId: form.leadId || undefined,
        customer_id: form.leadId || undefined,
        leadId: form.leadId || undefined,
        items: formattedItems,
        product: formattedItems.length > 1 ? `${primaryProduct} (+${formattedItems.length - 1} more)` : primaryProduct,
        quantity: totalQty,
        specification: formattedItems.map(it => it.specification).filter(Boolean).join(' | '),
        notes: form.notes.trim(),
        remarks: form.notes.trim(),
        status: 'Requested'
      });

      addToast?.(`Sample request created with status Requested!`, 'success');
      setIsModalOpen(false);
      await fetchSamples();
    } catch (err) {
      console.error('Failed to create sample request:', err);
      addToast?.(err?.message || 'Failed to create sample request.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 2. DISPATCH (Courier + Tracking) -> Status: Dispatched
  const handleConfirmDispatch = async ({ sample, courierPartner, trackingNumber, remarks }) => {
    const sId = sample.id || sample._id || sample.sample_no;
    const combinedRemarks = [remarks, courierPartner ? `Courier: ${courierPartner}` : '', trackingNumber ? `AWB: ${trackingNumber}` : ''].filter(Boolean).join(' | ');

    try {
      await sampleApi.updateStatus(sId, 'Dispatched', combinedRemarks, {
        courier_name: courierPartner,
        tracking_no: trackingNumber
      });
      addToast?.(`Sample marked as Dispatched via ${courierPartner || 'Courier'}!`, 'success');
      await fetchSamples();
    } catch (err) {
      console.error('Dispatch error:', err);
      addToast?.(err?.message || 'Failed to dispatch sample.', 'error');
      throw err;
    }
  };

  // 3. Customer receives sample -> Status: Delivered
  const handleMarkDelivered = async (sample) => {
    const sId = sample.id || sample._id || sample.sample_no;
    try {
      await sampleApi.updateStatus(sId, 'Delivered', 'Customer received the sample at site for trial testing');
      addToast?.(`Sample marked as Delivered to customer!`, 'success');
      await fetchSamples();
    } catch (err) {
      console.error('Mark delivered error:', err);
      addToast?.(err?.message || 'Failed to mark sample as Delivered.', 'error');
    }
  };

  // 4. Customer tests sample -> SUCCESS (Done) or FAIL (Rejected)
  const handleConfirmTestResult = async ({ sample, status, feedback }) => {
    const sId = sample.id || sample._id || sample.sample_no;
    try {
      await sampleApi.updateStatus(sId, status, feedback);
      if (status === 'Done') {
        addToast?.(`Sample testing SUCCESS — Marked as Done!`, 'success');
      } else {
        addToast?.(`Sample testing FAIL — Marked as Rejected.`, 'info');
      }
      await fetchSamples();
    } catch (err) {
      console.error('Test result update error:', err);
      addToast?.(err?.message || 'Failed to update sample test result.', 'error');
      throw err;
    }
  };

  const handleDeleteClick = (sample) => {
    setDeleteDialog({
      isOpen: true,
      sample,
      isLoading: false
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteDialog.sample) return;
    const s = deleteDialog.sample;
    const sId = s.id || s._id || s.sample_no;

    setDeleteDialog(prev => ({ ...prev, isLoading: true }));
    try {
      await sampleApi.delete(sId);
      addToast?.(`Sample request deleted successfully.`, 'info');
      setDeleteDialog({ isOpen: false, sample: null, isLoading: false });
      await fetchSamples();
    } catch (err) {
      addToast?.(err?.message || 'Failed to delete sample request.', 'error');
      setDeleteDialog(prev => ({ ...prev, isLoading: false }));
    }
  };

  // Helper to extract clean customer name
  const resolveCustomer = (row) => {
    if (!row) return 'Customer Account';

    const isValidName = (str) =>
      typeof str === 'string' &&
      str.trim() &&
      str.trim().toLowerCase() !== 'account' &&
      str.trim().toLowerCase() !== 'customer account' &&
      str.trim().toLowerCase() !== 'valued customer account' &&
      str.trim().toLowerCase() !== 'enterprise client' &&
      !str.match(/^[0-9a-fA-F]{24}$/);

    // 1. Direct fields
    if (isValidName(row.customer_name)) return row.customer_name.trim();
    if (isValidName(row.company_name)) return row.company_name.trim();
    if (isValidName(row.companyName)) return row.companyName.trim();
    if (isValidName(row.customerName)) return row.customerName.trim();
    if (isValidName(row.company)) return row.company.trim();
    if (isValidName(row.customer)) return row.customer.trim();

    // 2. Populated customer_id object
    if (row.customer_id && typeof row.customer_id === 'object') {
      const nested = row.customer_id.companyName || row.customer_id.company || row.customer_id.customerName || row.customer_id.name;
      if (isValidName(nested)) return nested.trim();
    }

    // 3. Populated customerId object
    if (row.customerId && typeof row.customerId === 'object') {
      const nested = row.customerId.companyName || row.customerId.company || row.customerId.customerName || row.customerId.name;
      if (isValidName(nested)) return nested.trim();
    }

    // 4. Match against leads list by ID
    const targetId = String(
      (typeof row.customer_id === 'object' ? row.customer_id?._id : row.customer_id) ||
      (typeof row.customerId === 'object' ? row.customerId?._id : row.customerId) ||
      row.leadId ||
      row.lead_id ||
      ''
    );

    if (targetId && leads && leads.length > 0) {
      const matched = leads.find(l => {
        const lid = String(l.id || l._id || '');
        return lid && lid === targetId;
      });
      if (matched && isValidName(matched.company || matched.companyName)) {
        return (matched.company || matched.companyName).trim();
      }
    }

    // 5. Fallback strings
    if (row.customer && typeof row.customer === 'string' && row.customer.trim()) {
      return row.customer.trim();
    }
    if (row.customerName && typeof row.customerName === 'string' && row.customerName.trim()) {
      return row.customerName.trim();
    }

    return 'Customer Account';
  };

  // Clean, simple Table Columns
  const columns = [
    {
      key: 'id',
      label: 'Sample ID',
      sortable: true,
      width: '14%',
      render: (row) => {
        const sampleNo = row.sample_no || row.sampleNo || row.id || (row._id ? `SMP-${String(row._id).slice(-4).toUpperCase()}` : 'SMP');
        return (
          <span
            onClick={() => setSelectedSampleForDetail(row)}
            style={{
              fontWeight: 700,
              color: '#2E6FA0',
              cursor: 'pointer',
              fontSize: 13
            }}
            title="Click to view full details"
          >
            {sampleNo}
          </span>
        );
      }
    },
    {
      key: 'customer',
      label: 'Customer',
      sortable: true,
      width: '23%',
      render: (row) => {
        const custName = resolveCustomer(row);
        const dateStr = row.requestedDate || row.createdAt || row.date;
        const matchedLead = leads?.find(l => {
          const lId = String(l.id || l._id || '');
          return lId && (lId === String(row.customerId || '') || lId === String(row.leadId || ''));
        });

        return (
          <div onClick={() => setSelectedSampleForDetail(row)} style={{ cursor: 'pointer' }}>
            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13.5 }}>
              {custName}
            </div>
            <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
              {dateStr ? new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Today'}
              {matchedLead?.area ? ` • ${matchedLead.area}` : ''}
            </div>
          </div>
        );
      }
    },
    {
      key: 'products',
      label: 'Products & Specifications',
      sortable: false,
      width: '28%',
      render: (row) => {
        const rawItems = Array.isArray(row.items) && row.items.length > 0
          ? row.items
          : [{
            product: row.product || row.item || row.name || 'Sample Product',
            quantity: row.quantity ?? row.qty ?? 1,
            specification: row.specification || ''
          }];

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {rawItems.map((it, idx) => (
              <div key={idx} style={{ fontSize: 12.5, lineHeight: 1.35 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 700, color: '#0f172a' }}>
                    {it.product || it.name || it.item || 'Sample Product'}
                  </span>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#2E6FA0' }}>
                    × {it.quantity ?? 1}
                  </span>
                </div>
                {it.specification ? (
                  <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 1 }}>
                    {it.specification}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        );
      }
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      width: '12%',
      render: (row) => {
        const currentStatus = String(row.status || 'Requested').trim();
        return (
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <CrmStatusBadge status={currentStatus} />
          </div>
        );
      }
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      width: '28%',
      render: (row) => {
        const currentStatus = String(row.status || 'Requested').trim().toLowerCase();

        return (
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: 5, flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
            {/* Step 1: When Requested -> Primary Action: DISPATCH */}
            {(currentStatus === 'requested' || currentStatus === 'pending') && (hasPermission('samples', 'edit') || hasPermission('samples', 'approve')) && (
              <button
                type="button"
                onClick={() => setDispatchModal({ isOpen: true, sample: row })}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  height: 28,
                  padding: '0 9px',
                  borderRadius: 6,
                  backgroundColor: '#2E6FA0',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  boxShadow: '0 1px 3px rgba(46,111,160,0.2)',
                  transition: 'background-color 0.15s ease'
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#235981'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#2E6FA0'; }}
                title="Dispatch Sample (Courier + Tracking)"
              >
                <Truck size={12} />
                <span>Dispatch</span>
              </button>
            )}

            {/* Step 2: When Dispatched -> Primary Action: MARK DELIVERED */}
            {(currentStatus === 'dispatched' || currentStatus === 'shipped') && (hasPermission('samples', 'edit') || hasPermission('samples', 'approve')) && (
              <button
                type="button"
                onClick={() => handleMarkDelivered(row)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  height: 28,
                  padding: '0 9px',
                  borderRadius: 6,
                  backgroundColor: '#0891b2',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  boxShadow: '0 1px 3px rgba(8,145,178,0.2)',
                  transition: 'background-color 0.15s ease'
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#0e7490'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#0891b2'; }}
                title="Mark as Delivered (Customer Received)"
              >
                <PackageCheck size={12} />
                <span>Delivered</span>
              </button>
            )}

            {/* Step 3: When Delivered -> Customer tests sample: Done or Reject */}
            {(currentStatus === 'delivered' || currentStatus === 'received') && (hasPermission('samples', 'edit') || hasPermission('samples', 'approve')) && (
              <>
                <button
                  type="button"
                  onClick={() => setTestModal({ isOpen: true, sample: row, mode: 'Done' })}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    height: 28,
                    padding: '0 8px',
                    borderRadius: 6,
                    backgroundColor: '#059669',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    boxShadow: '0 1px 3px rgba(5,150,105,0.2)',
                    transition: 'background-color 0.15s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#047857'; }}
                  onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#059669'; }}
                  title="Mark as Done (Test Succeeded)"
                >
                  <CheckCircle2 size={12} />
                  <span>Done</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTestModal({ isOpen: true, sample: row, mode: 'Rejected' })}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    height: 28,
                    padding: '0 8px',
                    borderRadius: 6,
                    backgroundColor: '#dc2626',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    boxShadow: '0 1px 3px rgba(220,38,38,0.2)',
                    transition: 'background-color 0.15s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#b91c1c'; }}
                  onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#dc2626'; }}
                  title="Reject Sample (Test Failed)"
                >
                  <XCircle size={12} />
                  <span>Reject</span>
                </button>
              </>
            )}

            {/* Edit Sample Button */}
            {hasPermission('samples', 'edit') && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditModal({ isOpen: true, sample: row });
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  height: 28,
                  padding: '0 8px',
                  borderRadius: 6,
                  border: '1px solid #fed7aa',
                  backgroundColor: '#fff7ed',
                  color: '#ea580c',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  transition: 'background-color 0.15s ease'
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#ffedd5'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#fff7ed'; }}
                title="Edit Sample Request"
              >
                <Edit3 size={12} />
                <span>Edit</span>
              </button>
            )}

            {/* Details Button */}
            <button
              type="button"
              onClick={() => setSelectedSampleForDetail(row)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                height: 28,
                padding: '0 8px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#475569',
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                transition: 'background-color 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
              title="View Sample Details"
            >
              <Eye size={12} />
              <span>Details</span>
            </button>

            {/* Delete Button */}
            <button
              type="button"
              onClick={() => handleDeleteClick(row)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: 28,
                width: 28,
                borderRadius: 6,
                border: '1px solid #fecaca',
                backgroundColor: '#fef2f2',
                color: '#dc2626',
                cursor: 'pointer',
                flexShrink: 0,
                transition: 'background-color 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#fee2e2'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#fef2f2'; }}
              title="Delete Sample Request"
            >
              <Trash2 size={13} />
            </button>
          </div>
        );
      }
    }
  ];

  const inputStyle = {
    width: '100%',
    padding: '8px 11px',
    borderRadius: 6,
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    fontSize: 12.5,
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box'
  };

  const labelStyle = {
    display: 'block',
    fontSize: 11,
    fontWeight: 700,
    color: '#475569',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: '0.03em'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <style>{`
        @media (max-width: 640px) {
          .crm-samples-header-actions {
            width: 100% !important;
            display: flex !important;
            gap: 8px !important;
          }
          .crm-samples-header-actions button {
            flex: 1 !important;
            justify-content: center !important;
            padding: 8px 10px !important;
            font-size: 12px !important;
          }
          .crm-samples-filter-pills {
            overflow-x: auto !important;
            -webkit-overflow-scrolling: touch !important;
            width: 100% !important;
            flex-wrap: nowrap !important;
            padding-bottom: 4px !important;
            scrollbar-width: none !important;
          }
          .crm-samples-filter-pills::-webkit-scrollbar {
            display: none !important;
          }
        }
      `}</style>

      {/* Simple, Clean Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h1 style={{ fontSize: 21, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
              Sample Requests
            </h1>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#2E6FA0', backgroundColor: '#edf5fb', padding: '2px 8px', borderRadius: 12, border: '1px solid #c0d8ec' }}>
              {samplesList.length} Total
            </span>
          </div>
          <p style={{ fontSize: 13, color: '#64748b', margin: '3px 0 0' }}>
            Flow: Request Sample → Dispatch → Delivered → Tested: Done (Success) / Rejected (Fail)
          </p>
        </div>

        <div className="crm-samples-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={fetchSamples}
            disabled={isLoading}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 13px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: isLoading ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.15s ease'
            }}
            title="Refresh sample requests"
          >
            <RefreshCw size={13} style={{ animation: isLoading ? 'spin 1s linear infinite' : 'none' }} />
            <span>Refresh</span>
          </button>

          {hasPermission('samples', 'create') && (
            <button
              type="button"
              onClick={handleOpenModal}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 18px',
                borderRadius: 8,
                backgroundColor: '#2E6FA0',
                color: '#ffffff',
                border: 'none',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(46,111,160,0.25)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#245a84'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#2E6FA0'; }}
            >
              <Plus size={15} strokeWidth={2.4} />
              <span> Request Sample</span>
            </button>
          )}
        </div>
      </div>

      {/* Complete Lifecycle Status Filter Pills matching the requested diagram */}
      <div className="crm-samples-filter-pills" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {[
          { label: 'All Requests', value: 'ALL', count: stats.total },
          { label: 'Requested', value: 'Requested', count: stats.requested },
          { label: 'Dispatched', value: 'Dispatched', count: stats.dispatched },
          { label: 'Delivered', value: 'Delivered', count: stats.delivered },
          { label: 'Done (Success)', value: 'Done', count: stats.done },
          { label: 'Rejected (Fail)', value: 'Rejected', count: stats.rejected }
        ].map(tab => {
          const isActive = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '6px 14px',
                borderRadius: 20,
                fontSize: 12.5,
                fontWeight: isActive ? 700 : 500,
                cursor: 'pointer',
                backgroundColor: isActive ? '#2E6FA0' : '#ffffff',
                color: isActive ? '#ffffff' : '#475569',
                border: `1px solid ${isActive ? '#2E6FA0' : '#cbd5e1'}`,
                transition: 'all 0.15s ease',
                boxShadow: isActive ? '0 1px 3px rgba(46,111,160,0.2)' : 'none'
              }}
            >
              <span>{tab.label}</span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '1px 6px',
                  borderRadius: 10,
                  backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : '#f1f5f9',
                  color: isActive ? '#ffffff' : '#64748b'
                }}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Error alert if any */}
      {error && (
        <div style={{ padding: '10px 14px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: 7, display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626', fontSize: 12.5 }}>
          <AlertCircle size={15} />
          <span>{error}</span>
        </div>
      )}

      {/* Clean Data Table */}
      <CrmDataTable
        columns={columns}
        data={filteredSamples}
        onRowClick={(row) => setSelectedSampleForDetail(row)}
        searchPlaceholder="Search sample ID, customer, product..."
        emptyMessage="No sample requests recorded."
      />

      {/* Sample Detail Modal with Full Lifecycle Actions */}
      <SampleDetailModal
        isOpen={Boolean(selectedSampleForDetail)}
        onClose={() => setSelectedSampleForDetail(null)}
        sample={selectedSampleForDetail}
        onDispatch={(sample) => setDispatchModal({ isOpen: true, sample })}
        onMarkDelivered={handleMarkDelivered}
        onDone={(sample) => setTestModal({ isOpen: true, sample, mode: 'Done' })}
        onReject={(sample) => setTestModal({ isOpen: true, sample, mode: 'Rejected' })}
        onEdit={(sample) => {
          setSelectedSampleForDetail(null);
          setEditModal({ isOpen: true, sample });
        }}
      />

      {/* Edit Sample Request Modal */}
      <EditSampleModal
        isOpen={editModal.isOpen}
        onClose={() => setEditModal({ isOpen: false, sample: null })}
        sample={editModal.sample}
        onSaveSuccess={fetchSamples}
      />

      {/* Dispatch Logistics Modal (Courier + Tracking) */}
      <DispatchSampleModal
        isOpen={dispatchModal.isOpen}
        onClose={() => setDispatchModal({ isOpen: false, sample: null })}
        sample={dispatchModal.sample}
        onConfirm={handleConfirmDispatch}
      />

      {/* Sample Test Result Modal (Customer tests sample: SUCCESS -> Done | FAIL -> Rejected) */}
      <SampleTestResultModal
        isOpen={testModal.isOpen}
        onClose={() => setTestModal({ isOpen: false, sample: null, mode: 'Done' })}
        sample={testModal.sample}
        mode={testModal.mode}
        onConfirm={handleConfirmTestResult}
      />

      {/* Create Sample Request Modal - Clean and Simple */}
      <CrmModal isOpen={isModalOpen} onClose={() => !isSubmitting && setIsModalOpen(false)} title="Create Sample Request" maxWidth={560}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Select Customer */}
          <div>
            <label style={labelStyle}>
              Select Customer <span style={{ color: '#dc2626' }}>*</span>
            </label>
            {leads && leads.length > 0 ? (
              <select
                required
                value={form.leadId || ''}
                onChange={(e) => {
                  const selectedId = e.target.value;
                  const selectedLead = leads.find((l) => String(l.id || l._id) === String(selectedId));
                  const compName = selectedLead ? (selectedLead.company || selectedLead.companyName || '') : '';
                  setForm({
                    ...form,
                    customer: compName,
                    leadId: selectedId
                  });
                }}
                style={{ ...inputStyle, cursor: 'pointer' }}
              >
                <option value="">-- Select Customer / Lead --</option>
                {leads.map((l) => {
                  const leadId = String(l.id || l._id);
                  const compName = l.company || l.companyName || 'Unnamed Client';
                  return (
                    <option key={leadId} value={leadId}>
                      {compName} {l.area ? `(${l.area})` : ''}
                    </option>
                  );
                })}
              </select>
            ) : (
              <input
                type="text"
                required
                placeholder="e.g. Acme Industrial Corp Pvt Ltd"
                value={form.customer}
                onChange={(e) => setForm({ ...form, customer: e.target.value })}
                style={inputStyle}
              />
            )}
          </div>

          {/* Add Product, Quantity, Specification, Notes */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <label style={{ ...labelStyle, margin: 0 }}>
                Sample Items ({form.items.length})
              </label>

              <button
                type="button"
                onClick={handleAddProduct}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '3px 8px',
                  borderRadius: 5,
                  border: '1px solid #c0d8ec',
                  backgroundColor: '#edf5fb',
                  color: '#2E6FA0',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <Plus size={12} strokeWidth={2.4} />
                <span>Add Product</span>
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 280, overflowY: 'auto' }}>
              {form.items.map((it, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: 7,
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8
                  }}
                >
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px auto', gap: 8, alignItems: 'center' }}>
                    <div>
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 2 }}>
                        PRODUCT NAME
                      </span>
                      <input
                        type="text"
                        required
                        placeholder={`e.g. Epoxy Primer #${idx + 1}`}
                        value={it.product}
                        onChange={(e) => handleProductChange(idx, 'product', e.target.value)}
                        style={inputStyle}
                      />
                    </div>

                    <div>
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 2 }}>
                        QUANTITY
                      </span>
                      <input
                        type="number"
                        min="1"
                        placeholder="1"
                        value={it.quantity !== undefined && it.quantity !== null ? it.quantity : 1}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          let v = e.target.value;
                          if (v.length > 1 && v.startsWith('0')) {
                            v = v.replace(/^0+/, '') || '1';
                          }
                          handleProductChange(idx, 'quantity', v);
                        }}
                        onBlur={() => {
                          if (it.quantity === '' || isNaN(Number(it.quantity)) || Number(it.quantity) < 1) {
                            handleProductChange(idx, 'quantity', 1);
                          } else {
                            handleProductChange(idx, 'quantity', Math.max(1, parseInt(it.quantity, 10) || 1));
                          }
                        }}
                        style={inputStyle}
                      />
                    </div>

                    {form.items.length > 1 && (
                      <div style={{ paddingTop: 16 }}>
                        <button
                          type="button"
                          onClick={() => handleRemoveProduct(idx)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '7px 8px',
                            borderRadius: 6,
                            border: '1px solid #fecaca',
                            backgroundColor: '#fef2f2',
                            color: '#dc2626',
                            cursor: 'pointer'
                          }}
                          title="Remove item"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 2 }}>
                      SPECIFICATION
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. Shade RAL 7035, Gloss 75%, 50 micron DFT"
                      value={it.specification}
                      onChange={(e) => handleProductChange(idx, 'specification', e.target.value)}
                      style={{ ...inputStyle, fontSize: 11.5, backgroundColor: '#ffffff' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label style={labelStyle}>Notes</label>
            <textarea
              rows={2}
              placeholder="e.g. Urgent trial requirements, customer visiting site on Friday..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>

          {/* CREATE button */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4, borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              disabled={isSubmitting}
              style={{
                padding: '7px 15px',
                borderRadius: 7,
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                fontSize: 12.5,
                fontWeight: 600,
                color: '#64748b',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 22px',
                borderRadius: 7,
                border: 'none',
                backgroundColor: '#2E6FA0',
                color: '#ffffff',
                fontSize: 13,
                fontWeight: 800,
                cursor: isSubmitting ? 'wait' : 'pointer',
                boxShadow: '0 2px 6px rgba(46,111,160,0.25)',
                opacity: isSubmitting ? 0.7 : 1,
                letterSpacing: '0.02em'
              }}
            >
              {isSubmitting ? (
                <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
              ) : (
                <Send size={13} />
              )}
              <span>{isSubmitting ? 'CREATING...' : 'CREATE'}</span>
            </button>
          </div>
        </form>
      </CrmModal>

      {/* Delete Confirmation Dialog */}
      <CrmConfirmDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => !deleteDialog.isLoading && setDeleteDialog({ isOpen: false, sample: null, isLoading: false })}
        onConfirm={handleConfirmDelete}
        title="Delete Sample Request"
        itemName={deleteDialog.sample?.sample_no || deleteDialog.sample?.id || 'this sample request'}
        message={`Are you sure you want to delete this sample request? This action cannot be undone.`}
        confirmText="Delete Sample"
        cancelText="Cancel"
        type="danger"
        isLoading={deleteDialog.isLoading}
      />
    </div>
  );
};

export default CrmSamples;
