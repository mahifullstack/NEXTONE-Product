import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Building2, ArrowLeft, Calendar, Mail, Phone, MapPin, Database,
  Cloud, Users, ListTodo, BarChart3, Plus, Search, Filter, RefreshCw,
  Edit3, Trash2, Check, X, Shield, ShieldCheck, AlertTriangle, XCircle,
  CheckCircle2, Clock, Eye, EyeOff, KeyRound, Sparkles, UserCheck, UserX,
  ExternalLink, Layers, Award, Copy, Globe
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { companyApi, userApi, departmentApi, renewalApi } from '../../utils/api.js';
import { calculateMinusScore, calculateDoerScore, isTaskCompletedDelayed } from '../../utils/score.js';
import { isTaskOverdue } from '../../utils/dataMappers.js';

// Safe minus deficit calculation helper
const safeCalculateMinusScore = (totalAssigned, onTime = 0, delayed = 0) => {
  if (typeof calculateMinusScore === 'function') {
    return calculateMinusScore(totalAssigned, onTime, delayed);
  }
  const total = Number(totalAssigned) || 0;
  if (total <= 0) return '0.00%';
  const earned = (Number(onTime) * 1.0) + (Number(delayed) * 0.5);
  const rate = (earned / total) * 100;
  const deficit = Math.min(0, Math.round((rate - 100) * 100) / 100);
  return deficit === 0 ? '0.00%' : (deficit % 1 === 0 ? `${deficit.toFixed(0)}%` : `${deficit.toFixed(2)}%`);
};

const BRAND = '#2E6FA0';
const BRAND_HOVER = '#245a84';
const BRAND_LIGHT = '#eef5fa';

