import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Building, Plus, Search, Filter, Calendar, Clock, CheckCircle2,
  XCircle, AlertTriangle, Users, Layers, BarChart3, RefreshCw,
  Edit3, Trash2, Key, Database, Cloud, ExternalLink, Shield,
  Mail, Phone, MapPin, ArrowLeft, MoreVertical, Eye, EyeOff,
  UserCheck, UserX, UserPlus, Check, X, Sparkles, ChevronRight
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { companyApi, userApi, renewalApi } from '../../utils/api.js';

const BRAND = '#2E6FA0';
const BRAND_HOVER = '#245a84';
const BRAND_LIGHT = '#eef5fa';

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Company Admin', desc: 'Full company-level access & user management' },
  { value: 'manager', label: 'Manager / Team Lead', desc: 'Can assign tasks & monitor team performance' },
  { value: 'employee', label: 'Employee / Executive', desc: 'Executes assigned tasks & submits deliverables' },
];

export const CompanyManagement = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentUser, addToast, selectCompanyContext } = useTaskContext();

  const isSuperAdmin = currentUser?.role === 'super_admin' || currentUser?.roleName === 'super_admin';

  // Company list state
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Selected company for detail view
  const [selectedCompanyId, setSelectedCompanyId] = useState(() => searchParams.get('id') || null);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'overview');
  const [detailLoading, setDetailLoading] = useState(false);

  // Tab data
  const [companyDepartments, setCompanyDepartments] = useState([]);
  const [companyUsers, setCompanyUsers] = useState([]);
  const [companyTasks, setCompanyTasks] = useState([]);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [targetCompany, setTargetCompany] = useState(null);
  const [showDbPassword, setShowDbPassword] = useState(false);

  // User modal state (within company)
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  // Directory View Switcher: 'directory' | 'renewals'
  const [directoryViewTab, setDirectoryViewTab] = useState('directory');
  const [renewalRequests, setRenewalRequests] = useState([]);
  const [isLoadingRenewals, setIsLoadingRenewals] = useState(false);
  const [renewalStatusFilter, setRenewalStatusFilter] = useState('all');

  // Approval / Rejection Modals
  const [selectedRenewalRequest, setSelectedRenewalRequest] = useState(null);
  const [isApproveRenewalModalOpen, setIsApproveRenewalModalOpen] = useState(false);
  const [isRejectRenewalModalOpen, setIsRejectRenewalModalOpen] = useState(false);
  const [approvedSlotsInput, setApprovedSlotsInput] = useState(5);
  const [approvalNotesInput, setApprovalNotesInput] = useState('');
  const [rejectionNotesInput, setRejectionNotesInput] = useState('');
  const [isProcessingRenewalAction, setIsProcessingRenewalAction] = useState(false);

  // Fetch all renewal requests across companies
  const fetchAllRenewalRequests = useCallback(async () => {
    try {
      setIsLoadingRenewals(true);
      const res = await renewalApi.getRequests();
      if (res?.success && Array.isArray(res.data)) {
        setRenewalRequests(res.data);
      }
    } catch (err) {
      console.warn('Could not load renewal requests:', err);
    } finally {
      setIsLoadingRenewals(false);
    }
  }, []);

  useEffect(() => {
    fetchAllRenewalRequests();
  }, [fetchAllRenewalRequests]);

  const pendingRenewalsCount = useMemo(() => {
    return renewalRequests.filter((r) => r.status === 'Pending').length;
  }, [renewalRequests]);

  const filteredRenewalRequests = useMemo(() => {
    return renewalRequests.filter((r) => {
      if (renewalStatusFilter === 'all') return true;
      return r.status === renewalStatusFilter;
    });
  }, [renewalRequests, renewalStatusFilter]);

  // Handle Approve Renewal Request
  const handleApproveRenewal = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!selectedRenewalRequest) return;
    setIsProcessingRenewalAction(true);
    try {
      const res = await renewalApi.approveRequest(selectedRenewalRequest._id, {
        approvedSlots: Number(approvedSlotsInput),
        reviewNotes: approvalNotesInput.trim(),
      });
      if (res?.success) {
        addToast?.({ type: 'success', message: res.message || 'Renewal request approved!' });
        setIsApproveRenewalModalOpen(false);
        setSelectedRenewalRequest(null);
        fetchAllRenewalRequests();
        fetchCompanies();
      } else {
        addToast?.({ type: 'error', message: res?.message || 'Failed to approve renewal' });
      }
    } catch (err) {
      addToast?.({ type: 'error', message: err?.data?.message || err?.message || 'Error approving renewal' });
    } finally {
      setIsProcessingRenewalAction(false);
    }
  };

  // Handle Reject Renewal Request
  const handleRejectRenewal = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!selectedRenewalRequest) return;
    setIsProcessingRenewalAction(true);
    try {
      const res = await renewalApi.rejectRequest(selectedRenewalRequest._id, {
        reviewNotes: rejectionNotesInput.trim() || 'Declined by Super Administrator',
      });
      if (res?.success) {
        addToast?.({ type: 'info', message: res.message || 'Renewal request rejected' });
        setIsRejectRenewalModalOpen(false);
        setSelectedRenewalRequest(null);
        fetchAllRenewalRequests();
      } else {
        addToast?.({ type: 'error', message: res?.message || 'Failed to reject renewal' });
      }
    } catch (err) {
      addToast?.({ type: 'error', message: err?.data?.message || err?.message || 'Error rejecting renewal' });
    } finally {
      setIsProcessingRenewalAction(false);
    }
  };

  // Create/Edit Company Form State
  const [isTestingMongo, setIsTestingMongo] = useState(false);
  const [mongoTestResult, setMongoTestResult] = useState(null);

  const handleTestMongoConnection = async () => {
    if (!companyForm.mongoDbUri || !companyForm.mongoDbUri.trim()) {
      setMongoTestResult({ success: false, message: 'Please enter a MongoDB connection URL to test.' });
      return;
    }
    setIsTestingMongo(true);
    setMongoTestResult(null);
    try {
      const res = await companyApi.testMongoConnection(companyForm.mongoDbUri.trim());
      if (res?.success) {
        setMongoTestResult({ success: true, message: res.message || 'Connected successfully!' });
      } else {
        setMongoTestResult({ success: false, message: res?.message || 'Connection test failed.' });
      }
    } catch (err) {
      setMongoTestResult({ success: false, message: err?.message || 'Connection test failed.' });
    } finally {
      setIsTestingMongo(false);
    }
  };

  const [companyForm, setCompanyForm] = useState({
    companyName: '',
    companyEmail: '',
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
    mongoDbIdentifier: '',
    mongoDbHost: '',
    mongoDbPort: '27017',
    mongoDbDatabase: '',
    mongoDbUser: '',
    mongoDbPassword: '',
    cloudinaryCloudName: '',
    cloudinaryApiKey: '',
    cloudinaryApiSecret: '',
    hideUsers: false,
    userLimit: 5,
    userSubscriptionStartDate: new Date().toISOString().split('T')[0],
    userSubscriptionEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  });

  // Renew Form State
  const [renewForm, setRenewForm] = useState({
    newEndDate: '',
    renewNotes: '',
  });

  // User Form State
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    role: 'employee',
    permissions: ['view_task', 'change_status', 'complete_task'],
    isActive: true,
  });

  const [formSubmitting, setFormSubmitting] = useState(false);

  // ── Load Companies ──
  const fetchCompanies = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      const res = await companyApi.getCompanies();
      if (res?.success && Array.isArray(res.data)) {
        setCompanies(res.data);
      }
    } catch (err) {
      console.error('Error fetching companies:', err);
      if (!isSilent) {
        addToast?.({ type: 'error', message: err?.message || 'Failed to load companies' });
      }
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchCompanies();

    // Auto-refresh companies every 25 seconds
    const interval = setInterval(() => {
      if (!document.hidden && !formSubmitting) {
        fetchCompanies(true);
      }
    }, 25000);

    const handleFocus = () => {
      if (!document.hidden && !formSubmitting) {
        fetchCompanies(true);
      }
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchCompanies, formSubmitting]);

  // ── Load Single Company Details ──
  const fetchCompanyDetails = useCallback(async (companyId) => {
    if (!companyId) return;
    try {
      setDetailLoading(true);
      const res = await companyApi.getCompanyById(companyId);
      if (res?.success && res.data) {
        setSelectedCompany(res.data);
      }

      // Load Users for this company
      const usersRes = await companyApi.getCompanyUsers(companyId);
      if (usersRes?.success && Array.isArray(usersRes.data)) {
        setCompanyUsers(usersRes.data);
      }

      // Load Departments for this company
      const deptsRes = await companyApi.getCompanyDepartments(companyId);
      if (deptsRes?.success && Array.isArray(deptsRes.data)) {
        setCompanyDepartments(deptsRes.data);
      }

      // Load Tasks for this company
      const tasksRes = await companyApi.getCompanyTasks(companyId);
      if (tasksRes?.success && Array.isArray(tasksRes.data)) {
        setCompanyTasks(tasksRes.data);
      }
    } catch (err) {
      console.error('Error fetching company details:', err);
      addToast?.({ type: 'error', message: err?.message || 'Failed to load company details' });
    } finally {
      setDetailLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    if (selectedCompanyId) {
      fetchCompanyDetails(selectedCompanyId);
      setSearchParams({ id: selectedCompanyId, tab: activeTab });
    } else {
      setSelectedCompany(null);
      setSearchParams({});
    }
  }, [selectedCompanyId, activeTab, fetchCompanyDetails, setSearchParams]);

  // ── Filtered Companies ──
  const filteredCompanies = useMemo(() => {
    return companies.filter((c) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        c.companyName?.toLowerCase().includes(q) ||
        c.companyEmail?.toLowerCase().includes(q) ||
        c.mobile?.includes(q) ||
        c.city?.toLowerCase().includes(q) ||
        c.mongoDbIdentifier?.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && c.isActive && !c.isExpired) ||
        (statusFilter === 'inactive' && !c.isActive) ||
        (statusFilter === 'expired' && c.isExpired);

      return matchesSearch && matchesStatus;
    });
  }, [companies, searchQuery, statusFilter]);

  // ── Summary KPI Counts ──
  const kpis = useMemo(() => {
    const total = companies.length;
    const active = companies.filter((c) => c.isActive && !c.isExpired).length;
    const expired = companies.filter((c) => c.isExpired).length;
    const inactive = companies.filter((c) => !c.isActive).length;
    const totalUsers = companies.reduce((acc, c) => acc + (c.userCount || 0), 0);
    return { total, active, expired, inactive, totalUsers };
  }, [companies]);

  // ── Handle Open Create Modal ──
  const handleOpenCreateModal = () => {
    const today = new Date().toISOString().split('T')[0];
    const oneYearLater = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    setCompanyForm({
      companyName: '',
      companyEmail: '',
      mobile: '',
      password: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      country: 'India',
      postalCode: '',
      startDate: today,
      endDate: oneYearLater,
      mongoDbIdentifier: '',
      mongoDbHost: '',
      mongoDbPort: '27017',
      mongoDbDatabase: '',
      mongoDbUser: '',
      mongoDbPassword: '',
      cloudinaryCloudName: '',
      cloudinaryApiKey: '',
      cloudinaryApiSecret: '',
      userLimit: 5,
      userSubscriptionStartDate: today,
      userSubscriptionEndDate: oneYearLater,
    });
    setMongoTestResult(null);
    setIsCreateModalOpen(true);
  };

  // ── Handle Submit Create Company ──
  const handleCreateCompany = async (e) => {
    e.preventDefault();
    if (!companyForm.companyName.trim()) {
      addToast?.({ type: 'warning', message: 'Company Name is required' });
      return;
    }
    if (!companyForm.companyEmail.trim()) {
      addToast?.({ type: 'warning', message: 'Company Email is required' });
      return;
    }
    if (!companyForm.password.trim() || companyForm.password.length < 6) {
      addToast?.({ type: 'warning', message: 'Admin Password must be at least 6 characters' });
      return;
    }
    if (!companyForm.startDate || !companyForm.endDate) {
      addToast?.({ type: 'warning', message: 'Both Start Date and End Date are required' });
      return;
    }

    try {
      setFormSubmitting(true);
      const res = await companyApi.createCompany(companyForm);
      if (res?.success) {
        addToast?.({ type: 'success', message: 'Company created successfully! Initial Admin account provisioned.' });
        setIsCreateModalOpen(false);
        fetchCompanies();
      } else {
        addToast?.({ type: 'error', message: res?.message || 'Failed to create company' });
      }
    } catch (err) {
      console.error('Error creating company:', err);
      addToast?.({ type: 'error', message: err?.message || 'Failed to create company' });
    } finally {
      setFormSubmitting(false);
    }
  };

  // ── Handle Open Edit Modal ──
  const handleOpenEditModal = (comp) => {
    setTargetCompany(comp);
    setCompanyForm({
      companyName: comp.companyName || '',
      companyEmail: comp.companyEmail || '',
      mobile: comp.mobile || '',
      password: '',
      addressLine1: comp.addressLine1 || '',
      addressLine2: comp.addressLine2 || '',
      city: comp.city || '',
      state: comp.state || '',
      country: comp.country || 'India',
      postalCode: comp.postalCode || '',
      startDate: comp.startDate ? new Date(comp.startDate).toISOString().split('T')[0] : '',
      endDate: comp.endDate ? new Date(comp.endDate).toISOString().split('T')[0] : '',
      mongoDbIdentifier: comp.mongoDbIdentifier || '',
      mongoDbHost: comp.mongoDbHost || '',
      mongoDbPort: comp.mongoDbPort || '27017',
      mongoDbDatabase: comp.mongoDbDatabase || '',
      mongoDbUser: comp.mongoDbUser || '',
      mongoDbPassword: '',
      cloudinaryCloudName: comp.cloudinaryCloudName || '',
      cloudinaryApiKey: comp.cloudinaryApiKey || '',
      cloudinaryApiSecret: '',
      hideUsers: Boolean(comp.hideUsers) || false,
      userLimit: comp.userLimit || 5,
      userSubscriptionStartDate: comp.userSubscriptionStartDate ? new Date(comp.userSubscriptionStartDate).toISOString().split('T')[0] : '',
      userSubscriptionEndDate: comp.userSubscriptionEndDate ? new Date(comp.userSubscriptionEndDate).toISOString().split('T')[0] : '',
    });
    setMongoTestResult(null);
    setIsEditModalOpen(true);
  };

  // ── Handle Submit Update Company ──
  const handleUpdateCompany = async (e) => {
    e.preventDefault();
    if (!targetCompany) return;

    try {
      setFormSubmitting(true);
      const res = await companyApi.updateCompany(targetCompany._id, companyForm);
      if (res?.success) {
        addToast?.({ type: 'success', message: 'Company updated successfully' });
        setIsEditModalOpen(false);
        fetchCompanies();
        if (selectedCompanyId === targetCompany._id) {
          fetchCompanyDetails(targetCompany._id);
        }
      } else {
        addToast?.({ type: 'error', message: res?.message || 'Failed to update company' });
      }
    } catch (err) {
      console.error('Error updating company:', err);
      addToast?.({ type: 'error', message: err?.message || 'Failed to update company' });
    } finally {
      setFormSubmitting(false);
    }
  };

  // ── Handle Open Renew Modal ──
  const handleOpenRenewModal = (comp) => {
    setTargetCompany(comp);
    const currentEnd = comp.endDate ? new Date(comp.endDate) : new Date();
    const baseDate = currentEnd > new Date() ? currentEnd : new Date();
    const nextYear = new Date(baseDate.getTime() + 365 * 24 * 60 * 60 * 1000);
    setRenewForm({
      newEndDate: nextYear.toISOString().split('T')[0],
      renewNotes: '',
    });
    setIsRenewModalOpen(true);
  };

  // ── Handle Submit Renew Company ──
  const handleRenewCompany = async (e) => {
    e.preventDefault();
    if (!targetCompany || !renewForm.newEndDate) {
      addToast?.({ type: 'warning', message: 'Please select a new validity End Date' });
      return;
    }

    try {
      setFormSubmitting(true);
      const res = await companyApi.renewCompany(targetCompany._id, renewForm);
      if (res?.success) {
        addToast?.({ type: 'success', message: `Company validity renewed until ${new Date(renewForm.newEndDate).toLocaleDateString()}!` });
        setIsRenewModalOpen(false);
        fetchCompanies();
        if (selectedCompanyId === targetCompany._id) {
          fetchCompanyDetails(targetCompany._id);
        }
      } else {
        addToast?.({ type: 'error', message: res?.message || 'Failed to renew validity' });
      }
    } catch (err) {
      console.error('Error renewing company:', err);
      addToast?.({ type: 'error', message: err?.message || 'Failed to renew validity' });
    } finally {
      setFormSubmitting(false);
    }
  };

  // ── Toggle Status ──
  const handleToggleStatus = async (comp) => {
    try {
      const res = await companyApi.toggleCompanyStatus(comp._id);
      if (res?.success) {
        addToast?.({ type: 'success', message: `Company marked ${res.data?.isActive ? 'Active' : 'Inactive'}` });
        fetchCompanies();
        if (selectedCompanyId === comp._id) {
          fetchCompanyDetails(comp._id);
        }
      }
    } catch (err) {
      console.error('Error toggling company status:', err);
      addToast?.({ type: 'error', message: err?.message || 'Failed to update company status' });
    }
  };

  // ── Handle Delete Company ──
  const handleDeleteCompany = async () => {
    if (!targetCompany) return;
    try {
      setFormSubmitting(true);
      const res = await companyApi.deleteCompany(targetCompany._id);
      if (res?.success) {
        addToast?.({ type: 'success', message: 'Company and associated records deleted successfully' });
        setIsDeleteModalOpen(false);
        if (selectedCompanyId === targetCompany._id) {
          setSelectedCompanyId(null);
        }
        fetchCompanies();
      } else {
        addToast?.({ type: 'error', message: res?.message || 'Failed to delete company' });
      }
    } catch (err) {
      console.error('Error deleting company:', err);
      addToast?.({ type: 'error', message: err?.message || 'Failed to delete company' });
    } finally {
      setFormSubmitting(false);
    }
  };

  // ── Handle Open Add User Modal inside selected company ──
  const handleOpenAddUserModal = () => {
    setEditingUser(null);
    setUserForm({
      name: '',
      email: '',
      mobile: '',
      password: '',
      role: 'employee',
      permissions: ['view_task', 'change_status', 'complete_task'],
      isActive: true,
    });
    setIsUserModalOpen(true);
  };

  // ── Handle Open Edit User Modal inside selected company ──
  const handleOpenEditUserModal = (u) => {
    setEditingUser(u);
    setUserForm({
      name: u.name || '',
      email: u.email || '',
      mobile: u.mobile || '',
      password: '',
      role: u.role || 'employee',
      permissions: Array.isArray(u.permissions) ? u.permissions : [],
      isActive: u.isActive !== false,
    });
    setIsUserModalOpen(true);
  };

  // ── Handle Submit User (Create / Edit) ──
  const handleSubmitUser = async (e) => {
    e.preventDefault();
    if (!userForm.name.trim()) {
      addToast?.({ type: 'warning', message: 'User Name is required' });
      return;
    }
    if (!userForm.email.trim()) {
      addToast?.({ type: 'warning', message: 'User Email is required' });
      return;
    }

    try {
      setFormSubmitting(true);
      if (editingUser) {
        const payload = { ...userForm };
        if (!payload.password) delete payload.password;
        const res = await userApi.updateUser(editingUser._id, payload);
        if (res?.success) {
          addToast?.({ type: 'success', message: 'User updated successfully' });
          setIsUserModalOpen(false);
          fetchCompanyDetails(selectedCompanyId);
        }
      } else {
        if (!userForm.password || userForm.password.length < 6) {
          addToast?.({ type: 'warning', message: 'Password must be at least 6 characters' });
          setFormSubmitting(false);
          return;
        }
        const res = await companyApi.createCompanyUser(selectedCompanyId, userForm);
        if (res?.success) {
          addToast?.({ type: 'success', message: 'User created successfully' });
          setIsUserModalOpen(false);
          fetchCompanyDetails(selectedCompanyId);
        }
      }
    } catch (err) {
      console.error('Error saving user:', err);
      addToast?.({ type: 'error', message: err?.message || 'Failed to save user' });
    } finally {
      setFormSubmitting(false);
    }
  };

  // ── Render Company Status Badge ──
  const renderStatusBadge = (comp) => {
    if (comp.isExpired) {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          padding: '3px 8px',
          borderRadius: 12,
          fontSize: 11,
          fontWeight: 700,
          background: '#fee2e2',
          color: '#b91c1c'
        }}>
          <XCircle size={12} /> Expired
        </span>
      );
    }
    if (!comp.isActive) {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          padding: '3px 8px',
          borderRadius: 12,
          fontSize: 11,
          fontWeight: 700,
          background: '#f1f5f9',
          color: '#64748b'
        }}>
          <Clock size={12} /> Inactive
        </span>
      );
    }
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '3px 8px',
        borderRadius: 12,
        fontSize: 11,
        fontWeight: 700,
        background: '#ecfdf5',
        color: '#047857'
      }}>
        <CheckCircle2 size={12} /> Active
      </span>
    );
  };

  return (
    <div style={{ padding: '24px 28px', maxWidth: 1400, margin: '0 auto', fontFamily: 'inherit' }}>

      {/* ── BREADCRUMB / TOP HEADER ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          {selectedCompanyId ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                onClick={() => setSelectedCompanyId(null)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#334155',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <ArrowLeft size={16} /> Back to Directory
              </button>
              <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                {selectedCompany?.companyName || 'Company Details'}
              </h1>
              {selectedCompany && renderStatusBadge(selectedCompany)}
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building size={24} style={{ color: BRAND }} />
                <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Company Management
                </h1>
              </div>
              <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0' }}>
                Multi-tenant company accounts, validity enforcement, and isolated company-wise user & task control.
              </p>
            </div>
          )}
        </div>

        {/* Top Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {selectedCompanyId ? (
            <>
              <button
                type="button"
                onClick={() => handleOpenRenewModal(selectedCompany)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#059669',
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <RefreshCw size={15} /> Renew Validity
              </button>
              <button
                type="button"
                onClick={() => handleOpenEditModal(selectedCompany)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#334155',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <Edit3 size={15} /> Edit Details
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleOpenCreateModal}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '9px 16px',
                borderRadius: 9,
                border: 'none',
                background: BRAND,
                color: '#ffffff',
                fontSize: 13.5,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(46, 111, 160, 0.25)'
              }}
            >
              <Plus size={17} /> Create Company
            </button>
          )}
        </div>
      </div>

      {/* ── IF NO COMPANY SELECTED: DIRECTORY OR RENEWAL REQUESTS VIEW ── */}
      {!selectedCompanyId ? (
        <>
          {/* TOP DIRECTORY VIEW SWITCHER TABS */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <button
              type="button"
              onClick={() => setDirectoryViewTab('directory')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '9px 18px',
                borderRadius: 10,
                border: 'none',
                backgroundColor: directoryViewTab === 'directory' ? BRAND : '#ffffff',
                color: directoryViewTab === 'directory' ? '#ffffff' : '#475569',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: directoryViewTab === 'directory' ? '0 2px 8px rgba(46,111,160,0.25)' : 'none',
                borderBottom: directoryViewTab === 'directory' ? 'none' : '1px solid #e2e8f0',
              }}
            >
              <Building size={16} />
              <span>Companies Directory ({companies.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDirectoryViewTab('renewals');
                fetchAllRenewalRequests();
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '9px 18px',
                borderRadius: 10,
                border: 'none',
                backgroundColor: directoryViewTab === 'renewals' ? BRAND : '#ffffff',
                color: directoryViewTab === 'renewals' ? '#ffffff' : '#475569',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: directoryViewTab === 'renewals' ? '0 2px 8px rgba(46,111,160,0.25)' : 'none',
                borderBottom: directoryViewTab === 'renewals' ? 'none' : '1px solid #e2e8f0',
              }}
            >
              <RefreshCw size={16} />
              <span>Renewal Requests</span>
              {pendingRenewalsCount > 0 && (
                <span style={{
                  padding: '2px 7px',
                  borderRadius: 10,
                  fontSize: 11,
                  fontWeight: 800,
                  backgroundColor: directoryViewTab === 'renewals' ? '#ffffff' : '#e11d48',
                  color: directoryViewTab === 'renewals' ? BRAND : '#ffffff'
                }}>
                  {pendingRenewalsCount}
                </span>
              )}
            </button>
          </div>

          {directoryViewTab === 'directory' ? (
            <>
          {/* KPI CARDS */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 20 }}>
            <div style={{ background: '#ffffff', borderRadius: 12, padding: '16px 18px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#64748b', fontSize: 12.5, fontWeight: 600 }}>
                <span>Total Companies</span>
                <Building size={18} style={{ color: BRAND }} />
              </div>
              <div style={{ fontSize: 26, fontWeight: 800, color: '#0f172a', marginTop: 8 }}>{kpis.total}</div>
              <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>Enterprise Tenants</div>
            </div>

            <div style={{ background: '#ffffff', borderRadius: 12, padding: '16px 18px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#64748b', fontSize: 12.5, fontWeight: 600 }}>
                <span>Active & Valid</span>
                <CheckCircle2 size={18} style={{ color: '#10b981' }} />
              </div>
              <div style={{ fontSize: 26, fontWeight: 800, color: '#047857', marginTop: 8 }}>{kpis.active}</div>
              <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>Access permitted</div>
            </div>

            <div style={{ background: '#ffffff', borderRadius: 12, padding: '16px 18px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#64748b', fontSize: 12.5, fontWeight: 600 }}>
                <span>Expired Validity</span>
                <AlertTriangle size={18} style={{ color: '#f59e0b' }} />
              </div>
              <div style={{ fontSize: 26, fontWeight: 800, color: '#b91c1c', marginTop: 8 }}>{kpis.expired}</div>
              <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>Login & API access blocked</div>
            </div>

            <div style={{ background: '#ffffff', borderRadius: 12, padding: '16px 18px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#64748b', fontSize: 12.5, fontWeight: 600 }}>
                <span>Total Provisioned Users</span>
                <Users size={18} style={{ color: '#6366f1' }} />
              </div>
              <div style={{ fontSize: 26, fontWeight: 800, color: '#312e81', marginTop: 8 }}>{kpis.totalUsers}</div>
              <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>Across all companies</div>
            </div>
          </div>

          {/* SEARCH & FILTERS BAR */}
          <div style={{
            background: '#ffffff',
            borderRadius: 12,
            padding: '12px 16px',
            border: '1px solid #e2e8f0',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap'
          }}>
            {/* Search Input */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#f8fafc', padding: '8px 12px', borderRadius: 8, border: '1px solid #e2e8f0', flex: '1 1 300px' }}>
              <Search size={16} style={{ color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="Search by company name, email, mobile, city, or identifier..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: 13, color: '#0f172a' }}
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0 }}>
                  <X size={15} />
                </button>
              )}
            </div>

            {/* Filter Pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {['all', 'active', 'expired', 'inactive'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 7,
                    fontSize: 12,
                    fontWeight: 700,
                    textTransform: 'capitalize',
                    border: statusFilter === st ? `1.5px solid ${BRAND}` : '1px solid #e2e8f0',
                    background: statusFilter === st ? `${BRAND}15` : '#ffffff',
                    color: statusFilter === st ? BRAND : '#64748b',
                    cursor: 'pointer'
                  }}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* COMPANIES TABLE */}
          <div style={{ background: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
            {loading ? (
              <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
                <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', color: BRAND, marginBottom: 8 }} />
                <div>Loading Company Directory...</div>
                <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
              </div>
            ) : filteredCompanies.length === 0 ? (
              <div style={{ padding: '48px 20px', textAlign: 'center', color: '#64748b' }}>
                <Building size={40} style={{ color: '#cbd5e1', marginBottom: 12 }} />
                <div style={{ fontSize: 16, fontWeight: 700, color: '#334155' }}>No companies found</div>
                <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>
                  {searchQuery || statusFilter !== 'all' ? 'Try adjusting your search or filter' : 'Create your first company to begin managing multi-tenant task operations'}
                </div>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      <th style={{ padding: '12px 16px' }}>Company</th>
                      <th style={{ padding: '12px 16px' }}>Contact</th>
                      <th style={{ padding: '12px 16px' }}>Location</th>
                      <th style={{ padding: '12px 16px' }}>Validity Period</th>
                      <th style={{ padding: '12px 16px' }}>Status</th>
                      <th style={{ padding: '12px 16px' }}>User Limit</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCompanies.map((comp) => {
                      const startDateStr = comp.startDate ? new Date(comp.startDate).toLocaleDateString() : 'N/A';
                      const endDateStr = comp.endDate ? new Date(comp.endDate).toLocaleDateString() : 'N/A';
                      const daysRemaining = comp.daysRemaining ?? null;

                      return (
                        <tr
                          key={comp._id}
                          style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer', transition: 'background 0.15s' }}
                          onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                          onClick={() => setSelectedCompanyId(comp._id)}
                        >
                          {/* Company Name & DB Identifier */}
                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13.5 }}>{comp.companyName}</div>
                            <div style={{ fontSize: 11.5, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                              <Database size={11} /> {comp.mongoDbIdentifier || 'Default DB'}
                            </div>
                          </td>

                          {/* Contact Info */}
                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#334155' }}>
                              <Mail size={12} style={{ color: '#94a3b8' }} /> {comp.companyEmail}
                            </div>
                            {comp.mobile && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#64748b', fontSize: 12, marginTop: 2 }}>
                                <Phone size={12} style={{ color: '#94a3b8' }} /> {comp.mobile}
                              </div>
                            )}
                          </td>

                          {/* Location */}
                          <td style={{ padding: '14px 16px', color: '#475569' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <MapPin size={12} style={{ color: '#94a3b8' }} />
                              {comp.city ? `${comp.city}, ${comp.state || comp.country || ''}` : 'Not Specified'}
                            </div>
                          </td>

                          {/* Validity Period */}
                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ color: '#0f172a', fontWeight: 600 }}>
                              {startDateStr} - {endDateStr}
                            </div>
                            <div style={{
                              fontSize: 11,
                              fontWeight: 700,
                              marginTop: 2,
                              color: comp.isExpired ? '#dc2626' : (daysRemaining !== null && daysRemaining <= 15) ? '#d97706' : '#16a34a'
                            }}>
                              {comp.isExpired
                                ? 'Expired'
                                : daysRemaining !== null
                                ? `${daysRemaining} days remaining`
                                : 'Active'}
                            </div>
                          </td>

                          {/* Status Badge */}
                          <td style={{ padding: '14px 16px' }}>
                            {renderStatusBadge(comp)}
                          </td>

                          {/* User Limit & Capacity */}
                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                padding: '3px 8px',
                                borderRadius: 8,
                                background: comp.isLimitExhausted ? '#fff1f2' : '#f1f5f9',
                                border: comp.isLimitExhausted ? '1px solid #fecdd3' : '1px solid transparent',
                                fontSize: 12,
                                fontWeight: 700,
                                color: comp.isLimitExhausted ? '#e11d48' : '#334155'
                              }}>
                                <Users size={12} /> {comp.activeUsersCount || comp.userCount || 0} / {comp.userLimit || 5}
                              </span>
                              {comp.isLimitExhausted ? (
                                <span style={{ fontSize: 10, color: '#e11d48', fontWeight: 700 }}>
                                  Limit Exhausted
                                </span>
                              ) : (
                                <span style={{ fontSize: 10, color: '#059669', fontWeight: 600 }}>
                                  {comp.availableSlots ?? Math.max(0, (comp.userLimit || 5) - (comp.userCount || 0))} slots open
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Actions */}
                          <td style={{ padding: '14px 16px', textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                              <button
                                type="button"
                                title="Enter Company Tasks Workspace"
                                onClick={async () => {
                                  if (selectCompanyContext) {
                                    await selectCompanyContext(comp);
                                    navigate('/tasks/dashboard');
                                  }
                                }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '5px 8px',
                                  borderRadius: 6,
                                  border: '1px solid #bfdbfe',
                                  background: '#eff6ff',
                                  color: '#1d4ed8',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                <Layers size={13} />
                                <span>Tasks</span>
                              </button>
                              <button
                                type="button"
                                title="Open Company Details"
                                onClick={() => setSelectedCompanyId(comp._id)}
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: 6,
                                  border: '1px solid #cbd5e1',
                                  background: '#ffffff',
                                  color: BRAND,
                                  cursor: 'pointer'
                                }}
                              >
                                <ExternalLink size={14} />
                              </button>
                              <button
                                type="button"
                                title="Renew Validity"
                                onClick={() => handleOpenRenewModal(comp)}
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: 6,
                                  border: '1px solid #a7f3d0',
                                  background: '#ecfdf5',
                                  color: '#059669',
                                  cursor: 'pointer'
                                }}
                              >
                                <RefreshCw size={14} />
                              </button>
                              <button
                                type="button"
                                title="Edit Company"
                                onClick={() => handleOpenEditModal(comp)}
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: 6,
                                  border: '1px solid #e2e8f0',
                                  background: '#ffffff',
                                  color: '#475569',
                                  cursor: 'pointer'
                                }}
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                type="button"
                                title={comp.isActive ? 'Deactivate Company' : 'Activate Company'}
                                onClick={() => handleToggleStatus(comp)}
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: 6,
                                  border: '1px solid #e2e8f0',
                                  background: comp.isActive ? '#fff1f2' : '#ecfdf5',
                                  color: comp.isActive ? '#e11d48' : '#059669',
                                  cursor: 'pointer'
                                }}
                              >
                                {comp.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
                              </button>
                              <button
                                type="button"
                                title="Delete Company"
                                onClick={() => {
                                  setTargetCompany(comp);
                                  setIsDeleteModalOpen(true);
                                }}
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: 6,
                                  border: '1px solid #fee2e2',
                                  background: '#ffffff',
                                  color: '#dc2626',
                                  cursor: 'pointer'
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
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
            </>
          ) : (
            /* ── RENEWAL REQUESTS VIEW (SUPER ADMIN) ── */
            <div style={{ background: '#ffffff', borderRadius: 14, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              {/* Header & Filter Controls */}
              <div style={{ padding: '18px 22px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, background: '#f8fafc' }}>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <RefreshCw size={18} style={{ color: BRAND }} />
                    <span>Company User Limit Renewal Requests</span>
                    <span style={{ fontSize: 12, padding: '2px 8px', borderRadius: 12, background: '#e0f2fe', color: '#0369a1', fontWeight: 700 }}>
                      {renewalRequests.length} Total
                    </span>
                  </h3>
                  <p style={{ fontSize: 12.5, color: '#64748b', margin: '4px 0 0' }}>
                    Review and approve or reject additional user capacity requests submitted by tenant Company Admins.
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {/* Status Filter */}
                  <div style={{ display: 'flex', alignItems: 'center', background: '#ffffff', borderRadius: 8, padding: 3, border: '1px solid #cbd5e1' }}>
                    {['all', 'Pending', 'Approved', 'Rejected'].map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setRenewalStatusFilter(status)}
                        style={{
                          padding: '5px 12px',
                          borderRadius: 6,
                          border: 'none',
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                          backgroundColor: renewalStatusFilter === status ? BRAND : 'transparent',
                          color: renewalStatusFilter === status ? '#ffffff' : '#64748b'
                        }}
                      >
                        {status === 'all' ? 'All' : status}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={fetchAllRenewalRequests}
                    style={{
                      padding: '7px 12px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#475569',
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <RefreshCw size={13} className={isLoadingRenewals ? 'spin' : ''} />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              {/* Table or Empty State */}
              {isLoadingRenewals ? (
                <div style={{ padding: 60, textAlign: 'center', color: '#64748b' }}>
                  <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', color: BRAND, marginBottom: 8 }} />
                  <div>Loading renewal requests...</div>
                </div>
              ) : filteredRenewalRequests.length === 0 ? (
                <div style={{ padding: 60, textAlign: 'center', color: '#64748b' }}>
                  <Users size={36} style={{ color: '#cbd5e1', marginBottom: 10 }} />
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#334155' }}>No renewal requests found</div>
                  <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>
                    {renewalStatusFilter !== 'all' ? `No requests with status "${renewalStatusFilter}"` : 'Tenant companies have not submitted any user limit renewal requests yet.'}
                  </div>
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', color: '#475569', fontSize: 12, fontWeight: 700, borderBottom: '1px solid #e2e8f0', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <th style={{ padding: '12px 16px' }}>Company</th>
                        <th style={{ padding: '12px 16px' }}>Current Capacity</th>
                        <th style={{ padding: '12px 16px' }}>Requested Addition</th>
                        <th style={{ padding: '12px 16px' }}>Proposed Total</th>
                        <th style={{ padding: '12px 16px' }}>Reason / Notes</th>
                        <th style={{ padding: '12px 16px' }}>Requested By</th>
                        <th style={{ padding: '12px 16px' }}>Status</th>
                        <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRenewalRequests.map((req) => {
                        const compName = req.company?.companyName || req.companyName || 'Company';
                        const compCode = req.company?.companyCode || '';
                        const currentCap = req.currentLimit || req.company?.userLimit || 5;
                        const reqSlots = req.requestedSlots || 0;
                        const proposedCap = currentCap + reqSlots;

                        return (
                          <tr key={req._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ fontWeight: 700, color: '#0f172a' }}>{compName}</div>
                              {compCode && <div style={{ fontSize: 11, color: '#64748b' }}>Code: {compCode}</div>}
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 6, background: '#f1f5f9', fontWeight: 700, color: '#334155' }}>
                                <Users size={12} /> {currentCap} users
                              </span>
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 6, background: '#ecfdf5', color: '#059669', fontWeight: 800 }}>
                                +{reqSlots} slots
                              </span>
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              <span style={{ fontWeight: 800, color: '#0f172a' }}>
                                {proposedCap} users
                              </span>
                            </td>
                            <td style={{ padding: '14px 16px', maxWidth: 220 }}>
                              <div style={{ fontSize: 12.5, color: '#334155', lineHeight: 1.4 }}>
                                {req.reason || 'No description provided'}
                              </div>
                              {req.reviewNotes && (
                                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4, fontStyle: 'italic' }}>
                                  Reviewer: {req.reviewNotes}
                                </div>
                              )}
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ fontSize: 12, fontWeight: 600, color: '#334155' }}>
                                {req.requestedBy?.name || 'Company Admin'}
                              </div>
                              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                                {new Date(req.createdAt).toLocaleDateString()}
                              </div>
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '3px 8px',
                                borderRadius: 12,
                                fontSize: 11.5,
                                fontWeight: 700,
                                background: req.status === 'Approved' ? '#ecfdf5' : req.status === 'Rejected' ? '#fee2e2' : '#fef3c7',
                                color: req.status === 'Approved' ? '#047857' : req.status === 'Rejected' ? '#b91c1c' : '#b45309'
                              }}>
                                {req.status === 'Approved' && <CheckCircle2 size={12} />}
                                {req.status === 'Rejected' && <XCircle size={12} />}
                                {req.status === 'Pending' && <Clock size={12} />}
                                <span>{req.status}</span>
                              </span>
                            </td>
                            <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                              {req.status === 'Pending' ? (
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedRenewalRequest(req);
                                      setApprovedSlotsInput(req.requestedSlots || 5);
                                      setApprovalNotesInput(`Approved ${req.requestedSlots || 5} user slots by Super Admin.`);
                                      setIsApproveRenewalModalOpen(true);
                                    }}
                                    style={{
                                      padding: '5px 10px',
                                      borderRadius: 6,
                                      border: '1px solid #a7f3d0',
                                      background: '#ecfdf5',
                                      color: '#059669',
                                      fontSize: 12,
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 4
                                    }}
                                  >
                                    <CheckCircle2 size={13} />
                                    <span>Approve</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedRenewalRequest(req);
                                      setRejectionNotesInput('');
                                      setIsRejectRenewalModalOpen(true);
                                    }}
                                    style={{
                                      padding: '5px 10px',
                                      borderRadius: 6,
                                      border: '1px solid #fecdd3',
                                      background: '#fff1f2',
                                      color: '#e11d48',
                                      fontSize: 12,
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 4
                                    }}
                                  >
                                    <XCircle size={13} />
                                    <span>Reject</span>
                                  </button>
                                </div>
                              ) : (
                                <span style={{ fontSize: 11, color: '#94a3b8' }}>
                                  {req.reviewedAt ? new Date(req.reviewedAt).toLocaleDateString() : 'Processed'}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        /* ── COMPANY DETAILS VIEW (TABS: OVERVIEW, USERS, TASKS, REPORTS) ── */
        <div>
          {detailLoading && !selectedCompany ? (
            <div style={{ padding: 60, textAlign: 'center', color: '#64748b' }}>
              <RefreshCw size={28} style={{ animation: 'spin 1s linear infinite', color: BRAND, marginBottom: 12 }} />
              <div>Loading company profile and workspace...</div>
            </div>
          ) : (
            <>
              {/* COMPANY HERO CARD */}
              <div style={{
                background: '#ffffff',
                borderRadius: 14,
                padding: '20px 24px',
                border: '1px solid #e2e8f0',
                marginBottom: 20,
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 16
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{
                    width: 52,
                    height: 52,
                    borderRadius: 12,
                    background: `${BRAND}15`,
                    color: BRAND,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: 20
                  }}>
                    {selectedCompany?.companyName ? selectedCompany.companyName[0].toUpperCase() : 'C'}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                        {selectedCompany?.companyName}
                      </h2>
                      {selectedCompany && renderStatusBadge(selectedCompany)}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 6, fontSize: 12.5, color: '#64748b' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Mail size={13} /> {selectedCompany?.companyEmail}
                      </span>
                      {selectedCompany?.mobile && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Phone size={13} /> {selectedCompany?.mobile}
                        </span>
                      )}
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <MapPin size={13} /> {selectedCompany?.city ? `${selectedCompany.city}, ${selectedCompany.state || selectedCompany.country}` : 'India'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Validity Badge Card */}
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 10,
                  padding: '10px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16
                }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
                      Subscription Validity
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>
                      {selectedCompany?.startDate ? new Date(selectedCompany.startDate).toLocaleDateString() : 'N/A'} - {selectedCompany?.endDate ? new Date(selectedCompany.endDate).toLocaleDateString() : 'N/A'}
                    </div>
                  </div>
                  <div style={{
                    padding: '4px 10px',
                    borderRadius: 8,
                    fontWeight: 800,
                    fontSize: 12,
                    background: selectedCompany?.isExpired ? '#fee2e2' : '#ecfdf5',
                    color: selectedCompany?.isExpired ? '#b91c1c' : '#047857'
                  }}>
                    {selectedCompany?.isExpired ? 'Expired' : `${selectedCompany?.daysRemaining ?? 'Active'} Days Left`}
                  </div>
                </div>
              </div>

              {/* TABS NAVIGATION */}
              <div style={{
                display: 'flex',
                gap: 8,
                borderBottom: '1px solid #e2e8f0',
                marginBottom: 20
              }}>
                {[
                  { id: 'overview', label: 'Company Information', icon: Building },
                  { id: 'departments', label: `Departments (${companyDepartments.length})`, icon: Layers },
                  { id: 'users', label: `Company Users (${companyUsers.length})`, icon: Users },
                  { id: 'tasks', label: `Company Tasks (${companyTasks.length})`, icon: Layers },
                  { id: 'reports', label: 'Performance & Reports', icon: BarChart3 },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '10px 18px',
                        borderBottom: isActive ? `3px solid ${BRAND}` : '3px solid transparent',
                        borderTop: 'none',
                        borderLeft: 'none',
                        borderRight: 'none',
                        background: 'none',
                        color: isActive ? BRAND : '#64748b',
                        fontWeight: isActive ? 700 : 600,
                        fontSize: 13.5,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <Icon size={16} />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: COMPANY INFORMATION */}
              {activeTab === 'overview' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 18 }}>
                  {/* Address & General Info */}
                  <div style={{ background: '#ffffff', borderRadius: 12, padding: 20, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={16} style={{ color: BRAND }} /> Official Address & Contact
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                      <div>
                        <span style={{ color: '#64748b' }}>Address: </span>
                        <span style={{ color: '#0f172a', fontWeight: 600 }}>
                          {[selectedCompany?.addressLine1, selectedCompany?.addressLine2].filter(Boolean).join(', ') || 'Not specified'}
                        </span>
                      </div>
                      <div>
                        <span style={{ color: '#64748b' }}>City / State / Country: </span>
                        <span style={{ color: '#0f172a', fontWeight: 600 }}>
                          {[selectedCompany?.city, selectedCompany?.state, selectedCompany?.country].filter(Boolean).join(', ') || 'India'}
                        </span>
                      </div>
                      <div>
                        <span style={{ color: '#64748b' }}>Postal Code: </span>
                        <span style={{ color: '#0f172a', fontWeight: 600 }}>{selectedCompany?.postalCode || 'N/A'}</span>
                      </div>
                      <div>
                        <span style={{ color: '#64748b' }}>Email: </span>
                        <span style={{ color: '#0f172a', fontWeight: 600 }}>{selectedCompany?.companyEmail}</span>
                      </div>
                      <div>
                        <span style={{ color: '#64748b' }}>Mobile: </span>
                        <span style={{ color: '#0f172a', fontWeight: 600 }}>{selectedCompany?.mobile || 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  {/* MongoDB Database Configuration */}
                  <div style={{ background: '#ffffff', borderRadius: 12, padding: 20, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Database size={16} style={{ color: BRAND }} /> MongoDB Database Identifier
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                      <div>
                        <span style={{ color: '#64748b' }}>Username (ID): </span>
                        <span style={{ color: '#0f172a', fontWeight: 600 }}>{selectedCompany?.mongoDbUser || selectedCompany?.mongoDbIdentifier || 'Internal / Default'}</span>
                      </div>
                      <div>
                        <span style={{ color: '#64748b' }}>Password: </span>
                        <span style={{ color: '#94a3b8', letterSpacing: '0.1em' }}>••••••••••••</span>
                      </div>
                      <div>
                        <span style={{ color: '#64748b' }}>Security Note: </span>
                        <span style={{ color: '#059669', fontSize: 11.5 }}>Database password encrypted and protected with select: false</span>
                      </div>
                    </div>
                  </div>

                  {/* Cloudinary Storage Config */}
                  <div style={{ background: '#ffffff', borderRadius: 12, padding: 20, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Cloud size={16} style={{ color: BRAND }} /> Cloudinary Media Storage
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                      <div>
                        <span style={{ color: '#64748b' }}>Cloud Name: </span>
                        <span style={{ color: '#0f172a', fontWeight: 600 }}>{selectedCompany?.cloudinaryCloudName || 'Inherited from Master Config'}</span>
                      </div>
                      <div>
                        <span style={{ color: '#64748b' }}>API Key: </span>
                        <span style={{ color: '#0f172a', fontWeight: 600 }}>{selectedCompany?.cloudinaryApiKey ? '••••••••••••' : 'Default Key'}</span>
                      </div>
                      <div>
                        <span style={{ color: '#64748b' }}>API Secret: </span>
                        <span style={{ color: '#059669', fontSize: 11.5 }}>Encrypted (never exposed in client responses)</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: DEPARTMENTS */}
              {activeTab === 'departments' && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0 }}>
                        Company Departments & HOD Structure
                      </h3>
                      <p style={{ fontSize: 12.5, color: '#64748b', margin: '2px 0 0' }}>
                        Hierarchy: {selectedCompany?.companyName} → HOD → Departments → Users
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/tasks/companies/${selectedCompanyId}?tab=departments`)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '8px 16px',
                        background: BRAND,
                        color: '#fff',
                        borderRadius: 8,
                        border: 'none',
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: 'pointer'
                      }}
                    >
                      <Layers size={15} /> Manage Departments
                    </button>
                  </div>

                  {companyDepartments.length === 0 ? (
                    <div style={{ padding: 48, textAlign: 'center', background: '#ffffff', borderRadius: 12, border: '1px dashed #cbd5e1', color: '#64748b' }}>
                      <Layers size={36} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
                      <div style={{ fontSize: 15, fontWeight: 600, color: '#475569' }}>No departments created for this company yet</div>
                      <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>Departments help group employees under HODs with strict company isolation.</div>
                      <button
                        type="button"
                        onClick={() => navigate(`/tasks/companies/${selectedCompanyId}?tab=departments`)}
                        style={{ marginTop: 16, padding: '8px 16px', background: BRAND, color: '#fff', borderRadius: 8, border: 'none', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
                      >
                        Create First Department
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
                      {companyDepartments.map((dept) => {
                        const hod = dept.hodId || dept.hod;
                        const deptUsers = Array.isArray(dept.users) ? dept.users : [];
                        return (
                          <div
                            key={dept._id}
                            style={{
                              background: '#ffffff',
                              borderRadius: 12,
                              border: '1px solid #e2e8f0',
                              padding: '16px 18px',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 12
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div style={{ width: 36, height: 36, borderRadius: 8, background: `${BRAND}15`, color: BRAND, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  <Layers size={18} />
                                </div>
                                <div>
                                  <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
                                    {dept.departmentName || dept.name}
                                  </div>
                                  <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', background: '#f1f5f9', padding: '1px 6px', borderRadius: 4, fontFamily: 'monospace' }}>
                                    {dept.departmentCode || 'DEPT'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* HOD Info */}
                            <div style={{ background: '#f8fafc', padding: '8px 12px', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 4 }}>
                                Head of Department
                              </div>
                              {hod ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span style={{ fontSize: 12.5, fontWeight: 600, color: '#0f172a' }}>{hod.name}</span>
                                  <span style={{ fontSize: 10, fontWeight: 700, color: '#b45309', background: '#fef3c7', padding: '1px 5px', borderRadius: 4 }}>HOD</span>
                                </div>
                              ) : (
                                <span style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }}>No HOD assigned</span>
                              )}
                            </div>

                            {/* Assigned Members */}
                            <div>
                              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 6 }}>
                                Team Members ({deptUsers.length})
                              </div>
                              {deptUsers.length === 0 ? (
                                <span style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }}>No users assigned</span>
                              ) : (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                  {deptUsers.slice(0, 6).map((u, i) => (
                                    <span key={i} style={{ fontSize: 11, fontWeight: 600, color: '#1d4ed8', background: '#eff6ff', padding: '2px 6px', borderRadius: 5, border: '1px solid #dbeafe' }}>
                                      {typeof u === 'object' ? (u.name || u.email) : 'User'}
                                    </span>
                                  ))}
                                  {deptUsers.length > 6 && (
                                    <span style={{ fontSize: 11, fontWeight: 600, color: '#64748b', background: '#f1f5f9', padding: '2px 6px', borderRadius: 5 }}>
                                      +{deptUsers.length - 6} more
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: COMPANY USERS */}
              {activeTab === 'users' && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                    <div>
                      <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0 }}>
                        Company User Directory
                      </h3>
                      <p style={{ fontSize: 12.5, color: '#64748b', margin: '2px 0 0' }}>
                        Manage company administrators, managers, and employees strictly isolated to {selectedCompany?.companyName}.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenAddUserModal}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '8px 14px',
                        borderRadius: 8,
                        background: BRAND,
                        color: '#ffffff',
                        border: 'none',
                        fontSize: 13,
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      <UserPlus size={15} /> Add User
                    </button>
                  </div>

                  {companyUsers.length === 0 ? (
                    <div style={{ background: '#ffffff', borderRadius: 12, padding: '40px 20px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                      <Users size={36} style={{ color: '#cbd5e1', marginBottom: 8 }} />
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#334155' }}>No users provisioned yet</div>
                      <p style={{ fontSize: 12.5, color: '#94a3b8', margin: '4px 0 14px' }}>Add the first user or company admin account</p>
                      <button
                        type="button"
                        onClick={handleOpenAddUserModal}
                        style={{ padding: '8px 16px', background: BRAND, color: '#fff', borderRadius: 8, border: 'none', fontWeight: 700, cursor: 'pointer' }}
                      >
                        Create User
                      </button>
                    </div>
                  ) : (
                    <div style={{ background: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                        <thead>
                          <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase' }}>
                            <th style={{ padding: '12px 16px' }}>User</th>
                            <th style={{ padding: '12px 16px' }}>Role</th>
                            <th style={{ padding: '12px 16px' }}>Departments</th>
                            <th style={{ padding: '12px 16px' }}>Mobile</th>
                            <th style={{ padding: '12px 16px' }}>Status</th>
                            <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {companyUsers.map((u) => (
                            <tr key={u._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '12px 16px' }}>
                                <div style={{ fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span>{u.name}</span>
                                  {u.isHod && (
                                    <span style={{ fontSize: 10, fontWeight: 700, background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', padding: '1px 5px', borderRadius: 4 }}>
                                      HOD
                                    </span>
                                  )}
                                </div>
                                <div style={{ fontSize: 12, color: '#64748b' }}>{u.email}</div>
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                <span style={{
                                  padding: '3px 8px',
                                  borderRadius: 8,
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  textTransform: 'capitalize',
                                  background: (u.role === 'owner' || u.isCompanyOwner) ? '#eff6ff' : u.role === 'admin' ? '#e0f2fe' : u.role === 'manager' ? '#fef3c7' : '#f1f5f9',
                                  color: (u.role === 'owner' || u.isCompanyOwner) ? '#2563eb' : u.role === 'admin' ? '#0369a1' : u.role === 'manager' ? '#b45309' : '#475569'
                                }}>
                                  {(u.role === 'owner' || u.isCompanyOwner) ? 'Company Owner' : u.role ? u.role.replace('_', ' ') : 'Employee'}
                                </span>
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                {(() => {
                                  const assigned = Array.isArray(u.departmentIds) && u.departmentIds.length > 0
                                    ? u.departmentIds
                                    : (u.department ? [u.department] : []);
                                  if (assigned.length === 0) return <span style={{ color: '#94a3b8' }}>—</span>;
                                  return (
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                      {assigned.map((d, i) => (
                                        <span key={i} style={{ fontSize: 11, fontWeight: 600, background: '#e0f2fe', color: '#0369a1', padding: '1px 6px', borderRadius: 4 }}>
                                          {d?.departmentName || d?.name || (typeof d === 'string' ? d : 'Dept')}
                                        </span>
                                      ))}
                                    </div>
                                  );
                                })()}
                              </td>
                              <td style={{ padding: '12px 16px', color: '#475569' }}>
                                {u.mobile || '—'}
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '3px 8px',
                                  borderRadius: 12,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  background: u.isActive ? '#ecfdf5' : '#f1f5f9',
                                  color: u.isActive ? '#047857' : '#64748b'
                                }}>
                                  {u.isActive ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                                  {u.isActive ? 'Active' : 'Inactive'}
                                </span>
                              </td>
                              <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditUserModal(u)}
                                    style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', color: '#334155', cursor: 'pointer' }}
                                    title="Edit User"
                                  >
                                    <Edit3 size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const confirmDelete = window.confirm(`Are you sure you want to permanently delete user "${u.name}" (${u.email})? This action cannot be undone.`);
                                      if (!confirmDelete) return;
                                      try {
                                        const res = await userApi.deleteUser(u._id);
                                        if (res?.success) {
                                          addToast?.({ type: 'success', message: `User "${u.name}" deleted successfully` });
                                          fetchCompanyDetails(selectedCompanyId);
                                        } else {
                                          addToast?.({ type: 'error', message: res?.message || 'Failed to delete user' });
                                        }
                                      } catch (err) {
                                        addToast?.({ type: 'error', message: err.message || 'Error deleting user' });
                                      }
                                    }}
                                    style={{
                                      padding: '5px 8px',
                                      borderRadius: 6,
                                      border: '1px solid #fecdd3',
                                      background: '#fff1f2',
                                      color: '#e11d48',
                                      cursor: 'pointer'
                                    }}
                                    title={`Delete User ${u.name}`}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: COMPANY TASKS */}
              {activeTab === 'tasks' && (
                <div>
                  <div style={{ marginBottom: 14 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0 }}>
                      Company Tasks ({companyTasks.length})
                    </h3>
                    <p style={{ fontSize: 12.5, color: '#64748b', margin: '2px 0 0' }}>
                      All tasks assigned and executed within {selectedCompany?.companyName}.
                    </p>
                  </div>

                  {companyTasks.length === 0 ? (
                    <div style={{ background: '#ffffff', borderRadius: 12, padding: '40px 20px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                      <Layers size={36} style={{ color: '#cbd5e1', marginBottom: 8 }} />
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#334155' }}>No tasks recorded for this company</div>
                      <p style={{ fontSize: 12.5, color: '#94a3b8', margin: '4px 0 0' }}>Tasks created by company users will automatically list here.</p>
                    </div>
                  ) : (
                    <div style={{ background: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                        <thead>
                          <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase' }}>
                            <th style={{ padding: '12px 16px' }}>Task Title</th>
                            <th style={{ padding: '12px 16px' }}>Assigned To</th>
                            <th style={{ padding: '12px 16px' }}>Due Date</th>
                            <th style={{ padding: '12px 16px' }}>Priority</th>
                            <th style={{ padding: '12px 16px' }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {companyTasks.map((t) => (
                            <tr key={t._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '12px 16px', fontWeight: 600, color: '#0f172a' }}>{t.title}</td>
                              <td style={{ padding: '12px 16px', color: '#475569' }}>{t.assignedTo?.name || '—'}</td>
                              <td style={{ padding: '12px 16px', color: '#475569' }}>
                                {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : '—'}
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                <span style={{
                                  padding: '3px 8px',
                                  borderRadius: 8,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  textTransform: 'uppercase',
                                  background: t.priority === 'urgent' ? '#fee2e2' : t.priority === 'high' ? '#ffedd5' : '#f1f5f9',
                                  color: t.priority === 'urgent' ? '#dc2626' : t.priority === 'high' ? '#c2410c' : '#475569'
                                }}>
                                  {t.priority}
                                </span>
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                <span style={{
                                  padding: '3px 8px',
                                  borderRadius: 12,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  background: t.status === 'completed' ? '#ecfdf5' : t.status === 'cancelled' ? '#fee2e2' : '#fef3c7',
                                  color: t.status === 'completed' ? '#047857' : t.status === 'cancelled' ? '#b91c1c' : '#b45309'
                                }}>
                                  {t.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: COMPANY REPORTS */}
              {activeTab === 'reports' && (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 20 }}>
                    <div style={{ background: '#ffffff', borderRadius: 12, padding: 18, border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Tasks</div>
                      <div style={{ fontSize: 26, fontWeight: 800, color: '#0f172a', marginTop: 6 }}>{companyTasks.length}</div>
                    </div>
                    <div style={{ background: '#ffffff', borderRadius: 12, padding: 18, border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Completed</div>
                      <div style={{ fontSize: 26, fontWeight: 800, color: '#059669', marginTop: 6 }}>
                        {companyTasks.filter((t) => t.status === 'completed').length}
                      </div>
                    </div>
                    <div style={{ background: '#ffffff', borderRadius: 12, padding: 18, border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Pending / In Progress</div>
                      <div style={{ fontSize: 26, fontWeight: 800, color: '#d97706', marginTop: 6 }}>
                        {companyTasks.filter((t) => t.status === 'pending' || t.status === 'in_progress').length}
                      </div>
                    </div>
                    <div style={{ background: '#ffffff', borderRadius: 12, padding: 18, border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Completion Rate</div>
                      <div style={{ fontSize: 26, fontWeight: 800, color: BRAND, marginTop: 6 }}>
                        {companyTasks.length > 0
                          ? `${Math.round((companyTasks.filter((t) => t.status === 'completed').length / companyTasks.length) * 100)}%`
                          : '0%'}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* ── CREATE / EDIT COMPANY MODAL ── */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {(isCreateModalOpen || isEditModalOpen) && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 16
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: 16,
            width: '100%',
            maxWidth: 780,
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)'
          }}>
            {/* Modal Header */}
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  {isCreateModalOpen ? 'Create New Company' : `Edit ${targetCompany?.companyName || 'Company'}`}
                </h3>
                <p style={{ fontSize: 12, color: '#64748b', margin: '2px 0 0' }}>
                  {isCreateModalOpen ? 'Provision tenant company, assign validity dates, credentials, and storage' : 'Update company information and credentials'}
                </p>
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

            {/* Modal Form Scroll Area */}
            <form
              onSubmit={isCreateModalOpen ? handleCreateCompany : handleUpdateCompany}
              autoComplete="off"
              style={{ padding: '20px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 20 }}
            >
              {/* Chrome autofill decoy inputs */}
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
              {/* SECTION 1: BASIC INFORMATION */}
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 800, color: BRAND, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12 }}>
                  1. Company Basics & Login Credentials
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      Company Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Acme Corporation Pvt Ltd"
                      value={companyForm.companyName}
                      onChange={(e) => setCompanyForm({ ...companyForm, companyName: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      Company Official Email *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="admin@acme.com"
                      value={companyForm.companyEmail}
                      onChange={(e) => setCompanyForm({ ...companyForm, companyEmail: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      Mobile Number
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 9876543210"
                      value={companyForm.mobile}
                      onChange={(e) => setCompanyForm({ ...companyForm, mobile: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      {isCreateModalOpen ? 'Initial Admin Password *' : 'Update Password (leave blank to keep)'}
                    </label>
                    <input
                      type="password"
                      required={isCreateModalOpen}
                      placeholder={isCreateModalOpen ? 'Min 6 characters' : 'Enter new password'}
                      value={companyForm.password}
                      onChange={(e) => setCompanyForm({ ...companyForm, password: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: ADDRESS */}
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 800, color: BRAND, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12 }}>
                  2. Official Address
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      Address Line 1
                    </label>
                    <input
                      type="text"
                      placeholder="Suite / Floor / Building name"
                      value={companyForm.addressLine1}
                      onChange={(e) => setCompanyForm({ ...companyForm, addressLine1: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                    />
                  </div>

                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      Address Line 2
                    </label>
                    <input
                      type="text"
                      placeholder="Street, Landmark, Area"
                      value={companyForm.addressLine2}
                      onChange={(e) => setCompanyForm({ ...companyForm, addressLine2: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      City
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Mumbai"
                      value={companyForm.city}
                      onChange={(e) => setCompanyForm({ ...companyForm, city: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      State
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Maharashtra"
                      value={companyForm.state}
                      onChange={(e) => setCompanyForm({ ...companyForm, state: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      Country
                    </label>
                    <input
                      type="text"
                      placeholder="India"
                      value={companyForm.country}
                      onChange={(e) => setCompanyForm({ ...companyForm, country: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      Postal Code / PIN
                    </label>
                    <input
                      type="text"
                      placeholder="400001"
                      value={companyForm.postalCode}
                      onChange={(e) => setCompanyForm({ ...companyForm, postalCode: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: SUBSCRIPTION & VALIDITY (START & END DATES) */}
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 800, color: BRAND, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12 }}>
                  3. Validity Period (Inclusive Dates)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      Start Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={companyForm.startDate}
                      onChange={(e) => setCompanyForm({ ...companyForm, startDate: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      End Date (Inclusive) *
                    </label>
                    <input
                      type="date"
                      required
                      value={companyForm.endDate}
                      onChange={(e) => setCompanyForm({ ...companyForm, endDate: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                    />
                    <span style={{ fontSize: 11, color: '#64748b', display: 'block', marginTop: 3 }}>
                      If End Date is 01-01-2026, login and protected APIs are blocked from 02-01-2026.
                    </span>
                  </div>
                </div>
              </div>

              {/* SECTION 3B: USER LIMIT & USER SUBSCRIPTION */}
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 800, color: BRAND, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12 }}>
                  4. Allowed User Limit & User Subscription Validity
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      Allowed User Limit (Capacity) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      placeholder="e.g. 5"
                      value={companyForm.userLimit || 5}
                      onChange={(e) => setCompanyForm({ ...companyForm, userLimit: Math.max(1, parseInt(e.target.value) || 1) })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13, fontWeight: 700 }}
                    />
                    <span style={{ fontSize: 11, color: '#64748b', display: 'block', marginTop: 3 }}>
                      Max non-root employee accounts allowed.
                    </span>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      User Subscription Start Date
                    </label>
                    <input
                      type="date"
                      value={companyForm.userSubscriptionStartDate || ''}
                      onChange={(e) => setCompanyForm({ ...companyForm, userSubscriptionStartDate: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      User Subscription End Date
                    </label>
                    <input
                      type="date"
                      value={companyForm.userSubscriptionEndDate || ''}
                      onChange={(e) => setCompanyForm({ ...companyForm, userSubscriptionEndDate: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                    />
                    <span style={{ fontSize: 11, color: '#64748b', display: 'block', marginTop: 3 }}>
                      Independent from company validity.
                    </span>
                  </div>
                </div>
              </div>



              
                {/* SECTION 4: DATABASE CONFIGURATION (PER-COMPANY MONGODB) */}
                <div style={{ background: '#f8fafc', padding: '16px', borderRadius: 12, border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 800, color: BRAND, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      <Database size={15} />
                      <span>4. Isolated Database Storage (MongoDB)</span>
                    </div>
                    <span style={{ fontSize: 11, color: '#64748b', background: '#ffffff', padding: '2px 8px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                      Per-Company Data Isolation
                    </span>
                  </div>

                  <p style={{ fontSize: 11.5, color: '#64748b', margin: '0 0 12px' }}>
                    Connect an external or isolated MongoDB database for this company. When specified, all company tasks, users, and audit records will be stored directly inside this database.
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                        <label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>
                          MongoDB Connection URL (URI)
                        </label>
                        <button
                          type="button"
                          onClick={handleTestMongoConnection}
                          disabled={isTestingMongo || !companyForm.mongoDbUri}
                          style={{
                            padding: '3px 10px',
                            borderRadius: 6,
                            border: '1px solid #cbd5e1',
                            background: '#ffffff',
                            color: BRAND,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: (isTestingMongo || !companyForm.mongoDbUri) ? 'not-allowed' : 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5
                          }}
                        >
                          <RefreshCw size={11} className={isTestingMongo ? 'animate-spin' : ''} />
                          <span>{isTestingMongo ? 'Testing...' : 'Test Connection'}</span>
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="mongodb+srv://user:password@cluster.mongodb.net/company_db"
                        value={companyForm.mongoDbUri || ''}
                        onChange={(e) => {
                          setCompanyForm({ ...companyForm, mongoDbUri: e.target.value });
                          if (mongoTestResult) setMongoTestResult(null);
                        }}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12.5, fontFamily: 'monospace' }}
                      />
                      {mongoTestResult && (
                        <div style={{
                          marginTop: 6,
                          padding: '6px 10px',
                          borderRadius: 6,
                          fontSize: 11.5,
                          fontWeight: 600,
                          backgroundColor: mongoTestResult.success ? '#ecfdf5' : '#fff1f2',
                          color: mongoTestResult.success ? '#059669' : '#dc2626',
                          border: mongoTestResult.success ? '1px solid #a7f3d0' : '1px solid #fecdd3',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6
                        }}>
                          {mongoTestResult.success ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                          <span>{mongoTestResult.message}</span>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                      <div>
                        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                          Database Name / Identifier
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. comp_nex_prod"
                          value={companyForm.mongoDbDatabase || companyForm.mongoDbIdentifier || ''}
                          onChange={(e) => setCompanyForm({ ...companyForm, mongoDbDatabase: e.target.value, mongoDbIdentifier: e.target.value })}
                          style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                          Default Storage Fallback
                        </label>
                        <div style={{ padding: '8px 12px', borderRadius: 8, background: '#ffffff', border: '1px dashed #cbd5e1', fontSize: 12, color: '#64748b' }}>
                          If URI empty, records use Primary System DB
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 5: MEDIA & ATTACHMENTS (CLOUDINARY STORAGE - 3 FIELDS) */}
                <div style={{ background: '#f8fafc', padding: '16px', borderRadius: 12, border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 800, color: BRAND, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      <Cloud size={15} />
                      <span>5. Media & Proof Storage (Cloudinary - 3 Fields)</span>
                    </div>
                    <span style={{ fontSize: 11, color: '#64748b', background: '#ffffff', padding: '2px 8px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                      Task Attachments & Camera Proofs
                    </span>
                  </div>

                  <p style={{ fontSize: 11.5, color: '#64748b', margin: '0 0 12px' }}>
                    Provide company-specific Cloudinary credentials to isolate task proof photos, camera captures, and documents. Leave blank to inherit master system storage.
                  </p>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                        Cloud Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. acme-cloud"
                        value={companyForm.cloudinaryCloudName || ''}
                        onChange={(e) => setCompanyForm({ ...companyForm, cloudinaryCloudName: e.target.value })}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                        API Key
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 123456789012345"
                        value={companyForm.cloudinaryApiKey || ''}
                        onChange={(e) => setCompanyForm({ ...companyForm, cloudinaryApiKey: e.target.value })}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                        API Secret
                      </label>
                      <input
                        type="password"
                        placeholder={companyForm.cloudinaryApiKey ? '••••••••••••••••' : 'Enter API secret'}
                        value={companyForm.cloudinaryApiSecret || ''}
                        onChange={(e) => setCompanyForm({ ...companyForm, cloudinaryApiSecret: e.target.value })}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                      />
                    </div>
                  </div>
                </div>

              {/* Modal Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, marginTop: 10, borderTop: '1px solid #e2e8f0', paddingTop: 16 }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreateModalOpen(false);
                    setIsEditModalOpen(false);
                  }}
                  style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  style={{
                    padding: '8px 20px',
                    borderRadius: 8,
                    border: 'none',
                    background: BRAND,
                    color: '#ffffff',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {formSubmitting ? 'Saving...' : isCreateModalOpen ? 'Create & Provision Company' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* ── RENEW VALIDITY MODAL ── */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {isRenewModalOpen && targetCompany && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 16
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: 16,
            width: '100%',
            maxWidth: 480,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            overflow: 'hidden'
          }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Renew Validity
                </h3>
                <p style={{ fontSize: 12, color: '#64748b', margin: '2px 0 0' }}>
                  {targetCompany.companyName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRenewModalOpen(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 4 }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleRenewCompany} style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Current Expiry Date
                </label>
                <input
                  type="text"
                  disabled
                  value={targetCompany.endDate ? new Date(targetCompany.endDate).toLocaleDateString() : 'N/A'}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#f8fafc', color: '#64748b', fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  New Extended End Date (Inclusive) *
                </label>
                <input
                  type="date"
                  required
                  value={renewForm.newEndDate}
                  onChange={(e) => setRenewForm({ ...renewForm, newEndDate: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                />
                <span style={{ fontSize: 11, color: '#059669', display: 'block', marginTop: 4 }}>
                  Extending validity will automatically re-activate the company and permit user access.
                </span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Renewal Notes / Invoice Reference
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Renewed for FY 2026-2027 subscription (Invoice #INV-2026-091)"
                  value={renewForm.renewNotes}
                  onChange={(e) => setRenewForm({ ...renewForm, renewNotes: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setIsRenewModalOpen(false)}
                  style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  style={{
                    padding: '8px 20px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#059669',
                    color: '#ffffff',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {formSubmitting ? 'Renewing...' : 'Confirm Renewal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* ── CREATE / EDIT COMPANY USER MODAL ── */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {isUserModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 16
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: 16,
            width: '100%',
            maxWidth: 540,
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)'
          }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  {editingUser ? 'Edit Company User' : 'Add New User'}
                </h3>
                <p style={{ fontSize: 12, color: '#64748b', margin: '2px 0 0' }}>
                  {selectedCompany?.companyName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 4 }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitUser} style={{ padding: '20px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Official Email Address *
                </label>
                <input
                  type="email"
                  required
                  placeholder="rahul@company.com"
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    placeholder="9876543210"
                    value={userForm.mobile}
                    onChange={(e) => setUserForm({ ...userForm, mobile: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    {editingUser ? 'Password (leave blank to keep)' : 'Password *'}
                  </label>
                  <input
                    type="password"
                    required={!editingUser}
                    placeholder="Min 6 characters"
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                  Company Role *
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {ROLE_OPTIONS.map((opt) => (
                    <label
                      key={opt.value}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: userForm.role === opt.value ? `1.5px solid ${BRAND}` : '1px solid #e2e8f0',
                        background: userForm.role === opt.value ? `${BRAND}08` : '#ffffff',
                        cursor: 'pointer'
                      }}
                    >
                      <input
                        type="radio"
                        name="companyUserRole"
                        value={opt.value}
                        checked={userForm.role === opt.value}
                        onChange={() => setUserForm({ ...userForm, role: opt.value })}
                        style={{ marginTop: 3 }}
                      />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{opt.label}</div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>{opt.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, marginTop: 10, borderTop: '1px solid #e2e8f0', paddingTop: 16 }}>
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  style={{
                    padding: '8px 20px',
                    borderRadius: 8,
                    border: 'none',
                    background: BRAND,
                    color: '#ffffff',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {formSubmitting ? 'Saving...' : editingUser ? 'Update User' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* ── DELETE CONFIRMATION MODAL ── */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {isDeleteModalOpen && targetCompany && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 16
        }}>
          <div style={{ background: '#ffffff', borderRadius: 16, width: '100%', maxWidth: 440, padding: 24, textAlign: 'center' }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <Trash2 size={24} />
            </div>
            <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: '0 0 6px' }}>
              Delete Company?
            </h3>
            <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.5, margin: '0 0 20px' }}>
              Are you sure you want to delete <strong>{targetCompany.companyName}</strong>? All associated users and task records belonging to this company will be permanently removed.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                style={{ padding: '9px 18px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', color: '#475569', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteCompany}
                disabled={formSubmitting}
                style={{
                  padding: '9px 20px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#dc2626',
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {formSubmitting ? 'Deleting...' : 'Yes, Delete Company'}
              </button>
            </div>
          </div>
        </div>
      {/* ── APPROVE RENEWAL MODAL ── */}
      {isApproveRenewalModalOpen && selectedRenewalRequest && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 16
        }}>
          <div style={{ background: '#ffffff', borderRadius: 16, width: '100%', maxWidth: 480, padding: 24, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CheckCircle2 size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Approve Renewal Request
                  </h3>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    {selectedRenewalRequest.company?.companyName || selectedRenewalRequest.companyName}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsApproveRenewalModalOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#94a3b8' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleApproveRenewal}>
              <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                  <span style={{ color: '#64748b' }}>Current User Limit:</span>
                  <span style={{ fontWeight: 700, color: '#0f172a' }}>{selectedRenewalRequest.currentLimit || selectedRenewalRequest.company?.userLimit || 5} users</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                  <span style={{ color: '#64748b' }}>Requested Slots:</span>
                  <span style={{ fontWeight: 700, color: '#059669' }}>+{selectedRenewalRequest.requestedSlots || 0} users</span>
                </div>
                {selectedRenewalRequest.reason && (
                  <div style={{ fontSize: 12, color: '#475569', marginTop: 8, borderTop: '1px dashed #cbd5e1', paddingTop: 6 }}>
                    <strong>Reason:</strong> {selectedRenewalRequest.reason}
                  </div>
                )}
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                  Approved Additional User Slots *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={approvedSlotsInput}
                  onChange={(e) => setApprovedSlotsInput(Math.max(1, parseInt(e.target.value) || 1))}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 14, fontWeight: 700 }}
                />
                <div style={{ fontSize: 11.5, color: '#059669', fontWeight: 600, marginTop: 4 }}>
                  New Limit will become: {(selectedRenewalRequest.currentLimit || selectedRenewalRequest.company?.userLimit || 5) + Number(approvedSlotsInput)} users
                </div>
              </div>

              <div style={{ marginBottom: 18 }}>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                  Super Admin Approval Notes
                </label>
                <textarea
                  rows={2}
                  value={approvalNotesInput}
                  onChange={(e) => setApprovalNotesInput(e.target.value)}
                  placeholder="Notes or approval terms..."
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13, resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setIsApproveRenewalModalOpen(false)}
                  style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessingRenewalAction}
                  style={{
                    padding: '8px 20px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#059669',
                    color: '#ffffff',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {isProcessingRenewalAction ? 'Approving...' : 'Confirm Approval & Increase Limit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── REJECT RENEWAL MODAL ── */}
      {isRejectRenewalModalOpen && selectedRenewalRequest && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 16
        }}>
          <div style={{ background: '#ffffff', borderRadius: 16, width: '100%', maxWidth: 460, padding: 24, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <XCircle size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Reject Renewal Request
                  </h3>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    {selectedRenewalRequest.company?.companyName || selectedRenewalRequest.companyName}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRejectRenewalModalOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#94a3b8' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleRejectRenewal}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                  Rejection Reason / Notes for Company Admin *
                </label>
                <textarea
                  rows={3}
                  required
                  value={rejectionNotesInput}
                  onChange={(e) => setRejectionNotesInput(e.target.value)}
                  placeholder="Explain why this request is being declined..."
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13, resize: 'vertical' }}
                />
                <span style={{ fontSize: 11, color: '#64748b', display: 'block', marginTop: 4 }}>
                  The existing user limit will remain unchanged. This message will be visible to the Company Admin.
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setIsRejectRenewalModalOpen(false)}
                  style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessingRenewalAction}
                  style={{
                    padding: '8px 20px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#dc2626',
                    color: '#ffffff',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {isProcessingRenewalAction ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default CompanyManagement;
