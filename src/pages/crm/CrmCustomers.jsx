import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { customerApi } from '../../api/customerApi.js';
import { useCrm } from '../../context/CrmContext.jsx';
import { CrmModal } from '../../components/crm/common/CrmModal.jsx';
import { CrmConfirmDialog } from '../../components/crm/common/CrmConfirmDialog.jsx';
import {
  Users, Building, Search, Plus, RefreshCw, Filter, Download,
  ExternalLink, Phone, Mail, MapPin, CheckCircle2, XCircle,
  FileText, ShoppingBag, CreditCard, Eye, Edit, Trash2, ArrowUpRight, Copy,
  Check, ShieldAlert, Sparkles, UserCheck, ChevronLeft, ChevronRight,
  Briefcase, Hash, Calendar, Tag, Upload, File, Sliders, ClipboardCheck,
  AlertCircle, Loader2, Paperclip, X
} from 'lucide-react';

const CATEGORIES = [
  'Corporate', 'Retail', 'Wholesale', 'Government', 'Dealer', 'Distributor', 'OEM', 'Other'
];

const PAYMENT_TERMS = [
  'Net 30', 'Net 15', 'Net 45', 'Net 60', 'Immediate', 'Advance', '100% Advance Against PI', '50% Advance, 50% on Delivery'
];