export const CompanyDetails = () => {
  const { id: companyId } = useParams();
  const navigate = useNavigate();
  const { currentUser, addToast, selectCompanyContext } = useTaskContext();

  const isSuperAdmin = currentUser?.role === 'super_admin' || currentUser?.backendRole === 'super_admin';
  const canCreateUsers = isSuperAdmin || Boolean(company?.allowCompanyUserCreation);
  const canCreateDepartments = isSuperAdmin || Boolean(company?.allowCompanyDepartmentCreation);

  // Active Tab: 'info' | 'departments' | 'users' | 'tasks' | 'reports' | 'renewals'
  const [activeTab, setActiveTab] = useState('info');

  // Company details state
  const [company, setCompany] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Tab: Departments State
  const [departments, setDepartments] = useState([]);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);
  const [deptSearchQuery, setDeptSearchQuery] = useState('');
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [deptFormData, setDeptFormData] = useState({
    departmentName: '',
    departmentCode: '',
    description: '',
    hodId: '',
    userIds: [],
    isActive: true,
  });
  const [deptUserSearch, setDeptUserSearch] = useState('');
  const [deptFormError, setDeptFormError] = useState('');
  const [isDeptSubmitting, setIsDeptSubmitting] = useState(false);

  // Tab: Users State
  const [users, setUsers] = useState([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');

  // Tab: Tasks State
  const [tasks, setTasks] = useState([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [taskSearchQuery, setTaskSearchQuery] = useState('');
  const [taskStatusFilter, setTaskStatusFilter] = useState('all');
  const [taskPriorityFilter, setTaskPriorityFilter] = useState('all');

  // Tab: Reports State
  const [reportData, setReportData] = useState(null);
  const [isLoadingReports, setIsLoadingReports] = useState(false);

  // Modals state
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
  const [isDeleteUserModalOpen, setIsDeleteUserModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [isDeletingUser, setIsDeletingUser] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Renewals & Limit Management State
  const [companyRenewals, setCompanyRenewals] = useState([]);
  const [isLoadingRenewals, setIsLoadingRenewals] = useState(false);
  const [isApproveRenewalModalOpen, setIsApproveRenewalModalOpen] = useState(false);
  const [isRejectRenewalModalOpen, setIsRejectRenewalModalOpen] = useState(false);
  const [selectedRenewalRequest, setSelectedRenewalRequest] = useState(null);
  const [approvedSlotsInput, setApprovedSlotsInput] = useState(5);
  const [approvalNotesInput, setApprovalNotesInput] = useState('');
  const [rejectionNotesInput, setRejectionNotesInput] = useState('');
  const [isProcessingRenewalAction, setIsProcessingRenewalAction] = useState(false);

  // Company Admin Renewal Request
  const [isRequestRenewalModalOpen, setIsRequestRenewalModalOpen] = useState(false);
  const [renewalSlotsInput, setRenewalSlotsInput] = useState(5);
  const [renewalReasonInput, setRenewalReasonInput] = useState('');
  const [isSubmittingRenewalRequest, setIsSubmittingRenewalRequest] = useState(false);

  // Super Admin: Direct Limit Adjustment Modal
  const [isAdjustLimitModalOpen, setIsAdjustLimitModalOpen] = useState(false);
  const [newLimitInput, setNewLimitInput] = useState(5);
  const [isAdjustingLimit, setIsAdjustingLimit] = useState(false);

  // Edit Company Details Modal
  const [isEditCompanyModalOpen, setIsEditCompanyModalOpen] = useState(false);
  const [editCompanyForm, setEditCompanyForm] = useState({
    name: '',
    mobile: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });
  const [isUpdatingCompany, setIsUpdatingCompany] = useState(false);

  // Add User Form State
  const initialUserState = {
    name: '',
    email: '',
    mobile: '',
    password: '',
    role: 'employee',
    isActive: true,
    departmentIds: [],
    isHod: false,
    validUntil: '',
    permissions: ['view_task', 'change_status', 'complete_task'],
  };
  const [userFormData, setUserFormData] = useState(initialUserState);
  const [editUserFormData, setEditUserFormData] = useState({
    name: '',
    email: '',
    mobile: '',
    role: 'employee',
    isActive: true,
    password: '',
    department: '',
    departmentIds: [],
    isHod: false,
    designation: '',
    validUntil: '',
    permissions: ['view_task', 'change_status', 'complete_task'],
  });
  const [showMongoUri, setShowMongoUri] = useState(false);
  const [showUserPassword, setShowUserPassword] = useState(false);
  const [showEditUserPassword, setShowEditUserPassword] = useState(false);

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

  // Fetch Departments for this company
  const loadCompanyDepartments = useCallback(async () => {
    setIsLoadingDepartments(true);
    try {
      const res = await companyApi.getCompanyDepartments(companyId);
      if (res?.success && Array.isArray(res.data)) {
        const compDepts = res.data.filter(d => {
          const dComp = (d.company?._id || d.company || d.companyId)?.toString();
          return !dComp || dComp === companyId?.toString();
        });
        setDepartments(compDepts);
      } else {
        setDepartments([]);
      }
    } catch (err) {
      console.error('Error fetching company departments:', err);
      addToast?.(err.message || 'Error fetching company departments', 'error');
    } finally {
      setIsLoadingDepartments(false);
    }
  }, [companyId, addToast]);

  // Accurately computed company user metrics (excluding company owner)
  const companyUserMetrics = useMemo(() => {
    let count = 0;
    if (Array.isArray(users) && users.length > 0) {
      count = users.filter(u => !u.isCompanyAccount && !u.isCompanyOwner && u.role !== 'owner' && u.companyRole !== 'owner').length;
    } else if (company?.userCount !== undefined) {
      count = company.userCount;
    } else if (company?.activeUsersCount !== undefined) {
      count = company.activeUsersCount;
    }
    const limit = company?.userLimit || 5;
    const isExhausted = count >= limit;
    const available = Math.max(0, limit - count);
    const percent = Math.min(100, Math.round((count / limit) * 100));
    return { count, limit, isExhausted, available, percent };
  }, [users, company]);

  // Load Renewal Requests for this company
  const loadCompanyRenewals = useCallback(async () => {
    setIsLoadingRenewals(true);
    try {
      const res = await renewalApi.getRequests({ companyId, company: companyId });
      if (res?.success && Array.isArray(res.data)) {
        setCompanyRenewals(res.data);
      } else {
        setCompanyRenewals([]);
      }
    } catch (err) {
      console.warn('Error fetching company renewals:', err);
      setCompanyRenewals([]);
    } finally {
      setIsLoadingRenewals(false);
    }
  }, [companyId]);

  // Initial load
  useEffect(() => {
    loadCompanyDetails();
    loadCompanyDepartments();
    loadCompanyUsers();
  }, [loadCompanyDetails, loadCompanyDepartments, loadCompanyUsers]);

  // Trigger tab data loads on tab switch
  useEffect(() => {
    if (activeTab === 'departments') {
      loadCompanyDepartments();
      loadCompanyUsers();
    } else if (activeTab === 'users') {
      loadCompanyUsers();
      loadCompanyDepartments();
      loadCompanyTasks();
    } else if (activeTab === 'tasks') {
      loadCompanyTasks();
    } else if (activeTab === 'reports') {
      loadCompanyReports();
      loadCompanyUsers();
    } else if (activeTab === 'renewals') {
      loadCompanyRenewals();
      loadCompanyDetails();
    }
  }, [activeTab, loadCompanyDepartments, loadCompanyUsers, loadCompanyTasks, loadCompanyReports, loadCompanyRenewals, loadCompanyDetails]);

  // Super Admin: Approve Renewal
  const handleApproveRenewal = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!selectedRenewalRequest) return;
    setIsProcessingRenewalAction(true);
    try {
      const res = await renewalApi.approveRequest(selectedRenewalRequest._id, {
        approvedSlots: Number(approvedSlotsInput),
        reviewNotes: approvalNotesInput.trim() || 'Approved by Super Admin',
      });
      if (res?.success) {
        addToast?.(res.message || 'Renewal request approved!', 'success');
        setIsApproveRenewalModalOpen(false);
        setSelectedRenewalRequest(null);
        loadCompanyRenewals();
        loadCompanyDetails();
      } else {
        addToast?.(res?.message || 'Failed to approve renewal request', 'error');
      }
    } catch (err) {
      addToast?.(err?.data?.message || err?.message || 'Error approving renewal request', 'error');
    } finally {
      setIsProcessingRenewalAction(false);
    }
  };

  // Super Admin: Reject Renewal
  const handleRejectRenewal = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!selectedRenewalRequest) return;
    setIsProcessingRenewalAction(true);
    try {
      const res = await renewalApi.rejectRequest(selectedRenewalRequest._id, {
        reviewNotes: rejectionNotesInput.trim() || 'Declined by Super Admin',
      });
      if (res?.success) {
        addToast?.(res.message || 'Renewal request rejected', 'info');
        setIsRejectRenewalModalOpen(false);
        setSelectedRenewalRequest(null);
        loadCompanyRenewals();
      } else {
        addToast?.(res?.message || 'Failed to reject renewal request', 'error');
      }
    } catch (err) {
      addToast?.(err?.data?.message || err?.message || 'Error rejecting renewal request', 'error');
    } finally {
      setIsProcessingRenewalAction(false);
    }
  };

  // Company Admin: Submit Renewal Request
  const handleSubmitRenewalRequest = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setIsSubmittingRenewalRequest(true);
    try {
      const res = await renewalApi.createRequest({
        companyId,
        requestedSlots: Number(renewalSlotsInput) || 5,
        reason: renewalReasonInput.trim(),
      });
      if (res?.success) {
        addToast?.(res.message || 'Renewal request submitted to Super Admin!', 'success');
        setIsRequestRenewalModalOpen(false);
        setRenewalReasonInput('');
        loadCompanyRenewals();
      } else {
        addToast?.(res?.message || 'Failed to submit renewal request', 'error');
      }
    } catch (err) {
      addToast?.(err?.data?.message || err?.message || 'Error submitting renewal request', 'error');
    } finally {
      setIsSubmittingRenewalRequest(false);
    }
  };

  // Handle Create User Submit
  const handleAddUserSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (company?.isLimitExhausted && !isSuperAdmin) {
      const msg = 'Your user limit is exhausted. Please request renewal from Super Admin.';
      setFormError(msg);
      addToast?.(msg, 'error');
      return;
    }

    if (!userFormData.name.trim()) return setFormError('Name is required');
    if (!userFormData.email.trim()) return setFormError('Email is required');
    if (!userFormData.password || userFormData.password.length < 6) return setFormError('Password must be at least 6 characters');

    setIsSubmitting(true);
    try {
      const payload = {
        ...userFormData,
        name: userFormData.name.trim(),
        email: userFormData.email.trim().toLowerCase(),
        mobile: userFormData.mobile ? userFormData.mobile.trim() : null,
        departmentIds: userFormData.departmentIds || [],
        department: (userFormData.departmentIds && userFormData.departmentIds.length > 0) ? userFormData.departmentIds[0] : null,
        isHod: Boolean(userFormData.isHod),
        validUntil: userFormData.validUntil ? userFormData.validUntil : null,
      };
      const res = await companyApi.createCompanyUser(companyId, payload);
      if (res?.success) {
        addToast?.(res.message || 'User created successfully!', 'success');
        setIsAddUserModalOpen(false);
        setUserFormData(initialUserState);
        loadCompanyUsers();
        loadCompanyDepartments();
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

  // Open Edit User Modal
  const handleOpenEditUser = (u) => {
    setFormError('');
    setEditingUser(u);
    const assignedDeptIds = Array.isArray(u.departmentIds) && u.departmentIds.length > 0
      ? u.departmentIds.map(d => (d?._id || d?.id || d).toString())
      : (u.department ? [(u.department?._id || u.department?.id || u.department).toString()] : []);

    const isUserOwner = Boolean(
      u.role === 'owner' ||
      u.role === 'company_owner' ||
      u.isCompanyOwner === true ||
      u.isCompanyAccount === true ||
      u.companyRole === 'owner' ||
      (company?.adminUser && (String(company.adminUser) === String(u._id) || String(company.adminUser?._id) === String(u._id))) ||
      (company?.email && u.email && company.email.toLowerCase() === u.email.toLowerCase())
    );

    setEditUserFormData({
      name: u.name || '',
      email: u.email || '',
      mobile: u.mobile || '',
      role: isUserOwner ? 'owner' : (u.role || 'employee'),
      isActive: u.isActive !== false,
      password: '',
      department: assignedDeptIds[0] || '',
      departmentIds: assignedDeptIds,
      isHod: Boolean(u.isHod),
      designation: u.designation?._id || u.designation?.id || (typeof u.designation === 'string' ? u.designation : '') || '',
      validUntil: u.validUntil ? (typeof u.validUntil === 'string' && u.validUntil.includes('T') ? u.validUntil.split('T')[0] : new Date(u.validUntil).toISOString().split('T')[0]) : '',
      permissions: Array.isArray(u.permissions) && u.permissions.length > 0
        ? u.permissions
        : ['view_task', 'change_status', 'complete_task'],
    });
    setShowEditUserPassword(false);
    setIsEditUserModalOpen(true);
  };

  // Submit Edit User
  const handleEditUserSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!editUserFormData.name.trim()) return setFormError('Name is required');
    if (!editUserFormData.email.trim()) return setFormError('Email is required');

    setIsSubmitting(true);
    try {
      const userId = editingUser._id || editingUser.id;
      const isOwnerRole = editUserFormData.role === 'owner' || editUserFormData.role === 'company_owner' || editingUser?.isCompanyOwner;
      const payload = {
        name: editUserFormData.name.trim(),
        email: editUserFormData.email.trim().toLowerCase(),
        mobile: editUserFormData.mobile ? editUserFormData.mobile.trim() : null,
        role: isOwnerRole ? 'owner' : editUserFormData.role,
        ...(isOwnerRole ? { isCompanyOwner: true, isCompanyAccount: true, companyRole: 'owner' } : {}),
        isActive: Boolean(editUserFormData.isActive),
        departmentIds: editUserFormData.departmentIds || [],
        department: (editUserFormData.departmentIds && editUserFormData.departmentIds.length > 0) ? editUserFormData.departmentIds[0] : null,
        isHod: Boolean(editUserFormData.isHod),
        validUntil: editUserFormData.validUntil ? editUserFormData.validUntil : null,
        permissions: editUserFormData.permissions || [],
        companyId: companyId,
        company: companyId,
      };

      if (editUserFormData.password && editUserFormData.password.trim()) {
        if (editUserFormData.password.trim().length < 6) {
          setIsSubmitting(false);
          return setFormError('Password must be at least 6 characters long');
        }
        payload.password = editUserFormData.password.trim();
      }

      const res = await userApi.updateUser(userId, payload);
      if (res?.success) {
        addToast?.(res.message || `User "${editUserFormData.name}" updated successfully!`, 'success');
        setIsEditUserModalOpen(false);
        setEditingUser(null);
        loadCompanyUsers();
        loadCompanyDepartments();
      } else {
        setFormError(res?.message || 'Failed to update user');
      }
    } catch (err) {
      setFormError(err.message || 'Error updating user');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Delete Company User Handlers ──
  const handleOpenDeleteUser = (u) => {
    const uid = u._id || u.id;
    const currentId = currentUser?._id || currentUser?.id;
    if (uid && currentId && uid.toString() === currentId.toString()) {
      addToast?.('You cannot delete your own logged-in account', 'error');
      return;
    }
    if (u.role === 'super_admin') {
      addToast?.('Super Administrator accounts cannot be deleted', 'error');
      return;
    }
    setUserToDelete(u);
    setIsDeleteUserModalOpen(true);
  };

  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return;
    const uid = userToDelete._id || userToDelete.id;
    setIsDeletingUser(true);
    try {
      const res = await userApi.deleteUser(uid);
      if (res?.success) {
        addToast?.(res?.message || `User "${userToDelete.name}" deleted successfully`, 'success');
        setIsDeleteUserModalOpen(false);
        setUserToDelete(null);
        loadCompanyUsers();
        loadCompanyDepartments();
        loadCompanyDetails();
      } else {
        addToast?.(res?.message || 'Failed to delete user', 'error');
      }
    } catch (err) {
      addToast?.(err.message || 'Error deleting user', 'error');
    } finally {
      setIsDeletingUser(false);
    }
  };

  // ── Department Action Handlers ──
  const handleOpenAddDept = () => {
    setEditingDept(null);
    setDeptFormData({
      departmentName: '',
      departmentCode: '',
      description: '',
      hodId: '',
      userIds: [],
      isActive: true,
    });
    setDeptUserSearch('');
    setDeptFormError('');
    setIsDeptModalOpen(true);
  };

  const handleOpenEditDept = (dept) => {
    setEditingDept(dept);
    const assignedUserIds = Array.isArray(dept.users)
      ? dept.users.map(u => (u?._id || u?.id || u).toString())
      : [];
    const hod = dept.hodId?._id || dept.hodId?.id || dept.hod?._id || dept.hod?.id || (typeof dept.hodId === 'string' ? dept.hodId : (typeof dept.hod === 'string' ? dept.hod : ''));

    setDeptFormData({
      departmentName: dept.departmentName || dept.name || '',
      departmentCode: dept.departmentCode || '',
      description: dept.description || '',
      hodId: hod ? hod.toString() : '',
      userIds: assignedUserIds,
      isActive: dept.isActive !== false,
    });
    setDeptUserSearch('');
    setDeptFormError('');
    setIsDeptModalOpen(true);
  };

  const toggleDeptUserSelection = (userId) => {
    const strId = (userId?._id || userId?.id || userId).toString();
    setDeptFormData(prev => {
      const currentIds = (prev.userIds || []).map(id => (id?._id || id?.id || id).toString());
      const exists = currentIds.includes(strId);
      const updated = exists ? currentIds.filter(id => id !== strId) : [...currentIds, strId];
      return { ...prev, userIds: updated };
    });
  };

  const handleSaveDeptSubmit = async (e) => {
    e.preventDefault();
    setDeptFormError('');
    if (!deptFormData.departmentName.trim()) {
      setDeptFormError('Department Name is required');
      return;
    }
    setIsDeptSubmitting(true);
    try {
      const payload = {
        name: deptFormData.departmentName.trim(),
        departmentName: deptFormData.departmentName.trim(),
        departmentCode: deptFormData.departmentCode ? deptFormData.departmentCode.trim().toUpperCase() : undefined,
        description: deptFormData.description ? deptFormData.description.trim() : '',
        hodId: deptFormData.hodId || null,
        users: deptFormData.userIds || [],
        userIds: deptFormData.userIds || [],
        isActive: Boolean(deptFormData.isActive),
      };

      let res;
      if (editingDept) {
        const deptId = editingDept._id || editingDept.id;
        res = await departmentApi.updateDepartment(deptId, payload);
      } else {
        res = await companyApi.createCompanyDepartment(companyId, payload);
      }

      if (res?.success) {
        addToast?.(res.message || `Department ${editingDept ? 'updated' : 'created'} successfully!`, 'success');
        setIsDeptModalOpen(false);
        setEditingDept(null);
        loadCompanyDepartments();
        loadCompanyUsers();
      } else {
        setDeptFormError(res?.message || 'Failed to save department');
      }
    } catch (err) {
      setDeptFormError(err.message || 'Error saving department');
    } finally {
      setIsDeptSubmitting(false);
    }
  };

  const handleDeleteDept = async (dept) => {
    const deptId = dept._id || dept.id;
    if (!window.confirm(`Are you sure you want to delete department "${dept.departmentName || dept.name}"? Users assigned to this department will be unlinked.`)) {
      return;
    }
    try {
      const res = await departmentApi.deleteDepartment(deptId);
      if (res?.success) {
        addToast?.('Department deleted successfully', 'success');
        loadCompanyDepartments();
        loadCompanyUsers();
      } else {
        addToast?.(res?.message || 'Failed to delete department', 'error');
      }
    } catch (err) {
      addToast?.(err.message || 'Error deleting department', 'error');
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
    const isCurrentlyActive = company?.isActive !== false;
    const action = isCurrentlyActive ? 'deactivate' : 'activate';
    const confirmMsg = isCurrentlyActive
      ? `Are you sure you want to DEACTIVATE "${company?.name || 'this company'}"?\n\nWarning: While deactivated, all company employees will be blocked from logging in.`
      : `Are you sure you want to ACTIVATE "${company?.name || 'this company'}"?`;
    if (!window.confirm(confirmMsg)) {
      return;
    }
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

  // Handle User Creation Permission Toggle (Super Admin only)
  const handleToggleUserCreation = async () => {
    if (!isSuperAdmin) {
      addToast?.('Only Super Admin can change user creation permissions', 'error');
      return;
    }
    try {
      const nextVal = !company.allowCompanyUserCreation;
      const res = await companyApi.updateCompany(companyId, { allowCompanyUserCreation: nextVal });
      if (res?.success) {
        addToast?.(`User creation permission updated to ${nextVal ? 'Allowed by Company Admin' : 'Restricted (Super Admin Only)'}`, 'success');
        loadCompanyDetails();
      } else {
        addToast?.(res?.message || 'Failed to update user creation permission', 'error');
      }
    } catch (err) {
      addToast?.(err?.message || 'Error updating permission', 'error');
    }
  };

  // Handle Department Creation Permission Toggle (Super Admin only)
  const handleToggleDepartmentCreation = async () => {
    if (!isSuperAdmin) {
      addToast?.('Only Super Admin can change department creation permissions', 'error');
      return;
    }
    try {
      const nextVal = !company.allowCompanyDepartmentCreation;
      const res = await companyApi.updateCompany(companyId, { allowCompanyDepartmentCreation: nextVal });
      if (res?.success) {
        addToast?.(`Department creation permission updated to ${nextVal ? 'Allowed by Company Admin' : 'Restricted (Super Admin Only)'}`, 'success');
        loadCompanyDetails();
      } else {
        addToast?.(res?.message || 'Failed to update department creation permission', 'error');
      }
    } catch (err) {
      addToast?.(err?.message || 'Error updating permission', 'error');
    }
  };

  // Handle Direct Adjust Limit (Super Admin)
  const handleAdjustLimitSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!isSuperAdmin) return;
    const limitNum = Number(newLimitInput);
    if (!limitNum || limitNum < 1) {
      addToast?.('Please specify a valid limit of at least 1 user.', 'warning');
      return;
    }
    setIsAdjustingLimit(true);
    try {
      const res = await companyApi.updateCompany(companyId, {
        userLimit: limitNum,
        renewalNotes: `Adjusted user limit to ${limitNum} slots by Super Admin`
      });
      if (res?.success) {
        addToast?.(`Company user limit updated to ${limitNum} slots!`, 'success');
        setIsAdjustLimitModalOpen(false);
        loadCompanyDetails();
      } else {
        addToast?.(res?.message || 'Failed to update user limit', 'error');
      }
    } catch (err) {
      addToast?.(err?.message || 'Error updating user limit', 'error');
    } finally {
      setIsAdjustingLimit(false);
    }
  };

  // Open Edit Company Modal
  const handleOpenEditCompany = () => {
    setEditCompanyForm({
      name: company.name || '',
      mobile: company.mobile || '',
      addressLine1: company.addressLine1 || '',
      addressLine2: company.addressLine2 || '',
      city: company.city || '',
      state: company.state || '',
      postalCode: company.postalCode || '',
      country: company.country || 'India',
    });
    setIsEditCompanyModalOpen(true);
  };

  // Submit Company Profile Update
  const handleUpdateCompanySubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!editCompanyForm.name?.trim()) {
      addToast?.('Company Name is required', 'warning');
      return;
    }
    setIsUpdatingCompany(true);
    try {
      const res = await companyApi.updateCompany(companyId, editCompanyForm);
      if (res?.success) {
        addToast?.('Company details updated successfully!', 'success');
        setIsEditCompanyModalOpen(false);
        loadCompanyDetails();
      } else {
        addToast?.(res?.message || 'Failed to update company details', 'error');
      }
    } catch (err) {
      addToast?.(err?.message || 'Error updating company details', 'error');
    } finally {
      setIsUpdatingCompany(false);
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

      const isOwner = Boolean(
        u.role === 'owner' ||
        u.isCompanyOwner === true ||
        u.isCompanyAccount === true ||
        u.companyRole === 'owner' ||
        (company?.adminUser && (String(company.adminUser) === String(u._id) || String(company.adminUser?._id) === String(u._id))) ||
        (company?.email && u.email && company.email.toLowerCase() === u.email.toLowerCase())
      );

      const matchRole =
        userRoleFilter === 'all' ||
        (userRoleFilter === 'owner' && isOwner) ||
        (userRoleFilter === 'admin' && (u.role === 'admin' && !isOwner)) ||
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

  // Lookup map for user doer score
  const userScoreLookup = useMemo(() => {
    const map = {};
    (reportData?.userPerformance || []).forEach((u) => {
      const uId = u._id || u.userId || u.id;
      if (uId) map[String(uId)] = u.scoreString || '0.00%';
      if (u.email) map[u.email.toLowerCase()] = u.scoreString || '0.00%';
    });
    return map;
  }, [reportData]);

  // Dynamic user Doer Score calculation combining reportData and live tasks
  const userDoerScoreMap = useMemo(() => {
    const map = {};
    (users || []).forEach((u) => {
      const uId = String(u._id || u.id);
      const uEmail = (u.email || '').toLowerCase();

      // Compute directly from tasks for accuracy
      const userTasks = (tasks || []).filter((t) => {
        const aId = t.assignedTo?._id || t.assignedTo?.id || t.assignedTo || t.doerId;
        const aEmail = (t.assignedTo?.email || '').toLowerCase();
        return (aId && String(aId) === uId) || (uEmail && aEmail === uEmail);
      });

      if (userTasks.length === 0) {
        map[uId] = userScoreLookup[uId] || (uEmail && userScoreLookup[uEmail]) || '0.00%';
        return;
      }

      let onTime = 0;
      let delayed = 0;
      let overdue = 0;

      userTasks.forEach((t) => {
        const s = (t.status || 'pending').toLowerCase();
        if (s === 'completed') {
          const isDel =
            t.isOnTime === false ||
            t.isDelayed === true ||
            t.isLate === true ||
            t.scoreStatus === 'delayed' ||
            t.scoreStatus === 'late' ||
            (t.dueDate && t.completionDate && new Date(t.completionDate) > new Date(t.dueDate));
          if (isDel) delayed++;
          else onTime++;
        } else if (s !== 'cancelled') {
          if (isTaskOverdue(t)) {
            overdue++;
          }
        }
      });

      const evaluated = onTime + delayed + overdue;
      if (evaluated === 0) {
        // All tasks are currently pending on-track within deadline
        map[uId] = '0.00%';
      } else {
        const earned = (onTime * 1.0) + (delayed * 0.5) + (overdue * 0.0);
        const rate = (earned / evaluated) * 100;
        const deficit = Math.min(0, Math.round((rate - 100) * 100) / 100);
        map[uId] = deficit === 0 ? '0.00%' : (deficit % 1 === 0 ? `${deficit.toFixed(0)}%` : `${deficit.toFixed(2)}%`);
      }
    });
    return map;
  }, [users, tasks, userScoreLookup]);

  // Overall Task & Score Summary for the Tasks Management Tab
  const taskStats = useMemo(() => {
    const total = tasks.length;
    let completed = 0;
    let onTime = 0;
    let delayed = 0;
    let overdue = 0;
    let pending = 0;

    tasks.forEach((t) => {
      const s = (t.status || 'pending').toLowerCase();
      if (s === 'completed') {
        completed++;
        const isDel =
          t.isOnTime === false ||
          t.isDelayed === true ||
          t.isLate === true ||
          t.scoreStatus === 'delayed' ||
          t.scoreStatus === 'late' ||
          (t.dueDate && t.completionDate && new Date(t.completionDate) > new Date(t.dueDate));
        if (isDel) delayed++;
        else onTime++;
      } else if (s !== 'cancelled') {
        pending++;
        if (isTaskOverdue(t)) {
          overdue++;
        }
      }
    });

    const evaluated = onTime + delayed + overdue;
    let minusScore = '0.00%';
    if (evaluated > 0) {
      const earned = (onTime * 1.0) + (delayed * 0.5) + (overdue * 0.0);
      const rate = (earned / evaluated) * 100;
      const deficit = Math.min(0, Math.round((rate - 100) * 100) / 100);
      minusScore = deficit === 0 ? '0.00%' : (deficit % 1 === 0 ? `${deficit.toFixed(0)}%` : `${deficit.toFixed(2)}%`);
    }

    return { total, completed, onTime, delayed, pending, minusScore };
  }, [tasks]);

  // Determine individual task score & SLA performance
  const getTaskScoreInfo = useCallback((task) => {
    const s = (task.status || 'pending').toLowerCase();
    const isDelayed =
      task.isOnTime === false ||
      task.isDelayed === true ||
      task.isLate === true ||
      task.scoreStatus === 'delayed' ||
      task.scoreStatus === 'late' ||
      (task.dueDate && task.completionDate && new Date(task.completionDate) > new Date(task.dueDate));

    const isOverdue = isTaskOverdue(task);

    if (s === 'completed') {
      if (isDelayed) {
        return {
          score: '50%',
          points: '-10 pts',
          label: '50% (Delayed)',
          color: '#dc2626',
          bg: '#fef2f2',
          border: '#fecaca',
        };
      }
      return {
        score: '100%',
        points: '+10 pts',
        label: '100% (On-Time)',
        color: '#059669',
        bg: '#ecfdf5',
        border: '#a7f3d0',
      };
    }

    if (s === 'delayed' || isOverdue) {
      return {
        score: '0%',
        points: '-10 pts',
        label: 'Overdue (-10)',
        color: '#e11d48',
        bg: '#fff1f2',
        border: '#fecdd3',
      };
    }

    if (s === 'cancelled') {
      return {
        score: '0%',
        points: '0 pts',
        label: 'Cancelled',
        color: '#94a3b8',
        bg: '#f8fafc',
        border: '#e2e8f0',
      };
    }

    return {
      score: 'Pending',
      points: '0 pts',
      label: 'Pending SLA',
      color: '#475569',
      bg: '#f1f5f9',
      border: '#cbd5e1',
    };
  }, []);

  // Filtered Departments
  const filteredDepartments = useMemo(() => {
    return departments.filter((d) => {
      const q = deptSearchQuery.toLowerCase().trim();
      if (!q) return true;
      const name = (d.departmentName || d.name || '').toLowerCase();
      const code = (d.departmentCode || '').toLowerCase();
      const hodName = (d.hodId?.name || d.hod?.name || '').toLowerCase();
      return name.includes(q) || code.includes(q) || hodName.includes(q);
    });
  }, [departments, deptSearchQuery]);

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
          { id: 'departments', label: `Departments (${departments.length || company.departmentCount || 0})`, icon: Layers },
          { id: 'users', label: `Users (${users.length || company.userCount || 0})`, icon: Users },
          { id: 'tasks', label: `Tasks Management (${tasks.length || company.taskCount || 0})`, icon: ListTodo },
          { id: 'reports', label: 'Analytics & Reports', icon: BarChart3 },
          { id: 'renewals', label: `Renewals & Limits (${company.renewalHistory?.length || 0})`, icon: RefreshCw },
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

      {/* ── TAB 1: COMPANY OVERVIEW & INFORMATION ── */}
      {activeTab === 'info' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* TOP QUICK METRICS BAR (CLICKABLE KPI CARDS) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
            {/* KPI 1: Active Users */}
            <div
              onClick={() => setActiveTab('users')}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 12,
                padding: '16px 20px',
                border: '1px solid #e2e8f0',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = BRAND)}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#e2e8f0')}
              title="Click to view company users"
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#64748b', fontSize: '12px', fontWeight: 600 }}>
                <span>Active Users</span>
                <Users size={17} color={BRAND} />
              </div>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', marginTop: 8 }}>
                {companyUserMetrics.count}
                <span style={{ fontSize: '13px', fontWeight: 500, color: '#64748b', marginLeft: 4 }}>
                  / {companyUserMetrics.limit} limit
                </span>
              </div>
              <div style={{ fontSize: '11.5px', color: BRAND, fontWeight: 600, marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                <span>Manage Users &rarr;</span>
              </div>
            </div>

            {/* KPI 2: Departments */}
            <div
              onClick={() => setActiveTab('departments')}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 12,
                padding: '16px 20px',
                border: '1px solid #e2e8f0',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = BRAND)}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#e2e8f0')}
              title="Click to view departments"
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#64748b', fontSize: '12px', fontWeight: 600 }}>
                <span>Departments</span>
                <Layers size={17} color="#2563eb" />
              </div>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', marginTop: 8 }}>
                {departments.length || company.departmentCount || 0}
              </div>
              <div style={{ fontSize: '11.5px', color: '#2563eb', fontWeight: 600, marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                <span>View Departments &rarr;</span>
              </div>
            </div>

            {/* KPI 3: Tasks */}
            <div
              onClick={() => setActiveTab('tasks')}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 12,
                padding: '16px 20px',
                border: '1px solid #e2e8f0',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = BRAND)}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#e2e8f0')}
              title="Click to view tasks"
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#64748b', fontSize: '12px', fontWeight: 600 }}>
                <span>Assigned Tasks</span>
                <ListTodo size={17} color="#059669" />
              </div>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', marginTop: 8 }}>
                {tasks.length || company.taskCount || 0}
              </div>
              <div style={{ fontSize: '11.5px', color: '#059669', fontWeight: 600, marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                <span>View Task Management &rarr;</span>
              </div>
            </div>

            {/* KPI 4: Available Slots */}
            <div
              onClick={() => setActiveTab('renewals')}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 12,
                padding: '16px 20px',
                border: '1px solid #e2e8f0',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = BRAND)}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#e2e8f0')}
              title="Click to view renewals and slot capacity"
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#64748b', fontSize: '12px', fontWeight: 600 }}>
                <span>Available Slots</span>
                <ShieldCheck size={17} color={companyUserMetrics.isExhausted ? '#e11d48' : '#059669'} />
              </div>
              <div style={{ fontSize: '24px', fontWeight: 800, color: companyUserMetrics.isExhausted ? '#e11d48' : '#059669', marginTop: 8 }}>
                {companyUserMetrics.available}
              </div>
              <div style={{ fontSize: '11.5px', color: companyUserMetrics.isExhausted ? '#e11d48' : '#059669', fontWeight: 600, marginTop: 4 }}>
                {companyUserMetrics.isExhausted ? 'Limit Exhausted' : 'Slots Ready'} &rarr;
              </div>
            </div>
          </div>

          {/* MAIN 3-CARD OVERVIEW GRID */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
            {/* CARD 1: Company Profile & Contact */}
            <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '20px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Building2 size={18} color={BRAND} />
                    <span>Company & Contact Details</span>
                  </h3>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={handleOpenEditCompany}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '4px 10px',
                        borderRadius: 6,
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#ffffff',
                        color: '#334155',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                      title="Edit Company Details"
                    >
                      <Edit3 size={13} />
                      <span>Edit</span>
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '13px' }}>
                  <div>
                    <span style={{ color: '#64748b', fontSize: '11.5px', display: 'block', fontWeight: 600, textTransform: 'uppercase' }}>Company Name</span>
                    <span style={{ fontWeight: 700, color: '#0f172a', fontSize: '15px' }}>{company.name}</span>
                  </div>

                  <div>
                    <span style={{ color: '#64748b', fontSize: '11.5px', display: 'block', fontWeight: 600, textTransform: 'uppercase' }}>Company Code</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                      <span style={{ fontWeight: 700, color: BRAND, fontFamily: 'monospace', backgroundColor: '#f1f5f9', padding: '3px 8px', borderRadius: 6, fontSize: '13px' }}>
                        {company.companyCode || `COMP-${company._id.slice(-4).toUpperCase()}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(company.companyCode || '');
                          addToast?.('Company Code copied to clipboard', 'success');
                        }}
                        style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#64748b', padding: 4 }}
                        title="Copy Company Code"
                      >
                        <Copy size={13} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <span style={{ color: '#64748b', fontSize: '11.5px', display: 'block', fontWeight: 600, textTransform: 'uppercase' }}>Registered Email</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                      <a href={`mailto:${company.email}`} style={{ fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}>
                        {company.email}
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(company.email);
                          addToast?.('Email copied to clipboard', 'success');
                        }}
                        style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#64748b', padding: 4 }}
                        title="Copy Email"
                      >
                        <Copy size={13} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <span style={{ color: '#64748b', fontSize: '11.5px', display: 'block', fontWeight: 600, textTransform: 'uppercase' }}>Mobile Phone</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                      <a href={`tel:${company.mobile}`} style={{ fontWeight: 600, color: '#0f172a', textDecoration: 'none' }}>
                        {company.mobile}
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(company.mobile);
                          addToast?.('Mobile number copied to clipboard', 'success');
                        }}
                        style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#64748b', padding: 4 }}
                        title="Copy Mobile"
                      >
                        <Copy size={13} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <span style={{ color: '#64748b', fontSize: '11.5px', display: 'block', fontWeight: 600, textTransform: 'uppercase' }}>Location & Address</span>
                    <span style={{ fontWeight: 500, color: '#334155', display: 'flex', alignItems: 'flex-start', gap: 4, marginTop: 2 }}>
                      <MapPin size={14} color="#64748b" style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>
                        {[company.addressLine1, company.addressLine2, company.city, company.state, company.postalCode, company.country]
                          .filter(Boolean)
                          .join(', ') || 'No address specified'}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* CARD 2: Subscription & Validity */}
            <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '20px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Calendar size={18} color={BRAND} />
                    <span>Subscription & Validity</span>
                  </h3>
                  <span style={{
                    padding: '3px 10px',
                    borderRadius: 20,
                    fontSize: '12px',
                    fontWeight: 700,
                    backgroundColor: isExpired ? '#fee2e2' : '#ecfdf5',
                    color: isExpired ? '#b91c1c' : '#047857',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4
                  }}>
                    {isExpired ? <XCircle size={13} /> : <CheckCircle2 size={13} />}
                    {isExpired ? 'Expired' : 'Active'}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: '13px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div style={{ backgroundColor: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                      <span style={{ color: '#64748b', fontSize: '11px', display: 'block', fontWeight: 600, textTransform: 'uppercase' }}>Start Date</span>
                      <span style={{ fontWeight: 700, color: '#0f172a', fontSize: '13.5px' }}>
                        {company.startDate ? new Date(company.startDate).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>

                    <div style={{ backgroundColor: isExpired ? '#fff1f2' : '#f8fafc', padding: 10, borderRadius: 8, border: `1px solid ${isExpired ? '#fecdd3' : '#e2e8f0'}` }}>
                      <span style={{ color: '#64748b', fontSize: '11px', display: 'block', fontWeight: 600, textTransform: 'uppercase' }}>End Date</span>
                      <span style={{ fontWeight: 700, color: isExpired ? '#e11d48' : '#0f172a', fontSize: '13.5px' }}>
                        {company.endDate ? new Date(company.endDate).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span style={{ color: '#64748b', fontSize: '11.5px', display: 'block', fontWeight: 600, textTransform: 'uppercase' }}>Validity Status</span>
                    <span style={{ fontWeight: 600, textTransform: 'capitalize', color: isExpired ? '#e11d48' : '#059669', fontSize: '13.5px' }}>
                      {company.validityStatus || 'Active'} {company.daysRemaining !== undefined ? `(${company.daysRemaining >= 0 ? `${company.daysRemaining} days remaining` : `${Math.abs(company.daysRemaining)} days expired`})` : ''}
                    </span>
                  </div>

                  <div>
                    <span style={{ color: '#64748b', fontSize: '11.5px', display: 'block', fontWeight: 600, textTransform: 'uppercase', marginBottom: 4 }}>
                      User Registration Permission
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <span style={{
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '3px 8px',
                        borderRadius: 6,
                        fontSize: '12px',
                        backgroundColor: company.allowCompanyUserCreation ? '#dcfce7' : '#fef3c7',
                        color: company.allowCompanyUserCreation ? '#15803d' : '#b45309',
                      }}>
                        {company.allowCompanyUserCreation ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                        <span>{company.allowCompanyUserCreation ? 'Allowed by Company Admin' : 'Super Admin Only'}</span>
                      </span>

                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={handleToggleUserCreation}
                          style={{
                            padding: '3px 8px',
                            borderRadius: 6,
                            border: '1px solid #cbd5e1',
                            backgroundColor: '#ffffff',
                            color: '#334155',
                            fontSize: '11.5px',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Switch to {company.allowCompanyUserCreation ? 'Restricted' : 'Allowed'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <span style={{ color: '#64748b', fontSize: '11.5px', display: 'block', fontWeight: 600, textTransform: 'uppercase', marginBottom: 4 }}>
                      Department Creation Permission
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <span style={{
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '3px 8px',
                        borderRadius: 6,
                        fontSize: '12px',
                        backgroundColor: company.allowCompanyDepartmentCreation ? '#dcfce7' : '#fef3c7',
                        color: company.allowCompanyDepartmentCreation ? '#15803d' : '#b45309',
                      }}>
                        {company.allowCompanyDepartmentCreation ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                        <span>{company.allowCompanyDepartmentCreation ? 'Allowed by Company Admin' : 'Super Admin Only'}</span>
                      </span>

                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={handleToggleDepartmentCreation}
                          style={{
                            padding: '3px 8px',
                            borderRadius: 6,
                            border: '1px solid #cbd5e1',
                            backgroundColor: '#ffffff',
                            color: '#334155',
                            fontSize: '11.5px',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Switch to {company.allowCompanyDepartmentCreation ? 'Restricted' : 'Allowed'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Workable Action Buttons */}
              <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid #f1f5f9', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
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
                    flex: 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    padding: '8px 14px',
                    borderRadius: 8,
                    border: 'none',
                    backgroundColor: '#d97706',
                    color: '#ffffff',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <Calendar size={14} />
                  <span>Renew / Extend Validity</span>
                </button>

                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={handleToggleStatus}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: '1px solid #e2e8f0',
                      backgroundColor: company.isActive ? '#f8fafc' : '#ecfdf5',
                      color: company.isActive ? '#64748b' : '#059669',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {company.isActive ? <X size={14} /> : <Check size={14} />}
                    <span>{company.isActive ? 'Deactivate' : 'Activate'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* CARD 3: Allowed User Limit & Slots */}
            <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '20px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Users size={18} color={BRAND} />
                    <span>User Capacity & Limit</span>
                  </h3>
                  <span style={{
                    padding: '3px 10px',
                    borderRadius: 20,
                    fontSize: '12px',
                    fontWeight: 700,
                    backgroundColor: companyUserMetrics.isExhausted ? '#fee2e2' : '#ecfdf5',
                    color: companyUserMetrics.isExhausted ? '#b91c1c' : '#047857'
                  }}>
                    {companyUserMetrics.isExhausted ? 'Exhausted' : `${companyUserMetrics.available} Available`}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: '13px' }}>
                  {/* Big Number Utilization */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '26px', fontWeight: 800, color: companyUserMetrics.isExhausted ? '#e11d48' : '#0f172a' }}>
                        {companyUserMetrics.count}
                        <span style={{ fontSize: '16px', fontWeight: 600, color: '#64748b', marginLeft: 4 }}>
                          / {companyUserMetrics.limit} Slots
                        </span>
                      </span>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>
                        {companyUserMetrics.percent}% Used
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div style={{ width: '100%', height: 8, backgroundColor: '#f1f5f9', borderRadius: 4, overflow: 'hidden', marginTop: 8 }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${companyUserMetrics.percent}%`,
                          backgroundColor: companyUserMetrics.isExhausted ? '#e11d48' : (companyUserMetrics.count / companyUserMetrics.limit) > 0.8 ? '#f59e0b' : '#059669',
                          borderRadius: 4,
                          transition: 'width 0.3s ease'
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ backgroundColor: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: '#64748b', fontSize: '12px' }}>Approved Capacity:</span>
                    <span style={{ fontWeight: 700, color: '#0f172a' }}>{companyUserMetrics.limit} Total User Accounts</span>
                  </div>

                  <div style={{ backgroundColor: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: '#64748b', fontSize: '12px' }}>Remaining Free Slots:</span>
                    <span style={{ fontWeight: 700, color: companyUserMetrics.isExhausted ? '#e11d48' : '#059669' }}>
                      {companyUserMetrics.available} slots free
                    </span>
                  </div>
                </div>
              </div>

              {/* Workable Capacity Actions */}
              <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid #f1f5f9', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {isSuperAdmin ? (
                  <button
                    type="button"
                    onClick={() => {
                      setNewLimitInput(company.userLimit || 5);
                      setIsAdjustLimitModalOpen(true);
                    }}
                    style={{
                      flex: 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: 'none',
                      backgroundColor: BRAND,
                      color: '#ffffff',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <Plus size={14} />
                    <span>Adjust User Limit</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setRenewalSlotsInput(5);
                      setRenewalReasonInput('');
                      setIsRequestRenewalModalOpen(true);
                    }}
                    style={{
                      flex: 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: 'none',
                      backgroundColor: company.isLimitExhausted ? '#e11d48' : BRAND,
                      color: '#ffffff',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <Plus size={14} />
                    <span>Request More Slots</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setActiveTab('renewals')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#334155',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                  title="View History and Renewal Queue"
                >
                  <RefreshCw size={13} />
                  <span>History</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB: DEPARTMENTS (COMPANY → HOD → DEPARTMENT → USERS) ── */}
      {activeTab === 'departments' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Header Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 300px', maxWidth: '420px' }}>
              <div style={{ position: 'relative', width: '100%' }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input
                  type="text"
                  value={deptSearchQuery}
                  onChange={(e) => setDeptSearchQuery(e.target.value)}
                  placeholder="Search departments by name, code, HOD..."
                  style={{ width: '100%', padding: '9px 12px 9px 36px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>
            </div>

            {canCreateDepartments ? (
              <button
                type="button"
                onClick={handleOpenAddDept}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '9px 18px',
                  borderRadius: 8,
                  backgroundColor: BRAND,
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: '13px',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 2px 4px rgba(46, 111, 160, 0.2)',
                }}
              >
                <Plus size={16} />
                <span>Add Department</span>
              </button>
            ) : (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: '12px',
                color: '#b45309',
                backgroundColor: '#fef3c7',
                padding: '6px 12px',
                borderRadius: 8,
                fontWeight: 600
              }}>
                <AlertTriangle size={14} />
                <span>Department Creation Restricted by Super Admin</span>
              </span>
            )}
          </div>

          {/* Department List */}
          {isLoadingDepartments ? (
            <div style={{ padding: '60px 20px', textAlign: 'center', color: '#64748b' }}>
              <div style={{ width: 32, height: 32, border: `3px solid ${BRAND}33`, borderTopColor: BRAND, borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
              <span>Loading company departments...</span>
            </div>
          ) : filteredDepartments.length === 0 ? (
            <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px dashed #cbd5e1', padding: '50px 20px', textAlign: 'center', color: '#64748b' }}>
              <Layers size={40} style={{ color: '#94a3b8', marginBottom: 12 }} />
              <h4 style={{ margin: '0 0 6px 0', fontSize: '16px', fontWeight: 700, color: '#334155' }}>
                {deptSearchQuery ? 'No departments match your search' : 'No Departments Created Yet'}
              </h4>
              <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: '#64748b' }}>
                Organize your company structure by setting up departments with assigned HODs and team members.
              </p>
              <button
                type="button"
                onClick={handleOpenAddDept}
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
                <span>Create First Department</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '20px' }}>
              {filteredDepartments.map((dept) => {
                const deptName = dept.departmentName || dept.name || 'Unnamed Department';
                const deptCode = dept.departmentCode || dept.code || 'DEPT';
                const hod = dept.hodId || dept.hod;
                const assignedUsers = Array.isArray(dept.users) ? dept.users : [];

                return (
                  <div
                    key={dept._id || dept.id}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: 14,
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                      transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                    }}
                  >
                    {/* Card Header */}
                    <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: `${BRAND}15`, color: BRAND, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                          <Layers size={20} />
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>{deptName}</h3>
                            <span style={{ backgroundColor: '#f1f5f9', color: '#475569', padding: '2px 8px', borderRadius: 6, fontSize: '11px', fontWeight: 700, fontFamily: 'monospace' }}>
                              {deptCode}
                            </span>
                          </div>
                          {dept.description && (
                            <p style={{ margin: '4px 0 0', fontSize: '12.5px', color: '#64748b', lineHeight: 1.3 }}>{dept.description}</p>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <button
                          type="button"
                          onClick={() => handleOpenEditDept(dept)}
                          title="Edit Department"
                          style={{ padding: '6px', borderRadius: 6, border: 'none', background: '#f8fafc', color: '#475569', cursor: 'pointer' }}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDept(dept)}
                          title="Delete Department"
                          style={{ padding: '6px', borderRadius: 6, border: 'none', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Card Body: HOD & Users */}
                    <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
                      {/* HOD Section */}
                      <div style={{ backgroundColor: '#f8fafc', borderRadius: 8, padding: '10px 12px', border: '1px solid #f1f5f9' }}>
                        <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: 6, letterSpacing: '0.05em' }}>
                          Head of Department (HOD)
                        </div>
                        {hod && (hod.name || hod.email) ? (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: '#fef3c7', color: '#b45309', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700 }}>
                                {hod.name ? hod.name.charAt(0).toUpperCase() : 'H'}
                              </div>
                              <div>
                                <div style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>{hod.name}</div>
                                <div style={{ fontSize: '11px', color: '#64748b' }}>{hod.email}</div>
                              </div>
                            </div>
                            <span style={{ backgroundColor: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', padding: '2px 6px', borderRadius: 4, fontSize: '10px', fontWeight: 700 }}>
                              HOD
                            </span>
                          </div>
                        ) : (
                          <span style={{ fontSize: '12px', color: '#94a3b8', fontStyle: 'italic' }}>
                            No HOD currently assigned
                          </span>
                        )}
                      </div>

                      {/* Members (Many-to-Many Users) */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.05em' }}>
                            Department Members ({assignedUsers.length})
                          </span>
                        </div>

                        {assignedUsers.length === 0 ? (
                          <span style={{ fontSize: '12px', color: '#94a3b8', fontStyle: 'italic' }}>No users assigned to this department</span>
                        ) : (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {assignedUsers.slice(0, 8).map((u, i) => {
                              const userName = typeof u === 'object' ? (u.name || u.email) : (users.find(usr => usr._id === u)?.name || 'User');
                              return (
                                <span
                                  key={i}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5,
                                    padding: '3px 8px',
                                    borderRadius: 6,
                                    backgroundColor: '#eff6ff',
                                    color: '#1d4ed8',
                                    fontSize: '11.5px',
                                    fontWeight: 600,
                                    border: '1px solid #dbeafe',
                                  }}
                                >
                                  <Users size={11} />
                                  <span>{userName}</span>
                                </span>
                              );
                            })}
                            {assignedUsers.length > 8 && (
                              <span style={{ padding: '3px 8px', borderRadius: 6, backgroundColor: '#f1f5f9', color: '#64748b', fontSize: '11.5px', fontWeight: 600 }}>
                                +{assignedUsers.length - 8} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── MODAL: ADD / EDIT DEPARTMENT ── */}
      {isDeptModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '20px' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: 16, width: '100%', maxWidth: '580px', maxHeight: '90vh', overflowY: 'auto', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: '1px solid #f1f5f9', paddingBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: `${BRAND}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: BRAND }}>
                  <Layers size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>
                    {editingDept ? 'Edit Department' : 'Create Department'}
                  </h3>
                  <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>Workspace: {company?.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDeptModalOpen(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 4 }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveDeptSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {deptFormError && (
                <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#fef2f2', border: '1px solid #fee2e2', color: '#b91c1c', fontSize: '13px' }}>
                  {deptFormError}
                </div>
              )}

              {/* Department Name & Code */}
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Department Name *</label>
                  <input
                    type="text"
                    required
                    value={deptFormData.departmentName}
                    onChange={(e) => setDeptFormData({ ...deptFormData, departmentName: e.target.value })}
                    placeholder="e.g., Information Technology"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Code</label>
                  <input
                    type="text"
                    value={deptFormData.departmentCode}
                    onChange={(e) => setDeptFormData({ ...deptFormData, departmentCode: e.target.value.toUpperCase() })}
                    placeholder="e.g., IT"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box', textTransform: 'uppercase' }}
                  />
                </div>
              </div>

              {/* HOD Selection */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label style={{ fontSize: '13px', fontWeight: 600, color: '#475569' }}>
                    Department Head (HOD)
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsAddUserModalOpen(true)}
                    style={{ background: 'none', border: 'none', color: BRAND, fontSize: '12px', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                  >
                    + Add New User
                  </button>
                </div>
                <select
                  value={deptFormData.hodId}
                  onChange={(e) => {
                    if (e.target.value === '__add_new__') {
                      setIsAddUserModalOpen(true);
                    } else {
                      setDeptFormData({ ...deptFormData, hodId: e.target.value });
                    }
                  }}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', backgroundColor: '#fff', boxSizing: 'border-box' }}
                >
                  <option value="">-- No HOD Assigned --</option>
                  {users.map((u) => (
                    <option key={u._id || u.id} value={u._id || u.id}>
                      {u.name} ({u.email || u.mobile || 'No Email'}) {u.isHod ? '★ Existing HOD' : ''}
                    </option>
                  ))}
                  <option value="__add_new__" style={{ color: BRAND, fontWeight: 600 }}>
                    + Add New User to Company...
                  </option>
                </select>
                <span style={{ fontSize: '11.5px', color: '#64748b', marginTop: 4, display: 'block' }}>
                  One HOD can manage multiple departments within this company.
                </span>
              </div>

              {/* Multiple User Selection (Department ↔ User Many-to-Many) */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label style={{ fontSize: '13px', fontWeight: 600, color: '#475569' }}>
                    Assign Users to Department ({deptFormData.userIds.length} selected)
                  </label>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => setDeptFormData({ ...deptFormData, userIds: users.map(u => (u._id || u.id).toString()) })}
                      style={{ background: 'none', border: 'none', color: BRAND, fontSize: '11.5px', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                    >
                      Select All
                    </button>
                    <span style={{ color: '#cbd5e1' }}>|</span>
                    <button
                      type="button"
                      onClick={() => setDeptFormData({ ...deptFormData, userIds: [] })}
                      style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '11.5px', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                    >
                      Clear
                    </button>
                    <span style={{ color: '#cbd5e1' }}>|</span>
                    <button
                      type="button"
                      onClick={() => setIsAddUserModalOpen(true)}
                      style={{ background: 'none', border: 'none', color: BRAND, fontSize: '11.5px', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                    >
                      + Add User
                    </button>
                  </div>
                </div>

                {/* Search user list */}
                {users.length > 5 && (
                  <input
                    type="text"
                    value={deptUserSearch}
                    onChange={(e) => setDeptUserSearch(e.target.value)}
                    placeholder="Filter users to assign..."
                    style={{ width: '100%', padding: '7px 10px', borderRadius: 6, border: '1px solid #e2e8f0', fontSize: '12.5px', marginBottom: 8, boxSizing: 'border-box' }}
                  />
                )}

                <div style={{ maxHeight: '180px', overflowY: 'auto', border: '1px solid #cbd5e1', borderRadius: 8, padding: '8px', display: 'flex', flexDirection: 'column', gap: 4, backgroundColor: '#f8fafc' }}>
                  {users.length === 0 ? (
                    <div style={{ padding: '16px 12px', textAlign: 'center', fontSize: '12.5px', color: '#64748b', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                      <span>No company users found yet.</span>
                      <button
                        type="button"
                        onClick={() => setIsAddUserModalOpen(true)}
                        style={{ padding: '6px 12px', borderRadius: 6, backgroundColor: BRAND, color: '#fff', border: 'none', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                      >
                        + Add First User to Company
                      </button>
                    </div>
                  ) : users.filter(u => {
                    if (!deptUserSearch) return true;
                    const q = deptUserSearch.toLowerCase();
                    return (u.name && u.name.toLowerCase().includes(q)) || (u.email && u.email.toLowerCase().includes(q));
                  }).length === 0 ? (
                    <div style={{ padding: '12px', textAlign: 'center', fontSize: '12px', color: '#94a3b8' }}>
                      No matching users found for "{deptUserSearch}".
                    </div>
                  ) : (
                    users.filter(u => {
                      if (!deptUserSearch) return true;
                      const q = deptUserSearch.toLowerCase();
                      return (u.name && u.name.toLowerCase().includes(q)) || (u.email && u.email.toLowerCase().includes(q));
                    }).map((u) => {
                      const uId = (u._id || u.id).toString();
                      const isChecked = deptFormData.userIds.map(id => (id?._id || id?.id || id).toString()).includes(uId);
                      return (
                        <label
                          key={uId}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: '6px 10px',
                            borderRadius: 6,
                            backgroundColor: isChecked ? '#eff6ff' : '#ffffff',
                            border: `1px solid ${isChecked ? '#bfdbfe' : '#f1f5f9'}`,
                            cursor: 'pointer',
                            transition: 'all 0.12s ease'
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleDeptUserSelection(uId)}
                            style={{ accentColor: BRAND, cursor: 'pointer' }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>{u.name}</div>
                            <div style={{ fontSize: '11px', color: '#64748b' }}>{u.email || u.mobile || 'Company Member'}</div>
                          </div>
                          {u.isHod && (
                            <span style={{ backgroundColor: '#fef3c7', color: '#b45309', padding: '1px 5px', borderRadius: 4, fontSize: '10px', fontWeight: 700 }}>
                              HOD
                            </span>
                          )}
                        </label>
                      );
                    })
                  )}
                </div>
                <span style={{ fontSize: '11.5px', color: '#64748b', marginTop: 4, display: 'block' }}>
                  Users can belong to multiple departments simultaneously without creating duplicate accounts.
                </span>
              </div>

              {/* Description */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Description</label>
                <textarea
                  rows={2}
                  value={deptFormData.description}
                  onChange={(e) => setDeptFormData({ ...deptFormData, description: e.target.value })}
                  placeholder="Department scope, responsibilities or objectives..."
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box', resize: 'none' }}
                />
              </div>

              {/* Submit Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setIsDeptModalOpen(false)}
                  disabled={isDeptSubmitting}
                  style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDeptSubmitting}
                  style={{ padding: '8px 20px', borderRadius: 8, border: 'none', backgroundColor: BRAND, color: '#ffffff', fontWeight: 600, fontSize: '13px', cursor: isDeptSubmitting ? 'not-allowed' : 'pointer' }}
                >
                  {isDeptSubmitting ? 'Saving...' : editingDept ? 'Update Department' : 'Create Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── TAB 2: COMPANY USERS ── */}
      {activeTab === 'users' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* USER CAPACITY & LIMIT BAR */}
          <div style={{
            background: company?.isLimitExhausted ? '#fff1f2' : '#ffffff',
            borderRadius: 12,
            padding: '14px 18px',
            border: `1px solid ${company?.isLimitExhausted ? '#fecdd3' : '#e2e8f0'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 14,
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                backgroundColor: company?.isLimitExhausted ? '#fee2e2' : '#eef5fa',
                color: company?.isLimitExhausted ? '#e11d48' : BRAND,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                {company?.isLimitExhausted ? <AlertTriangle size={20} /> : <Users size={20} />}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Company User Limit & Capacity:</span>
                  <span style={{
                    padding: '2px 8px',
                    borderRadius: 12,
                    fontSize: 12,
                    fontWeight: 800,
                    backgroundColor: company?.isLimitExhausted ? '#e11d48' : BRAND,
                    color: '#ffffff'
                  }}>
                    {company?.activeUsersCount || company?.userCount || 0} / {company?.userLimit || 5} Users
                  </span>
                  {company?.isLimitExhausted ? (
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#e11d48' }}>Limit Reached</span>
                  ) : (
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#059669' }}>
                      {company?.availableSlots ?? Math.max(0, (company?.userLimit || 5) - (company?.userCount || 0))} slots open
                    </span>
                  )}
                </div>
                {company?.userSubscriptionEndDate && (
                  <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                    User Subscription Validity: {company?.userSubscriptionStartDate ? new Date(company.userSubscriptionStartDate).toLocaleDateString() : 'N/A'} to {new Date(company.userSubscriptionEndDate).toLocaleDateString()}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  if (isSuperAdmin) {
                    setActiveTab('renewals');
                  } else {
                    setRenewalSlotsInput(5);
                    setRenewalReasonInput('');
                    setIsRequestRenewalModalOpen(true);
                  }
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 14px',
                  borderRadius: 8,
                  border: 'none',
                  backgroundColor: company?.isLimitExhausted ? '#e11d48' : '#059669',
                  color: '#ffffff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <RefreshCw size={13} />
                <span>{isSuperAdmin ? 'Manage Limits & History' : company?.isLimitExhausted ? 'Request Renewal (Limit Exhausted)' : 'Request More Slots'}</span>
              </button>
            </div>
          </div>

          {/* Exhaustion Banner */}
          {company?.isLimitExhausted && !isSuperAdmin && (
            <div style={{
              background: '#fff1f2',
              border: '1px solid #fecdd3',
              borderRadius: 8,
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#9f1239', fontSize: 13, fontWeight: 600 }}>
                <AlertTriangle size={18} color="#e11d48" style={{ flexShrink: 0 }} />
                <span>Your user limit is exhausted. Please request renewal from Super Admin.</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRenewalSlotsInput(5);
                  setRenewalReasonInput('');
                  setIsRequestRenewalModalOpen(true);
                }}
                style={{
                  padding: '5px 12px',
                  borderRadius: 6,
                  border: 'none',
                  backgroundColor: '#e11d48',
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                Request Renewal
              </button>
            </div>
          )}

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
                <option value="owner">Company Owner</option>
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
                    if (company?.isLimitExhausted && !isSuperAdmin) {
                      addToast?.('Your user limit is exhausted. Please request renewal from Super Admin.', 'error');
                      setRenewalSlotsInput(5);
                      setRenewalReasonInput('');
                      setIsRequestRenewalModalOpen(true);
                      return;
                    }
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
                    backgroundColor: company?.isLimitExhausted && !isSuperAdmin ? '#94a3b8' : BRAND,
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
                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Department</th>
                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Doer Score</th>
                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Status</th>
                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Account Validity</th>
                    <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => {
                    const isOwner = Boolean(
                      u.role === 'owner' ||
                      u.isCompanyOwner === true ||
                      u.isCompanyAccount === true ||
                      u.companyRole === 'owner' ||
                      (company?.adminUser && (String(company.adminUser) === String(u._id) || String(company.adminUser?._id) === String(u._id))) ||
                      (company?.email && u.email && company.email.toLowerCase() === u.email.toLowerCase())
                    );

                    const roleLabel = isOwner
                      ? 'Company Owner'
                      : u.role === 'admin'
                        ? 'Company Admin'
                        : u.role === 'manager' || u.role === 'sales_manager'
                          ? 'Manager'
                          : 'Employee';

                    const roleBadgeColor = isOwner
                      ? { bg: '#eff6ff', text: '#2563eb' }
                      : u.role === 'admin'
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
                              <div style={{ fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span>{u.name ? u.name.replace(/\(\s*owner\s*\)/i, '(Company Owner)') : 'User'}</span>
                                {u.isHod && (
                                  <span style={{ backgroundColor: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', padding: '1px 6px', borderRadius: 4, fontSize: '10px', fontWeight: 700 }}>
                                    HOD
                                  </span>
                                )}
                              </div>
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
                          {(() => {
                            const assignedDepts = Array.isArray(u.departmentIds) && u.departmentIds.length > 0
                              ? u.departmentIds
                              : (u.department ? [u.department] : []);
                            if (assignedDepts.length === 0) {
                              return <span style={{ color: '#94a3b8' }}>—</span>;
                            }
                            return (
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                {assignedDepts.map((d, idx) => {
                                  const dName = d?.departmentName || d?.name || (typeof d === 'string' ? (departments.find(dept => dept._id === d)?.departmentName || d) : 'Dept');
                                  return (
                                    <span key={idx} style={{
                                      display: 'inline-block',
                                      backgroundColor: '#e0f2fe',
                                      color: '#0369a1',
                                      padding: '2px 8px',
                                      borderRadius: 4,
                                      fontSize: '11px',
                                      fontWeight: 600
                                    }}>
                                      {dName}
                                    </span>
                                  );
                                })}
                              </div>
                            );
                          })()}
                          {u.designation?.designationName && (
                            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: 3 }}>{u.designation.designationName}</div>
                          )}
                        </td>

                        {/* Doer Score Column */}
                        <td style={{ padding: '14px 16px' }}>
                          {(() => {
                            const rawScore = userDoerScoreMap[String(u._id)] || userScoreLookup[String(u._id)] || (u.email && userScoreLookup[u.email.toLowerCase()]) || '0.00%';
                            const isZeroDeficit = parseFloat(rawScore) === 0;
                            return (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  padding: '3px 8px',
                                  borderRadius: 6,
                                  fontSize: '11.5px',
                                  fontWeight: 800,
                                  backgroundColor: isZeroDeficit ? '#dcfce7' : '#fee2e2',
                                  color: isZeroDeficit ? '#15803d' : '#dc2626',
                                  border: `1px solid ${isZeroDeficit ? '#bbf7d0' : '#fecaca'}`,
                                }}
                              >
                                <Award size={12} />
                                <span>{rawScore} {isZeroDeficit ? '(100%)' : ''}</span>
                              </span>
                            );
                          })()}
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

                        <td style={{ padding: '14px 16px' }}>
                          {u.validUntil ? (() => {
                            const endOfDay = new Date(u.validUntil);
                            endOfDay.setHours(23, 59, 59, 999);
                            const isUserExp = new Date() > endOfDay;
                            return (
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '3px 8px',
                                borderRadius: 6,
                                fontSize: '11.5px',
                                fontWeight: 600,
                                backgroundColor: isUserExp ? '#fff1f2' : '#ecfdf5',
                                color: isUserExp ? '#e11d48' : '#059669',
                                border: `1px solid ${isUserExp ? '#fecdd3' : '#a7f3d0'}`
                              }}>
                                {isUserExp ? <XCircle size={12} /> : <CheckCircle2 size={12} />}
                                {isUserExp ? `Expired: ${new Date(u.validUntil).toLocaleDateString()}` : `Valid: ${new Date(u.validUntil).toLocaleDateString()}`}
                              </span>
                            );
                          })() : (
                            <span style={{ color: '#64748b', fontSize: '12px' }}>
                              Company Period
                            </span>
                          )}
                        </td>

                        <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleOpenEditUser(u)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                padding: '5px 11px',
                                borderRadius: 6,
                                border: '1px solid #cbd5e1',
                                backgroundColor: '#ffffff',
                                color: '#1e293b',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.borderColor = BRAND;
                                e.currentTarget.style.color = BRAND;
                                e.currentTarget.style.backgroundColor = '#f0f7ff';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.borderColor = '#cbd5e1';
                                e.currentTarget.style.color = '#1e293b';
                                e.currentTarget.style.backgroundColor = '#ffffff';
                              }}
                              title={`Edit ${u.name}`}
                            >
                              <Edit3 size={13} />
                              <span>Edit</span>
                            </button>

                            {(isSuperAdmin || (currentUser?.role === 'admin' && u.role !== 'admin' && u.role !== 'super_admin')) && (
                              <button
                                type="button"
                                onClick={() => handleOpenDeleteUser(u)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  padding: '5px 11px',
                                  borderRadius: 6,
                                  border: '1px solid #fecdd3',
                                  backgroundColor: '#fff1f2',
                                  color: '#e11d48',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease',
                                  boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.borderColor = '#e11d48';
                                  e.currentTarget.style.backgroundColor = '#ffe4e6';
                                  e.currentTarget.style.color = '#be123c';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.borderColor = '#fecdd3';
                                  e.currentTarget.style.backgroundColor = '#fff1f2';
                                  e.currentTarget.style.color = '#e11d48';
                                }}
                                title={`Delete ${u.name}`}
                              >
                                <Trash2 size={13} />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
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
          {/* Top Score & Performance Summary Strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
            <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '14px 18px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Total Tasks</span>
              <div style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{taskStats.total}</div>
              <span style={{ fontSize: '11.5px', color: '#64748b' }}>Assigned in company</span>
            </div>
            <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '14px 18px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.04em' }}>On-Time (100%)</span>
              <div style={{ fontSize: '22px', fontWeight: 800, color: '#059669', marginTop: 4 }}>{taskStats.onTime}</div>
              <span style={{ fontSize: '11.5px', color: '#64748b' }}>Full score (+10 pts)</span>
            </div>
            <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '14px 18px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#dc2626', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Delayed (50%)</span>
              <div style={{ fontSize: '22px', fontWeight: 800, color: taskStats.delayed > 0 ? '#dc2626' : '#64748b', marginTop: 4 }}>{taskStats.delayed}</div>
              <span style={{ fontSize: '11.5px', color: '#64748b' }}>Partial penalty (-10 pts)</span>
            </div>
            <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '14px 18px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Pending Tasks</span>
              <div style={{ fontSize: '22px', fontWeight: 800, color: '#2563eb', marginTop: 4 }}>{taskStats.pending}</div>
              <span style={{ fontSize: '11.5px', color: '#64748b' }}>Under execution</span>
            </div>
            <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '14px 18px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: taskStats.minusScore === '0.00%' ? '#059669' : '#dc2626', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Company Doer Score
              </span>
              <div style={{ fontSize: '22px', fontWeight: 800, color: taskStats.minusScore === '0.00%' ? '#059669' : '#dc2626', marginTop: 4 }}>
                {taskStats.minusScore} {taskStats.minusScore === '0.00%' && taskStats.total > 0 ? '(100%)' : ''}
              </div>
              <span style={{ fontSize: '11.5px', color: '#64748b' }}>Minus deficit system</span>
            </div>
          </div>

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
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1.5px solid #e2e8f0', color: '#475569', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      <th style={{ padding: '12px 16px' }}>Task Title</th>
                      <th style={{ padding: '12px 16px' }}>Assigned To</th>
                      <th style={{ padding: '12px 16px' }}>Due Date</th>
                      <th style={{ padding: '12px 16px' }}>Priority</th>
                      <th style={{ padding: '12px 16px' }}>Status</th>
                      <th style={{ padding: '12px 16px' }}>Doer Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTasks.map((t) => {
                      const status = (t.status || 'pending').toLowerCase();
                      const priority = (t.priority || 'medium').toLowerCase();
                      const scoreInfo = getTaskScoreInfo(t);

                      const priorityColor =
                        priority === 'urgent' ? '#e11d48' : priority === 'high' ? '#ea580c' : priority === 'low' ? '#059669' : '#0284c7';

                      const doerId = t.assignedTo?._id || t.assignedTo?.id || t.assignedTo || t.doerId;
                      const doerEmail = t.assignedTo?.email;
                      const doerOverallScore =
                        (doerId && (userDoerScoreMap[String(doerId)] || userScoreLookup[String(doerId)])) ||
                        (doerEmail && (userDoerScoreMap[doerEmail.toLowerCase()] || userScoreLookup[doerEmail.toLowerCase()])) ||
                        '0.00%';
                      const isDoerZeroDeficit = parseFloat(doerOverallScore) === 0;

                      const isRevised = Boolean(t.isRevised || t.revisionCount > 0 || (Array.isArray(t.revisions) && t.revisions.length > 0));

                      return (
                        <tr key={t._id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.12s' }}>
                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 700, color: '#0f172a' }}>{t.title}</span>
                              {isRevised && (
                                <span style={{ fontSize: '10px', fontWeight: 800, padding: '1px 5px', borderRadius: 4, backgroundColor: '#fffbeb', color: '#b45309', border: '1px solid #fde68a' }}>
                                  Revised #{t.revisionCount || 1}
                                </span>
                              )}
                            </div>
                            {t.description && <div style={{ fontSize: '12px', color: '#64748b', marginTop: 3 }}>{t.description.slice(0, 60)}...</div>}
                          </td>

                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                              <div style={{ fontWeight: 600, color: '#0f172a' }}>
                                {t.assignedTo ? (t.assignedTo.name || t.assignedTo.email) : 'Unassigned'}
                              </div>
                              {t.assignedTo && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                                  <span style={{ fontSize: '10.5px', color: '#64748b' }}>Doer Deficit:</span>
                                  <span
                                    style={{
                                      fontSize: '10.5px',
                                      fontWeight: 800,
                                      padding: '1px 5px',
                                      borderRadius: 4,
                                      backgroundColor: isDoerZeroDeficit ? '#dcfce7' : '#fee2e2',
                                      color: isDoerZeroDeficit ? '#15803d' : '#dc2626',
                                    }}
                                  >
                                    {doerOverallScore}
                                  </span>
                                </div>
                              )}
                            </div>
                          </td>

                          <td style={{ padding: '14px 16px', color: '#475569' }}>
                            {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'N/A'}
                          </td>

                          <td style={{ padding: '14px 16px' }}>
                            <span style={{ textTransform: 'capitalize', fontWeight: 700, color: priorityColor }}>{priority}</span>
                          </td>

                          <td style={{ padding: '14px 16px' }}>
                            <span style={{ textTransform: 'capitalize', padding: '3px 8px', borderRadius: 6, fontSize: '12px', fontWeight: 700, backgroundColor: status === 'completed' ? '#ecfdf5' : '#f1f5f9', color: status === 'completed' ? '#059669' : '#475569' }}>
                              {status.replace('_', ' ')}
                            </span>
                          </td>

                          {/* Doer Score Column */}
                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  padding: '3px 8px',
                                  borderRadius: 6,
                                  fontSize: '11.5px',
                                  fontWeight: 800,
                                  backgroundColor: scoreInfo.bg,
                                  color: scoreInfo.color,
                                  border: `1px solid ${scoreInfo.border}`,
                                  width: 'fit-content',
                                }}
                              >
                                <Award size={12} />
                                <span>{scoreInfo.label}</span>
                              </span>
                              <span style={{ fontSize: '10.5px', color: '#94a3b8', fontWeight: 600, paddingLeft: 2 }}>
                                SLA Delta: {scoreInfo.points}
                              </span>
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
                {users.length > 0 ? users.length : (reportData.summary?.totalUsers || 0)}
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
                {(() => {
                  const companyUserIds = new Set(users.map(u => String(u._id || u.id)));
                  const list = (reportData.userPerformance || []).filter(u => {
                    if (companyUserIds.size === 0) return true;
                    return companyUserIds.has(String(u._id || u.userId || u.id));
                  });
                  if (list.length === 0) {
                    return (
                      <tr>
                        <td colSpan={5} style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                          No team performance records found for this company.
                        </td>
                      </tr>
                    );
                  }
                  return list.map((u) => (
                    <tr key={u._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '12px 18px', fontWeight: 600, color: '#0f172a' }}>{u.name}</td>
                      <td style={{ padding: '12px 18px', color: '#334155' }}>{u.total}</td>
                      <td style={{ padding: '12px 18px', color: '#059669', fontWeight: 600 }}>{u.completed}</td>
                      <td style={{ padding: '12px 18px', color: '#2563eb' }}>{u.inProgress}</td>
                      <td style={{ padding: '12px 18px', color: '#64748b' }}>{u.pending}</td>
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

{/* ── TAB 6: RENEWALS & USER LIMITS ── */ }
{
  activeTab === 'renewals' && (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* TOP METRICS & STATS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
        <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '16px 20px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#64748b', fontSize: '12.5px', fontWeight: 600 }}>
            <span>Allowed User Limit</span>
            <Users size={18} color={BRAND} />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', marginTop: 8 }}>
            {company.userLimit || 5} <span style={{ fontSize: '13px', fontWeight: 500, color: '#64748b' }}>slots</span>
          </div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: 4 }}>
            Approved company capacity
          </div>
        </div>

        <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '16px 20px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#64748b', fontSize: '12.5px', fontWeight: 600 }}>
            <span>Active Users Created</span>
            <UserCheck size={18} color="#059669" />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#059669', marginTop: 8 }}>
            {company.activeUsersCount || company.userCount || 0}
          </div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: 4 }}>
            Excluding root company admin
          </div>
        </div>

        <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '16px 20px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#64748b', fontSize: '12.5px', fontWeight: 600 }}>
            <span>Available Slots</span>
            <ShieldCheck size={18} color={company.isLimitExhausted ? '#e11d48' : '#2563eb'} />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: company.isLimitExhausted ? '#e11d48' : '#2563eb', marginTop: 8 }}>
            {company.availableSlots ?? Math.max(0, (company.userLimit || 5) - (company.userCount || 0))}
          </div>
          <div style={{ fontSize: '11.5px', color: company.isLimitExhausted ? '#e11d48' : '#059669', fontWeight: 600, marginTop: 4 }}>
            {company.isLimitExhausted ? 'Exhausted (Creation Blocked)' : 'Ready for assignment'}
          </div>
        </div>

        <div style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: '16px 20px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#64748b', fontSize: '12.5px', fontWeight: 600 }}>
            <span>User Subscription End</span>
            <Calendar size={18} color="#d97706" />
          </div>
          <div style={{ fontSize: '16px', fontWeight: 800, color: '#0f172a', marginTop: 12 }}>
            {company.userSubscriptionEndDate ? new Date(company.userSubscriptionEndDate).toLocaleDateString() : 'N/A'}
          </div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: 4 }}>
            Separate from company validity
          </div>
        </div>
      </div>

      {/* ACTION BAR: REQUEST RENEWAL OR APPROVE */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, background: '#f8fafc', padding: '14px 18px', borderRadius: 12, border: '1px solid #e2e8f0' }}>
        <div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
            {isSuperAdmin ? 'Super Admin Capacity Management' : 'Company Admin Renewal Actions'}
          </div>
          <div style={{ fontSize: '12px', color: '#64748b', marginTop: 2 }}>
            {isSuperAdmin
              ? 'Approve or reject slot increase requests below, or update company limits directly via Edit Company.'
              : 'Need more employee accounts? Submit a renewal request to Super Admin for slot approval.'}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {!isSuperAdmin && (
            <button
              type="button"
              onClick={() => {
                setRenewalSlotsInput(5);
                setRenewalReasonInput('');
                setIsRequestRenewalModalOpen(true);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 8,
                border: 'none',
                backgroundColor: company.isLimitExhausted ? '#e11d48' : BRAND,
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <Plus size={15} />
              <span>Request More User Slots</span>
            </button>
          )}
          <button
            type="button"
            onClick={loadCompanyRenewals}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={14} className={isLoadingRenewals ? 'spin' : ''} />
            <span>Refresh Requests</span>
          </button>
        </div>
      </div>

      {/* SECTION: COMPANY RENEWAL REQUESTS */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Clock size={17} color={BRAND} />
            <span>Renewal Requests Submitted</span>
            <span style={{ fontSize: '11.5px', padding: '2px 8px', borderRadius: 10, backgroundColor: '#eef5fa', color: BRAND, fontWeight: 700 }}>
              {companyRenewals.length}
            </span>
          </h3>
        </div>

        {isLoadingRenewals ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
            <RefreshCw size={22} style={{ animation: 'spin 1s linear infinite', color: BRAND, marginBottom: 8 }} />
            <div>Loading renewal requests...</div>
          </div>
        ) : companyRenewals.length === 0 ? (
          <div style={{ padding: 36, textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>
            No renewal requests submitted for this company yet.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', color: '#475569', fontSize: '12px', fontWeight: 700, borderBottom: '1px solid #e2e8f0', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 16px' }}>Date</th>
                  <th style={{ padding: '10px 16px' }}>Current Capacity</th>
                  <th style={{ padding: '10px 16px' }}>Requested Slots</th>
                  <th style={{ padding: '10px 16px' }}>Reason</th>
                  <th style={{ padding: '10px 16px' }}>Requested By</th>
                  <th style={{ padding: '10px 16px' }}>Status</th>
                  {isSuperAdmin && <th style={{ padding: '10px 16px', textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {companyRenewals.map((req) => (
                  <tr key={req._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '12px' }}>
                      {new Date(req.createdAt).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>
                      {req.currentLimit || company.userLimit || 5} users
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontWeight: 800, color: '#059669', background: '#ecfdf5', padding: '3px 8px', borderRadius: 6 }}>
                        +{req.requestedSlots} slots
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', maxWidth: 220 }}>
                      <div style={{ color: '#334155' }}>{req.reason || 'No description'}</div>
                      {req.reviewNotes && (
                        <div style={{ fontSize: '11px', color: '#64748b', marginTop: 3, fontStyle: 'italic' }}>
                          Review: {req.reviewNotes}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#334155', fontSize: '12px' }}>
                      {req.requestedBy?.name || 'Company Admin'}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{
                        padding: '3px 8px',
                        borderRadius: 12,
                        fontSize: '11px',
                        fontWeight: 700,
                        backgroundColor: req.status === 'Approved' ? '#ecfdf5' : req.status === 'Rejected' ? '#fee2e2' : '#fef3c7',
                        color: req.status === 'Approved' ? '#047857' : req.status === 'Rejected' ? '#b91c1c' : '#b45309'
                      }}>
                        {req.status}
                      </span>
                    </td>
                    {isSuperAdmin && (
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        {req.status === 'Pending' ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRenewalRequest(req);
                                setApprovedSlotsInput(req.requestedSlots || 5);
                                setApprovalNotesInput(`Approved ${req.requestedSlots || 5} slots`);
                                setIsApproveRenewalModalOpen(true);
                              }}
                              style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #a7f3d0', background: '#ecfdf5', color: '#059669', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRenewalRequest(req);
                                setRejectionNotesInput('');
                                setIsRejectRenewalModalOpen(true);
                              }}
                              style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #fecdd3', background: '#fff1f2', color: '#e11d48', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '11px', color: '#94a3b8' }}>Processed</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* SECTION: COMPANY LIMIT & RENEWAL AUDIT HISTORY */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
          <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Award size={17} color={BRAND} />
            <span>Company User Limit Approval Audit Log</span>
            <span style={{ fontSize: '11.5px', padding: '2px 8px', borderRadius: 10, backgroundColor: '#eef5fa', color: BRAND, fontWeight: 700 }}>
              {company.renewalHistory?.length || 0} Records
            </span>
          </h3>
        </div>

        {(!company.renewalHistory || company.renewalHistory.length === 0) ? (
          <div style={{ padding: 36, textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>
            No renewal history records logged yet for this company.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', color: '#475569', fontSize: '12px', fontWeight: 700, borderBottom: '1px solid #e2e8f0', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 16px' }}>Date</th>
                  <th style={{ padding: '10px 16px' }}>Type</th>
                  <th style={{ padding: '10px 16px' }}>Previous Limit</th>
                  <th style={{ padding: '10px 16px' }}>Slots Added</th>
                  <th style={{ padding: '10px 16px' }}>New Limit</th>
                  <th style={{ padding: '10px 16px' }}>Approved By</th>
                  <th style={{ padding: '10px 16px' }}>Notes</th>
                </tr>
              </thead>
              <tbody>
                {company.renewalHistory.slice().reverse().map((h, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '12px' }}>
                      {new Date(h.renewedAt || h.createdAt || Date.now()).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ padding: '2px 7px', borderRadius: 4, background: '#f1f5f9', fontSize: '11.5px', fontWeight: 600, color: '#334155' }}>
                        {h.type || 'Approval'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#64748b' }}>
                      {h.previousLimit || 5}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontWeight: 800, color: '#059669' }}>
                        +{h.additionalSlots || (h.newLimit ? h.newLimit - (h.previousLimit || 5) : 0)}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 800, color: '#0f172a' }}>
                      {h.newLimit || company.userLimit || 5}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#334155', fontSize: '12px' }}>
                      {h.approvedBy?.name || 'Super Admin'}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '12px', maxWidth: 220 }}>
                      {h.notes || 'User capacity renewal'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

{/* ── MODAL: ADD USER TO COMPANY ── */ }
{
  isAddUserModalOpen && (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
      <div style={{ backgroundColor: '#ffffff', borderRadius: 16, width: '100%', maxWidth: '580px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15)' }}>

        {/* Modal Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 24px', borderBottom: '1px solid #f1f5f9', backgroundColor: '#ffffff' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: `${BRAND}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: BRAND }}>
              <Users size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>Add User to Company</h3>
              <p style={{ margin: 0, fontSize: '12.5px', color: '#64748b' }}>Workspace: {company?.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsAddUserModalOpen(false)}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 4 }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <form onSubmit={handleAddUserSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {formError && (
              <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#fef2f2', border: '1px solid #fee2e2', color: '#b91c1c', fontSize: '13px' }}>
                {formError}
              </div>
            )}

            {!isSuperAdmin && (
              <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e40af', fontSize: '12.5px', lineHeight: 1.4 }}>
                <strong>Note:</strong> Any user added by a company will require <strong>Super Administrator approval</strong> before they can log in.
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 0 }}>Mobile Number (Optional)</label>
                {userFormData.mobile && (
                  <span style={{ fontSize: '11px', color: userFormData.mobile.length !== 10 ? '#ef4444' : '#64748b' }}>
                    {userFormData.mobile.length}/10 digits
                  </span>
                )}
              </div>
              <input
                type="tel"
                maxLength={10}
                value={userFormData.mobile}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setUserFormData({ ...userFormData, mobile: val });
                }}
                placeholder="e.g., 9876543210"
                style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: `1px solid ${userFormData.mobile && userFormData.mobile.length !== 10 ? '#fca5a5' : '#cbd5e1'}`, fontSize: '14px', boxSizing: 'border-box' }}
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
                {isSuperAdmin && (
                  <option value="owner">Company Owner</option>
                )}
                <option value="employee">Employee / Doer</option>
                <option value="manager">Manager / Team Leader</option>
                <option value="admin">Company Administrator</option>
              </select>
            </div>

            {/* HOD Designation Card */}
            <label style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              padding: '11px 14px',
              borderRadius: 10,
              backgroundColor: userFormData.isHod ? '#fef3c7' : '#f8fafc',
              border: `1.5px solid ${userFormData.isHod ? '#f59e0b' : '#e2e8f0'}`,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}>
              <input
                type="checkbox"
                checked={Boolean(userFormData.isHod)}
                onChange={(e) => setUserFormData({ ...userFormData, isHod: e.target.checked })}
                style={{ marginTop: 2, accentColor: '#d97706', width: 16, height: 16 }}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: '13px', color: userFormData.isHod ? '#92400e' : '#334155' }}>
                  Designate as Department Head (HOD) ★
                </div>
                <div style={{ fontSize: '11.5px', color: userFormData.isHod ? '#b45309' : '#64748b', marginTop: 2 }}>
                  Enable this to mark this user as an HOD. You can assign them to lead departments in department settings.
                </div>
              </div>
            </label>

            {/* Department Selection (Many-to-Many) */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <label style={{ fontSize: '13px', fontWeight: 600, color: '#475569' }}>
                  Assigned Departments ({userFormData.departmentIds?.length || 0})
                </label>
                {departments.length > 0 && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setUserFormData({ ...userFormData, departmentIds: departments.map(d => d._id) })}
                      style={{ background: 'none', border: 'none', color: BRAND, fontSize: '11px', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                    >
                      Select All
                    </button>
                    <span style={{ color: '#cbd5e1' }}>|</span>
                    <button
                      type="button"
                      onClick={() => setUserFormData({ ...userFormData, departmentIds: [] })}
                      style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '11px', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              <div style={{ maxHeight: '140px', overflowY: 'auto', border: '1px solid #cbd5e1', borderRadius: 8, padding: '6px', display: 'flex', flexDirection: 'column', gap: 4, backgroundColor: '#f8fafc' }}>
                {departments.length === 0 ? (
                  <div style={{ padding: '12px', textAlign: 'center', fontSize: '12px', color: '#64748b' }}>
                    <div>No departments created yet for this company.</div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddUserModalOpen(false);
                        handleOpenAddDept();
                      }}
                      style={{
                        marginTop: 6,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '5px 12px',
                        borderRadius: 6,
                        backgroundColor: BRAND,
                        color: '#ffffff',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        border: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      <Layers size={13} /> + Create Department Now
                    </button>
                  </div>
                ) : (
                  departments.map((dept) => {
                    const isChecked = (userFormData.departmentIds || []).includes(dept._id);
                    return (
                      <label
                        key={dept._id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '6px 10px',
                          borderRadius: 6,
                          backgroundColor: isChecked ? '#eff6ff' : '#ffffff',
                          border: `1px solid ${isChecked ? '#bfdbfe' : '#f1f5f9'}`,
                          cursor: 'pointer'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            const cur = userFormData.departmentIds || [];
                            if (e.target.checked) {
                              setUserFormData({ ...userFormData, departmentIds: [...cur, dept._id] });
                            } else {
                              setUserFormData({ ...userFormData, departmentIds: cur.filter(id => id !== dept._id) });
                            }
                          }}
                          style={{ accentColor: BRAND, cursor: 'pointer' }}
                        />
                        <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#0f172a' }}>
                          {dept.departmentName || dept.name}
                        </span>
                        {dept.departmentCode && (
                          <span style={{ fontSize: '10.5px', color: '#64748b', backgroundColor: '#f1f5f9', padding: '1px 5px', borderRadius: 4, marginLeft: 'auto' }}>
                            {dept.departmentCode}
                          </span>
                        )}
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            {/* User-wise Validity Date */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                User Account Validity (Valid Until) <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 400 }}>(Optional)</span>
              </label>
              <input
                type="date"
                value={userFormData.validUntil || ''}
                onChange={(e) => setUserFormData({ ...userFormData, validUntil: e.target.value })}
                style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
              />
              <span style={{ fontSize: '11px', color: '#64748b', marginTop: 3, display: 'block' }}>
                If set, this user's login access will be blocked after this date, even if company subscription is active.
              </span>
            </div>

            {/* Module Permissions Checklist */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 6 }}>
                Module Permissions
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8, background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                {[
                  { key: 'view_task', label: 'View Tasks' },
                  { key: 'create_task', label: 'Create Tasks' },
                  { key: 'edit_task', label: 'Edit Tasks' },
                  { key: 'change_status', label: 'Change Status' },
                  { key: 'complete_task', label: 'Complete Tasks' },
                  { key: 'cancel_task', label: 'Cancel Tasks' },
                  { key: 'view_doer_score', label: 'View Doer Scores' },
                  { key: 'view_task_reports', label: 'View Reports' },
                  { key: 'manage_users', label: 'User Management' },
                  { key: 'create_user', label: 'Create User' },
                  { key: 'create_department', label: 'Create Department' },
                  { key: 'view_crm', label: 'CRM: Dashboard' },
                  { key: 'view_leads', label: 'CRM: View Leads & Customers' },
                  { key: 'create_lead', label: 'CRM: Create Leads' },
                  { key: 'edit_lead', label: 'CRM: Edit Leads' },
                  { key: 'delete_lead', label: 'CRM: Delete Leads' },
                  { key: 'view_followups', label: 'CRM: View Follow-ups & Comm' },
                  { key: 'create_followup', label: 'CRM: Create Follow-ups' },
                  { key: 'view_quotations', label: 'CRM: View Quotations' },
                  { key: 'create_quotation', label: 'CRM: Create Quotations' },
                  { key: 'approve_quotation', label: 'CRM: Approve Quotations' },
                  { key: 'view_samples', label: 'CRM: View Samples' },
                  { key: 'create_sample', label: 'CRM: Create Samples' },
                  { key: 'view_orders', label: 'CRM: View Orders' },
                  { key: 'create_order', label: 'CRM: Create Orders' },
                  { key: 'view_tickets', label: 'CRM: View Service & Tickets' },
                  { key: 'create_ticket', label: 'CRM: Create Tickets' },
                  { key: 'view_crm_reports', label: 'CRM: View Reports' },
                ].map((p) => {
                  const isChecked = (userFormData.permissions || []).includes(p.key);
                  return (
                    <label key={p.key} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '12px', color: '#334155', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          const cur = userFormData.permissions || [];
                          if (e.target.checked) {
                            setUserFormData({ ...userFormData, permissions: [...cur, p.key] });
                          } else {
                            setUserFormData({ ...userFormData, permissions: cur.filter(k => k !== p.key) });
                          }
                        }}
                      />
                      <span>{p.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sticky Modal Footer */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '14px 24px', borderTop: '1px solid #f1f5f9', backgroundColor: '#ffffff' }}>
            <button
              type="button"
              onClick={() => setIsAddUserModalOpen(false)}
              disabled={isSubmitting}
              style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{ padding: '8px 22px', borderRadius: 8, border: 'none', backgroundColor: BRAND, color: '#ffffff', fontWeight: 600, fontSize: '13px', cursor: isSubmitting ? 'not-allowed' : 'pointer', boxShadow: '0 2px 4px rgba(46, 111, 160, 0.25)' }}
            >
              {isSubmitting ? 'Creating User…' : 'Create Company User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

{/* ── MODAL: EDIT COMPANY USER ── */ }
{
  isEditUserModalOpen && editingUser && (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '20px' }}>
      <div style={{ backgroundColor: '#ffffff', borderRadius: 16, width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: '1px solid #f1f5f9', paddingBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: `${BRAND}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: BRAND }}>
              <Edit3 size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>Edit Company User</h3>
              <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>Workspace: {company?.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsEditUserModalOpen(false);
              setEditingUser(null);
            }}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 4 }}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleEditUserSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {formError && (
            <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: '#fef2f2', border: '1px solid #fee2e2', color: '#b91c1c', fontSize: '13px' }}>
              {formError}
            </div>
          )}

          {/* Full Name */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Full Name *</label>
            <input
              type="text"
              required
              value={editUserFormData.name}
              onChange={(e) => setEditUserFormData({ ...editUserFormData, name: e.target.value })}
              placeholder="e.g., Rajesh Kumar"
              style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
            />
          </div>

          {/* Email & Mobile */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Email Address *</label>
              <input
                type="email"
                required
                value={editUserFormData.email}
                onChange={(e) => setEditUserFormData({ ...editUserFormData, email: e.target.value })}
                placeholder="user@company.com"
                style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 0 }}>Mobile Number</label>
                {editUserFormData.mobile && (
                  <span style={{ fontSize: '11px', color: editUserFormData.mobile.length !== 10 ? '#ef4444' : '#64748b' }}>
                    {editUserFormData.mobile.length}/10 digits
                  </span>
                )}
              </div>
              <input
                type="tel"
                maxLength={10}
                value={editUserFormData.mobile}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setEditUserFormData({ ...editUserFormData, mobile: val });
                }}
                placeholder="e.g., 9876543210"
                style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: `1px solid ${editUserFormData.mobile && editUserFormData.mobile.length !== 10 ? '#fca5a5' : '#cbd5e1'}`, fontSize: '14px', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          {/* Role & Status */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Role in Company *</label>
              <select
                value={editUserFormData.role}
                onChange={(e) => setEditUserFormData({ ...editUserFormData, role: e.target.value })}
                style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', backgroundColor: '#fff', boxSizing: 'border-box' }}
              >
                {(editingUser?.role === 'owner' || editingUser?.isCompanyOwner || isSuperAdmin) && (
                  <option value="owner">Company Owner</option>
                )}
                <option value="employee">Employee / Doer</option>
                <option value="manager">Manager / Team Leader</option>
                <option value="admin">Company Administrator</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Account Status</label>
              <select
                value={editUserFormData.isActive ? 'active' : 'inactive'}
                onChange={(e) => setEditUserFormData({ ...editUserFormData, isActive: e.target.value === 'active' })}
                style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', backgroundColor: '#fff', boxSizing: 'border-box' }}
              >
                <option value="active">Active (Can log in)</option>
                <option value="inactive">Inactive (Access blocked)</option>
              </select>
            </div>
          </div>

          {/* HOD Designation Card */}
          <label style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 12,
            padding: '11px 14px',
            borderRadius: 10,
            backgroundColor: editUserFormData.isHod ? '#fef3c7' : '#f8fafc',
            border: `1.5px solid ${editUserFormData.isHod ? '#f59e0b' : '#e2e8f0'}`,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}>
            <input
              type="checkbox"
              checked={Boolean(editUserFormData.isHod)}
              onChange={(e) => setEditUserFormData({ ...editUserFormData, isHod: e.target.checked })}
              style={{ marginTop: 2, accentColor: '#d97706', width: 16, height: 16 }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: '13px', color: editUserFormData.isHod ? '#92400e' : '#334155' }}>
                Designate as Department Head (HOD) ★
              </div>
              <div style={{ fontSize: '11.5px', color: editUserFormData.isHod ? '#b45309' : '#64748b', marginTop: 2 }}>
                Enable this to give this user HOD privileges to lead and manage department tasks and team members.
              </div>
            </div>
          </label>

          {/* Department Selection (Many-to-Many) */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: '#475569' }}>
                Assigned Departments ({editUserFormData.departmentIds?.length || 0})
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setEditUserFormData({ ...editUserFormData, departmentIds: departments.map(d => d._id) })}
                  style={{ background: 'none', border: 'none', color: BRAND, fontSize: '11px', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                >
                  Select All
                </button>
                <span style={{ color: '#cbd5e1' }}>|</span>
                <button
                  type="button"
                  onClick={() => setEditUserFormData({ ...editUserFormData, departmentIds: [] })}
                  style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '11px', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                >
                  Clear
                </button>
              </div>
            </div>

            <div style={{ maxHeight: '130px', overflowY: 'auto', border: '1px solid #cbd5e1', borderRadius: 8, padding: '6px', display: 'flex', flexDirection: 'column', gap: 4, backgroundColor: '#f8fafc' }}>
              {departments.length === 0 ? (
                <div style={{ padding: '8px', textAlign: 'center', fontSize: '12px', color: '#94a3b8' }}>
                  No departments created yet for this company.
                </div>
              ) : (
                departments.map((dept) => {
                  const isChecked = (editUserFormData.departmentIds || []).includes(dept._id);
                  return (
                    <label
                      key={dept._id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '5px 8px',
                        borderRadius: 6,
                        backgroundColor: isChecked ? '#eff6ff' : '#ffffff',
                        border: `1px solid ${isChecked ? '#bfdbfe' : '#f1f5f9'}`,
                        cursor: 'pointer'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          const cur = editUserFormData.departmentIds || [];
                          if (e.target.checked) {
                            setEditUserFormData({ ...editUserFormData, departmentIds: [...cur, dept._id] });
                          } else {
                            setEditUserFormData({ ...editUserFormData, departmentIds: cur.filter(id => id !== dept._id) });
                          }
                        }}
                        style={{ accentColor: BRAND, cursor: 'pointer' }}
                      />
                      <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#0f172a' }}>
                        {dept.departmentName || dept.name}
                      </span>
                      {dept.departmentCode && (
                        <span style={{ fontSize: '10.5px', color: '#64748b', backgroundColor: '#f1f5f9', padding: '1px 5px', borderRadius: 4, marginLeft: 'auto' }}>
                          {dept.departmentCode}
                        </span>
                      )}
                    </label>
                  );
                })
              )}
            </div>
          </div>

          {/* User-wise Validity Date */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
              User Account Validity (Valid Until) <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 400 }}>(Optional)</span>
            </label>
            <input
              type="date"
              value={editUserFormData.validUntil || ''}
              onChange={(e) => setEditUserFormData({ ...editUserFormData, validUntil: e.target.value })}
              style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
            />
            <span style={{ fontSize: '11px', color: '#64748b', marginTop: 3, display: 'block' }}>
              If set, this specific user will be blocked after this date.
            </span>
          </div>

          {/* Change Password (Optional) */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
              Reset Password <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 400 }}>(Leave blank to keep existing password)</span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showEditUserPassword ? 'text' : 'password'}
                value={editUserFormData.password}
                onChange={(e) => setEditUserFormData({ ...editUserFormData, password: e.target.value })}
                placeholder="Enter new password (optional)"
                style={{ width: '100%', padding: '9px 36px 9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
              />
              <button
                type="button"
                onClick={() => setShowEditUserPassword(!showEditUserPassword)}
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                {showEditUserPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Permissions Checklist */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 6 }}>
              Module Permissions
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8, background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #e2e8f0' }}>
              {[
                { key: 'view_task', label: 'View Tasks' },
                { key: 'create_task', label: 'Create Tasks' },
                { key: 'edit_task', label: 'Edit Tasks' },
                { key: 'change_status', label: 'Change Status' },
                { key: 'complete_task', label: 'Complete Tasks' },
                { key: 'cancel_task', label: 'Cancel Tasks' },
                { key: 'view_doer_score', label: 'View Doer Scores' },
                { key: 'view_task_reports', label: 'View Reports' },
                { key: 'manage_users', label: 'User Management' },
                { key: 'create_user', label: 'Create User' },
                { key: 'create_department', label: 'Create Department' },
                { key: 'view_crm', label: 'CRM: Dashboard' },
                { key: 'view_leads', label: 'CRM: View Leads & Customers' },
                { key: 'create_lead', label: 'CRM: Create Leads' },
                { key: 'edit_lead', label: 'CRM: Edit Leads' },
                { key: 'delete_lead', label: 'CRM: Delete Leads' },
                { key: 'view_followups', label: 'CRM: View Follow-ups & Comm' },
                { key: 'create_followup', label: 'CRM: Create Follow-ups' },
                { key: 'view_quotations', label: 'CRM: View Quotations' },
                { key: 'create_quotation', label: 'CRM: Create Quotations' },
                { key: 'approve_quotation', label: 'CRM: Approve Quotations' },
                { key: 'view_samples', label: 'CRM: View Samples' },
                { key: 'create_sample', label: 'CRM: Create Samples' },
                { key: 'view_orders', label: 'CRM: View Orders' },
                { key: 'create_order', label: 'CRM: Create Orders' },
                { key: 'view_tickets', label: 'CRM: View Service & Tickets' },
                { key: 'create_ticket', label: 'CRM: Create Tickets' },
                { key: 'view_crm_reports', label: 'CRM: View Reports' },
              ].map((p) => {
                const isChecked = (editUserFormData.permissions || []).includes(p.key);
                return (
                  <label key={p.key} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '12px', color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => {
                        const cur = editUserFormData.permissions || [];
                        if (e.target.checked) {
                          setEditUserFormData({ ...editUserFormData, permissions: [...cur, p.key] });
                        } else {
                          setEditUserFormData({ ...editUserFormData, permissions: cur.filter(k => k !== p.key) });
                        }
                      }}
                    />
                    <span>{p.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12, borderTop: '1px solid #f1f5f9', paddingTop: 14 }}>
            <button
              type="button"
              onClick={() => {
                setIsEditUserModalOpen(false);
                setEditingUser(null);
              }}
              disabled={isSubmitting}
              style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{ padding: '8px 20px', borderRadius: 8, border: 'none', backgroundColor: BRAND, color: '#ffffff', fontWeight: 600, fontSize: '13px', cursor: isSubmitting ? 'not-allowed' : 'pointer', boxShadow: '0 2px 6px rgba(46,111,160,0.25)' }}
            >
              {isSubmitting ? 'Saving Changes...' : 'Save User Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

{/* ── MODAL: DELETE USER CONFIRMATION ── */ }
{
  isDeleteUserModalOpen && userToDelete && (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.65)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 99999,
      padding: '20px'
    }}>
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: 16,
        width: '100%',
        maxWidth: 430,
        padding: 24,
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.25)',
        border: '1px solid #f1f5f9'
      }}>
        <div style={{
          width: 48,
          height: 48,
          borderRadius: '50%',
          backgroundColor: '#fee2e2',
          color: '#dc2626',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px'
        }}>
          <Trash2 size={24} />
        </div>

        <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', textAlign: 'center', margin: 0 }}>
          Delete Company User?
        </h3>
        <p style={{ fontSize: 13, color: '#64748b', textAlign: 'center', margin: '10px 0 20px', lineHeight: 1.5 }}>
          Are you sure you want to permanently delete <strong>{userToDelete.name}</strong> ({userToDelete.email})?
          <br />
          <span style={{ fontSize: 12, color: '#94a3b8', marginTop: 4, display: 'inline-block' }}>
            This user's account will be removed and 1 capacity slot will be freed up for this company.
          </span>
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => {
              setIsDeleteUserModalOpen(false);
              setUserToDelete(null);
            }}
            disabled={isDeletingUser}
            style={{
              flex: 1,
              padding: '9px 16px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDeleteUser}
            disabled={isDeletingUser}
            style={{
              flex: 1,
              padding: '9px 16px',
              borderRadius: 8,
              border: 'none',
              backgroundColor: '#dc2626',
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: isDeletingUser ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 6px rgba(220, 38, 38, 0.3)'
            }}
          >
            {isDeletingUser ? 'Deleting...' : 'Delete User'}
          </button>
        </div>
      </div>
    </div>
  )
}

{/* ── MODAL: RENEW COMPANY SUBSCRIPTION ── */ }
{
  isRenewModalOpen && (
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
  )
}

{/* ── APPROVE RENEWAL MODAL ── */ }
{
  isApproveRenewalModalOpen && selectedRenewalRequest && (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.65)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '16px'
    }}>
      <div style={{ backgroundColor: '#ffffff', borderRadius: 16, width: '100%', maxWidth: '480px', padding: 24, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={22} />
            </div>
            <div>
              <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Approve Renewal Request
              </h3>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                {company.companyName || company.name}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsApproveRenewalModalOpen(false)}
            style={{ border: 'none', backgroundColor: 'transparent', cursor: 'pointer', color: '#94a3b8' }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleApproveRenewal}>
          <div style={{ backgroundColor: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: 4 }}>
              <span style={{ color: '#64748b' }}>Current User Limit:</span>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>{selectedRenewalRequest.currentLimit || company.userLimit || 5} users</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: 4 }}>
              <span style={{ color: '#64748b' }}>Requested Slots:</span>
              <span style={{ fontWeight: 700, color: '#059669' }}>+{selectedRenewalRequest.requestedSlots || 0} users</span>
            </div>
            {selectedRenewalRequest.reason && (
              <div style={{ fontSize: '12px', color: '#475569', marginTop: 8, borderTop: '1px dashed #cbd5e1', paddingTop: 6 }}>
                <strong>Reason:</strong> {selectedRenewalRequest.reason}
              </div>
            )}
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: 6 }}>
              Approved Additional User Slots *
            </label>
            <input
              type="number"
              min="1"
              required
              value={approvedSlotsInput}
              onChange={(e) => setApprovedSlotsInput(Math.max(1, parseInt(e.target.value) || 1))}
              style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', fontWeight: 700, boxSizing: 'border-box' }}
            />
            <div style={{ fontSize: '11.5px', color: '#059669', fontWeight: 600, marginTop: 4 }}>
              New Limit will become: {(selectedRenewalRequest.currentLimit || company.userLimit || 5) + Number(approvedSlotsInput)} users
            </div>
          </div>

          <div style={{ marginBottom: 18 }}>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: 6 }}>
              Super Admin Approval Notes
            </label>
            <textarea
              rows={2}
              value={approvalNotesInput}
              onChange={(e) => setApprovalNotesInput(e.target.value)}
              placeholder="Notes or approval terms..."
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', resize: 'vertical', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              onClick={() => setIsApproveRenewalModalOpen(false)}
              style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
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
                backgroundColor: '#059669',
                color: '#ffffff',
                fontSize: '13px',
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
  )
}

{/* ── REJECT RENEWAL MODAL ── */ }
{
  isRejectRenewalModalOpen && selectedRenewalRequest && (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.65)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '16px'
    }}>
      <div style={{ backgroundColor: '#ffffff', borderRadius: 16, width: '100%', maxWidth: '460px', padding: 24, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <XCircle size={22} />
            </div>
            <div>
              <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Reject Renewal Request
              </h3>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                {company.companyName || company.name}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsRejectRenewalModalOpen(false)}
            style={{ border: 'none', backgroundColor: 'transparent', cursor: 'pointer', color: '#94a3b8' }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleRejectRenewal}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: 6 }}>
              Rejection Reason / Notes for Company Admin *
            </label>
            <textarea
              rows={3}
              required
              value={rejectionNotesInput}
              onChange={(e) => setRejectionNotesInput(e.target.value)}
              placeholder="Explain why this request is being declined..."
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', resize: 'vertical', boxSizing: 'border-box' }}
            />
            <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: 4 }}>
              The existing user limit will remain unchanged.
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              onClick={() => setIsRejectRenewalModalOpen(false)}
              style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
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
                backgroundColor: '#dc2626',
                color: '#ffffff',
                fontSize: '13px',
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
  )
}

{/* ── REQUEST RENEWAL MODAL (COMPANY ADMIN) ── */ }
{
  isRequestRenewalModalOpen && (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.65)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '16px'
    }}>
      <div style={{ backgroundColor: '#ffffff', borderRadius: 16, width: '100%', maxWidth: '480px', padding: 24, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: `${BRAND}18`, color: BRAND, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <RefreshCw size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Request Additional User Slots
              </h3>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                Submit capacity expansion request to Super Admin
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsRequestRenewalModalOpen(false)}
            style={{ border: 'none', backgroundColor: 'transparent', cursor: 'pointer', color: '#94a3b8' }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmitRenewalRequest}>
          <div style={{ backgroundColor: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: 4 }}>
              <span style={{ color: '#64748b' }}>Current User Limit:</span>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>{company.userLimit || 5} users</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px' }}>
              <span style={{ color: '#64748b' }}>Active Users Created:</span>
              <span style={{ fontWeight: 700, color: company.isLimitExhausted ? '#e11d48' : '#059669' }}>
                {company.activeUsersCount || company.userCount || 0} users
              </span>
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: 6 }}>
              Additional User Slots Needed *
            </label>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              {[5, 10, 15, 20].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setRenewalSlotsInput(num)}
                  style={{
                    flex: 1,
                    padding: '6px 0',
                    borderRadius: 6,
                    border: Number(renewalSlotsInput) === num ? `2px solid ${BRAND}` : '1px solid #cbd5e1',
                    backgroundColor: Number(renewalSlotsInput) === num ? `${BRAND}12` : '#ffffff',
                    color: Number(renewalSlotsInput) === num ? BRAND : '#334155',
                    fontWeight: 700,
                    fontSize: '12.5px',
                    cursor: 'pointer'
                  }}
                >
                  +{num}
                </button>
              ))}
            </div>
            <input
              type="number"
              min="1"
              required
              value={renewalSlotsInput}
              onChange={(e) => setRenewalSlotsInput(Math.max(1, parseInt(e.target.value) || 1))}
              style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', fontWeight: 700, boxSizing: 'border-box' }}
            />
            <div style={{ fontSize: '11.5px', color: '#059669', fontWeight: 600, marginTop: 4 }}>
              Proposed New Limit: {(company.userLimit || 5) + Number(renewalSlotsInput || 0)} users
            </div>
          </div>

          <div style={{ marginBottom: 18 }}>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: 6 }}>
              Reason / Business Need *
            </label>
            <textarea
              rows={3}
              required
              value={renewalReasonInput}
              onChange={(e) => setRenewalReasonInput(e.target.value)}
              placeholder="e.g., Hiring 5 new team members for customer support division"
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', resize: 'vertical', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              onClick={() => setIsRequestRenewalModalOpen(false)}
              style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingRenewalRequest}
              style={{
                padding: '8px 20px',
                borderRadius: 8,
                border: 'none',
                backgroundColor: BRAND,
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {isSubmittingRenewalRequest ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

{/* ── ADJUST USER LIMIT MODAL (SUPER ADMIN) ── */ }
{
  isAdjustLimitModalOpen && (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.65)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '16px'
    }}>
      <div style={{ backgroundColor: '#ffffff', borderRadius: 16, width: '100%', maxWidth: '440px', padding: 24, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: `${BRAND}18`, color: BRAND, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Users size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Adjust User Limit
              </h3>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                {company.name} ({company.companyCode || ''})
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsAdjustLimitModalOpen(false)}
            style={{ border: 'none', backgroundColor: 'transparent', cursor: 'pointer', color: '#94a3b8' }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleAdjustLimitSubmit}>
          <div style={{ backgroundColor: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: 4 }}>
              <span style={{ color: '#64748b' }}>Current Limit:</span>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>{company.userLimit || 5} slots</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px' }}>
              <span style={{ color: '#64748b' }}>Currently Assigned:</span>
              <span style={{ fontWeight: 700, color: company.isLimitExhausted ? '#e11d48' : '#059669' }}>
                {company.activeUsersCount || company.userCount || users.length || 0} users
              </span>
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: 6 }}>
              Set New Capacity (User Slots) *
            </label>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              {[5, 10, 20, 50].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setNewLimitInput(val)}
                  style={{
                    flex: 1,
                    padding: '6px 0',
                    borderRadius: 6,
                    border: Number(newLimitInput) === val ? `2px solid ${BRAND}` : '1px solid #cbd5e1',
                    backgroundColor: Number(newLimitInput) === val ? `${BRAND}12` : '#ffffff',
                    color: Number(newLimitInput) === val ? BRAND : '#334155',
                    fontWeight: 700,
                    fontSize: '12.5px',
                    cursor: 'pointer'
                  }}
                >
                  {val}
                </button>
              ))}
            </div>
            <input
              type="number"
              min="1"
              required
              value={newLimitInput}
              onChange={(e) => setNewLimitInput(Math.max(1, parseInt(e.target.value) || 1))}
              style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '15px', fontWeight: 700, boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              onClick={() => setIsAdjustLimitModalOpen(false)}
              style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isAdjustingLimit}
              style={{
                padding: '8px 20px',
                borderRadius: 8,
                border: 'none',
                backgroundColor: BRAND,
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {isAdjustingLimit ? 'Updating...' : 'Save New Limit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

{/* ── EDIT COMPANY PROFILE MODAL ── */ }
{
  isEditCompanyModalOpen && (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.65)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '16px'
    }}>
      <div style={{ backgroundColor: '#ffffff', borderRadius: 16, width: '100%', maxWidth: '520px', maxHeight: '90vh', overflowY: 'auto', padding: 24, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: `${BRAND}18`, color: BRAND, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Building2 size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Edit Company Profile
              </h3>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                Update contact details & location
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsEditCompanyModalOpen(false)}
            style={{ border: 'none', backgroundColor: 'transparent', cursor: 'pointer', color: '#94a3b8' }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleUpdateCompanySubmit}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                Company Name *
              </label>
              <input
                type="text"
                required
                value={editCompanyForm.name}
                onChange={(e) => setEditCompanyForm({ ...editCompanyForm, name: e.target.value })}
                style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                Mobile Number
              </label>
              <input
                type="text"
                value={editCompanyForm.mobile}
                onChange={(e) => setEditCompanyForm({ ...editCompanyForm, mobile: e.target.value })}
                style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                Address Line
              </label>
              <input
                type="text"
                value={editCompanyForm.addressLine1}
                onChange={(e) => setEditCompanyForm({ ...editCompanyForm, addressLine1: e.target.value })}
                placeholder="Street, Building, Area"
                style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  City
                </label>
                <input
                  type="text"
                  value={editCompanyForm.city}
                  onChange={(e) => setEditCompanyForm({ ...editCompanyForm, city: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  State
                </label>
                <input
                  type="text"
                  value={editCompanyForm.state}
                  onChange={(e) => setEditCompanyForm({ ...editCompanyForm, state: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Postal Code
                </label>
                <input
                  type="text"
                  value={editCompanyForm.postalCode}
                  onChange={(e) => setEditCompanyForm({ ...editCompanyForm, postalCode: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Country
                </label>
                <input
                  type="text"
                  value={editCompanyForm.country}
                  onChange={(e) => setEditCompanyForm({ ...editCompanyForm, country: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button
              type="button"
              onClick={() => setIsEditCompanyModalOpen(false)}
              style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUpdatingCompany}
              style={{
                padding: '8px 20px',
                borderRadius: 8,
                border: 'none',
                backgroundColor: BRAND,
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {isUpdatingCompany ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
    </div >
  );
};

export default CompanyDetails;
