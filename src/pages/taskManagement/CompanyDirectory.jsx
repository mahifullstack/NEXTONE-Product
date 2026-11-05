import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2, Plus, Search, Filter, RefreshCw, Calendar, Mail, Phone,
  MapPin, Shield, CheckCircle2, AlertTriangle, XCircle, Clock,
  ExternalLink, Edit3, Trash2, Key, Database, Cloud, ChevronRight,
  Eye, EyeOff, Check, X, ArrowUpDown, Layers, Users, ListTodo, ShieldAlert
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { companyApi } from '../../utils/api.js';

const BRAND = '#2E6FA0';
const BRAND_HOVER = '#245a84';
const BRAND_LIGHT = '#eef5fa';

// Persistent memory cache to prevent data blinking on mount / login
let cachedCompanies = null;

export const CompanyDirectory = () => {
  const navigate = useNavigate();
  const { currentUser, addToast } = useTaskContext();

  const isSuperAdmin = currentUser?.role === 'super_admin' || currentUser?.backendRole === 'super_admin';

  // Strict access: Company users are redirected to task dashboard
  useEffect(() => {
    if (currentUser && !isSuperAdmin) {
      navigate('/tasks/dashboard', { replace: true });
    }
  }, [currentUser, isSuperAdmin, navigate]);

  // Clean date formatter
  const formatDateClean = (d) => {
    if (!d) return 'N/A';
    try {
      const dt = new Date(d);
      return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return 'N/A';
    }
  };

  // Company list state - pre-populated from memory cache if available for zero-blink load
  const [companies, setCompanies] = useState(() => cachedCompanies || []);
  const [isLoading, setIsLoading] = useState(() => !cachedCompanies || cachedCompanies.length === 0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all | active | inactive | expired
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);

  // Form Submitting state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Password visibility toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showDbPassword, setShowDbPassword] = useState(false);
  const [showCloudinarySecret, setShowCloudinarySecret] = useState(false);

  // MongoDB connection test state
  const [isTestingDb, setIsTestingDb] = useState(false);
  const [dbTestResult, setDbTestResult] = useState(null);

  // Form state for Create / Edit
  const initialFormState = {
    name: '',
    email: '',
    mobile: '',
    password: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    country: 'India',
    postalCode: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    userLimit: 5,
    userSubscriptionStartDate: new Date().toISOString().split('T')[0],
    userSubscriptionEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    mongoDbIdentifier: '',
    mongoDbHost: '127.0.0.1',
    mongoDbPort: 27017,
    mongoDbUser: '',
    mongoDbPassword: '',
    mongoDbUri: '',
    cloudinaryCloudName: '',
    cloudinaryApiKey: '',
    cloudinaryApiSecret: '',
    isActive: true,
    hideUsers: false,
    allowCompanyUserCreation: false,
    allowCompanyDepartmentCreation: false,
  };
  const [formData, setFormData] = useState(initialFormState);

  // Renewal Form State
  const [renewalEndDate, setRenewalEndDate] = useState('');
  const [renewalNotes, setRenewalNotes] = useState('');

  // Fetch Companies smoothly without blinking
  const loadCompanies = useCallback(async (quiet = false) => {
    if (!quiet && (!cachedCompanies || cachedCompanies.length === 0)) {
      setIsLoading(true);
    }
    try {
      const res = await companyApi.getCompanies({
        search: searchQuery,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        sortBy,
        sortOrder,
      });
      if (res?.success && Array.isArray(res.data)) {
        cachedCompanies = res.data;
        setCompanies(res.data);
      } else {
        if (!cachedCompanies) setCompanies([]);
      }
    } catch (err) {
      console.error('Error loading companies:', err);
      addToast?.(err.message || 'Failed to load company directory', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, statusFilter, sortBy, sortOrder]);

  useEffect(() => {
    loadCompanies(cachedCompanies && cachedCompanies.length > 0);
  }, [loadCompanies]);

  // Metrics computation
  const metrics = useMemo(() => {
    const total = companies.length;
    let active = 0;
    let expired = 0;
    let inactive = 0;
    let totalUsers = 0;

    companies.forEach((c) => {
      totalUsers += c.userCount || 0;
      if (c.validityStatus === 'expired') expired++;
      else if (c.validityStatus === 'inactive' || c.isActive === false) inactive++;
      else active++;
    });

    return { total, active, expired, inactive, totalUsers };
  }, [companies]);

  // Open Create Modal
  const handleOpenCreate = () => {
    setFormData(initialFormState);
    setFormError('');
    setDbTestResult(null);
    setShowPassword(false);
    setShowDbPassword(false);
    setShowCloudinarySecret(false);
    setIsCreateModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (company) => {
    setSelectedCompany(company);
    setFormData({
      name: company.name || '',
      email: company.email || '',
      mobile: company.mobile || '',
      password: '', // blank unless updating
      addressLine1: company.addressLine1 || '',
      addressLine2: company.addressLine2 || '',
      city: company.city || '',
      state: company.state || '',
      country: company.country || 'India',
      postalCode: company.postalCode || '',
      startDate: company.startDate ? new Date(company.startDate).toISOString().split('T')[0] : '',
      endDate: company.endDate ? new Date(company.endDate).toISOString().split('T')[0] : '',
      userLimit: company.userLimit || 5,
      userSubscriptionStartDate: company.userSubscriptionStartDate ? new Date(company.userSubscriptionStartDate).toISOString().split('T')[0] : '',
      userSubscriptionEndDate: company.userSubscriptionEndDate ? new Date(company.userSubscriptionEndDate).toISOString().split('T')[0] : '',
      mongoDbIdentifier: company.mongoDbIdentifier || '',
      mongoDbHost: company.mongoDbHost || '127.0.0.1',
      mongoDbPort: company.mongoDbPort || 27017,
      mongoDbUser: company.mongoDbUser || '',
      mongoDbPassword: '',
      mongoDbUri: company.mongoDbUri || '',
      cloudinaryCloudName: company.cloudinaryCloudName || '',
      cloudinaryApiKey: company.cloudinaryApiKey || '',
      cloudinaryApiSecret: '',
      isActive: company.isActive !== false,
      hideUsers: Boolean(company.hideUsers) || false,
      allowCompanyUserCreation: Boolean(company.allowCompanyUserCreation) || false,
      allowCompanyDepartmentCreation: Boolean(company.allowCompanyDepartmentCreation) || false,
    });
    setFormError('');
    setDbTestResult(null);
    setShowPassword(false);
    setShowDbPassword(false);
    setShowCloudinarySecret(false);
    setIsEditModalOpen(true);
  };

  // Handle Testing MongoDB URI Connection
  const handleTestMongoConnection = async () => {
    const uriToTest = formData.mongoDbUri?.trim();
    if (!uriToTest) {
      setDbTestResult({ success: false, message: 'Please enter a MongoDB connection URL first' });
      return;
    }
    setIsTestingDb(true);
    setDbTestResult(null);
    try {
      const res = await companyApi.testMongoConnection(uriToTest);
      if (res?.success) {
        setDbTestResult({ success: true, message: res.message || 'Connected successfully to MongoDB!' });
      } else {
        setDbTestResult({ success: false, message: res?.message || 'Failed to connect to MongoDB' });
      }
    } catch (err) {
      setDbTestResult({ success: false, message: err.message || 'Connection test error' });
    } finally {
      setIsTestingDb(false);
    }
  };

  // Open Renew Modal
  const handleOpenRenew = (company) => {
    setSelectedCompany(company);
    const currEnd = company.endDate ? new Date(company.endDate) : new Date();
    // Default to +1 year from current end date or from now
    const baseDate = currEnd > new Date() ? currEnd : new Date();
    const newEnd = new Date(baseDate);
    newEnd.setFullYear(newEnd.getFullYear() + 1);

    setRenewalEndDate(newEnd.toISOString().split('T')[0]);
    setRenewalNotes('');
    setFormError('');
    setIsRenewModalOpen(true);
  };

  // Open Delete Modal
  const handleOpenDelete = (company) => {
    setSelectedCompany(company);
    setIsDeleteModalOpen(true);
  };

  // Handle Create Company Submit
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.name.trim()) return setFormError('Company name is required');
    if (!formData.email.trim()) return setFormError('Company email is required');
    const cleanMobile = (formData.mobile || '').replace(/\D/g, '');
    if (!cleanMobile) return setFormError('Mobile number is required');
    if (cleanMobile.length !== 10) return setFormError('Mobile number must be exactly 10 digits');
    if (!formData.password || formData.password.length < 6) return setFormError('Password must be at least 6 characters');
    if (!formData.startDate) return setFormError('Start date is required');
    if (!formData.endDate) return setFormError('End date is required');

    setIsSubmitting(true);
    try {
      const res = await companyApi.createCompany(formData);
      if (res?.success) {
        addToast?.(res.message || 'Company created successfully!', 'success');
        setIsCreateModalOpen(false);
        loadCompanies();
      } else {
        setFormError(res?.message || 'Failed to create company');
      }
    } catch (err) {
      setFormError(err.message || 'An error occurred while creating company');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Edit Company Submit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.name.trim()) return setFormError('Company name is required');
    if (!formData.email.trim()) return setFormError('Company email is required');
    const cleanMobile = (formData.mobile || '').replace(/\D/g, '');
    if (!cleanMobile) return setFormError('Mobile number is required');
    if (cleanMobile.length !== 10) return setFormError('Mobile number must be exactly 10 digits');
    if (!formData.startDate) return setFormError('Start date is required');
    if (!formData.endDate) return setFormError('End date is required');

    setIsSubmitting(true);
    try {
      const payload = { ...formData };
      if (!payload.password) delete payload.password;
      if (!payload.mongoDbPassword) delete payload.mongoDbPassword;
      if (!payload.cloudinaryApiSecret) delete payload.cloudinaryApiSecret;

      const res = await companyApi.updateCompany(selectedCompany._id, payload);
      if (res?.success) {
        addToast?.('Company updated successfully!', 'success');
        setIsEditModalOpen(false);
        loadCompanies();
      } else {
        setFormError(res?.message || 'Failed to update company');
      }
    } catch (err) {
      setFormError(err.message || 'An error occurred while updating company');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Renew Submit
  const handleRenewSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!renewalEndDate) return setFormError('Please select a new End Date');

    setIsSubmitting(true);
    try {
      const res = await companyApi.renewCompany(selectedCompany._id, {
        endDate: renewalEndDate,
        notes: renewalNotes,
        activate: true,
      });
      if (res?.success) {
        addToast?.(res.message || 'Company renewed successfully!', 'success');
        setIsRenewModalOpen(false);
        loadCompanies();
      } else {
        setFormError(res?.message || 'Failed to renew company');
      }
    } catch (err) {
      setFormError(err.message || 'An error occurred while renewing company');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Toggle Active/Inactive
  const handleToggleStatus = async (company) => {
    try {
      const res = await companyApi.toggleCompanyStatus(company._id);
      if (res?.success) {
        addToast?.(res.message || `Company status updated`, 'success');
        loadCompanies();
      }
    } catch (err) {
      addToast?.(err.message || 'Failed to update company status', 'error');
    }
  };

  // Handle Delete Submit
  const handleDeleteSubmit = async () => {
    setIsSubmitting(true);
    try {
      const res = await companyApi.deleteCompany(selectedCompany._id);
      if (res?.success) {
        addToast?.('Company deleted successfully', 'success');
        setIsDeleteModalOpen(false);
        loadCompanies();
      }
    } catch (err) {
      addToast?.(err.message || 'Failed to delete company', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Quick preset helper for renewal dates
  const handlePresetRenew = (months) => {
    const currEnd = selectedCompany?.endDate ? new Date(selectedCompany.endDate) : new Date();
    const baseDate = currEnd > new Date() ? currEnd : new Date();
    const newEnd = new Date(baseDate);
    newEnd.setMonth(newEnd.getMonth() + months);
    setRenewalEndDate(newEnd.toISOString().split('T')[0]);
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1440px', margin: '0 auto', color: '#1e293b' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: `${BRAND}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: BRAND }}>
              <Building2 size={24} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0f172a' }}>Company Management</h1>
              <p style={{ margin: 0, fontSize: '14px', color: '#64748b' }}>
                Manage all registered companies, configure credentials, track validity, and manage tenant users.
              </p>
            </div>
          </div>
        </div>

        {isSuperAdmin && (
          <button
            type="button"
            onClick={handleOpenCreate}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: BRAND,
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              padding: '10px 18px',
              fontWeight: 600,
              fontSize: '14px',
              cursor: 'pointer',
              boxShadow: '0 2px 4px rgba(46, 111, 160, 0.25)',
              transition: 'background-color 0.2s',
            }}
            onMouseOver={(e) => (e.currentTarget.style.backgroundColor = BRAND_HOVER)}
            onMouseOut={(e) => (e.currentTarget.style.backgroundColor = BRAND)}
          >
            <Plus size={18} />
            <span>Create Company</span>
          </button>
        )}
      </div>

      {/* Metrics Stat Cards — Compact & Responsive */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '16px' }}>
        <div style={{ backgroundColor: '#ffffff', borderRadius: 10, padding: '14px 16px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Total Companies</span>
            <div style={{ width: 30, height: 30, borderRadius: 6, backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569' }}>
              <Building2 size={16} />
            </div>
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', marginTop: 6 }}>{metrics.total}</div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: 2 }}>Registered accounts</div>
        </div>

        <div style={{ backgroundColor: '#ffffff', borderRadius: 10, padding: '14px 16px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Active Companies</span>
            <div style={{ width: 30, height: 30, borderRadius: 6, backgroundColor: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981' }}>
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#10b981', marginTop: 6 }}>{metrics.active}</div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: 2 }}>Valid subscription</div>
        </div>

        <div style={{ backgroundColor: '#ffffff', borderRadius: 10, padding: '14px 16px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Expired / Inactive</span>
            <div style={{ width: 30, height: 30, borderRadius: 6, backgroundColor: '#fff1f2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f43f5e' }}>
              <AlertTriangle size={16} />
            </div>
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#f43f5e', marginTop: 6 }}>{metrics.expired + metrics.inactive}</div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: 2 }}>Needs renewal</div>
        </div>

        <div style={{ backgroundColor: '#ffffff', borderRadius: 10, padding: '14px 16px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Total Users</span>
            <div style={{ width: 30, height: 30, borderRadius: 6, backgroundColor: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#3b82f6' }}>
              <Users size={16} />
            </div>
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#2563eb', marginTop: 6 }}>{metrics.totalUsers}</div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: 2 }}>Across all tenants</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: 10, padding: '12px 16px', border: '1px solid #e2e8f0', marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        {/* Search Input */}
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '380px' }}>
          <Search size={16} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search company by name, email, mobile, city..."
            style={{
              width: '100%',
              padding: '8px 12px 8px 34px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              fontSize: '13px',
              outline: 'none',
              boxSizing: 'border-box',
              transition: 'border-color 0.2s',
            }}
            onFocus={(e) => (e.target.style.borderColor = BRAND)}
            onBlur={(e) => (e.target.style.borderColor = '#cbd5e1')}
          />
        </div>

        {/* Status Filter Chips */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {['all', 'active', 'inactive', 'expired'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              style={{
                padding: '6px 12px',
                borderRadius: 20,
                fontSize: '12px',
                fontWeight: 600,
                border: statusFilter === st ? `1.5px solid ${BRAND}` : '1px solid #e2e8f0',
                backgroundColor: statusFilter === st ? `${BRAND}15` : '#ffffff',
                color: statusFilter === st ? BRAND : '#64748b',
                cursor: 'pointer',
                textTransform: 'capitalize',
                transition: 'all 0.15s ease',
              }}
            >
              {st}
            </button>
          ))}

          <button
            type="button"
            onClick={loadCompanies}
            title="Refresh Directory"
            style={{
              width: 32,
              height: 32,
              borderRadius: 6,
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              color: '#64748b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Companies List Table — Adjustable & Streamlined */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
        {isLoading ? (
          <div style={{ padding: '60px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
            <div style={{ width: 32, height: 32, border: `3px solid ${BRAND}33`, borderTopColor: BRAND, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
            <span style={{ marginTop: 12, fontSize: '13px', fontWeight: 500 }}>Loading companies...</span>
          </div>
        ) : companies.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: '#64748b' }}>
            <Building2 size={44} style={{ color: '#cbd5e1', marginBottom: 10 }} />
            <h3 style={{ margin: '0 0 6px 0', fontSize: '16px', fontWeight: 700, color: '#334155' }}>No companies found</h3>
            <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: '#94a3b8' }}>
              {searchQuery ? 'Try adjusting your search criteria or clear filters.' : 'Get started by creating your first company account.'}
            </p>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={handleOpenCreate}
                style={{
                  backgroundColor: BRAND,
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: 6,
                  padding: '8px 16px',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Create Company
              </button>
            )}
          </div>
        ) : (
          <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', width: '100%' }}>
            <table style={{ width: '100%', minWidth: '860px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                  <th style={{ padding: '11px 14px', fontWeight: 600, fontSize: '12px', whiteSpace: 'nowrap' }}>Company</th>
                  <th style={{ padding: '11px 14px', fontWeight: 600, fontSize: '12px', whiteSpace: 'nowrap' }}>Contact</th>
                  <th style={{ padding: '11px 14px', fontWeight: 600, fontSize: '12px', whiteSpace: 'nowrap' }}>Location</th>
                  <th style={{ padding: '11px 14px', fontWeight: 600, fontSize: '12px', whiteSpace: 'nowrap' }}>Validity</th>
                  <th style={{ padding: '11px 14px', fontWeight: 600, fontSize: '12px', whiteSpace: 'nowrap' }}>Status</th>
                  <th style={{ padding: '11px 14px', fontWeight: 600, fontSize: '12px', whiteSpace: 'nowrap', textAlign: 'center' }}>Users</th>
                  <th style={{ padding: '11px 14px', fontWeight: 600, fontSize: '12px', whiteSpace: 'nowrap', textAlign: 'center' }}>Tasks</th>
                  <th style={{ padding: '11px 14px', fontWeight: 600, fontSize: '12px', textAlign: 'right', whiteSpace: 'nowrap' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {companies.map((company) => {
                  const isExpired = company.validityStatus === 'expired';
                  const isInactive = company.validityStatus === 'inactive' || company.isActive === false;
                  const isUpcoming = company.validityStatus === 'upcoming';

                  return (
                    <tr
                      key={company._id}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                      onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      {/* Company Name & Code */}
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: 8,
                              backgroundColor: `${BRAND}15`,
                              color: BRAND,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '14px',
                              flexShrink: 0,
                            }}
                          >
                            {company.name ? company.name.charAt(0).toUpperCase() : 'C'}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div
                              onClick={() => navigate(`/tasks/companies/${company._id}`)}
                              style={{ fontWeight: 600, color: '#0f172a', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
                              onMouseOver={(e) => (e.currentTarget.style.color = BRAND)}
                              onMouseOut={(e) => (e.currentTarget.style.color = '#0f172a')}
                            >
                              <span>{company.name}</span>
                              <ExternalLink size={12} style={{ opacity: 0.55 }} />
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748b', marginTop: 1, display: 'flex', alignItems: 'center', gap: 4 }}>
                              <span style={{ backgroundColor: '#f1f5f9', padding: '1px 5px', borderRadius: 4, fontFamily: 'monospace', fontWeight: 600 }}>
                                {company.companyCode || `COMP-${company._id.slice(-4).toUpperCase()}`}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Contact Info */}
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: '12px', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#334155' }} title={company.email}>
                            <Mail size={12} style={{ color: '#94a3b8', flexShrink: 0 }} />
                            <span style={{ maxWidth: 170, overflow: 'hidden', textOverflow: 'ellipsis' }}>{company.email}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#64748b' }}>
                            <Phone size={12} style={{ color: '#94a3b8', flexShrink: 0 }} />
                            <span>{company.mobile}</span>
                          </div>
                        </div>
                      </td>

                      {/* Location */}
                      <td style={{ padding: '12px 14px', color: '#475569' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '12px', whiteSpace: 'nowrap' }}>
                          <MapPin size={12} style={{ color: '#94a3b8', flexShrink: 0 }} />
                          <span style={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {[company.city, company.state, company.country].filter(Boolean).join(', ') || 'India'}
                          </span>
                        </div>
                      </td>

                      {/* Validity Period */}
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontSize: '12px', color: '#334155', fontWeight: 500, whiteSpace: 'nowrap' }}>
                          {formatDateClean(company.startDate)} – {formatDateClean(company.endDate)}
                        </div>
                        <div style={{ marginTop: 3 }}>
                          {isExpired ? (
                            <span style={{ fontSize: '10.5px', color: '#e11d48', fontWeight: 600, backgroundColor: '#ffe4e6', padding: '2px 7px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap' }}>
                              Expired ({Math.abs(company.daysRemaining)}d ago)
                            </span>
                          ) : isUpcoming ? (
                            <span style={{ fontSize: '10.5px', color: '#0284c7', fontWeight: 600, backgroundColor: '#e0f2fe', padding: '2px 7px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap' }}>
                              Starts soon
                            </span>
                          ) : (
                            <span style={{ fontSize: '10.5px', color: '#059669', fontWeight: 600, backgroundColor: '#d1fae5', padding: '2px 7px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap' }} title="Inclusive subscription period">
                              {company.daysRemaining} days left
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '12px 14px' }}>
                        {isExpired ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: '3px 8px', borderRadius: 14, backgroundColor: '#fff1f2', color: '#e11d48', fontSize: '11px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                            <XCircle size={12} /> Expired
                          </span>
                        ) : isInactive ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: '3px 8px', borderRadius: 14, backgroundColor: '#f1f5f9', color: '#64748b', fontSize: '11px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                            <AlertTriangle size={12} /> Inactive
                          </span>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: '3px 8px', borderRadius: 14, backgroundColor: '#ecfdf5', color: '#059669', fontSize: '11px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                            <CheckCircle2 size={12} /> Active
                          </span>
                        )}
                      </td>

                      {/* User Limit & Capacity */}
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '3px 8px',
                            borderRadius: 6,
                            backgroundColor: company.isLimitExhausted ? '#fff1f2' : '#eff6ff',
                            border: company.isLimitExhausted ? '1px solid #fecdd3' : '1px solid transparent',
                            color: company.isLimitExhausted ? '#e11d48' : '#2563eb',
                            fontWeight: 700,
                            fontSize: '12px'
                          }}>
                            <Users size={12} />
                            <span>{company.activeUsersCount || company.userCount || 0} / {company.userLimit || 5}</span>
                          </span>
                          {company.isLimitExhausted && (
                            <span style={{ fontSize: '10px', color: '#e11d48', fontWeight: 700 }}>
                              Limit Reached
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Task Count */}
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 6, backgroundColor: '#f8fafc', color: '#475569', fontWeight: 600, fontSize: '12px', border: '1px solid #e2e8f0' }}>
                          <ListTodo size={12} />
                          <span>{company.taskCount || 0}</span>
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 5, whiteSpace: 'nowrap' }}>
                          {/* Manage / Open Company Details */}
                          <button
                            type="button"
                            onClick={() => navigate(`/tasks/companies/${company._id}`)}
                            title="Manage Company (Users, Tasks, Reports)"
                            style={{
                              backgroundColor: BRAND,
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: 6,
                              padding: '5px 10px',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                              transition: 'background-color 0.15s ease',
                            }}
                            onMouseOver={(e) => (e.currentTarget.style.backgroundColor = BRAND_HOVER)}
                            onMouseOut={(e) => (e.currentTarget.style.backgroundColor = BRAND)}
                          >
                            <span>Manage</span>
                            <ChevronRight size={13} />
                          </button>

                          {/* Renew Validity */}
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => handleOpenRenew(company)}
                              title="Renew Subscription Validity"
                              style={{
                                backgroundColor: '#fef3c7',
                                color: '#b45309',
                                border: '1px solid #fde68a',
                                borderRadius: 6,
                                padding: '5px 8px',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                              }}
                            >
                              <Calendar size={12} />
                              <span>Renew</span>
                            </button>
                          )}

                          {/* Toggle Active/Inactive */}
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(company)}
                              title={company.isActive ? 'Deactivate Company' : 'Activate Company'}
                              style={{
                                backgroundColor: company.isActive ? '#f8fafc' : '#ecfdf5',
                                color: company.isActive ? '#64748b' : '#059669',
                                border: '1px solid #e2e8f0',
                                borderRadius: 6,
                                width: 28,
                                height: 28,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                              }}
                            >
                              {company.isActive ? <X size={13} /> : <Check size={13} />}
                            </button>
                          )}

                          {/* Edit Company */}
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(company)}
                              title="Edit Company Details & Credentials"
                              style={{
                                backgroundColor: '#ffffff',
                                color: '#475569',
                                border: '1px solid #e2e8f0',
                                borderRadius: 6,
                                width: 28,
                                height: 28,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                              }}
                            >
                              <Edit3 size={13} />
                            </button>
                          )}

                          {/* Delete Company */}
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => handleOpenDelete(company)}
                              title="Delete Company"
                              style={{
                                backgroundColor: '#fff1f2',
                                color: '#ef4444',
                                border: '1px solid #fecdd3',
                                borderRadius: 6,
                                width: 28,
                                height: 28,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── CREATE / EDIT COMPANY MODAL ── */}
      {(isCreateModalOpen || isEditModalOpen) && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              width: '100%',
              maxWidth: '820px',
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
              overflow: 'hidden',
            }}
          >
            {/* Modal Header */}
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8fafc' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: `${BRAND}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: BRAND }}>
                  <Building2 size={20} />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>
                    {isCreateModalOpen ? 'Create New Company' : `Edit Company: ${selectedCompany?.name}`}
                  </h2>
                  <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
                    {isCreateModalOpen ? 'Register tenant company, credentials, validity dates, and storage.' : 'Update company information, credentials, and settings.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCreateModalOpen(false);
                  setIsEditModalOpen(false);
                }}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 4 }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Form Body */}
            <form
              onSubmit={isCreateModalOpen ? handleCreateSubmit : handleEditSubmit}
              autoComplete="off"
              style={{ overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}
            >
              {/* Chrome / Browser autofill traps to prevent autofilling DB & storage fields */}
              <input
                type="text"
                name="chrome_prevent_autofill_username"
                tabIndex="-1"
                aria-hidden="true"
                style={{ position: 'absolute', opacity: 0, height: 0, width: 0, pointerEvents: 'none', zIndex: -10 }}
                autoComplete="username"
              />
              <input
                type="password"
                name="chrome_prevent_autofill_password"
                tabIndex="-1"
                aria-hidden="true"
                style={{ position: 'absolute', opacity: 0, height: 0, width: 0, pointerEvents: 'none', zIndex: -10 }}
                autoComplete="current-password"
              />

              {formError && (
                <div style={{ padding: '12px 16px', borderRadius: 8, backgroundColor: '#fef2f2', border: '1px solid #fee2e2', color: '#b91c1c', fontSize: '14px', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                  <span>{formError}</span>
                </div>
              )}

              {/* Section 1: Company & Admin Account */}
              <div>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '13.5px', fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Shield size={16} color={BRAND} />
                  <span>1. Company & Primary Admin Information</span>
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                      Company Name <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      name="comp_official_name"
                      autoComplete="off"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., Acme Innovations Pvt Ltd"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                      Company Email <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="email"
                      name="comp_official_email"
                      autoComplete="off"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="e.g., admin@acme.com"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 0 }}>
                        Mobile Number <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <span style={{ fontSize: '11px', color: (formData.mobile && formData.mobile.length !== 10) ? '#ef4444' : '#64748b' }}>
                        {formData.mobile ? `${formData.mobile.length}/10 digits` : '10 digits required'}
                      </span>
                    </div>
                    <input
                      type="tel"
                      name="comp_official_phone"
                      autoComplete="off"
                      required
                      maxLength={10}
                      pattern="[0-9]{10}"
                      value={formData.mobile}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setFormData({ ...formData, mobile: val });
                      }}
                      placeholder="e.g., 9876543210"
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: 8,
                        border: `1px solid ${formData.mobile && formData.mobile.length !== 10 ? '#fca5a5' : '#cbd5e1'}`,
                        fontSize: '14px',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                      Password {isCreateModalOpen ? <span style={{ color: '#ef4444' }}>*</span> : <span style={{ color: '#94a3b8', fontWeight: 400 }}>(leave blank to keep current)</span>}
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="comp_primary_password"
                        autoComplete="new-password"
                        required={isCreateModalOpen}
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder={isCreateModalOpen ? 'Min 6 characters' : 'Enter new password'}
                        style={{ width: '100%', padding: '9px 36px 9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Address Details */}
              <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '13.5px', fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={16} color={BRAND} />
                  <span>2. Address Information</span>
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px' }}>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Address Line 1</label>
                    <input
                      type="text"
                      name="comp_addr_line1"
                      autoComplete="off"
                      value={formData.addressLine1}
                      onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
                      placeholder="Street address, building, suite"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Address Line 2 (Optional)</label>
                    <input
                      type="text"
                      name="comp_addr_line2"
                      autoComplete="off"
                      value={formData.addressLine2}
                      onChange={(e) => setFormData({ ...formData, addressLine2: e.target.value })}
                      placeholder="Apartment, unit, landmark"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>City</label>
                    <input
                      type="text"
                      name="comp_addr_city"
                      autoComplete="off"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      placeholder="e.g., Mumbai"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>State</label>
                    <input
                      type="text"
                      name="comp_addr_state"
                      autoComplete="off"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      placeholder="e.g., Maharashtra"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Country</label>
                    <input
                      type="text"
                      name="comp_addr_country"
                      autoComplete="off"
                      value={formData.country}
                      onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                      placeholder="e.g., India"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Postal Code</label>
                    <input
                      type="text"
                      name="comp_addr_postal"
                      autoComplete="off"
                      value={formData.postalCode}
                      onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                      placeholder="e.g., 400001"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Subscription & Validity Dates (Inclusive) */}
              <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '13.5px', fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={16} color={BRAND} />
                  <span>3. Subscription Validity Dates (Inclusive)</span>
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                      Start Date <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="date"
                      required
                      name="sub_start_date"
                      value={formData.startDate}
                      onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                    <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: 3 }}>Valid from 00:00:00 of this date</span>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                      End Date <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="date"
                      required
                      name="sub_end_date"
                      value={formData.endDate}
                      onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                    <span style={{ fontSize: '11px', color: '#059669', display: 'block', marginTop: 3, fontWeight: 500 }}>
                      Inclusive through 23:59:59. Login blocked next day.
                    </span>
                  </div>
                </div>
              </div>

              {/* Section 3B: Allowed User Limit & User Subscription */}
              <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '13.5px', fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Users size={16} color={BRAND} />
                  <span>3B. Allowed User Limit & User Subscription</span>
                </h4>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                      Allowed User Limit *
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={formData.userLimit || 5}
                      onChange={(e) => setFormData({ ...formData, userLimit: Math.max(1, parseInt(e.target.value) || 1) })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', fontWeight: 700, boxSizing: 'border-box' }}
                    />
                    <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: 3 }}>
                      Max non-root employee accounts.
                    </span>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                      User Subscription Start
                    </label>
                    <input
                      type="date"
                      value={formData.userSubscriptionStartDate || ''}
                      onChange={(e) => setFormData({ ...formData, userSubscriptionStartDate: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                      User Subscription End
                    </label>
                    <input
                      type="date"
                      value={formData.userSubscriptionEndDate || ''}
                      onChange={(e) => setFormData({ ...formData, userSubscriptionEndDate: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                    <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: 3 }}>
                      Independent validity.
                    </span>
                  </div>
                </div>
              </div>

              {/* Section 4: MongoDB Connection URL */}
              <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                  <h4 style={{ margin: 0, fontSize: '13.5px', fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Database size={16} color={BRAND} />
                    <span>4. MongoDB Connection URL</span>
                  </h4>
                  {formData.mongoDbUri?.trim() && (
                    <button
                      type="button"
                      onClick={handleTestMongoConnection}
                      disabled={isTestingDb}
                      style={{
                        padding: '4px 10px',
                        fontSize: '12px',
                        fontWeight: 600,
                        backgroundColor: '#f1f5f9',
                        color: BRAND,
                        border: `1px solid ${BRAND}40`,
                        borderRadius: 6,
                        cursor: isTestingDb ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      {isTestingDb ? <RefreshCw size={12} className="spin" /> : <CheckCircle2 size={12} />}
                      <span>{isTestingDb ? 'Testing Connection...' : 'Test Connection'}</span>
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                      MongoDB Connection URI / URL
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showDbPassword ? 'text' : 'password'}
                        name="tenant_mongo_uri"
                        id="tenant_mongo_uri"
                        autoComplete="new-password"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck="false"
                        data-lpignore="true"
                        data-form-type="other"
                        value={formData.mongoDbUri}
                        onChange={(e) => {
                          setFormData({ ...formData, mongoDbUri: e.target.value, mongoDbIdentifier: e.target.value });
                          setDbTestResult(null);
                        }}
                        placeholder="e.g., mongodb+srv://username:password@cluster0.abcde.mongodb.net/company_db"
                        style={{
                          width: '100%',
                          padding: '9px 36px 9px 12px',
                          borderRadius: 8,
                          border: dbTestResult?.success ? '1.5px solid #10b981' : dbTestResult?.success === false ? '1.5px solid #ef4444' : '1px solid #cbd5e1',
                          fontSize: '13.5px',
                          fontFamily: 'monospace',
                          boxSizing: 'border-box',
                          backgroundColor: '#ffffff',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowDbPassword(!showDbPassword)}
                        style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                        title={showDbPassword ? 'Hide URI' : 'Show URI'}
                      >
                        {showDbPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <span style={{ fontSize: '11.5px', color: '#64748b' }}>
                    Enter this company's MongoDB connection string. All tasks, users, and module records for this company will be saved directly into this database. Super Admin data remains in master environment database.
                  </span>

                  {dbTestResult && (
                    <div
                      style={{
                        padding: '8px 12px',
                        borderRadius: 6,
                        fontSize: '12px',
                        fontWeight: 500,
                        backgroundColor: dbTestResult.success ? '#ecfdf5' : '#fef2f2',
                        color: dbTestResult.success ? '#047857' : '#b91c1c',
                        border: dbTestResult.success ? '1px solid #a7f3d0' : '1px solid #fecaca',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      {dbTestResult.success ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                      <span>{dbTestResult.message}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Section 5: Cloudinary Storage Credentials */}
              <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '13.5px', fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Cloud size={16} color={BRAND} />
                  <span>5. Cloudinary Storage Configuration</span>
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>CLOUDINARY_CLOUD_NAME</label>
                    <input
                      type="text"
                      name="comp_cld_name"
                      autoComplete="off"
                      value={formData.cloudinaryCloudName}
                      onChange={(e) => setFormData({ ...formData, cloudinaryCloudName: e.target.value })}
                      placeholder="e.g., djn7ivlo7"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>CLOUDINARY_API_KEY</label>
                    <input
                      type="text"
                      name="comp_cld_key"
                      autoComplete="off"
                      value={formData.cloudinaryApiKey}
                      onChange={(e) => setFormData({ ...formData, cloudinaryApiKey: e.target.value })}
                      placeholder="e.g., 278376822492173"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>CLOUDINARY_API_SECRET</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showCloudinarySecret ? 'text' : 'password'}
                        name="comp_cld_secret"
                        autoComplete="new-password"
                        data-lpignore="true"
                        data-form-type="other"
                        value={formData.cloudinaryApiSecret}
                        onChange={(e) => setFormData({ ...formData, cloudinaryApiSecret: e.target.value })}
                        placeholder="••••••••••••••••"
                        style={{ width: '100%', padding: '9px 36px 9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCloudinarySecret(!showCloudinarySecret)}
                        style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                      >
                        {showCloudinarySecret ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 6: Company User Creation Permission */}
              <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
                <div style={{
                  padding: '14px 16px',
                  borderRadius: 10,
                  backgroundColor: formData.allowCompanyUserCreation ? '#f0fdf4' : '#fffbeb',
                  border: formData.allowCompanyUserCreation ? '1.5px solid #86efac' : '1px solid #fde68a',
                  transition: 'all 0.2s ease',
                }}>
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer', userSelect: 'none' }}>
                    <input
                      type="checkbox"
                      name="comp_allow_user_creation"
                      checked={Boolean(formData.allowCompanyUserCreation)}
                      onChange={(e) => setFormData({ ...formData, allowCompanyUserCreation: e.target.checked })}
                      style={{ width: 18, height: 18, accentColor: BRAND, cursor: 'pointer', marginTop: 2, flexShrink: 0 }}
                    />
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 700, color: formData.allowCompanyUserCreation ? '#15803d' : '#b45309' }}>
                        Allow Company to Create Users
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginTop: 3, lineHeight: 1.45 }}>
                        {formData.allowCompanyUserCreation
                          ? 'Permission Enabled: This company\'s admin can independently add and manage users.'
                          : 'Permission Restricted: This company cannot create users. Company users must be created exclusively by Super Admin.'}
                      </div>
                    </div>
                  </label>
                </div>

                {/* Section 7: Company Department Creation Permission */}
                <div style={{
                  padding: '14px 16px',
                  borderRadius: 10,
                  backgroundColor: formData.allowCompanyDepartmentCreation ? '#f0fdf4' : '#fffbeb',
                  border: formData.allowCompanyDepartmentCreation ? '1.5px solid #86efac' : '1px solid #fde68a',
                  transition: 'all 0.2s ease',
                  marginTop: '12px'
                }}>
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer', userSelect: 'none' }}>
                    <input
                      type="checkbox"
                      name="comp_allow_dept_creation"
                      checked={Boolean(formData.allowCompanyDepartmentCreation)}
                      onChange={(e) => setFormData({ ...formData, allowCompanyDepartmentCreation: e.target.checked })}
                      style={{ width: 18, height: 18, accentColor: BRAND, cursor: 'pointer', marginTop: 2, flexShrink: 0 }}
                    />
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 700, color: formData.allowCompanyDepartmentCreation ? '#15803d' : '#b45309' }}>
                        Allow Company to Create Departments
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginTop: 3, lineHeight: 1.45 }}>
                        {formData.allowCompanyDepartmentCreation
                          ? 'Permission Enabled: This company\'s admin can create, edit, and organize departments.'
                          : 'Permission Restricted: This company cannot create departments. Departments must be created exclusively by Super Admin.'}
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Modal Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreateModalOpen(false);
                    setIsEditModalOpen(false);
                  }}
                  disabled={isSubmitting}
                  style={{
                    padding: '9px 18px',
                    borderRadius: 8,
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    padding: '9px 24px',
                    borderRadius: 8,
                    border: 'none',
                    backgroundColor: BRAND,
                    color: '#ffffff',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    opacity: isSubmitting ? 0.7 : 1,
                  }}
                >
                  {isSubmitting ? 'Saving...' : isCreateModalOpen ? 'Create Company' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── RENEW SUBSCRIPTION MODAL ── */}
      {isRenewModalOpen && selectedCompany && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              width: '100%',
              maxWidth: '520px',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d97706' }}>
                  <Calendar size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>Renew Subscription</h3>
                  <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>{selectedCompany.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRenewModalOpen(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleRenewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {formError && (
                <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#fef2f2', border: '1px solid #fee2e2', color: '#b91c1c', fontSize: '13px' }}>
                  {formError}
                </div>
              )}

              <div style={{ padding: '12px 16px', borderRadius: 8, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '13px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ color: '#64748b' }}>Current Expiration Date:</span>
                  <span style={{ fontWeight: 600, color: selectedCompany.validityStatus === 'expired' ? '#e11d48' : '#0f172a' }}>
                    {selectedCompany.endDate ? new Date(selectedCompany.endDate).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>Current Status:</span>
                  <span style={{ fontWeight: 600, textTransform: 'capitalize', color: selectedCompany.validityStatus === 'expired' ? '#e11d48' : '#10b981' }}>
                    {selectedCompany.validityStatus}
                  </span>
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 6 }}>Quick Extension</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[
                    { label: '+1 Month', m: 1 },
                    { label: '+3 Months', m: 3 },
                    { label: '+6 Months', m: 6 },
                    { label: '+1 Year', m: 12 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handlePresetRenew(preset.m)}
                      style={{
                        flex: 1,
                        padding: '6px 8px',
                        borderRadius: 6,
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#ffffff',
                        fontSize: '12px',
                        fontWeight: 600,
                        color: '#334155',
                        cursor: 'pointer',
                      }}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                  New Subscription End Date <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="date"
                  required
                  value={renewalEndDate}
                  onChange={(e) => setRenewalEndDate(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                />
                <span style={{ fontSize: '12px', color: '#059669', display: 'block', marginTop: 4 }}>
                  Inclusive validity through 23:59:59 of this date.
                </span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Renewal Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={renewalNotes}
                  onChange={(e) => setRenewalNotes(e.target.value)}
                  placeholder="e.g., Annual subscription payment received via NEFT."
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                <button
                  type="button"
                  onClick={() => setIsRenewModalOpen(false)}
                  disabled={isSubmitting}
                  style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{ padding: '8px 20px', borderRadius: 8, border: 'none', backgroundColor: '#d97706', color: '#ffffff', fontWeight: 600, fontSize: '13px', cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                >
                  {isSubmitting ? 'Renewing...' : 'Confirm Renewal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── DELETE CONFIRMATION MODAL ── */}
      {isDeleteModalOpen && selectedCompany && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
        >
          <div style={{ backgroundColor: '#ffffff', borderRadius: 16, width: '100%', maxWidth: '440px', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444', marginBottom: 16 }}>
              <ShieldAlert size={24} />
            </div>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>Delete Company?</h3>
            <p style={{ margin: '0 0 20px 0', fontSize: '14px', color: '#64748b', lineHeight: 1.5 }}>
              Are you sure you want to delete <strong>{selectedCompany.name}</strong>? This will permanently delete the company, its company-wise users, and associated tasks.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={isSubmitting}
                style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteSubmit}
                disabled={isSubmitting}
                style={{ padding: '8px 20px', borderRadius: 8, border: 'none', backgroundColor: '#ef4444', color: '#ffffff', fontWeight: 600, fontSize: '13px', cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
              >
                {isSubmitting ? 'Deleting...' : 'Delete Company'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanyDirectory;