export const CrmCustomers = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToast, hasPermission } = useCrm();

  const [customers, setCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'ALL'); // 'ALL' | 'CONVERTED' | 'DIRECT'
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '');

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null && q !== undefined) {
      setSearchQuery(q);
    }
  }, [searchParams]);
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'Active' | 'Inactive'
  const [selectedCity, setSelectedCity] = useState('ALL');
  const [page, setPage] = useState(1);
  const [limit] = useState(12);

  // Modals state
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [customerDetailsLoading, setCustomerDetailsLoading] = useState(false);
  const [customerFullData, setCustomerFullData] = useState(null);
  const [detailTab, setDetailTab] = useState('overview');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formCustomer, setFormCustomer] = useState(null);
  const [isFormSubmitting, setIsFormSubmitting] = useState(false);

  const [deleteDialog, setDeleteDialog] = useState({
    isOpen: false,
    customer: null,
    isLoading: false
  });

  const [copiedCode, setCopiedCode] = useState(null);

  // Initial Fetch
  const fetchCustomers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await customerApi.getAll({
        page: 1,
        limit: 200,
        sortBy: 'createdAt',
        sortOrder: 'desc'
      });
      const data = res?.data || (Array.isArray(res) ? res : []);
      setCustomers(data);
    } catch (err) {
      console.error('Error fetching customers:', err);
      setError(err?.message || 'Failed to load customers');
      addToast(err?.message || 'Failed to load customers', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  // Copy helper
  const handleCopy = (text, id) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  // View Customer Details
  const handleViewCustomer = async (cust) => {
    setSelectedCustomer(cust);
    setDetailModalOpen(true);
    setDetailTab('overview');
    setCustomerDetailsLoading(true);
    try {
      const full = await customerApi.getById(cust._id || cust.id);
      setCustomerFullData(full || cust);
    } catch (err) {
      console.warn('Failed to load detailed customer record:', err);
      setCustomerFullData(cust);
    } finally {
      setCustomerDetailsLoading(false);
    }
  };

  // Status Toggle
  const handleToggleStatus = async (cust, e) => {
    if (e) e.stopPropagation();
    const newStatus = cust.status === 'Active' ? 'Inactive' : 'Active';
    const cId = cust._id || cust.id;

    // Optimistic update
    setCustomers(prev => prev.map(c => ((c._id || c.id) === cId ? { ...c, status: newStatus } : c)));

    try {
      await customerApi.updateStatus(cId, newStatus);
      addToast(`Customer ${cust.customerCode} is now ${newStatus}`, 'success');
      if (selectedCustomer && (selectedCustomer._id || selectedCustomer.id) === cId) {
        setSelectedCustomer(prev => ({ ...prev, status: newStatus }));
        setCustomerFullData(prev => prev ? ({ ...prev, status: newStatus }) : prev);
      }
    } catch (err) {
      console.error('Failed to update customer status:', err);
      addToast(err?.message || 'Failed to update status', 'error');
      fetchCustomers();
    }
  };

  // Delete Customer
  const handleConfirmDelete = async () => {
    if (!deleteDialog.customer) return;
    const cId = deleteDialog.customer._id || deleteDialog.customer.id;
    setDeleteDialog(prev => ({ ...prev, isLoading: true }));
    try {
      await customerApi.delete(cId);
      addToast(`Customer ${deleteDialog.customer.customerCode} deactivated successfully`, 'info');
      setDeleteDialog({ isOpen: false, customer: null, isLoading: false });
      if (detailModalOpen && (selectedCustomer?._id === cId || selectedCustomer?.id === cId)) {
        setDetailModalOpen(false);
      }
      await fetchCustomers();
    } catch (err) {
      console.error('Delete error:', err);
      addToast(err?.message || 'Failed to deactivate customer', 'error');
      setDeleteDialog(prev => ({ ...prev, isLoading: false }));
    }
  };

  // Unique Cities list
  const uniqueCities = useMemo(() => {
    const set = new Set();
    customers.forEach(c => {
      const city = c.billingAddress?.city || c.deliveryAddress?.city;
      if (city && city.trim()) set.add(city.trim());
    });
    return Array.from(set).sort();
  }, [customers]);

  // Tab Filtering & Counts
  const counts = useMemo(() => {
    let converted = 0;
    let direct = 0;
    let active = 0;
    customers.forEach(c => {
      const isConv = Boolean(c.leadId || c.originatingLeadId);
      if (isConv) converted++;
      else direct++;
      if (c.status === 'Active') active++;
    });
    return {
      total: customers.length,
      converted,
      direct,
      active
    };
  }, [customers]);

  // Filtered List
  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      const isConverted = Boolean(c.leadId || c.originatingLeadId);

      // Tab filter
      if (activeTab === 'CONVERTED' && !isConverted) return false;
      if (activeTab === 'DIRECT' && isConverted) return false;

      // Status filter
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;

      // City filter
      if (selectedCity !== 'ALL') {
        const city = (c.billingAddress?.city || c.deliveryAddress?.city || '').toLowerCase();
        if (city !== selectedCity.toLowerCase()) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const code = (c.customerCode || '').toLowerCase();
        const niltoneCode = (c.niltoneCode || '').toLowerCase();
        const comp = (c.companyName || '').toLowerCase();
        const name = (c.customerName || '').toLowerCase();
        const city = (c.billingAddress?.city || '').toLowerCase();
        const gst = (c.gstDetails?.gstNumber || '').toLowerCase();
        const contactMatch = (c.contactPersons || []).some(cp =>
          (cp.name || '').toLowerCase().includes(q) ||
          (cp.mobile || '').includes(q) ||
          (cp.email || '').toLowerCase().includes(q)
        );
        const leadMatch = c.leadId && (
          (c.leadId.companyName || '').toLowerCase().includes(q) ||
          (c.leadId.customerId || '').toLowerCase().includes(q)
        );

        if (
          !code.includes(q) &&
          !niltoneCode.includes(q) &&
          !comp.includes(q) &&
          !name.includes(q) &&
          !city.includes(q) &&
          !gst.includes(q) &&
          !contactMatch &&
          !leadMatch
        ) {
          return false;
        }
      }

      return true;
    });
  }, [customers, activeTab, statusFilter, selectedCity, searchQuery]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredCustomers.length / limit) || 1;
  const paginatedCustomers = useMemo(() => {
    const start = (page - 1) * limit;
    return filteredCustomers.slice(start, start + limit);
  }, [filteredCustomers, page, limit]);

  // Reset page when filter changes
  useEffect(() => {
    setPage(1);
  }, [activeTab, statusFilter, selectedCity, searchQuery]);

  // Export CSV
  const handleExportCSV = () => {
    if (!filteredCustomers.length) {
      addToast('No customer records to export', 'warning');
      return;
    }

    const headers = [
      'Customer Code', 'Niltone Code', 'Company Name', 'Customer Name',
      'Category', 'Status', 'Is Converted', 'Originating Lead ID',
      'Primary Contact Name', 'Primary Mobile', 'Primary Email',
      'City', 'State', 'GST Number', 'Created At'
    ];

    const rows = filteredCustomers.map(c => {
      const primaryContact = (c.contactPersons || []).find(cp => cp.isPrimary) || (c.contactPersons || [])[0] || {};
      const isConverted = Boolean(c.leadId || c.originatingLeadId);
      const leadCode = c.leadId?.customerId || (typeof c.leadId === 'string' ? c.leadId : '');
      return [
        `"${c.customerCode || ''}"`,
        `"${c.niltoneCode || ''}"`,
        `"${(c.companyName || '').replace(/"/g, '""')}"`,
        `"${(c.customerName || '').replace(/"/g, '""')}"`,
        `"${c.category || ''}"`,
        `"${c.status || ''}"`,
        `"${isConverted ? 'Yes' : 'No'}"`,
        `"${leadCode}"`,
        `"${(primaryContact.name || '').replace(/"/g, '""')}"`,
        `"${primaryContact.mobile || ''}"`,
        `"${primaryContact.email || ''}"`,
        `"${c.billingAddress?.city || ''}"`,
        `"${c.billingAddress?.state || ''}"`,
        `"${c.gstDetails?.gstNumber || ''}"`,
        `"${c.createdAt ? new Date(c.createdAt).toLocaleDateString() : ''}"`
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `customer_master_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('Customer list exported successfully', 'success');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* ── Responsive CSS Overrides ── */}
      <style>{`
        .crm-customer-page-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
        }
        .crm-cust-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .crm-cust-pills-container {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .crm-cust-filter-bar {
          background-color: #ffffff;
          border-radius: 10px;
          border: 1px solid #e2e8f0;
          padding: 10px 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
        }
        .crm-cust-filter-controls {
          display: flex;
          align-items: center;
          gap: 10px;
          flex: 1;
          min-width: 300px;
          flex-wrap: wrap;
        }
        .crm-cust-search-box {
          position: relative;
          flex: 1 1 340px;
          min-width: 260px;
          max-width: 540px;
        }
        .crm-cust-select-group {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .crm-cust-table-view {
          display: block;
        }
        .crm-cust-mobile-cards {
          display: none;
        }

        @media (max-width: 768px) {
          .crm-customer-page-header {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 10px !important;
          }
          .crm-cust-actions {
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            gap: 8px !important;
            width: 100% !important;
          }
          .crm-cust-actions .btn-new-cust {
            grid-column: span 2 !important;
            justify-content: center !important;
            padding: 10px 14px !important;
            font-size: 13px !important;
          }
          .crm-cust-actions .btn-sync,
          .crm-cust-actions .btn-export {
            justify-content: center !important;
            padding: 8px 10px !important;
            font-size: 12px !important;
            width: 100% !important;
          }
          .crm-cust-pills-container {
            overflow-x: auto !important;
            flex-wrap: nowrap !important;
            padding-bottom: 4px !important;
            -webkit-overflow-scrolling: touch !important;
            scrollbar-width: none !important;
          }
          .crm-cust-pills-container::-webkit-scrollbar {
            display: none !important;
          }
          .crm-cust-filter-bar {
            flex-direction: column !important;
            align-items: stretch !important;
            padding: 10px 12px !important;
            gap: 10px !important;
          }
          .crm-cust-filter-controls {
            flex-direction: column !important;
            align-items: stretch !important;
            min-width: 0 !important;
            width: 100% !important;
            gap: 8px !important;
          }
          .crm-cust-search-box {
            width: 100% !important;
            min-width: 0 !important;
            max-width: 100% !important;
            flex: none !important;
          }
          .crm-cust-select-group {
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            width: 100% !important;
            gap: 8px !important;
          }
          .crm-cust-select-group select {
            width: 100% !important;
            min-width: 0 !important;
            max-width: 100% !important;
          }
          .crm-cust-clear-btn {
            width: 100% !important;
            text-align: center !important;
            justify-content: center !important;
          }
          .crm-cust-table-view {
            display: none !important;
          }
          .crm-cust-mobile-cards {
            display: flex !important;
            flex-direction: column !important;
            gap: 10px !important;
          }
          .crm-cust-pagination {
            flex-direction: column !important;
            align-items: center !important;
            gap: 10px !important;
            text-align: center !important;
            padding: 12px 14px !important;
          }
        }
      `}</style>

      {/* ── 1. Page Header (Matching Leads Layout) ── */}
      <div className="crm-customer-page-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
            Customer Master
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0' }}>
            Manage commercial accounts and converted leads in one centralized directory.
          </p>
        </div>

        <div className="crm-cust-actions">
          <button
            type="button"
            className="btn-sync"
            onClick={fetchCustomers}
            disabled={isLoading}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 8,
              backgroundColor: '#ffffff',
              color: '#2E6FA0',
              border: '1px solid #c0d8ec',
              fontSize: 13,
              fontWeight: 700,
              cursor: isLoading ? 'not-allowed' : 'pointer',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#edf5fb'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
            title="Fetch latest customer records"
          >
            <RefreshCw size={13} style={{ animation: isLoading ? 'spin 1s linear infinite' : 'none' }} />
            <span>{isLoading ? 'Syncing...' : 'Sync Live'}</span>
          </button>

          {hasPermission('customers', 'export') && (
            <button
              type="button"
              className="btn-export"
              onClick={handleExportCSV}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 8,
                backgroundColor: '#ffffff',
                color: '#475569',
                border: '1px solid #cbd5e1',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
            >
              <Download size={13} />
              <span>Export CSV</span>
            </button>
          )}

          {hasPermission('customers', 'create') && (
            <button
              type="button"
              className="btn-new-cust"
              onClick={() => {
                setFormCustomer(null);
                setFormModalOpen(true);
              }}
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
                boxShadow: '0 2px 8px rgba(46,111,160,0.30)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#245a84'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#2E6FA0'; }}
            >
              <Plus size={15} strokeWidth={2.4} />
              <span>New Customer</span>
            </button>
          )}
        </div>
      </div>

      {/* ── 2. Type Filter Pills (Clean & Simple) ── */}
      <div className="crm-cust-pills-container">
        {[
          { key: 'ALL', label: 'All Customers', count: counts.total },
          { key: 'CONVERTED', label: 'Converted from Leads', count: counts.converted },
          { key: 'DIRECT', label: 'Direct Master', count: counts.direct },
        ].map(pill => {
          const isSelected = activeTab === pill.key;
          return (
            <button
              key={pill.key}
              type="button"
              onClick={() => setActiveTab(pill.key)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 13px',
                borderRadius: 99,
                fontSize: 12,
                fontWeight: isSelected ? 800 : 600,
                cursor: 'pointer',
                border: isSelected ? '1.5px solid #2E6FA0' : '1px solid #e2e8f0',
                backgroundColor: isSelected ? '#edf5fb' : '#ffffff',
                color: isSelected ? '#165384' : '#475569',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
                boxShadow: isSelected ? '0 1px 4px rgba(46,111,160,0.18)' : 'none'
              }}
            >
              <span>{pill.label}</span>
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 800,
                  padding: '1px 6px',
                  borderRadius: 99,
                  backgroundColor: isSelected ? '#2E6FA0' : '#f1f5f9',
                  color: isSelected ? '#ffffff' : '#64748b'
                }}
              >
                {pill.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── 3. Search & Filter Bar ── */}
      <div className="crm-cust-filter-bar">
        <div className="crm-cust-filter-controls">
          {/* Large, prominent Search Bar */}
          <div className="crm-cust-search-box">
            <Search
              size={15}
              color="#94a3b8"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            />
            <input
              type="text"
              placeholder="Search by company name, contact, phone, city, GST..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                height: 38,
                padding: '8px 12px 8px 36px',
                borderRadius: 7,
                border: '1.5px solid #cbd5e1',
                fontSize: 12.5,
                color: '#0f172a',
                outline: 'none',
                boxSizing: 'border-box',
                backgroundColor: '#ffffff'
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  padding: 2,
                  cursor: 'pointer',
                  color: '#94a3b8',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Compact Selects Group for Status and City */}
          <div className="crm-cust-select-group">
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{
              width: 125,
              minWidth: 115,
              maxWidth: 135,
              flexShrink: 0,
              height: 38,
              padding: '0 8px',
              borderRadius: 7,
              border: '1.5px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 12,
              fontWeight: 600,
              color: '#0f172a',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="ALL">All Status</option>
            <option value="Active">Active Only</option>
            <option value="Inactive">Inactive Only</option>
          </select>

          {/* Compact City Filter */}
          {uniqueCities.length > 0 && (
            <select
              value={selectedCity}
              onChange={e => setSelectedCity(e.target.value)}
              style={{
                width: 140,
                minWidth: 125,
                maxWidth: 160,
                flexShrink: 0,
                height: 38,
                padding: '0 8px',
                borderRadius: 7,
                border: '1.5px solid #cbd5e1',
                backgroundColor: '#ffffff',
                fontSize: 12,
                fontWeight: 600,
                color: '#0f172a',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="ALL">All Cities ({uniqueCities.length})</option>
              {uniqueCities.map(city => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          )}
          </div>

          {(searchQuery || statusFilter !== 'ALL' || selectedCity !== 'ALL' || activeTab !== 'ALL') && (
            <button
              type="button"
              className="crm-cust-clear-btn"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
                setSelectedCity('ALL');
                setActiveTab('ALL');
              }}
              style={{
                height: 38,
                padding: '0 12px',
                borderRadius: 7,
                border: '1px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                color: '#64748b',
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}
            >
              Clear Filters
            </button>
          )}
        </div>

        <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>
          Showing {filteredCustomers.length} of {counts.total} customers
        </div>
      </div>

      {/* ── 4. Main Customer Master Table ── */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 12,
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          boxShadow: '0 1px 4px rgba(0,0,0,0.03)'
        }}
      >
        <div className="crm-cust-table-view" style={{ overflowX: 'auto', width: '100%' }}>
          <table
            style={{
              minWidth: 960,
              width: '100%',
              borderCollapse: 'collapse',
              textAlign: 'left',
              fontSize: 12.5
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: '#f8fafc',
                  borderBottom: '1.5px solid #e2e8f0',
                  color: '#475569',
                  fontSize: 11.5,
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em'
                }}
              >
                <th style={{ padding: '12px 16px', width: '28%' }}>Company / Customer</th>
                <th style={{ padding: '12px 16px', width: '22%' }}>Primary Contact</th>
                <th style={{ padding: '12px 16px', width: '14%' }}>Location</th>
                <th style={{ padding: '12px 16px', width: '12%' }}>Source</th>
                <th style={{ padding: '12px 16px', width: '10%', textAlign: 'center' }}>Status</th>
                <th style={{ padding: '12px 16px', width: '14%', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} style={{ padding: '48px 16px', textAlign: 'center', color: '#64748b' }}>
                    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                      <RefreshCw size={24} color="#2E6FA0" style={{ animation: 'spin 1s linear infinite' }} />
                      <span style={{ fontSize: 13, fontWeight: 600 }}>Loading Customer Master records...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedCustomers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '56px 16px', textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                      <div
                        style={{
                          width: 50,
                          height: 50,
                          borderRadius: 25,
                          backgroundColor: '#f1f5f9',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#94a3b8'
                        }}
                      >
                        <Building size={26} />
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#1e293b' }}>
                        No customers match your criteria
                      </div>
                      <p style={{ margin: 0, fontSize: 12.5, color: '#64748b', maxWidth: 360 }}>
                        {searchQuery || statusFilter !== 'ALL' || selectedCity !== 'ALL' || activeTab !== 'ALL'
                          ? 'Try clearing or changing your filters to see more customer records.'
                          : 'No customers recorded yet. Convert a lead from the Leads Pipeline or click "New Customer" to register one.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedCustomers.map((cust, idx) => {
                  const isConverted = Boolean(cust.leadId || cust.originatingLeadId);
                  const primaryContact = (cust.contactPersons || []).find(cp => cp.isPrimary) || (cust.contactPersons || [])[0] || {};
                  const isActive = cust.status === 'Active';

                  return (
                    <tr
                      key={cust._id || cust.id || idx}
                      onClick={() => handleViewCustomer(cust)}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        cursor: 'pointer',
                        transition: 'background-color 0.12s ease'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                      onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
                    >
                      {/* 1. Company / Customer Name */}
                      <td style={{ padding: '12px 16px', verticalAlign: 'middle' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13.5, lineHeight: 1.3 }}>
                          {cust.companyName || cust.customerName || 'Unnamed Customer'}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3, flexWrap: 'wrap' }}>
                          {cust.gstDetails?.gstNumber && (
                            <span style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>
                              GST: {cust.gstDetails.gstNumber}
                            </span>
                          )}
                          {cust.category && (
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                color: '#475569',
                                backgroundColor: '#f1f5f9',
                                padding: '1px 6px',
                                borderRadius: 4,
                                border: '1px solid #e2e8f0'
                              }}
                            >
                              {cust.category}
                            </span>
                          )}
                          {cust.paymentTerms && (
                            <span style={{ fontSize: 10.5, color: '#94a3b8' }}>
                              · {cust.paymentTerms}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 2. Primary Contact */}
                      <td style={{ padding: '12px 16px', verticalAlign: 'middle' }}>
                        {primaryContact.name ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 12.5, whiteSpace: 'nowrap' }}>
                              {primaryContact.name}
                              {primaryContact.designation && (
                                <span style={{ fontSize: 11, color: '#64748b', marginLeft: 4, fontWeight: 400 }}>
                                  ({primaryContact.designation})
                                </span>
                              )}
                            </div>
                            {primaryContact.mobile && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: '#2E6FA0', whiteSpace: 'nowrap', fontWeight: 600 }}>
                                <Phone size={11} color="#2E6FA0" />
                                <span>{primaryContact.mobile}</span>
                              </div>
                            )}
                            {primaryContact.email && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#64748b', whiteSpace: 'nowrap' }}>
                                <Mail size={11} color="#64748b" />
                                <span>{primaryContact.email}</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: 11.5 }}>No contact assigned</span>
                        )}
                      </td>

                      {/* 3. Location (City / State) */}
                      <td style={{ padding: '12px 16px', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600, color: '#0f172a' }}>
                          <MapPin size={12} color="#2E6FA0" />
                          <span>{cust.billingAddress?.city || cust.deliveryAddress?.city || 'N/A'}</span>
                        </div>
                        {cust.billingAddress?.state && (
                          <div style={{ fontSize: 11, color: '#64748b', marginLeft: 17, marginTop: 1 }}>
                            {cust.billingAddress.state}
                          </div>
                        )}
                      </td>

                      {/* 4. Source / Type */}
                      <td style={{ padding: '12px 16px', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                        {isConverted ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              backgroundColor: '#ecfdf5',
                              color: '#059669',
                              border: '1px solid #a7f3d0',
                              fontSize: 11,
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: 99,
                              whiteSpace: 'nowrap'
                            }}
                          >
                            <UserCheck size={11} strokeWidth={2.4} />
                            Converted Lead
                          </span>
                        ) : (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              backgroundColor: '#f1f5f9',
                              color: '#64748b',
                              border: '1px solid #e2e8f0',
                              fontSize: 11,
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: 99,
                              whiteSpace: 'nowrap'
                            }}
                          >
                            Direct Master
                          </span>
                        )}
                      </td>

                      {/* 5. Status Toggle Badge */}
                      <td style={{ padding: '12px 16px', verticalAlign: 'middle', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          onClick={(e) => handleToggleStatus(cust, e)}
                          title={`Click to mark as ${isActive ? 'Inactive' : 'Active'}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '3px 10px',
                            borderRadius: 14,
                            fontSize: 11.5,
                            fontWeight: 700,
                            border: 'none',
                            cursor: 'pointer',
                            backgroundColor: isActive ? '#ecfdf5' : '#f1f5f9',
                            color: isActive ? '#059669' : '#64748b',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              backgroundColor: isActive ? '#10b981' : '#94a3b8'
                            }}
                          />
                          <span>{cust.status || 'Active'}</span>
                        </button>
                      </td>

                      {/* 6. Actions */}
                      <td style={{ padding: '12px 16px', verticalAlign: 'middle', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div
                          style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}
                          onClick={e => e.stopPropagation()}
                        >
                          {hasPermission('customers', 'edit') && (
                            <button
                              type="button"
                              onClick={() => {
                                setFormCustomer(cust);
                                setFormModalOpen(true);
                              }}
                              title="Edit customer details"
                              style={{
                                padding: '6px 9px',
                                borderRadius: 7,
                                border: '1px solid #fed7aa',
                                backgroundColor: '#fff7ed',
                                color: '#ea580c',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                fontSize: 11.5,
                                fontWeight: 700,
                                boxShadow: '0 1px 2px rgba(234,88,12,0.08)',
                                transition: 'all 0.15s ease'
                              }}
                              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#ffedd5'; }}
                              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#fff7ed'; }}
                            >
                              <Edit size={12} />
                              <span>Edit</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleViewCustomer(cust)}
                            title="View Customer Overview"
                            style={{
                              padding: '6px 11px',
                              borderRadius: 7,
                              border: '1px solid #c0d8ec',
                              backgroundColor: '#edf5fb',
                              color: '#2E6FA0',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: 11.5,
                              fontWeight: 700,
                              boxShadow: '0 1px 2px rgba(46,111,160,0.08)',
                              transition: 'all 0.15s ease'
                            }}
                            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#deeaf4'; }}
                            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#edf5fb'; }}
                          >
                            <Eye size={12} />
                            <span>Overview</span>
                          </button>

                          {hasPermission('customers', 'delete') && (
                            <button
                              type="button"
                              onClick={() => setDeleteDialog({ isOpen: true, customer: cust, isLoading: false })}
                              title="Deactivate customer"
                              style={{
                                padding: '6px 8px',
                                borderRadius: 7,
                                border: '1px solid #fecaca',
                                backgroundColor: '#fef2f2',
                                color: '#dc2626',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.15s ease'
                              }}
                              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#fee2e2'; }}
                              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#fef2f2'; }}
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── Mobile Responsive Customer Cards View (Screen <= 768px) ── */}
        <div className="crm-cust-mobile-cards" style={{ padding: 12 }}>
          {isLoading ? (
            <div style={{ padding: '36px 16px', textAlign: 'center', backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0' }}>
              <RefreshCw size={22} color="#2E6FA0" style={{ animation: 'spin 1s linear infinite', margin: '0 auto 8px' }} />
              <div style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>Loading Customer Master records...</div>
            </div>
          ) : paginatedCustomers.length === 0 ? (
            <div style={{ padding: '36px 16px', textAlign: 'center', backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0' }}>
              <Building size={28} color="#94a3b8" style={{ margin: '0 auto 8px' }} />
              <div style={{ fontSize: 14, fontWeight: 700, color: '#1e293b' }}>No customers match your criteria</div>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748b' }}>
                Try clearing or changing your filters.
              </p>
            </div>
          ) : (
            paginatedCustomers.map((cust, idx) => {
              const isConverted = Boolean(cust.leadId || cust.originatingLeadId);
              const primaryContact = (cust.contactPersons || []).find(cp => cp.isPrimary) || (cust.contactPersons || [])[0] || {};
              const isActive = cust.status === 'Active';

              return (
                <div
                  key={cust._id || cust.id || idx}
                  onClick={() => handleViewCustomer(cust)}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 10,
                    border: '1px solid #e2e8f0',
                    padding: '12px 14px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    cursor: 'pointer',
                    transition: 'border-color 0.15s ease'
                  }}
                >
                  {/* Card Top Row: Code + Source + Status Toggle */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      {cust.customerCode && (
                        <span style={{ fontSize: 11, fontWeight: 800, color: '#2E6FA0', backgroundColor: '#edf5fb', border: '1px solid #c0d8ec', padding: '2px 7px', borderRadius: 5 }}>
                          {cust.customerCode}
                        </span>
                      )}
                      {isConverted ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, backgroundColor: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0', fontSize: 10.5, fontWeight: 700, padding: '2px 7px', borderRadius: 99 }}>
                          <UserCheck size={11} strokeWidth={2.4} /> Converted
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, backgroundColor: '#f1f5f9', color: '#64748b', border: '1px solid #e2e8f0', fontSize: 10.5, fontWeight: 700, padding: '2px 7px', borderRadius: 99 }}>
                          Direct Master
                        </span>
                      )}
                    </div>

                    {/* Status toggle badge */}
                    <button
                      type="button"
                      onClick={(e) => handleToggleStatus(cust, e)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '3px 8px',
                        borderRadius: 14,
                        fontSize: 11,
                        fontWeight: 700,
                        border: 'none',
                        cursor: 'pointer',
                        backgroundColor: isActive ? '#ecfdf5' : '#f1f5f9',
                        color: isActive ? '#059669' : '#64748b'
                      }}
                    >
                      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: isActive ? '#10b981' : '#94a3b8' }} />
                      <span>{cust.status || 'Active'}</span>
                    </button>
                  </div>

                  {/* Company Name & Tags */}
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', lineHeight: 1.3 }}>
                      {cust.companyName || cust.customerName || 'Unnamed Customer'}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                      {cust.category && (
                        <span style={{ fontSize: 10, fontWeight: 700, color: '#475569', backgroundColor: '#f1f5f9', padding: '1px 6px', borderRadius: 4, border: '1px solid #e2e8f0' }}>
                          {cust.category}
                        </span>
                      )}
                      {cust.gstDetails?.gstNumber && (
                        <span style={{ fontSize: 10.5, color: '#64748b', fontFamily: 'monospace' }}>
                          GST: {cust.gstDetails.gstNumber}
                        </span>
                      )}
                      {cust.paymentTerms && (
                        <span style={{ fontSize: 10.5, color: '#94a3b8' }}>
                          · {cust.paymentTerms}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Contact & Location Details */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 6, backgroundColor: '#f8fafc', padding: '8px 10px', borderRadius: 7, border: '1px solid #f1f5f9' }}>
                    {primaryContact.name && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#0f172a', fontWeight: 600 }}>
                        <span>👤</span>
                        <span>{primaryContact.name}</span>
                        {primaryContact.designation && (
                          <span style={{ fontSize: 11, color: '#64748b', fontWeight: 400 }}>({primaryContact.designation})</span>
                        )}
                      </div>
                    )}
                    {primaryContact.mobile && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                        <Phone size={11} color="#2E6FA0" />
                        <a
                          href={`tel:${primaryContact.mobile}`}
                          onClick={e => e.stopPropagation()}
                          style={{ color: '#2E6FA0', fontWeight: 700, textDecoration: 'none' }}
                        >
                          {primaryContact.mobile}
                        </a>
                      </div>
                    )}
                    {(cust.billingAddress?.city || cust.deliveryAddress?.city) && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: '#475569' }}>
                        <MapPin size={11} color="#64748b" />
                        <span>
                          {cust.billingAddress?.city || cust.deliveryAddress?.city || ''}
                          {cust.billingAddress?.state ? `, ${cust.billingAddress.state}` : ''}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Actions Bottom Bar */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr auto',
                      gap: 8,
                      paddingTop: 6,
                      borderTop: '1px solid #f1f5f9'
                    }}
                    onClick={e => e.stopPropagation()}
                  >
                    {hasPermission('customers', 'edit') && (
                      <button
                        type="button"
                        onClick={() => {
                          setFormCustomer(cust);
                          setFormModalOpen(true);
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 5,
                          padding: '7px 10px',
                          borderRadius: 7,
                          border: '1px solid #fed7aa',
                          backgroundColor: '#fff7ed',
                          color: '#ea580c',
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        <Edit size={12} />
                        <span>Edit</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleViewCustomer(cust)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                        padding: '7px 10px',
                        borderRadius: 7,
                        border: '1px solid #c0d8ec',
                        backgroundColor: '#edf5fb',
                        color: '#2E6FA0',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      <Eye size={12} />
                      <span>Overview</span>
                    </button>

                    {hasPermission('customers', 'delete') && (
                      <button
                        type="button"
                        onClick={() => setDeleteDialog({ isOpen: true, customer: cust, isLoading: false })}
                        title="Deactivate customer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '7px 10px',
                          borderRadius: 7,
                          border: '1px solid #fecaca',
                          backgroundColor: '#fef2f2',
                          color: '#dc2626',
                          cursor: 'pointer'
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ── Table Footer / Pagination ── */}
        {!isLoading && filteredCustomers.length > 0 && (
          <div
            className="crm-cust-pagination"
            style={{
              padding: '12px 18px',
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              backgroundColor: '#fafbfc'
            }}
          >
            <div style={{ fontSize: 12, color: '#64748b' }}>
              Showing {Math.min((page - 1) * limit + 1, filteredCustomers.length)} to{' '}
              {Math.min(page * limit, filteredCustomers.length)} of {filteredCustomers.length} entries
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  backgroundColor: page === 1 ? '#f1f5f9' : '#ffffff',
                  color: page === 1 ? '#94a3b8' : '#334155',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: page === 1 ? 'not-allowed' : 'pointer'
                }}
              >
                <ChevronLeft size={14} />
                <span>Prev</span>
              </button>

              <span style={{ fontSize: 12, fontWeight: 700, color: '#334155', padding: '0 6px' }}>
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  backgroundColor: page === totalPages ? '#f1f5f9' : '#ffffff',
                  color: page === totalPages ? '#94a3b8' : '#334155',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: page === totalPages ? 'not-allowed' : 'pointer'
                }}
              >
                <span>Next</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── 5. Customer 360° Profile Detail Modal ── */}
      <CustomerDetailModal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        customer={customerFullData || selectedCustomer}
        isLoading={customerDetailsLoading}
        activeTab={detailTab}
        setActiveTab={setDetailTab}
        onEdit={(cust) => {
          setDetailModalOpen(false);
          setFormCustomer(cust);
          setFormModalOpen(true);
        }}
        onCreateQuote={(cust) => {
          setDetailModalOpen(false);
          navigate(`/crm/quotations/new?customerId=${cust._id || cust.id}`);
        }}
        onToggleStatus={handleToggleStatus}
        onRefresh={async () => {
          if (selectedCustomer) {
            await handleViewCustomer(selectedCustomer);
          }
        }}
      />

      {/* ── 6. Create / Edit Customer Modal ── */}
      <CustomerFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        customer={formCustomer}
        onSaved={async () => {
          setFormModalOpen(false);
          await fetchCustomers();
        }}
      />

      {/* ── 7. Deactivate / Delete Confirmation Dialog ── */}
      <CrmConfirmDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false, customer: null, isLoading: false })}
        onConfirm={handleConfirmDelete}
        title="Deactivate Customer Record"
        message={`Are you sure you want to deactivate customer "${deleteDialog.customer?.companyName || deleteDialog.customer?.customerName || ''}" (${deleteDialog.customer?.customerCode})? This will archive the record.`}
        confirmText="Yes, Deactivate"
        type="danger"
        isLoading={deleteDialog.isLoading}
      />
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   Customer 360° Profile Detail Modal Component
───────────────────────────────────────────────────────────── */
const CustomerDetailModal = ({
  isOpen,
  onClose,
  customer,
  isLoading,
  activeTab,
  setActiveTab,
  onEdit,
  onCreateQuote,
  onToggleStatus,
  onRefresh
}) => {
  const navigate = useNavigate();
  const { addToast } = useCrm();

  const [uploadDocType, setUploadDocType] = useState('Technical Spec');
  const [selectedDocFile, setSelectedDocFile] = useState(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [docUploadError, setDocUploadError] = useState('');

  if (!isOpen || !customer) return null;

  const isConverted = Boolean(customer.leadId || customer.originatingLeadId);
  const linkedLead = customer.leadId || customer.originatingLeadId;
  const primaryContact = (customer.contactPersons || []).find(cp => cp.isPrimary) || (customer.contactPersons || [])[0] || {};
  const orders = customer.orderSummary?.orders || customer.orders || [];
  const payments = customer.paymentSummary?.payments || customer.payments || [];
  const quotations = customer.orderSummary?.quotations || customer.quotations || [];
  const documents = customer.documents || [];

  const handleDocumentUpload = async (e) => {
    e.preventDefault();
    if (!selectedDocFile) {
      setDocUploadError('Please select a file to upload.');
      return;
    }

    setIsUploadingDoc(true);
    setDocUploadError('');

    try {
      const formData = new FormData();
      formData.append('documentType', uploadDocType);
      formData.append('file', selectedDocFile);

      await customerApi.uploadDocument(customer._id || customer.id, formData);
      addToast(`Document "${selectedDocFile.name}" uploaded successfully!`, 'success');
      setSelectedDocFile(null);
      // Reset file input
      const fileInput = document.getElementById('customer-doc-file-input');
      if (fileInput) fileInput.value = '';
      if (onRefresh) {
        await onRefresh();
      }
    } catch (err) {
      console.error('Document upload error:', err);
      const msg = err?.message || 'Failed to upload document. Please try again.';
      setDocUploadError(msg);
      addToast(msg, 'error');
    } finally {
      setIsUploadingDoc(false);
    }
  };

  return (
    <CrmModal isOpen={isOpen} onClose={onClose} title="" maxWidth={860}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Top Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, paddingBottom: 14, borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                backgroundColor: isConverted ? '#ecfdf5' : '#e0f2fe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isConverted ? '#059669' : '#0284c7',
                flexShrink: 0
              }}
            >
              <Building size={26} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
                  {customer.companyName || customer.customerName}
                </h2>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 12,
                    backgroundColor: customer.status === 'Active' ? '#ecfdf5' : '#f1f5f9',
                    color: customer.status === 'Active' ? '#059669' : '#64748b'
                  }}
                >
                  {customer.status || 'Active'}
                </span>
                {isConverted && (
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 12,
                      backgroundColor: '#dcfce7',
                      color: '#15803d',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3
                    }}
                  >
                    <UserCheck size={11} />
                    Converted Lead
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4, fontSize: 12, color: '#64748b', flexWrap: 'wrap' }}>
                <span>Code: <strong style={{ color: '#2E6FA0' }}>{customer.customerCode || customer.niltoneCode || 'N/A'}</strong></span>
                <span>Category: <strong style={{ color: '#0f172a' }}>{customer.category || 'Corporate'}</strong></span>
                <span>Terms: <strong style={{ color: '#0f172a' }}>{customer.paymentTerms || 'Net 30'}</strong></span>
              </div>
            </div>
          </div>

          {/* Quick Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, marginRight: 36 }}>
            <button
              type="button"
              onClick={() => onCreateQuote(customer)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 12px',
                borderRadius: 7,
                backgroundColor: '#2E6FA0',
                color: '#ffffff',
                border: 'none',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <FileText size={13} />
              <span>Create Quote</span>
            </button>
            <button
              type="button"
              onClick={() => onEdit(customer)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 10px',
                borderRadius: 7,
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#475569',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <Edit size={13} />
              <span>Edit</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', flexWrap: 'wrap', borderBottom: '1px solid #e2e8f0', gap: 4, overflow: 'visible' }}>
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'orders', label: `Order History (${orders.length})` },
            { id: 'payments', label: `Payment History (${payments.length})` },
            { id: 'quotations', label: `Quotations (${quotations.length})` },
            { id: 'specs', label: 'Technical & QC Specs', highlight: Boolean(customer.technicalRequirements || customer.qcRequirements) },
            { id: 'contacts', label: `Contacts (${customer.contactPersons?.length || 0})` },
            { id: 'documents', label: `Documents (${documents.length})` },
            { id: 'address', label: 'Addresses' },
            { id: 'leadSource', label: 'Originating Lead', hidden: !isConverted }
          ].filter(t => !t.hidden).map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              style={{
                padding: '8px 14px',
                border: 'none',
                background: 'none',
                fontSize: 12.5,
                fontWeight: activeTab === t.id ? 700 : 600,
                color: activeTab === t.id ? '#2E6FA0' : '#64748b',
                borderBottom: activeTab === t.id ? '2px solid #2E6FA0' : '2px solid transparent',
                cursor: 'pointer',
                marginBottom: -1,
                whiteSpace: 'nowrap'
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div style={{ minHeight: 240, fontSize: 13, color: '#334155' }}>
          {/* TAB 1: OVERVIEW DASHBOARD */}
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* 1. Metric Cards (KPI Ribbon) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                {/* LTV / Total Business */}
                <div style={{ padding: '12px 14px', borderRadius: 10, backgroundColor: '#f0f9ff', border: '1px solid #bae6fd' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#0369a1', textTransform: 'uppercase' }}>Lifetime Order Value</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#0284c7', marginTop: 4 }}>
                    ₹{orders.reduce((sum, o) => sum + (o.totalAmount || o.grandTotal || 0), 0).toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: 11, color: '#0284c7', marginTop: 2, fontWeight: 600 }}>
                    {orders.length} Order{orders.length === 1 ? '' : 's'} recorded
                  </div>
                </div>

                {/* Total Payments Collected */}
                <div style={{ padding: '12px 14px', borderRadius: 10, backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#047857', textTransform: 'uppercase' }}>Payments Collected</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#059669', marginTop: 4 }}>
                    ₹{payments.reduce((sum, p) => sum + (p.amount || 0), 0).toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: 11, color: '#059669', marginTop: 2, fontWeight: 600 }}>
                    {payments.length} Transaction{payments.length === 1 ? '' : 's'}
                  </div>
                </div>

                {/* Outstanding Balance */}
                {(() => {
                  const totalOrd = orders.reduce((sum, o) => sum + (o.totalAmount || o.grandTotal || 0), 0);
                  const totalPay = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
                  const pending = Math.max(0, totalOrd - totalPay);
                  return (
                    <div style={{ padding: '12px 14px', borderRadius: 10, backgroundColor: pending > 0 ? '#fff7ed' : '#f8fafc', border: pending > 0 ? '1px solid #ffedd5' : '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: pending > 0 ? '#c2410c' : '#475569', textTransform: 'uppercase' }}>Outstanding Due</div>
                      <div style={{ fontSize: 18, fontWeight: 800, color: pending > 0 ? '#ea580c' : '#334155', marginTop: 4 }}>
                        ₹{pending.toLocaleString('en-IN')}
                      </div>
                      <div style={{ fontSize: 11, color: pending > 0 ? '#c2410c' : '#64748b', marginTop: 2, fontWeight: 600 }}>
                        {pending > 0 ? 'Payment pending' : 'Account fully settled'}
                      </div>
                    </div>
                  );
                })()}

                {/* Terms & Quotations */}
                <div style={{ padding: '12px 14px', borderRadius: 10, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Payment Terms</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#1e293b', marginTop: 4 }}>
                    {customer.paymentTerms || 'Net 30'}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 2, fontWeight: 600 }}>
                    {quotations.length} Active Quote{quotations.length === 1 ? '' : 's'}
                  </div>
                </div>
              </div>

              {/* 2. Customer Contact & Location + Commercial Profile Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
                {/* Primary Contact Person & Contact Details */}
                <div style={{ padding: '14px 16px', borderRadius: 10, border: '1.5px solid #e2e8f0', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Primary Contact & Reach
                    </div>
                    {primaryContact.isPrimary && (
                      <span style={{ fontSize: 10.5, fontWeight: 800, backgroundColor: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: 10 }}>
                        Primary Contact
                      </span>
                    )}
                  </div>

                  {primaryContact.name ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
                        {primaryContact.name}
                        {primaryContact.designation && (
                          <span style={{ fontSize: 12, fontWeight: 400, color: '#64748b', marginLeft: 6 }}>
                            ({primaryContact.designation})
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 2, flexWrap: 'wrap' }}>
                        {primaryContact.mobile && (
                          <a
                            href={`tel:${primaryContact.mobile}`}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#2E6FA0', textDecoration: 'none', fontWeight: 700, fontSize: 12.5 }}
                          >
                            <Phone size={13} color="#2E6FA0" />
                            <span>{primaryContact.mobile}</span>
                          </a>
                        )}
                        {primaryContact.email && (
                          <a
                            href={`mailto:${primaryContact.email}`}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#475569', textDecoration: 'none', fontSize: 12 }}
                          >
                            <Mail size={13} color="#64748b" />
                            <span>{primaryContact.email}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }}>
                      No contact person recorded. Click "Edit" to assign primary contact details.
                    </div>
                  )}

                  {/* Primary Location */}
                  <div style={{ paddingTop: 6, borderTop: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#475569' }}>
                    <MapPin size={13} color="#2E6FA0" />
                    <span>
                      <strong>Location:</strong> {customer.billingAddress?.city || customer.deliveryAddress?.city || 'Ahmedabad'}
                      {customer.billingAddress?.state ? `, ${customer.billingAddress.state}` : ''}
                      {customer.billingAddress?.country ? ` (${customer.billingAddress.country})` : ''}
                    </span>
                  </div>
                </div>

                {/* Tax & Statutory Details */}
                <div style={{ padding: '14px 16px', borderRadius: 10, border: '1.5px solid #e2e8f0', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Tax & Statutory Compliance
                    </div>
                    <span style={{ fontSize: 10.5, fontWeight: 700, backgroundColor: customer.gstDetails?.gstNumber ? '#ecfdf5' : '#f1f5f9', color: customer.gstDetails?.gstNumber ? '#059669' : '#64748b', padding: '2px 8px', borderRadius: 10 }}>
                      {customer.gstDetails?.gstNumber ? 'GST Registered' : 'Unregistered'}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12 }}>
                    <div>
                      <span style={{ color: '#64748b', display: 'block', fontSize: 11 }}>GSTIN Number</span>
                      <strong style={{ fontFamily: 'monospace', fontSize: 12.5, color: customer.gstDetails?.gstNumber ? '#0f172a' : '#94a3b8' }}>
                        {customer.gstDetails?.gstNumber || 'Not provided'}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: '#64748b', display: 'block', fontSize: 11 }}>PAN Number</span>
                      <strong style={{ fontFamily: 'monospace', fontSize: 12.5, color: customer.gstDetails?.panNumber ? '#0f172a' : '#94a3b8' }}>
                        {customer.gstDetails?.panNumber || 'Not provided'}
                      </strong>
                    </div>
                    <div style={{ gridColumn: 'span 2' }}>
                      <span style={{ color: '#64748b', display: 'block', fontSize: 11 }}>Legal / Registered Company Name</span>
                      <strong style={{ color: '#0f172a' }}>
                        {customer.gstDetails?.legalName || customer.companyName || customer.customerName}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Customer Requirements & Special Instructions */}
              {(customer.customerRequirements || customer.specialInstructions || customer.technicalRequirements) && (
                <div style={{ display: 'grid', gridTemplateColumns: customer.specialInstructions ? '1fr 1fr' : '1fr', gap: 14 }}>
                  {customer.customerRequirements && (
                    <div style={{ padding: '12px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                        General Product / Powder Coating Requirements
                      </div>
                      <p style={{ margin: '6px 0 0', fontSize: 12.5, color: '#0f172a', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                        {customer.customerRequirements}
                      </p>
                    </div>
                  )}

                  {customer.specialInstructions && (
                    <div style={{ padding: '12px 14px', borderRadius: 8, backgroundColor: '#fffbeb', border: '1px solid #fef3c7' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#b45309', textTransform: 'uppercase' }}>
                        Special Handling / Masking / Packing Instructions
                      </div>
                      <p style={{ margin: '6px 0 0', fontSize: 12.5, color: '#92400e', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                        {customer.specialInstructions}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: TECHNICAL & QC SPECIFICATIONS */}
          {activeTab === 'specs' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
                {/* Technical Requirements Card */}
                <div style={{ padding: '14px 16px', borderRadius: 8, border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid #f1f5f9', paddingBottom: 6 }}>
                    <Sliders size={16} color="#2E6FA0" />
                    <span style={{ fontSize: 12, fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Technical Requirements
                    </span>
                  </div>
                  {customer.technicalRequirements ? (
                    <p style={{ margin: 0, fontSize: 12.5, color: '#1e293b', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                      {customer.technicalRequirements}
                    </p>
                  ) : (
                    <div style={{ padding: '14px 0', color: '#94a3b8', fontSize: 12, fontStyle: 'italic' }}>
                      No technical parameters or machine specifications recorded yet. Click "Edit" to configure powder specs, substrate details, line speeds, and curing temperatures.
                    </div>
                  )}
                </div>

                {/* QC Requirements Card */}
                <div style={{ padding: '14px 16px', borderRadius: 8, border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid #f1f5f9', paddingBottom: 6 }}>
                    <ClipboardCheck size={16} color="#059669" />
                    <span style={{ fontSize: 12, fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      QC & Quality Standards
                    </span>
                  </div>
                  {customer.qcRequirements ? (
                    <p style={{ margin: 0, fontSize: 12.5, color: '#1e293b', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                      {customer.qcRequirements}
                    </p>
                  ) : (
                    <div style={{ padding: '14px 0', color: '#94a3b8', fontSize: 12, fontStyle: 'italic' }}>
                      No QC testing criteria recorded yet. Click "Edit" to configure target DFT (microns), MEK rub test pass criteria, 60° Gloss tolerance, and shade match requirements.
                    </div>
                  )}
                </div>
              </div>

              {/* Special Instructions & General Requirements */}
              {(customer.specialInstructions || customer.customerRequirements) && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
                  {customer.specialInstructions && (
                    <div style={{ padding: '12px 14px', borderRadius: 8, backgroundColor: '#fffbeb', border: '1px solid #fef3c7' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#b45309', textTransform: 'uppercase' }}>Special Instructions / Masking</div>
                      <p style={{ margin: '6px 0 0', fontSize: 12.5, color: '#92400e', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                        {customer.specialInstructions}
                      </p>
                    </div>
                  )}
                  {customer.customerRequirements && (
                    <div style={{ padding: '12px 14px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Product Requirements</div>
                      <p style={{ margin: '6px 0 0', fontSize: 12.5, color: '#0f172a', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                        {customer.customerRequirements}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CONTACT PERSONS */}
          {activeTab === 'contacts' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(customer.contactPersons || []).length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: '#94a3b8' }}>
                  No contact persons recorded for this customer. Click "Edit" to add contact details.
                </div>
              ) : (
                customer.contactPersons.map((cp, idx) => (
                  <div
                    key={cp._id || idx}
                    style={{
                      padding: '12px 16px',
                      borderRadius: 8,
                      border: '1px solid #e2e8f0',
                      backgroundColor: cp.isPrimary ? '#f0fdf4' : '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontWeight: 700, color: '#0f172a', fontSize: 13.5 }}>{cp.name}</span>
                        {cp.isPrimary && (
                          <span style={{ fontSize: 10.5, fontWeight: 800, backgroundColor: '#dcfce7', color: '#166534', padding: '2px 7px', borderRadius: 10 }}>
                            Primary
                          </span>
                        )}
                        {cp.designation && (
                          <span style={{ fontSize: 11.5, color: '#64748b' }}>({cp.designation})</span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 4, fontSize: 12, color: '#475569' }}>
                        {cp.mobile && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Phone size={12} color="#64748b" />
                            <span>{cp.mobile}</span>
                          </div>
                        )}
                        {cp.email && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Mail size={12} color="#64748b" />
                            <span>{cp.email}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 4: DOCUMENTS & COMPLIANCE */}
          {activeTab === 'documents' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Document Upload Widget */}
              <form onSubmit={handleDocumentUpload} style={{ padding: '12px 16px', borderRadius: 8, border: '1px dashed #cbd5e1', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 800, color: '#334155', textTransform: 'uppercase' }}>
                  <Upload size={14} color="#2E6FA0" />
                  <span>Upload Customer Document / Certificate</span>
                </div>

                {docUploadError && (
                  <div style={{ padding: '6px 10px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, color: '#dc2626', fontSize: 11.5 }}>
                    {docUploadError}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr auto', gap: 10, alignItems: 'center' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#64748b', marginBottom: 2 }}>Document Type</label>
                    <select
                      value={uploadDocType}
                      onChange={e => setUploadDocType(e.target.value)}
                      style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12, color: '#0f172a', backgroundColor: '#ffffff', outline: 'none' }}
                    >
                      <option value="Technical Spec">Technical Spec</option>
                      <option value="QC Agreement">QC Agreement</option>
                      <option value="GST Certificate">GST Certificate</option>
                      <option value="PAN Card">PAN Card</option>
                      <option value="MSME Certificate">MSME Certificate</option>
                      <option value="Company Profile">Company Profile</option>
                      <option value="PO / Contract">PO / Contract</option>
                      <option value="NDA">NDA</option>
                      <option value="Other">Other Document</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#64748b', marginBottom: 2 }}>Select File (PDF, Images, Docs)</label>
                    <input
                      id="customer-doc-file-input"
                      type="file"
                      onChange={e => setSelectedDocFile(e.target.files?.[0] || null)}
                      style={{ width: '100%', fontSize: 11.5, color: '#334155' }}
                    />
                  </div>

                  <div style={{ paddingTop: 16 }}>
                    <button
                      type="submit"
                      disabled={isUploadingDoc || !selectedDocFile}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '7px 14px',
                        borderRadius: 6,
                        backgroundColor: '#2E6FA0',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: isUploadingDoc || !selectedDocFile ? 'not-allowed' : 'pointer',
                        opacity: isUploadingDoc || !selectedDocFile ? 0.6 : 1
                      }}
                    >
                      {isUploadingDoc ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <Upload size={13} />}
                      <span>{isUploadingDoc ? 'Uploading...' : 'Upload'}</span>
                    </button>
                  </div>
                </div>
              </form>

              {/* Documents List */}
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', marginBottom: 8 }}>
                  Uploaded Documents ({documents.length})
                </div>

                {documents.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: '#94a3b8', backgroundColor: '#f8fafc', borderRadius: 8 }}>
                    No documents uploaded for this customer yet. Use the upload box above to attach GST, QC, or Technical spec files.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {documents.map((doc, idx) => (
                      <div
                        key={doc._id || idx}
                        style={{
                          padding: '10px 14px',
                          borderRadius: 8,
                          border: '1px solid #e2e8f0',
                          backgroundColor: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <File size={16} color="#2E6FA0" />
                          <div>
                            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>
                              {doc.originalName || 'Document'}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 2, fontSize: 11, color: '#64748b' }}>
                              <span style={{ padding: '1px 6px', borderRadius: 8, backgroundColor: '#f1f5f9', fontWeight: 600 }}>
                                {doc.documentType || 'Other'}
                              </span>
                              {doc.fileSize > 0 && <span>{(doc.fileSize / 1024).toFixed(1)} KB</span>}
                              {doc.uploadedAt && <span>Uploaded: {new Date(doc.uploadedAt).toLocaleDateString()}</span>}
                            </div>
                          </div>
                        </div>

                        {doc.fileUrl && (
                          <a
                            href={doc.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '5px 10px',
                              borderRadius: 6,
                              backgroundColor: '#f1f5f9',
                              color: '#2E6FA0',
                              fontSize: 11.5,
                              fontWeight: 700,
                              textDecoration: 'none'
                            }}
                          >
                            <span>View / Download</span>
                            <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: ADDRESSES */}
          {activeTab === 'address' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
              {/* Billing Address */}
              <div style={{ padding: '14px', borderRadius: 8, border: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>
                  <MapPin size={15} color="#2E6FA0" />
                  <span>Billing Address</span>
                </div>
                <div style={{ fontSize: 12.5, color: '#334155', lineHeight: 1.5 }}>
                  <div>{customer.billingAddress?.addressLine1 || 'No street address specified'}</div>
                  {customer.billingAddress?.addressLine2 && <div>{customer.billingAddress.addressLine2}</div>}
                  <div>
                    {[customer.billingAddress?.city, customer.billingAddress?.state, customer.billingAddress?.pincode]
                      .filter(Boolean)
                      .join(', ') || 'City not specified'}
                  </div>
                  <div>{customer.billingAddress?.country || 'India'}</div>
                </div>
              </div>

              {/* Delivery Address */}
              <div style={{ padding: '14px', borderRadius: 8, border: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>
                  <MapPin size={15} color="#059669" />
                  <span>Delivery Address</span>
                  {customer.deliveryAddress?.sameAsBilling && (
                    <span style={{ fontSize: 10.5, fontWeight: 700, backgroundColor: '#ecfdf5', color: '#059669', padding: '1px 6px', borderRadius: 10 }}>
                      Same as Billing
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12.5, color: '#334155', lineHeight: 1.5 }}>
                  <div>{customer.deliveryAddress?.addressLine1 || customer.billingAddress?.addressLine1 || 'No street specified'}</div>
                  {customer.deliveryAddress?.addressLine2 && <div>{customer.deliveryAddress.addressLine2}</div>}
                  <div>
                    {[customer.deliveryAddress?.city || customer.billingAddress?.city, customer.deliveryAddress?.state || customer.billingAddress?.state, customer.deliveryAddress?.pincode || customer.billingAddress?.pincode]
                      .filter(Boolean)
                      .join(', ')}
                  </div>
                  <div>{customer.deliveryAddress?.country || 'India'}</div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: ORIGINATING LEAD SOURCE */}
          {activeTab === 'leadSource' && isConverted && (
            <div style={{ padding: '16px 18px', borderRadius: 10, border: '1.5px solid #bbf7d0', backgroundColor: '#f0fdf4' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <UserCheck size={18} color="#16a34a" />
                  <span style={{ fontSize: 14, fontWeight: 800, color: '#166534' }}>Originating CRM Lead</span>
                </div>
                {linkedLead && typeof linkedLead === 'object' && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(`/crm/leads/${linkedLead._id || linkedLead.id}`);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '5px 10px',
                      borderRadius: 6,
                      backgroundColor: '#16a34a',
                      color: '#ffffff',
                      border: 'none',
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <span>View in Leads Pipeline</span>
                    <ExternalLink size={12} />
                  </button>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginTop: 14 }}>
                <div>Lead Reference Code: <strong>{linkedLead?.customerId || 'N/A'}</strong></div>
                <div>Stage at Conversion: <strong>{linkedLead?.stage || 'Qualified'}</strong></div>
                <div>Lead Company: <strong>{linkedLead?.companyName || customer.companyName}</strong></div>
                <div>Contact Mobile: <strong>{linkedLead?.mobile || primaryContact?.mobile || 'N/A'}</strong></div>
                <div>Email: <strong>{linkedLead?.email || primaryContact?.email || 'N/A'}</strong></div>
                <div>City: <strong>{linkedLead?.city || customer.billingAddress?.city || 'N/A'}</strong></div>
              </div>
            </div>
          )}

          {/* TAB: PREVIOUS ORDER HISTORY */}
          {activeTab === 'orders' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Top Order KPIs */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                <div style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: '#f0f9ff', border: '1px solid #bae6fd' }}>
                  <div style={{ fontSize: 11, color: '#0369a1', fontWeight: 700 }}>Total Orders</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#0284c7', marginTop: 2 }}>{orders.length}</div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0' }}>
                  <div style={{ fontSize: 11, color: '#047857', fontWeight: 700 }}>Total Order Value</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#059669', marginTop: 2 }}>
                    ₹{orders.reduce((sum, o) => sum + (o.totalAmount || o.grandTotal || 0), 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: 11, color: '#475569', fontWeight: 700 }}>Completed Orders</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#334155', marginTop: 2 }}>
                    {orders.filter(o => ['Dispatched', 'Completed', 'Delivered'].includes(o.status)).length}
                  </div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: '#fff7ed', border: '1px solid #ffedd5' }}>
                  <div style={{ fontSize: 11, color: '#c2410c', fontWeight: 700 }}>Active / In-Prod</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#ea580c', marginTop: 2 }}>
                    {orders.filter(o => !['Dispatched', 'Completed', 'Delivered', 'Cancelled'].includes(o.status)).length}
                  </div>
                </div>
              </div>

              {/* Orders Table */}
              {orders.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: '#94a3b8', backgroundColor: '#f8fafc', borderRadius: 8 }}>
                  <ShoppingBag size={24} color="#cbd5e1" style={{ margin: '0 auto 6px' }} />
                  <div style={{ fontWeight: 600, fontSize: 13 }}>No previous order history for this customer</div>
                </div>
              ) : (
                <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
                        <th style={{ padding: '8px 12px' }}>Order Ref #</th>
                        <th style={{ padding: '8px 12px' }}>Order Date</th>
                        <th style={{ padding: '8px 12px' }}>Items & Spec</th>
                        <th style={{ padding: '8px 12px', textAlign: 'right' }}>Amount</th>
                        <th style={{ padding: '8px 12px', textAlign: 'center' }}>Status</th>
                        <th style={{ padding: '8px 12px', textAlign: 'right' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o, idx) => (
                        <tr key={o._id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '10px 12px', fontWeight: 700, fontFamily: 'monospace', color: '#2E6FA0' }}>
                            {o.orderNumber || o.soNumber || `ORD-${o._id}`}
                          </td>
                          <td style={{ padding: '10px 12px', color: '#64748b', whiteSpace: 'nowrap' }}>
                            {o.orderDate || o.createdAt ? new Date(o.orderDate || o.createdAt).toLocaleDateString() : 'N/A'}
                          </td>
                          <td style={{ padding: '10px 12px', color: '#0f172a' }}>
                            {Array.isArray(o.items) && o.items.length > 0 ? (
                              <div>
                                <span style={{ fontWeight: 600 }}>{o.items[0]?.itemName || o.items[0]?.partName || 'Powder Coating Material'}</span>
                                {o.items.length > 1 && <span style={{ fontSize: 11, color: '#64748b', marginLeft: 4 }}>+{o.items.length - 1} more items</span>}
                              </div>
                            ) : (
                              <span>Industrial Powder Coating Order</span>
                            )}
                          </td>
                          <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>
                            ₹{(o.totalAmount || o.grandTotal || 0).toLocaleString('en-IN')}
                          </td>
                          <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: 12,
                                backgroundColor: ['Dispatched', 'Completed', 'Delivered', 'Confirmed'].includes(o.status) ? '#ecfdf5' : '#fff7ed',
                                color: ['Dispatched', 'Completed', 'Delivered', 'Confirmed'].includes(o.status) ? '#059669' : '#c2410c'
                              }}
                            >
                              {o.status || 'Active'}
                            </span>
                          </td>
                          <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                navigate('/crm/orders');
                              }}
                              style={{
                                padding: '4px 8px',
                                borderRadius: 5,
                                border: '1px solid #c0d8ec',
                                backgroundColor: '#edf5fb',
                                color: '#2E6FA0',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              View Order
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB: PAYMENT HISTORY */}
          {activeTab === 'payments' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Top Payment Financial KPIs */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                <div style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0' }}>
                  <div style={{ fontSize: 11, color: '#047857', fontWeight: 700 }}>Total Payments Received</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#059669', marginTop: 2 }}>
                    ₹{payments.reduce((sum, p) => sum + (p.amount || 0), 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: '#f0f9ff', border: '1px solid #bae6fd' }}>
                  <div style={{ fontSize: 11, color: '#0369a1', fontWeight: 700 }}>Payment Transactions</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#0284c7', marginTop: 2 }}>{payments.length}</div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: 11, color: '#475569', fontWeight: 700 }}>Agreed Payment Terms</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: '#334155', marginTop: 4 }}>
                    {customer.paymentTerms || 'Net 30'}
                  </div>
                </div>
              </div>

              {/* Payment Records Table */}
              {payments.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: '#94a3b8', backgroundColor: '#f8fafc', borderRadius: 8 }}>
                  <CreditCard size={24} color="#cbd5e1" style={{ margin: '0 auto 6px' }} />
                  <div style={{ fontWeight: 600, fontSize: 13 }}>No payment transactions recorded yet for this customer</div>
                </div>
              ) : (
                <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
                        <th style={{ padding: '8px 12px' }}>Payment / Txn Ref</th>
                        <th style={{ padding: '8px 12px' }}>Date</th>
                        <th style={{ padding: '8px 12px' }}>Mode</th>
                        <th style={{ padding: '8px 12px', textAlign: 'right' }}>Amount Paid</th>
                        <th style={{ padding: '8px 12px', textAlign: 'center' }}>Status</th>
                        <th style={{ padding: '8px 12px' }}>Remarks / Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((p, idx) => (
                        <tr key={p._id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '10px 12px', fontWeight: 700, fontFamily: 'monospace', color: '#0f172a' }}>
                            {p.paymentNumber || p.referenceNo || `PAY-${p._id}`}
                          </td>
                          <td style={{ padding: '10px 12px', color: '#64748b', whiteSpace: 'nowrap' }}>
                            {p.paymentDate ? new Date(p.paymentDate).toLocaleDateString() : 'N/A'}
                          </td>
                          <td style={{ padding: '10px 12px' }}>
                            <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 4, backgroundColor: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1' }}>
                              {p.paymentMode || 'Bank Transfer'}
                            </span>
                          </td>
                          <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800, color: '#059669' }}>
                            ₹{(p.amount || 0).toLocaleString('en-IN')}
                          </td>
                          <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                            <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 12, backgroundColor: '#ecfdf5', color: '#059669' }}>
                              {p.status || 'Received'}
                            </span>
                          </td>
                          <td style={{ padding: '10px 12px', color: '#475569', fontSize: 11.5 }}>
                            {p.remarks || 'Payment credited to customer ledger'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB: QUOTATIONS */}
          {activeTab === 'quotations' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>
                  Quotations ({quotations.length})
                </div>
                <button
                  type="button"
                  onClick={() => onCreateQuote(customer)}
                  style={{
                    fontSize: 11.5,
                    color: '#2E6FA0',
                    fontWeight: 700,
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3
                  }}
                >
                  <Plus size={13} />
                  <span>New Quote</span>
                </button>
              </div>

              {quotations.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: '#94a3b8', backgroundColor: '#f8fafc', borderRadius: 8 }}>
                  No quotations generated for this customer yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {quotations.map(q => (
                    <div
                      key={q._id}
                      onClick={() => {
                        onClose();
                        navigate(`/crm/quotations/${q._id}`);
                      }}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 8,
                        border: '1px solid #e2e8f0',
                        backgroundColor: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#2E6FA0' }}>
                          {q.quotationNo || q.quoteNumber}
                        </span>
                        <span style={{ fontSize: 11, color: '#64748b' }}>
                          {q.createdAt ? new Date(q.createdAt).toLocaleDateString() : ''}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontWeight: 700, color: '#0f172a' }}>
                          ₹{(q.grandTotal || 0).toLocaleString('en-IN')}
                        </span>
                        <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 10, backgroundColor: '#f1f5f9', color: '#475569' }}>
                          {q.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </CrmModal>
  );
};

/* ─────────────────────────────────────────────────────────────
   Customer Create / Edit Form Modal Component (Workable & Unified)
───────────────────────────────────────────────────────────── */
const CustomerFormModal = ({ isOpen, onClose, customer, onSaved }) => {
  const { addToast } = useCrm();
  const isEditing = Boolean(customer);

  const [form, setForm] = useState({
    companyName: '',
    customerName: '',
    niltoneCode: '',
    category: 'Corporate',
    paymentTerms: 'Net 30',
    status: 'Active',
    contactPersons: [
      { name: '', mobile: '', email: '', designation: '', isPrimary: true }
    ],
    billingAddress: {
      addressLine1: '',
      addressLine2: '',
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India',
      pincode: ''
    },
    deliveryAddress: {
      sameAsBilling: true,
      addressLine1: '',
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India',
      pincode: ''
    },
    gstDetails: {
      gstNumber: '',
      panNumber: ''
    },
    technicalRequirements: '',
    qcRequirements: '',
    customerRequirements: '',
    specialInstructions: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (customer) {
        const rawContacts = Array.isArray(customer.contactPersons) && customer.contactPersons.length > 0
          ? customer.contactPersons.map(cp => ({
              name: cp.name || '',
              mobile: cp.mobile || '',
              email: cp.email || '',
              designation: cp.designation || '',
              isPrimary: Boolean(cp.isPrimary)
            }))
          : [{ name: '', mobile: '', email: '', designation: '', isPrimary: true }];

        setForm({
          companyName: customer.companyName || '',
          customerName: customer.customerName || customer.companyName || '',
          niltoneCode: customer.niltoneCode || '',
          category: customer.category || 'Corporate',
          paymentTerms: customer.paymentTerms || 'Net 30',
          status: customer.status || 'Active',
          contactPersons: rawContacts,
          billingAddress: {
            addressLine1: customer.billingAddress?.addressLine1 || '',
            addressLine2: customer.billingAddress?.addressLine2 || '',
            city: customer.billingAddress?.city || 'Ahmedabad',
            state: customer.billingAddress?.state || 'Gujarat',
            country: customer.billingAddress?.country || 'India',
            pincode: customer.billingAddress?.pincode || ''
          },
          deliveryAddress: {
            sameAsBilling: customer.deliveryAddress?.sameAsBilling ?? true,
            addressLine1: customer.deliveryAddress?.addressLine1 || '',
            city: customer.deliveryAddress?.city || customer.billingAddress?.city || 'Ahmedabad',
            state: customer.deliveryAddress?.state || customer.billingAddress?.state || 'Gujarat',
            country: customer.deliveryAddress?.country || 'India',
            pincode: customer.deliveryAddress?.pincode || ''
          },
          gstDetails: {
            gstNumber: customer.gstDetails?.gstNumber || '',
            panNumber: customer.gstDetails?.panNumber || ''
          },
          technicalRequirements: customer.technicalRequirements || '',
          qcRequirements: customer.qcRequirements || '',
          customerRequirements: customer.customerRequirements || '',
          specialInstructions: customer.specialInstructions || ''
        });
      } else {
        setForm({
          companyName: '',
          customerName: '',
          niltoneCode: '',
          category: 'Corporate',
          paymentTerms: 'Net 30',
          status: 'Active',
          contactPersons: [
            { name: '', mobile: '', email: '', designation: '', isPrimary: true }
          ],
          billingAddress: {
            addressLine1: '',
            addressLine2: '',
            city: 'Ahmedabad',
            state: 'Gujarat',
            country: 'India',
            pincode: ''
          },
          deliveryAddress: {
            sameAsBilling: true,
            addressLine1: '',
            city: 'Ahmedabad',
            state: 'Gujarat',
            country: 'India',
            pincode: ''
          },
          gstDetails: {
            gstNumber: '',
            panNumber: ''
          },
          technicalRequirements: '',
          qcRequirements: '',
          customerRequirements: '',
          specialInstructions: ''
        });
      }
    }
  }, [isOpen, customer]);

  if (!isOpen) return null;

  const handleContactChange = (index, field, value) => {
    setForm(prev => {
      const updated = [...prev.contactPersons];
      if (field === 'isPrimary' && value === true) {
        // Set all others to false
        return {
          ...prev,
          contactPersons: updated.map((c, i) => ({ ...c, isPrimary: i === index }))
        };
      }
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, contactPersons: updated };
    });
  };

  const handleAddContact = () => {
    setForm(prev => ({
      ...prev,
      contactPersons: [
        ...prev.contactPersons,
        { name: '', mobile: '', email: '', designation: '', isPrimary: false }
      ]
    }));
  };

  const handleRemoveContact = (index) => {
    if (form.contactPersons.length <= 1) return;
    setForm(prev => {
      const filtered = prev.contactPersons.filter((_, i) => i !== index);
      // Ensure at least one is primary
      if (!filtered.some(c => c.isPrimary) && filtered.length > 0) {
        filtered[0].isPrimary = true;
      }
      return { ...prev, contactPersons: filtered };
    });
  };

  const handleGstChange = (val) => {
    const clean = val.toUpperCase().trim();
    setForm(prev => {
      let pan = prev.gstDetails.panNumber;
      if (!pan && clean.length === 15) {
        pan = clean.substring(2, 12);
      }
      return {
        ...prev,
        gstDetails: {
          ...prev.gstDetails,
          gstNumber: clean,
          panNumber: pan
        }
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.companyName.trim()) {
      addToast('Company Name is required', 'warning');
      return;
    }

    if (!form.billingAddress.city.trim()) {
      addToast('Billing City is required', 'warning');
      return;
    }

    // Validate Contact Persons
    const validContacts = form.contactPersons.filter(c => c.name.trim() || c.mobile.trim());
    if (validContacts.length === 0) {
      addToast('Please provide at least one Contact Person (Name and Mobile)', 'warning');
      return;
    }

    for (let i = 0; i < validContacts.length; i++) {
      const c = validContacts[i];
      if (!c.name.trim()) {
        addToast(`Contact #${i + 1} requires a valid Name`, 'warning');
        return;
      }
      if (!c.mobile.trim()) {
        addToast(`Contact "${c.name}" requires a valid Mobile number`, 'warning');
        return;
      }
    }

    // Validate GST format if provided (15 alphanumeric characters)
    const cleanGst = form.gstDetails.gstNumber.trim().toUpperCase();
    if (cleanGst) {
      if (cleanGst.length !== 15) {
        addToast(`GST Number must be exactly 15 characters long (currently ${cleanGst.length} digits).`, 'error');
        return;
      }
      if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(cleanGst)) {
        addToast(`Invalid GST Number format: '${cleanGst}'. Standard 15-character Indian format required (e.g. 24AAAAA0000A1Z5)`, 'error');
        return;
      }
    }

    let pan = form.gstDetails.panNumber.trim().toUpperCase();
    if (!pan && cleanGst.length === 15) {
      pan = cleanGst.substring(2, 12);
    }

    setIsSubmitting(true);
    try {
      const payload = {
        companyName: form.companyName.trim(),
        customerName: (form.customerName || form.companyName).trim(),
        category: form.category,
        paymentTerms: form.paymentTerms,
        status: form.status,
        contactPersons: validContacts.map((c, idx) => ({
          name: c.name.trim(),
          mobile: c.mobile.trim(),
          email: c.email ? c.email.trim().toLowerCase() : '',
          designation: c.designation ? c.designation.trim() : '',
          isPrimary: idx === 0 ? true : Boolean(c.isPrimary)
        })),
        billingAddress: {
          addressLine1: form.billingAddress.addressLine1.trim(),
          addressLine2: form.billingAddress.addressLine2.trim(),
          city: form.billingAddress.city.trim(),
          state: form.billingAddress.state.trim() || 'Gujarat',
          country: form.billingAddress.country.trim() || 'India',
          pincode: form.billingAddress.pincode.trim()
        },
        deliveryAddress: {
          sameAsBilling: Boolean(form.deliveryAddress.sameAsBilling),
          addressLine1: form.deliveryAddress.sameAsBilling ? form.billingAddress.addressLine1.trim() : form.deliveryAddress.addressLine1.trim(),
          city: form.deliveryAddress.sameAsBilling ? form.billingAddress.city.trim() : form.deliveryAddress.city.trim(),
          state: form.deliveryAddress.sameAsBilling ? (form.billingAddress.state.trim() || 'Gujarat') : (form.deliveryAddress.state.trim() || 'Gujarat'),
          country: 'India',
          pincode: form.deliveryAddress.sameAsBilling ? form.billingAddress.pincode.trim() : form.deliveryAddress.pincode.trim()
        },
        gstDetails: {
          gstNumber: cleanGst,
          panNumber: pan,
          legalName: form.companyName.trim(),
          tradeName: (form.customerName || form.companyName).trim(),
          gstStatus: cleanGst ? 'Active' : 'Unregistered',
          registeredState: form.billingAddress.state.trim() || 'Gujarat'
        },
        technicalRequirements: form.technicalRequirements.trim(),
        qcRequirements: form.qcRequirements.trim(),
        customerRequirements: form.customerRequirements.trim(),
        specialInstructions: form.specialInstructions.trim()
      };

      if (form.niltoneCode.trim()) {
        payload.niltoneCode = form.niltoneCode.trim().toUpperCase();
      }

      if (isEditing) {
        await customerApi.update(customer._id || customer.id, payload);
        addToast(`Customer "${form.companyName}" updated successfully!`, 'success');
      } else {
        await customerApi.create(payload);
        addToast(`Customer "${form.companyName}" created successfully!`, 'success');
      }

      onSaved();
    } catch (err) {
      console.error('Save customer error:', err);
      addToast(err?.message || 'Failed to save customer', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '7px 11px',
    borderRadius: 7,
    border: '1.5px solid #cbd5e1',
    fontSize: 12.5,
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box',
    backgroundColor: '#ffffff'
  };

  const labelStyle = {
    display: 'block',
    fontSize: 11.5,
    fontWeight: 700,
    color: '#475569',
    marginBottom: 4
  };

  const sectionHeaderStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 12,
    fontWeight: 800,
    color: '#1e293b',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    marginBottom: 8,
    borderBottom: '1px solid #f1f5f9',
    paddingBottom: 4
  };

  return (
    <CrmModal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Customer Master (${customer?.customerCode})` : 'Create Customer Master'}
      maxWidth={780}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* 1. Basic Company Information */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', padding: '12px 14px' }}>
          <div style={sectionHeaderStyle}>
            <Building size={14} color="#2E6FA0" />
            <span>Company Identification</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={labelStyle}>Company Name <span style={{ color: '#dc2626' }}>*</span></label>
              <input
                type="text"
                required
                placeholder="e.g. Apex Industries Pvt Ltd"
                value={form.companyName}
                onChange={e => setForm(f => ({ ...f, companyName: e.target.value }))}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Customer Name / Trade Brand</label>
              <input
                type="text"
                placeholder="e.g. Apex"
                value={form.customerName}
                onChange={e => setForm(f => ({ ...f, customerName: e.target.value }))}
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
            <div>
              <label style={labelStyle}>Category</label>
              <select
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                style={inputStyle}
              >
                {CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Account Status</label>
              <select
                value={form.status}
                onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                style={inputStyle}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        {/* 2. Contact Persons (Multi-contact support) */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', padding: '12px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, borderBottom: '1px solid #f1f5f9', paddingBottom: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 800, color: '#1e293b', textTransform: 'uppercase' }}>
              <Users size={14} color="#059669" />
              <span>Contact Persons ({form.contactPersons.length})</span>
            </div>
            <button
              type="button"
              onClick={handleAddContact}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '4px 8px',
                borderRadius: 6,
                backgroundColor: '#edf5fb',
                color: '#2E6FA0',
                border: '1px solid #c0d8ec',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <Plus size={12} />
              <span>Add Contact Person</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {form.contactPersons.map((cp, idx) => (
              <div
                key={idx}
                style={{
                  padding: '10px 12px',
                  borderRadius: 7,
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 700, color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="primaryContactRadio"
                      checked={Boolean(cp.isPrimary)}
                      onChange={() => handleContactChange(idx, 'isPrimary', true)}
                    />
                    <span>Primary Contact</span>
                  </label>
                  {form.contactPersons.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveContact(idx)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#ef4444',
                        cursor: 'pointer',
                        padding: 2
                      }}
                      title="Remove contact"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                  <div>
                    <label style={{ ...labelStyle, fontSize: 11 }}>Name <span style={{ color: '#dc2626' }}>*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rajesh Shah"
                      value={cp.name}
                      onChange={e => handleContactChange(idx, 'name', e.target.value)}
                      style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                    />
                  </div>
                  <div>
                    <label style={{ ...labelStyle, fontSize: 11 }}>Mobile <span style={{ color: '#dc2626' }}>*</span></label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      pattern="\d{10}"
                      required
                      placeholder="e.g. 9876543210"
                      value={cp.mobile}
                      onChange={e => handleContactChange(idx, 'mobile', e.target.value.replace(/\D/g, '').slice(0, 10))}
                      style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                    />
                  </div>
                  <div>
                    <label style={{ ...labelStyle, fontSize: 11 }}>Email</label>
                    <input
                      type="email"
                      placeholder="rajesh@company.com"
                      value={cp.email}
                      onChange={e => handleContactChange(idx, 'email', e.target.value)}
                      style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                    />
                  </div>
                  <div>
                    <label style={{ ...labelStyle, fontSize: 11 }}>Designation</label>
                    <input
                      type="text"
                      placeholder="Purchase Head"
                      value={cp.designation}
                      onChange={e => handleContactChange(idx, 'designation', e.target.value)}
                      style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Billing & Delivery Address */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', padding: '12px 14px' }}>
          <div style={sectionHeaderStyle}>
            <MapPin size={14} color="#0284c7" />
            <span>Addresses & Logistics</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
            <div>
              <label style={labelStyle}>Billing Address Line 1</label>
              <input
                type="text"
                placeholder="Plot 42, GIDC Estate"
                value={form.billingAddress.addressLine1}
                onChange={e => setForm(f => ({ ...f, billingAddress: { ...f.billingAddress, addressLine1: e.target.value } }))}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Pincode</label>
              <input
                type="text"
                placeholder="380015"
                value={form.billingAddress.pincode}
                onChange={e => setForm(f => ({ ...f, billingAddress: { ...f.billingAddress, pincode: e.target.value } }))}
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginTop: 8 }}>
            <div>
              <label style={labelStyle}>City <span style={{ color: '#dc2626' }}>*</span></label>
              <input
                type="text"
                required
                placeholder="Ahmedabad"
                value={form.billingAddress.city}
                onChange={e => setForm(f => ({ ...f, billingAddress: { ...f.billingAddress, city: e.target.value } }))}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>State</label>
              <input
                type="text"
                placeholder="Gujarat"
                value={form.billingAddress.state}
                onChange={e => setForm(f => ({ ...f, billingAddress: { ...f.billingAddress, state: e.target.value } }))}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Country</label>
              <input
                type="text"
                placeholder="India"
                value={form.billingAddress.country}
                onChange={e => setForm(f => ({ ...f, billingAddress: { ...f.billingAddress, country: e.target.value } }))}
                style={inputStyle}
              />
            </div>
          </div>

          {/* Delivery Address Toggle */}
          <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid #f1f5f9' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#334155', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={Boolean(form.deliveryAddress.sameAsBilling)}
                onChange={e => setForm(f => ({ ...f, deliveryAddress: { ...f.deliveryAddress, sameAsBilling: e.target.checked } }))}
              />
              <span>Delivery address is identical to Billing address</span>
            </label>

            {!form.deliveryAddress.sameAsBilling && (
              <div style={{ marginTop: 8, padding: '10px 12px', borderRadius: 6, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>Separate Delivery Plant Address</div>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
                  <input
                    type="text"
                    placeholder="Delivery Plant Address Line"
                    value={form.deliveryAddress.addressLine1}
                    onChange={e => setForm(f => ({ ...f, deliveryAddress: { ...f.deliveryAddress, addressLine1: e.target.value } }))}
                    style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                  />
                  <input
                    type="text"
                    placeholder="Delivery Pincode"
                    value={form.deliveryAddress.pincode}
                    onChange={e => setForm(f => ({ ...f, deliveryAddress: { ...f.deliveryAddress, pincode: e.target.value } }))}
                    style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input
                    type="text"
                    placeholder="Delivery City"
                    value={form.deliveryAddress.city}
                    onChange={e => setForm(f => ({ ...f, deliveryAddress: { ...f.deliveryAddress, city: e.target.value } }))}
                    style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                  />
                  <input
                    type="text"
                    placeholder="Delivery State"
                    value={form.deliveryAddress.state}
                    onChange={e => setForm(f => ({ ...f, deliveryAddress: { ...f.deliveryAddress, state: e.target.value } }))}
                    style={{ ...inputStyle, padding: '6px 9px', fontSize: 12 }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 4. GST & Statutory Info */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0', padding: '12px 14px' }}>
          <div style={sectionHeaderStyle}>
            <Tag size={14} color="#d97706" />
            <span>GST & Tax Compliance</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <label style={labelStyle}>GST Number (15 digits)</label>
                <span style={{ fontSize: 11, fontWeight: 700, color: form.gstDetails.gstNumber.length === 15 ? '#059669' : '#64748b' }}>
                  {form.gstDetails.gstNumber.length}/15
                </span>
              </div>
              <input
                type="text"
                maxLength={15}
                placeholder="24AAAAA0000A1Z5"
                value={form.gstDetails.gstNumber}
                onChange={e => handleGstChange(e.target.value)}
                style={{ ...inputStyle, fontFamily: 'monospace' }}
              />
            </div>
            <div>
              <label style={labelStyle}>PAN Number (10 digits)</label>
              <input
                type="text"
                maxLength={10}
                placeholder="AAAAA0000A"
                value={form.gstDetails.panNumber}
                onChange={e => setForm(f => ({ ...f, gstDetails: { ...f.gstDetails, panNumber: e.target.value.toUpperCase().trim() } }))}
                style={{ ...inputStyle, fontFamily: 'monospace' }}
              />
            </div>
          </div>
        </div>

        {/* 5. Technical & QC Parameters (Direct Backend Support) */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1.5px solid #c0d8ec', padding: '12px 14px' }}>
          <div style={{ ...sectionHeaderStyle, color: '#2E6FA0' }}>
            <Sliders size={14} color="#2E6FA0" />
            <span>Technical & QC Specifications (Manufacturing Standards)</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
            <div>
              <label style={labelStyle}>
                Technical Requirements (Substrate / Powder / Speeds)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Aluminium 6063-T6, Pure Polyester powder, 1.8 m/min line speed, 200°C x 10 min curing tolerance..."
                value={form.technicalRequirements}
                onChange={e => setForm(f => ({ ...f, technicalRequirements: e.target.value }))}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>

            <div>
              <label style={labelStyle}>
                QC Parameters (DFT Microns / MEK / Gloss / Shade)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Target DFT 65-80 microns, MEK test Pass 50 double rubs, 60° Gloss 75-85 GU, Shade match Delta E < 0.5..."
                value={form.qcRequirements}
                onChange={e => setForm(f => ({ ...f, qcRequirements: e.target.value }))}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginTop: 8 }}>
            <div>
              <label style={labelStyle}>Special Instructions (Masking & Packing)</label>
              <textarea
                rows={2}
                placeholder="e.g. High-temp silicone plug masking on inner threads, foam wrap packing for transit..."
                value={form.specialInstructions}
                onChange={e => setForm(f => ({ ...f, specialInstructions: e.target.value }))}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>

            <div>
              <label style={labelStyle}>General Product / Client Requirements</label>
              <textarea
                rows={2}
                placeholder="e.g. Regular monthly volume 5 tons, dispatch against LR..."
                value={form.customerRequirements}
                onChange={e => setForm(f => ({ ...f, customerRequirements: e.target.value }))}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, marginTop: 6, paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: 7,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontSize: 12.5,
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
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 22px',
              borderRadius: 7,
              backgroundColor: '#2E6FA0',
              color: '#ffffff',
              border: 'none',
              fontSize: 13,
              fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.7 : 1,
              boxShadow: '0 2px 6px rgba(46,111,160,0.25)'
            }}
          >
            {isSubmitting ? (
              <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
            ) : null}
            <span>{isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Customer'}</span>
          </button>
        </div>
      </form>
    </CrmModal>
  );
};

export default CrmCustomers;
