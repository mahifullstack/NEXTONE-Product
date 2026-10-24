import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Building2, ArrowLeft, Calendar, Mail, Phone, MapPin, Database,
  Cloud, Users, ListTodo, BarChart3, Plus, Search, Filter, RefreshCw,
  Edit3, Trash2, Check, X, Shield, ShieldCheck, AlertTriangle, XCircle,
  CheckCircle2, Clock, Eye, EyeOff, KeyRound, Sparkles, UserCheck, UserX,
  ExternalLink, Layers, Award
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { companyApi } from '../../utils/api.js';

const BRAND = '#2E6FA0';
const BRAND_HOVER = '#245a84';
const BRAND_LIGHT = '#eef5fa';

export const CompanyDetails = () => {
  const { id: companyId } = useParams();
  const navigate = useNavigate();
  const { currentUser, addToast } = useTaskContext();

  const isSuperAdmin = currentUser?.role === 'super_admin' || currentUser?.backendRole === 'super_admin';
  const canCreateUsers = isSuperAdmin || Boolean(company?.allowCompanyUserCreation);

  // Active Tab: 'info' | 'users' | 'tasks' | 'reports'
  const [activeTab, setActiveTab] = useState('info');

  // Company details state
  const [company, setCompany] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Tab 2: Users State
  const [users, setUsers] = useState([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');

  // Tab 3: Tasks State
  const [tasks, setTasks] = useState([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [taskSearchQuery, setTaskSearchQuery] = useState('');
  const [taskStatusFilter, setTaskStatusFilter] = useState('all');
  const [taskPriorityFilter, setTaskPriorityFilter] = useState('all');

  // Tab 4: Reports State
  const [reportData, setReportData] = useState(null);
  const [isLoadingReports, setIsLoadingReports] = useState(false);

  // Modals state
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Add User Form State
  const initialUserState = {
    name: '',
    email: '',
    mobile: '',
    password: '',
    role: 'employee',
    isActive: true,
    permissions: ['view_task', 'change_status', 'complete_task'],
  };
  const [userFormData, setUserFormData] = useState(initialUserState);
  const [showMongoUri, setShowMongoUri] = useState(false);
  const [showUserPassword, setShowUserPassword] = useState(false);

  // Renew Form State
  const [renewalEndDate, setRenewalEndDate] = useState('');
  const [renewalNotes, setRenewalNotes] = useState('');

  // Fetch Company Details
  const loadCompanyDetails = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await companyApi.getCompanyById(companyId);
      if (res?.success && res.data) {
        setCompany(res.data);
      } else {
        addToast?.('Failed to load company details', 'error');
      }
    } catch (err) {
      console.error('Error fetching company details:', err);
      addToast?.(err.message || 'Error fetching company details', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [companyId, addToast]);

  // Fetch Users for this company
  const loadCompanyUsers = useCallback(async () => {
    setIsLoadingUsers(true);
    try {
      const res = await companyApi.getCompanyUsers(companyId);
      if (res?.success && Array.isArray(res.data)) {
        setUsers(res.data);
      } else {
        setUsers([]);
      }
    } catch (err) {
      console.error('Error fetching company users:', err);
      addToast?.(err.message || 'Error fetching company users', 'error');
    } finally {
      setIsLoadingUsers(false);
    }
  }, [companyId, addToast]);

  // Fetch Tasks for this company
  const loadCompanyTasks = useCallback(async () => {
    setIsLoadingTasks(true);
    try {
      const res = await companyApi.getCompanyTasks(companyId);
      if (res?.success && Array.isArray(res.data)) {
        setTasks(res.data);
      } else {
        setTasks([]);
      }
    } catch (err) {
      console.error('Error fetching company tasks:', err);
      addToast?.(err.message || 'Error fetching company tasks', 'error');
    } finally {
      setIsLoadingTasks(false);
    }
  }, [companyId, addToast]);

  // Fetch Reports for this company
  const loadCompanyReports = useCallback(async () => {
    setIsLoadingReports(true);
    try {
      const res = await companyApi.getCompanyReports(companyId);
      if (res?.success && res.data) {
        setReportData(res.data);
      }
    } catch (err) {
      console.error('Error fetching company reports:', err);
    } finally {
      setIsLoadingReports(false);
    }
  }, [companyId]);

  // Initial load
  useEffect(() => {
    loadCompanyDetails();
  }, [loadCompanyDetails]);

  // Trigger tab data loads on tab switch
  useEffect(() => {
    if (activeTab === 'users') loadCompanyUsers();
    else if (activeTab === 'tasks') loadCompanyTasks();
    else if (activeTab === 'reports') loadCompanyReports();
  }, [activeTab, loadCompanyUsers, loadCompanyTasks, loadCompanyReports]);

  // Handle Create User Submit
  const handleAddUserSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!userFormData.name.trim()) return setFormError('Name is required');
    if (!userFormData.email.trim()) return setFormError('Email is required');
    if (!userFormData.password || userFormData.password.length < 6) return setFormError('Password must be at least 6 characters');

    setIsSubmitting(true);
    try {
      const res = await companyApi.createCompanyUser(companyId, userFormData);
      if (res?.success) {
        addToast?.(res.message || 'User created successfully!', 'success');
        setIsAddUserModalOpen(false);
        setUserFormData(initialUserState);
        loadCompanyUsers();
        loadCompanyDetails();
      } else {
        setFormError(res?.message || 'Failed to create user');
      }
    } catch (err) {
      setFormError(err.message || 'An error occurred while creating user');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Approve Company User (Super Admin only)
  const handleApproveCompanyUser = async (targetUser) => {
    if (!isSuperAdmin) {
      addToast?.('Only Super Admin can approve users', 'error');
      return;
    }
    const userId = targetUser._id || targetUser.id;
    try {
      const res = await companyApi.approveCompanyUser(companyId, userId);
      if (res?.success) {
        addToast?.(res.message || `User "${targetUser.name}" approved successfully!`, 'success');
        setUsers(prev => prev.map(u => (u._id === userId || u.id === userId) ? { ...u, approvalStatus: 'Approved', isActive: true } : u));
        loadCompanyUsers();
      } else {
        addToast?.(res?.message || 'Failed to approve user', 'error');
      }
    } catch (err) {
      addToast?.(err.message || 'Error approving user', 'error');
    }
  };

  // Handle Reject Company User (Super Admin only)
  const handleRejectCompanyUser = async (targetUser) => {
    if (!isSuperAdmin) {
      addToast?.('Only Super Admin can reject users', 'error');
      return;
    }
    const userId = targetUser._id || targetUser.id;
    try {
      const res = await companyApi.rejectCompanyUser(companyId, userId, 'Declined by Super Administrator');
      if (res?.success) {
        addToast?.(res.message || `User "${targetUser.name}" registration was rejected.`, 'info');
        setUsers(prev => prev.map(u => (u._id === userId || u.id === userId) ? { ...u, approvalStatus: 'Rejected', isActive: false } : u));
        loadCompanyUsers();
      } else {
        addToast?.(res?.message || 'Failed to reject user', 'error');
      }
    } catch (err) {
      addToast?.(err.message || 'Error rejecting user', 'error');
    }
  };

  // Handle Renew Submit
  const handleRenewSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!renewalEndDate) return setFormError('Please select a new end date');

    setIsSubmitting(true);
    try {
      const res = await companyApi.renewCompany(companyId, {
        endDate: renewalEndDate,
        notes: renewalNotes,
        activate: true,
      });
      if (res?.success) {
        addToast?.(res.message || 'Company renewed successfully!', 'success');
        setIsRenewModalOpen(false);
        loadCompanyDetails();
      } else {
        setFormError(res?.message || 'Failed to renew company');
      }
    } catch (err) {
      setFormError(err.message || 'An error occurred while renewing company');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Status Toggle
  const handleToggleStatus = async () => {
    try {
      const res = await companyApi.toggleCompanyStatus(companyId);
      if (res?.success) {
        addToast?.(res.message || 'Company status updated', 'success');
        loadCompanyDetails();
      }
    } catch (err) {
      addToast?.(err.message || 'Failed to toggle status', 'error');
    }
  };

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const q = userSearchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        (u.name && u.name.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        (u.mobile && u.mobile.includes(q));

      const matchRole =
        userRoleFilter === 'all' ||
        u.role === userRoleFilter ||
        (userRoleFilter === 'employee' && (u.role === 'employee' || u.role === 'sales_executive')) ||
        (userRoleFilter === 'manager' && (u.role === 'manager' || u.role === 'sales_manager'));

      const matchStatus =
        userStatusFilter === 'all' ||
        (userStatusFilter === 'active' && u.isActive !== false) ||
        (userStatusFilter === 'inactive' && u.isActive === false);

      return matchSearch && matchRole && matchStatus;
    });
  }, [users, userSearchQuery, userRoleFilter, userStatusFilter]);

  // Filtered Tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const q = taskSearchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        (t.title && t.title.toLowerCase().includes(q)) ||
        (t.description && t.description.toLowerCase().includes(q)) ||
        (t.assignedTo?.name && t.assignedTo.name.toLowerCase().includes(q));

      const matchStatus = taskStatusFilter === 'all' || (t.status || 'pending').toLowerCase() === taskStatusFilter;
      const matchPriority = taskPriorityFilter === 'all' || (t.priority || 'medium').toLowerCase() === taskPriorityFilter;

      return matchSearch && matchStatus && matchPriority;
    });
  }, [tasks, taskSearchQuery, taskStatusFilter, taskPriorityFilter]);

  if (isLoading) {
    return (
      <div style={{ padding: '80px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
        <div style={{ width: 36, height: 36, border: `3px solid ${BRAND}33`, borderTopColor: BRAND, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        <span style={{ marginTop: 14, fontSize: '14px', fontWeight: 500, color: '#64748b' }}>Loading company profile...</span>
      </div>
    );
  }

  if (!company) {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center' }}>
        <h3>Company not found</h3>
        <button
          onClick={() => navigate('/tasks/companies')}
          style={{ padding: '8px 16px', borderRadius: 8, backgroundColor: BRAND, color: '#fff', border: 'none', cursor: 'pointer', marginTop: 12 }}
        >
          Back to Directory
        </button>
      </div>
    );
  }

  const isExpired = company.validityStatus === 'expired';
  const isInactive = company.validityStatus === 'inactive' || company.isActive === false;

  return (
    <div style={{ padding: '24px', maxWidth: '1440px', margin: '0 auto', color: '#1e293b' }}>
      {/* Top Breadcrumb & Navigation */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <button
          type="button"
          onClick={() => navigate('/tasks/companies')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: 'none',
            border: 'none',
            color: BRAND,
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
            padding: '4px 0',
          }}
        >
          <ArrowLeft size={16} />
          <span>Back to Company Directory</span>
        </button>
      </div>

      {/* Company Header Card */}
      <div
        className="company-header-card"
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 16,
          border: '1px solid #e2e8f0',
          padding: '24px',
          marginBottom: '24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              backgroundColor: `${BRAND}18`,
              color: BRAND,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '24px',
              flexShrink: 0,
            }}
          >
            {company.name ? company.name.charAt(0).toUpperCase() : 'C'}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0f172a' }}>{company.name}</h1>
              <span style={{ backgroundColor: '#f1f5f9', color: '#475569', fontSize: '12px', fontWeight: 700, padding: '3px 8px', borderRadius: 6, fontFamily: 'monospace' }}>
                {company.companyCode || `COMP-${company._id.slice(-4).toUpperCase()}`}
              </span>

              {/* Status Badge */}
              {isExpired ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 10px', borderRadius: 20, backgroundColor: '#fff1f2', color: '#e11d48', fontSize: '12px', fontWeight: 600 }}>
                  <XCircle size={14} /> Expired
                </span>
              ) : isInactive ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 10px', borderRadius: 20, backgroundColor: '#f1f5f9', color: '#64748b', fontSize: '12px', fontWeight: 600 }}>
                  <AlertTriangle size={14} /> Inactive
                </span>
              ) : (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 10px', borderRadius: 20, backgroundColor: '#ecfdf5', color: '#059669', fontSize: '12px', fontWeight: 600 }}>
                  <CheckCircle2 size={14} /> Active
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 8, flexWrap: 'wrap', fontSize: '13px', color: '#64748b' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Mail size={14} /> {company.email}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Phone size={14} /> {company.mobile}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <MapPin size={14} /> {[company.city, company.state, company.country].filter(Boolean).join(', ') || 'India'}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Calendar size={14} /> Valid: {new Date(company.startDate).toLocaleDateString()} - {new Date(company.endDate).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>

        {/* Header Action Buttons */}
        {isSuperAdmin && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={() => {
                const currEnd = company.endDate ? new Date(company.endDate) : new Date();
                const baseDate = currEnd > new Date() ? currEnd : new Date();
                const newEnd = new Date(baseDate);
                newEnd.setFullYear(newEnd.getFullYear() + 1);
                setRenewalEndDate(newEnd.toISOString().split('T')[0]);
                setRenewalNotes('');
                setIsRenewModalOpen(true);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                backgroundColor: '#fef3c7',
                color: '#d97706',
                border: 'none',
                borderRadius: 8,
                padding: '9px 16px',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              <Calendar size={15} />
              <span>Renew Validity</span>
            </button>

            <button
              type="button"
              onClick={handleToggleStatus}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                backgroundColor: company.isActive ? '#f1f5f9' : '#ecfdf5',
                color: company.isActive ? '#64748b' : '#059669',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '9px 16px',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              {company.isActive ? <X size={15} /> : <Check size={15} />}
              <span>{company.isActive ? 'Deactivate Company' : 'Activate Company'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Tabs Navigation Header */}
      <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid #e2e8f0', marginBottom: '24px', overflowX: 'auto', WebkitOverflowScrolling: 'touch', paddingBottom: 2 }}>
        {[
          { id: 'info', label: 'Company Information', icon: Building2 },
          { id: 'users', label: `Users (${company.userCount || users.length || 0})`, icon: Users },
        ].map((tab) => {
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
                gap: 8,
                padding: '12px 20px',
                border: 'none',
                borderBottom: isActive ? `3px solid ${BRAND}` : '3px solid transparent',
                backgroundColor: 'transparent',
                color: isActive ? BRAND : '#64748b',
                fontWeight: isActive ? 700 : 500,
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap'
              }}
            >
              <Icon size={18} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── TAB 1: COMPANY INFORMATION ── */}
      {activeTab === 'info' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '20px' }}>
          {/* Card 1: Primary Details & Address */}
          <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '20px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Building2 size={18} color={BRAND} />
              <span>Company & Address Details</span>
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '14px' }}>
              <div>
                <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>Official Name</span>
                <span style={{ fontWeight: 600, color: '#0f172a' }}>{company.name}</span>
              </div>
              <div>
                <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>Company Code</span>
                <span style={{ fontWeight: 600, color: '#0f172a', fontFamily: 'monospace' }}>{company.companyCode || 'N/A'}</span>
              </div>
              <div>
                <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>Registered Email</span>
                <span style={{ fontWeight: 600, color: '#0f172a' }}>{company.email}</span>
              </div>
              <div>
                <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>Mobile Number</span>
                <span style={{ fontWeight: 600, color: '#0f172a' }}>{company.mobile}</span>
              </div>
              <div>
                <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>Full Address</span>
                <span style={{ fontWeight: 500, color: '#334155' }}>
                  {[company.addressLine1, company.addressLine2, company.city, company.state, company.postalCode, company.country]
                    .filter(Boolean)
                    .join(', ') || 'No address specified'}
                </span>
              </div>
            </div>
          </div>


          {/* Card 2: Subscription Validity & Renewal */}
          <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '20px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Calendar size={18} color={BRAND} />
              <span>Subscription & Validity (Inclusive)</span>
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '14px' }}>
              <div>
                <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>Start Date</span>
                <span style={{ fontWeight: 600, color: '#0f172a' }}>
                  {company.startDate ? new Date(company.startDate).toLocaleDateString() : 'N/A'} (00:00:00)
                </span>
              </div>
              <div>
                <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>End Date (Inclusive)</span>
                <span style={{ fontWeight: 600, color: isExpired ? '#e11d48' : '#0f172a' }}>
                  {company.endDate ? new Date(company.endDate).toLocaleDateString() : 'N/A'} (23:59:59)
                </span>
              </div>
              <div>
                <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>Validity Status</span>
                <span style={{ fontWeight: 600, textTransform: 'capitalize', color: isExpired ? '#e11d48' : '#059669' }}>
                  {company.validityStatus} ({company.daysRemaining >= 0 ? `${company.daysRemaining} days remaining` : `${Math.abs(company.daysRemaining)} days expired`})
                </span>
              </div>
              <div>
                <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>User Creation Permission</span>
                <span style={{
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '3px 8px',
                  borderRadius: 6,
                  fontSize: '12px',
                  marginTop: 3,
                  backgroundColor: company.allowCompanyUserCreation ? '#dcfce7' : '#fef3c7',
                  color: company.allowCompanyUserCreation ? '#15803d' : '#b45309',
                }}>
                  {company.allowCompanyUserCreation ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                  <span>{company.allowCompanyUserCreation ? 'Allowed by Company Admin' : 'Restricted (Super Admin Only)'}</span>
                </span>
              </div>
              <div>
                <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>Enforcement Rule</span>
                <span style={{ fontSize: '13px', color: '#64748b' }}>
                  Start Date and End Date are inclusive. If End Date is 01-01-2026, login and API access block immediately on 02-01-2026.
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: MongoDB Database Configuration */}
          <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '20px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Database size={18} color={BRAND} />
              <span>Database Storage Configuration</span>
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '14px' }}>
              <div>
                <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>Database Scope</span>
                <span style={{ fontWeight: 600, color: '#059669', display: 'block', marginTop: 4 }}>
                  Environment Database (Master Storage)
                </span>
              </div>
              <div>
                <span style={{ color: '#64748b', fontSize: '12px', display: 'block' }}>Storage Scope</span>
                <span style={{ fontWeight: 500, color: '#334155', fontSize: '13px' }}>
                  Company-wise partitioned users and records
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: COMPANY USERS ── */}
      {activeTab === 'users' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Permission Notice if company admin cannot create users */}
          {!canCreateUsers && (
            <div style={{
              padding: '12px 16px',
              borderRadius: 8,
              backgroundColor: '#fffbeb',
              border: '1px solid #fde68a',
              color: '#92400e',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}>
              <AlertTriangle size={18} color="#d97706" style={{ flexShrink: 0 }} />
              <span>
                User creation is restricted for your company by Super Administrator. Only Super Admin can add users for this company.
              </span>
            </div>
          )}

          {/* Users Header Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 300px', maxWidth: '420px' }}>
              <div style={{ position: 'relative', width: '100%' }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input
                  type="text"
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  placeholder="Search company users by name, email..."
                  style={{ width: '100%', padding: '9px 12px 9px 36px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {/* Role Filter */}
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#fff', color: '#334155' }}
              >
                <option value="all">All Roles</option>
                <option value="admin">Company Admin</option>
                <option value="manager">Manager</option>
                <option value="employee">Employee</option>
              </select>

              {/* Status Filter */}
              <select
                value={userStatusFilter}
                onChange={(e) => setUserStatusFilter(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#fff', color: '#334155' }}
              >
                <option value="all">All Status</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>

              {/* Add User to Company Button (Available to Super Admin, or Company Admin if permitted) */}
              {canCreateUsers && (
                <button
                  type="button"
                  onClick={() => {
                    setFormError('');
                    setUserFormData(initialUserState);
                    setIsAddUserModalOpen(true);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 16px',
                    borderRadius: 8,
                    backgroundColor: BRAND,
                    color: '#ffffff',
                    fontWeight: 600,
                    fontSize: '13px',
                    border: 'none',
                    cursor: 'pointer',
                    boxShadow: '0 2px 4px rgba(46, 111, 160, 0.2)',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Plus size={16} />
                  <span>Add User</span>
                </button>
              )}
            </div>
          </div>

          {/* Users Table */}
          <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            {isLoadingUsers ? (
              <div style={{ padding: '40px 0', textAlign: 'center', color: '#94a3b8' }}>Loading users...</div>
            ) : filteredUsers.length === 0 ? (
              <div style={{ padding: '50px 20px', textAlign: 'center', color: '#64748b' }}>
                <Users size={40} style={{ color: '#cbd5e1', marginBottom: 10 }} />
                <h4 style={{ margin: '0 0 6px 0', fontSize: '16px', fontWeight: 600 }}>No users found</h4>
                <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: '#94a3b8' }}>No users created for this company yet.</p>
                {canCreateUsers && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormError('');
                      setUserFormData(initialUserState);
                      setIsAddUserModalOpen(true);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '8px 18px',
                      borderRadius: 8,
                      backgroundColor: BRAND,
                      color: '#ffffff',
                      fontWeight: 600,
                      fontSize: '13px',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <Plus size={16} />
                    <span>Add First User</span>
                  </button>
                )}
              </div>
            ) : (
              <table style={{ width: '100%', minWidth: '650px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Name & Contact</th>
                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Role</th>
                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Department & Designation</th>
                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Status</th>
                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Reporting Manager</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => {
                    const roleLabel =
                      u.role === 'admin'
                        ? 'Company Admin'
                        : u.role === 'manager' || u.role === 'sales_manager'
                          ? 'Manager'
                          : 'Employee';

                    const roleBadgeColor =
                      u.role === 'admin'
                        ? { bg: '#eff6ff', text: '#2563eb' }
                        : u.role === 'manager' || u.role === 'sales_manager'
                          ? { bg: '#fef3c7', text: '#d97706' }
                          : { bg: '#f1f5f9', text: '#475569' };

                    return (
                      <tr key={u._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: `${BRAND}15`, color: BRAND, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                              {u.name ? u.name.charAt(0).toUpperCase() : 'U'}
                            </div>
                            <div>
                              <div style={{ fontWeight: 600, color: '#0f172a' }}>{u.name}</div>
                              <div style={{ fontSize: '12px', color: '#64748b' }}>{u.email} {u.mobile ? `• ${u.mobile}` : ''}</div>
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: '14px 16px' }}>
                          <span style={{ padding: '3px 8px', borderRadius: 6, fontSize: '12px', fontWeight: 600, backgroundColor: roleBadgeColor.bg, color: roleBadgeColor.text }}>
                            {roleLabel}
                          </span>
                        </td>

                        <td style={{ padding: '14px 16px', color: '#475569' }}>
                          {u.department?.departmentName || u.designation?.designationName ? (
                            <div>
                              <div>{u.department?.departmentName || '—'}</div>
                              <div style={{ fontSize: '11px', color: '#94a3b8' }}>{u.designation?.designationName || ''}</div>
                            </div>
                          ) : (
                            <span style={{ color: '#94a3b8' }}>—</span>
                          )}
                        </td>

                        <td style={{ padding: '14px 16px' }}>
                          {u.approvalStatus === 'Pending Approval' ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start' }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#d97706', backgroundColor: '#fef3c7', padding: '3px 8px', borderRadius: 6, fontSize: '11.5px', fontWeight: 600 }}>
                                <Clock size={12} /> {isSuperAdmin ? 'Pending Approval' : 'Pending Super Admin Approval'}
                              </span>
                              {isSuperAdmin && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveCompanyUser(u)}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 3,
                                      padding: '3px 8px',
                                      borderRadius: 5,
                                      border: '1px solid #86efac',
                                      backgroundColor: '#dcfce7',
                                      color: '#15803d',
                                      fontSize: '11px',
                                      fontWeight: 700,
                                      cursor: 'pointer'
                                    }}
                                    title="Approve User Account (Super Admin only)"
                                  >
                                    <Check size={12} /> Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRejectCompanyUser(u)}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 3,
                                      padding: '3px 8px',
                                      borderRadius: 5,
                                      border: '1px solid #fca5a5',
                                      backgroundColor: '#fee2e2',
                                      color: '#b91c1c',
                                      fontSize: '11px',
                                      fontWeight: 700,
                                      cursor: 'pointer'
                                    }}
                                    title="Reject User Account (Super Admin only)"
                                  >
                                    <X size={12} /> Reject
                                  </button>
                                </div>
                              )}
                            </div>
                          ) : u.approvalStatus === 'Rejected' ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#e11d48', backgroundColor: '#ffe4e6', padding: '3px 8px', borderRadius: 6, fontSize: '11.5px', fontWeight: 600 }}>
                              <XCircle size={12} /> Rejected
                            </span>
                          ) : u.isActive !== false ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#059669', fontSize: '12px', fontWeight: 600 }}>
                              <CheckCircle2 size={13} /> Active (Approved)
                            </span>
                          ) : (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#64748b', fontSize: '12px', fontWeight: 600 }}>
                              <XCircle size={13} /> Inactive
                            </span>
                          )}
                        </td>

                        <td style={{ padding: '14px 16px', color: '#475569' }}>
                          {u.reportingManager ? u.reportingManager.name : <span style={{ color: '#94a3b8' }}>None</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 3: COMPANY TASKS ── */}
      {activeTab === 'tasks' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Task Filters */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ position: 'relative', flex: '1 1 300px', maxWidth: '420px' }}>
              <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
                value={taskSearchQuery}
                onChange={(e) => setTaskSearchQuery(e.target.value)}
                placeholder="Search tasks by title, assignee..."
                style={{ width: '100%', padding: '9px 12px 9px 36px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <select
                value={taskStatusFilter}
                onChange={(e) => setTaskStatusFilter(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#fff', color: '#334155' }}
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="delayed">Delayed</option>
                <option value="cancelled">Cancelled</option>
              </select>

              <select
                value={taskPriorityFilter}
                onChange={(e) => setTaskPriorityFilter(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#fff', color: '#334155' }}
              >
                <option value="all">All Priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>

              <button
                type="button"
                onClick={loadCompanyTasks}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  color: '#64748b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <RefreshCw size={15} />
              </button>
            </div>
          </div>

          {/* Tasks Table */}
          <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            {isLoadingTasks ? (
              <div style={{ padding: '40px 0', textAlign: 'center', color: '#94a3b8' }}>Loading tasks...</div>
            ) : filteredTasks.length === 0 ? (
              <div style={{ padding: '50px 20px', textAlign: 'center', color: '#64748b' }}>
                <ListTodo size={40} style={{ color: '#cbd5e1', marginBottom: 10 }} />
                <h4 style={{ margin: '0 0 6px 0', fontSize: '16px', fontWeight: 600 }}>No tasks found</h4>
                <p style={{ margin: 0, fontSize: '13px', color: '#94a3b8' }}>No tasks assigned in this company workspace yet.</p>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Task Title</th>
                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Assigned To</th>
                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Due Date</th>
                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Priority</th>
                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTasks.map((t) => {
                    const status = (t.status || 'pending').toLowerCase();
                    const priority = (t.priority || 'medium').toLowerCase();

                    const priorityColor =
                      priority === 'urgent' ? '#e11d48' : priority === 'high' ? '#ea580c' : priority === 'low' ? '#059669' : '#0284c7';

                    return (
                      <tr key={t._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ fontWeight: 600, color: '#0f172a' }}>{t.title}</div>
                          {t.description && <div style={{ fontSize: '12px', color: '#64748b', marginTop: 2 }}>{t.description.slice(0, 60)}...</div>}
                        </td>
                        <td style={{ padding: '14px 16px', color: '#334155' }}>
                          {t.assignedTo ? t.assignedTo.name : 'Unassigned'}
                        </td>
                        <td style={{ padding: '14px 16px', color: '#475569' }}>
                          {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'N/A'}
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <span style={{ textTransform: 'capitalize', fontWeight: 600, color: priorityColor }}>{priority}</span>
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <span style={{ textTransform: 'capitalize', padding: '3px 8px', borderRadius: 6, fontSize: '12px', fontWeight: 600, backgroundColor: status === 'completed' ? '#ecfdf5' : '#f1f5f9', color: status === 'completed' ? '#059669' : '#475569' }}>
                            {status.replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 4: COMPANY REPORTS & ANALYTICS ── */}
      {activeTab === 'reports' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {isLoadingReports ? (
            <div style={{ padding: '40px 0', textAlign: 'center', color: '#94a3b8' }}>Generating company analytics...</div>
          ) : !reportData ? (
            <div style={{ padding: '50px 20px', textAlign: 'center', color: '#64748b' }}>No analytics data available.</div>
          ) : (
            <>
              {/* Analytics Summary Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '16px 20px', border: '1px solid #e2e8f0' }}>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Completion Rate</span>
                  <div style={{ fontSize: '26px', fontWeight: 800, color: '#059669', marginTop: 6 }}>
                    {reportData.summary?.completionRate || 0}%
                  </div>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>{reportData.summary?.completed || 0} of {reportData.summary?.totalTasks || 0} tasks</span>
                </div>

                <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '16px 20px', border: '1px solid #e2e8f0' }}>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>In Progress / Pending</span>
                  <div style={{ fontSize: '26px', fontWeight: 800, color: '#2563eb', marginTop: 6 }}>
                    {(reportData.summary?.inProgress || 0) + (reportData.summary?.pending || 0)}
                  </div>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>Active workflows</span>
                </div>

                <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '16px 20px', border: '1px solid #e2e8f0' }}>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Overdue Tasks</span>
                  <div style={{ fontSize: '26px', fontWeight: 800, color: '#e11d48', marginTop: 6 }}>
                    {reportData.summary?.overdueCount || 0}
                  </div>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>Past due date</span>
                </div>

                <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '16px 20px', border: '1px solid #e2e8f0' }}>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Active Employees</span>
                  <div style={{ fontSize: '26px', fontWeight: 800, color: '#0f172a', marginTop: 6 }}>
                    {reportData.summary?.totalUsers || 0}
                  </div>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>In this company</span>
                </div>
              </div>

              {/* User Performance Breakdown Table */}
              <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
                  <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>Company Team Performance</h4>
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Employee Name</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Total Assigned</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Completed</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>In Progress</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Pending</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(reportData.userPerformance || []).map((u) => (
                      <tr key={u._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '12px 18px', fontWeight: 600, color: '#0f172a' }}>{u.name}</td>
                        <td style={{ padding: '12px 18px', color: '#334155' }}>{u.total}</td>
                        <td style={{ padding: '12px 18px', color: '#059669', fontWeight: 600 }}>{u.completed}</td>
                        <td style={{ padding: '12px 18px', color: '#2563eb' }}>{u.inProgress}</td>
                        <td style={{ padding: '12px 18px', color: '#64748b' }}>{u.pending}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── MODAL: ADD USER TO COMPANY ── */}
      {isAddUserModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '20px' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: 16, width: '100%', maxWidth: '560px', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: `${BRAND}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: BRAND }}>
                  <Users size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>Add User to Company</h3>
                  <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>Workspace: {company.name}</p>
                </div>
              </div>
              <button type="button" onClick={() => setIsAddUserModalOpen(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddUserSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {formError && (
                <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#fef2f2', border: '1px solid #fee2e2', color: '#b91c1c', fontSize: '13px' }}>
                  {formError}
                </div>
              )}

              {!isSuperAdmin && (
                <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e40af', fontSize: '12.5px', lineHeight: 1.4 }}>
                  <strong>Note:</strong> Any user added by a company will require <strong>Super Administrator approval</strong> before they can log in. The company cannot approve users.
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Full Name *</label>
                <input
                  type="text"
                  required
                  value={userFormData.name}
                  onChange={(e) => setUserFormData({ ...userFormData, name: e.target.value })}
                  placeholder="e.g., Rajesh Kumar"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Email Address *</label>
                <input
                  type="email"
                  required
                  value={userFormData.email}
                  onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
                  placeholder="e.g., rajesh@acme.com"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Mobile Number (Optional)</label>
                <input
                  type="tel"
                  value={userFormData.mobile}
                  onChange={(e) => setUserFormData({ ...userFormData, mobile: e.target.value })}
                  placeholder="e.g., 9876543210"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Password *</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showUserPassword ? 'text' : 'password'}
                    required
                    value={userFormData.password}
                    onChange={(e) => setUserFormData({ ...userFormData, password: e.target.value })}
                    placeholder="Min 6 characters"
                    style={{ width: '100%', padding: '9px 36px 9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowUserPassword(!showUserPassword)}
                    style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                  >
                    {showUserPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Role in Company *</label>
                <select
                  value={userFormData.role}
                  onChange={(e) => setUserFormData({ ...userFormData, role: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', backgroundColor: '#fff', boxSizing: 'border-box' }}
                >
                  <option value="employee">Employee / Doer</option>
                  <option value="manager">Manager / Team Leader</option>
                  <option value="admin">Company Administrator</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                <button
                  type="button"
                  onClick={() => setIsAddUserModalOpen(false)}
                  disabled={isSubmitting}
                  style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{ padding: '8px 20px', borderRadius: 8, border: 'none', backgroundColor: BRAND, color: '#ffffff', fontWeight: 600, fontSize: '13px', cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                >
                  {isSubmitting ? 'Creating...' : 'Create Company User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: RENEW COMPANY SUBSCRIPTION ── */}
      {isRenewModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '20px' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: 16, width: '100%', maxWidth: '480px', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>Renew Company Validity</h3>
              <button type="button" onClick={() => setIsRenewModalOpen(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleRenewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {formError && (
                <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#fef2f2', border: '1px solid #fee2e2', color: '#b91c1c', fontSize: '13px' }}>
                  {formError}
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>New Expiration Date (Inclusive) *</label>
                <input
                  type="date"
                  required
                  value={renewalEndDate}
                  onChange={(e) => setRenewalEndDate(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Renewal Notes</label>
                <textarea
                  rows={2}
                  value={renewalNotes}
                  onChange={(e) => setRenewalNotes(e.target.value)}
                  placeholder="e.g., Renewal fee received"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                <button
                  type="button"
                  onClick={() => setIsRenewModalOpen(false)}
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
    </div>
  );
};

export default CompanyDetails;
