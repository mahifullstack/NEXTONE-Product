import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users, UserPlus, Search, Filter, Edit3, Trash2, Check, X, Eye, EyeOff,
  Shield, ShieldAlert, ShieldCheck, Building, Award, RefreshCw, Key,
  Lock, CheckCircle2, AlertTriangle, ChevronDown, UserCheck, UserX,
  Sparkles, Mail, Phone, Calendar, ArrowUpDown, Clock, XCircle, Layers
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { userApi, departmentApi, authApi, companyApi } from '../../utils/api.js';

const BRAND = '#2E6FA0';
const BRAND_HOVER = '#245a84';
const BRAND_LIGHT = '#eef5fa';

// Available Task & Admin action permissions for fine-grained delegation
const AVAILABLE_PERMISSIONS = [
  { key: 'view_task', label: 'View Tasks', category: 'Task Operations' },
  { key: 'create_task', label: 'Create Tasks', category: 'Task Operations' },
  { key: 'assign_task', label: 'Assign Tasks to Others', category: 'Task Operations' },
  { key: 'edit_task', label: 'Edit Task Deliverables', category: 'Task Operations' },
  { key: 'change_status', label: 'Change Task Status', category: 'Task Operations' },
  { key: 'complete_task', label: 'Mark Task Completed', category: 'Task Operations' },
  { key: 'cancel_task', label: 'Cancel Tasks', category: 'Task Operations' },
  { key: 'view_doer_score', label: 'View Doer Scores', category: 'Analytics' },
  { key: 'view_task_reports', label: 'View Task Reports', category: 'Analytics' },
  { key: 'manage_task_settings', label: 'Manage Task Settings', category: 'Administration' },
  { key: 'manage_frequency', label: 'Manage Frequencies', category: 'Administration' },
  { key: 'manage_holidays', label: 'Manage Holiday Calendar', category: 'Administration' },
  { key: 'manage_weekly_off', label: 'Manage Weekly Offs', category: 'Administration' },
  { key: 'manage_users', label: 'Manage User Directory', category: 'Administration' },
];

export const UserManagement = () => {
  const {
    currentUser,
    users = [],
    departments = [],
    designations = [],
    fetchUsersList,
    fetchRolesData,
    addToast,
    refreshData,
    activeCompanyContext,
  } = useTaskContext();

  const roleName = (currentUser?.roleName || currentUser?.role || currentUser?.backendRole || 'user').toLowerCase();
  const isSuperAdmin = roleName === 'super_admin' || roleName === 'super admin' || roleName === 'superadmin' || currentUser?.backendRole === 'super_admin';
  const isAdmin = isSuperAdmin || roleName === 'admin' || currentUser?.backendRole === 'admin';

  // Live state of company's user creation permission directly from backend
  const [liveCompanyPermission, setLiveCompanyPermission] = useState(null);

  const checkCompanyPermission = useCallback(async () => {
    try {
      const meRes = await authApi.getMe();
      if (meRes?.success && meRes.data) {
        const comp = meRes.data.company;
        const allowed = Boolean(comp?.allowCompanyUserCreation);
        setLiveCompanyPermission(allowed);
      }
    } catch (e) {
      // ignore
    }
  }, []);

  useEffect(() => {
    checkCompanyPermission();
  }, [checkCompanyPermission]);

  const canCompanyCreateUser = isSuperAdmin || 
    (liveCompanyPermission !== null
      ? liveCompanyPermission
      : Boolean(currentUser?.company?.allowCompanyUserCreation || currentUser?.allowCompanyUserCreation));

  // Local state
  // Local state - initialize with context users if already loaded to eliminate any first-render empty blink
  const [userList, setUserList] = useState(() => (Array.isArray(users) && users.length > 0 ? users : []));
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const [activeUser, setActiveUser] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localDepartments, setLocalDepartments] = useState([]);
  const [companiesList, setCompaniesList] = useState([]);
  const [formError, setFormError] = useState('');

  // Quick Add Department Modal inside User Management
  const [isQuickDeptModalOpen, setIsQuickDeptModalOpen] = useState(false);
  const [quickDeptName, setQuickDeptName] = useState('');
  const [quickDeptCode, setQuickDeptCode] = useState('');
  const [quickDeptError, setQuickDeptError] = useState('');
  const [isQuickDeptSubmitting, setIsQuickDeptSubmitting] = useState(false);

  const handleCreateQuickDept = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!quickDeptName.trim()) {
      setQuickDeptError('Department Name is required');
      return;
    }
    setIsQuickDeptSubmitting(true);
    setQuickDeptError('');
    try {
      const code = (quickDeptCode.trim() || quickDeptName.trim().slice(0, 4)).toUpperCase();
      const res = await departmentApi.createDepartment({
        departmentName: quickDeptName.trim(),
        name: quickDeptName.trim(),
        departmentCode: code,
      });
      if (res?.success && res.data) {
        const newDept = res.data;
        const newId = (newDept._id || newDept.id).toString();
        setLocalDepartments(prev => [...prev, newDept]);
        setFormData(prev => {
          const cur = (prev.departmentIds || []).map(id => id.toString());
          return {
            ...prev,
            departmentIds: cur.includes(newId) ? cur : [...cur, newId],
            department: prev.department || newId,
          };
        });
        addToast?.(`Department "${quickDeptName.trim()}" created & selected!`, 'success');
        setIsQuickDeptModalOpen(false);
        setQuickDeptName('');
        setQuickDeptCode('');
      } else {
        setQuickDeptError(res?.message || 'Failed to create department');
      }
    } catch (err) {
      setQuickDeptError(err.message || 'Error creating department');
    } finally {
      setIsQuickDeptSubmitting(false);
    }
  };

  // Form State
  const initialFormState = {
    name: '',
    email: '',
    password: '',
    role: 'sales_executive',
    department: '',
    departmentIds: [],
    isHod: false,
    mobile: '',
    isActive: true,
    validUntil: '',
    permissions: ['view_task', 'change_status', 'complete_task', 'view_doer_score']
  };
  const [formData, setFormData] = useState(initialFormState);

  // Sync users prop when context updates
  useEffect(() => {
    if (Array.isArray(users) && users.length > 0) {
      setUserList(users);
    }
  }, [users]);

  // Load users from backend safely without blinking or clearing current list
  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      if (fetchUsersList) {
        const data = await fetchUsersList();
        if (Array.isArray(data) && data.length > 0) {
          setUserList(data);
          return;
        }
      }
      const res = await userApi.getUsers();
      if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
        setUserList(res.data);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Run initial load once on mount
  useEffect(() => {
    loadUsers();
    if (fetchRolesData) fetchRolesData();
    departmentApi.getDepartments()
      .then(res => {
        if (res?.success && Array.isArray(res.data)) {
          setLocalDepartments(res.data);
        }
      })
      .catch(err => console.error('Error fetching departments in UserManagement:', err));

    companyApi.getCompanies()
      .then(res => {
        if (res?.success && Array.isArray(res.data)) {
          setCompaniesList(res.data);
        }
      })
      .catch(() => {});
  }, []);

  // Effective departments list fallback
  const effectiveDepartments = useMemo(() => {
    if (Array.isArray(departments) && departments.length > 0) return departments;
    if (Array.isArray(localDepartments) && localDepartments.length > 0) return localDepartments;
    return [];
  }, [departments, localDepartments]);

  // Helper to extract department name
  const getDepartmentName = useCallback((dept) => {
    if (!dept) return '—';
    if (typeof dept === 'object') {
      if (dept.departmentName) return dept.departmentName;
      if (dept.name) return dept.name;
    }
    const deptId = typeof dept === 'object' ? (dept._id || dept.id) : dept;
    const found = effectiveDepartments.find(d => (d._id || d.id) === deptId);
    return found ? (found.departmentName || found.name) : '—';
  }, [effectiveDepartments]);

  // Effective users list: always fall back to context users if userList is empty so data never flickers/blinks
  const effectiveUserList = useMemo(() => {
    if (Array.isArray(userList) && userList.length > 0) return userList;
    if (Array.isArray(users) && users.length > 0) return users;
    return [];
  }, [userList, users]);

  // Stats
  const stats = useMemo(() => {
    const total = effectiveUserList.length;
    const active = effectiveUserList.filter(u => u.isActive !== false).length;
    const inactive = total - active;
    const superAdmins = effectiveUserList.filter(u => (u.role || '').toLowerCase() === 'super_admin').length;
    const admins = effectiveUserList.filter(u => (u.role || '').toLowerCase() === 'admin').length;
    const managers = effectiveUserList.filter(u => ['manager', 'sales_manager'].includes((u.role || '').toLowerCase())).length;
    const employees = effectiveUserList.filter(u => ['employee', 'sales_executive'].includes((u.role || '').toLowerCase())).length;
    return { total, active, inactive, superAdmins, admins, managers, employees };
  }, [effectiveUserList]);

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return effectiveUserList.filter(u => {
      const uRole = (u.role || u.backendRole || '').toLowerCase();
      const uName = (u.name || '').toLowerCase();
      const uEmail = (u.email || '').toLowerCase();
      const q = searchQuery.toLowerCase().trim();

      if (q && !uName.includes(q) && !uEmail.includes(q)) return false;

      if (roleFilter !== 'all') {
        if (roleFilter === 'super_admin' && uRole !== 'super_admin') return false;
        if (roleFilter === 'admin' && uRole !== 'admin') return false;
        if (roleFilter === 'manager' && !['manager', 'sales_manager'].includes(uRole)) return false;
        if (roleFilter === 'employee' && !['employee', 'sales_executive'].includes(uRole)) return false;
      }

      if (deptFilter !== 'all') {
        const uDeptIds = Array.isArray(u.departmentIds)
          ? u.departmentIds.map(d => (d?._id || d?.id || d).toString())
          : [];
        const uDeptId = (u.department?._id || u.department?.id || (typeof u.department === 'string' ? u.department : '')).toString();
        if (!uDeptIds.includes(deptFilter) && uDeptId !== deptFilter) return false;
      }

      if (statusFilter !== 'all') {
        const isAct = u.isActive !== false;
        if (statusFilter === 'active' && !isAct) return false;
        if (statusFilter === 'inactive' && isAct) return false;
      }

      return true;
    });
  }, [effectiveUserList, searchQuery, roleFilter, deptFilter, statusFilter]);

  // Generate random secure password
  const generatePassword = () => {
    const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*';
    let pass = '';
    for (let i = 0; i < 12; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData(prev => ({ ...prev, password: pass }));
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    if (!canCompanyCreateUser) {
      addToast?.('Permission Restricted: This company cannot create users. Company users must be created exclusively by Super Admin.', 'error');
      return;
    }
    setFormError('');
    setShowPassword(false);
    setFormData({
      ...initialFormState,
      name: '',
      email: '',
      mobile: '',
      password: '',
      role: 'employee',
      company: activeCompanyContext?._id || activeCompanyContext?.id || (companiesList[0]?._id || ''),
      department: '',
      departmentIds: [],
      isHod: false,
      validUntil: '',
    });
    setIsCreateModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (u) => {
    setFormError('');
    setShowPassword(false);
    setActiveUser(u);
    const r = (u.backendRole || u.role || 'sales_executive').toLowerCase();
    const normalizedRole = (r === 'employee') ? 'sales_executive' : (r === 'manager') ? 'sales_manager' : r;
    const deptIds = Array.isArray(u.departmentIds) && u.departmentIds.length > 0
      ? u.departmentIds.map(d => (d?._id || d?.id || d).toString())
      : (u.department ? [(u.department?._id || u.department?.id || u.department).toString()] : []);

    setFormData({
      name: u.name || '',
      email: u.email || '',
      password: '',
      role: normalizedRole,
      department: deptIds[0] || '',
      departmentIds: deptIds,
      isHod: Boolean(u.isHod),
      mobile: u.mobile || '',
      isActive: u.isActive !== false,
      validUntil: u.validUntil ? u.validUntil.split('T')[0] : '',
      permissions: Array.isArray(u.permissions) ? u.permissions : []
    });
    setIsEditModalOpen(true);
  };

  // Open View Modal
  const handleOpenViewModal = (u) => {
    setActiveUser(u);
    setIsViewModalOpen(true);
  };

  // Open Delete Modal
  const handleOpenDeleteModal = (u) => {
    setActiveUser(u);
    setIsDeleteModalOpen(true);
  };

  // Permission Checkbox Toggle helper
  const handlePermissionToggle = (permKey) => {
    setFormData(prev => {
      const perms = prev.permissions || [];
      if (perms.includes(permKey)) {
        return { ...prev, permissions: perms.filter(p => p !== permKey) };
      } else {
        return { ...prev, permissions: [...perms, permKey] };
      }
    });
  };

  const handleSelectAllPermissions = () => {
    setFormData(prev => ({
      ...prev,
      permissions: AVAILABLE_PERMISSIONS.map(p => p.key)
    }));
  };

  const handleClearPermissions = () => {
    setFormData(prev => ({
      ...prev,
      permissions: []
    }));
  };

  // Submit Create User
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.name.trim()) {
      setFormError('Please enter user full name');
      return;
    }
    if (!formData.email.trim()) {
      setFormError('Please enter a valid email address');
      return;
    }
    if (!formData.password || formData.password.length < 6) {
      setFormError('Password must be at least 6 characters long');
      return;
    }

    // Normalize role for backend enum compatibility
    let targetRole = (formData.role || 'employee').toLowerCase();
    if (targetRole === 'employee') targetRole = 'sales_executive';
    if (targetRole === 'manager') targetRole = 'sales_manager';

    const targetCompanyId = formData.company || activeCompanyContext?._id || activeCompanyContext?.id || (currentUser?.company?._id || currentUser?.company) || null;

    setIsSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        role: targetRole,
        company: targetCompanyId,
        companyId: targetCompanyId,
        department: (formData.departmentIds && formData.departmentIds.length > 0) ? formData.departmentIds[0] : (formData.department || null),
        departmentIds: formData.departmentIds || [],
        isHod: Boolean(formData.isHod),
        mobile: formData.mobile ? formData.mobile.trim() : null,
        isActive: formData.isActive !== false,
        validUntil: formData.validUntil ? formData.validUntil : null,
        permissions: formData.permissions || ['view_task', 'change_status', 'complete_task', 'view_doer_score']
      };

      let res;
      if (targetCompanyId) {
        res = await companyApi.createCompanyUser(targetCompanyId, payload);
      } else {
        res = await userApi.createUser(payload);
      }

      if (res?.success) {
        const msg = isSuperAdmin
          ? `User "${formData.name}" created successfully!`
          : `User "${formData.name}" created! Awaiting Super Admin approval before user can log in.`;
        addToast?.(msg, 'success');
        setIsCreateModalOpen(false);
        loadUsers();
        if (refreshData) refreshData();
      } else {
        setFormError(res?.message || 'Failed to create user');
      }
    } catch (err) {
      setFormError(err.message || 'Error communicating with server');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Edit User
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!activeUser?._id && !activeUser?.id) return;
    const userId = activeUser._id || activeUser.id;

    if (!formData.name.trim()) {
      setFormError('Please enter user full name');
      return;
    }
    if (!formData.email.trim()) {
      setFormError('Please enter a valid email address');
      return;
    }

    // Normalize role for backend enum compatibility
    let targetRole = formData.role || activeUser?.backendRole || activeUser?.role || 'sales_executive';
    if (targetRole === 'employee') targetRole = 'sales_executive';
    if (targetRole === 'manager') targetRole = 'sales_manager';

    setIsSubmitting(true);
    try {
      const payload = {
        name: formData.name,
        email: formData.email,
        role: targetRole,
        department: (formData.departmentIds && formData.departmentIds.length > 0) ? formData.departmentIds[0] : (formData.department || null),
        departmentIds: formData.departmentIds || [],
        isHod: Boolean(formData.isHod),
        mobile: formData.mobile || null,
        isActive: formData.isActive,
        validUntil: formData.validUntil ? formData.validUntil : null,
        permissions: formData.permissions
      };
      if (formData.password && formData.password.trim().length >= 6) {
        payload.password = formData.password.trim();
      }

      const res = await userApi.updateUser(userId, payload);
      if (res?.success) {
        addToast?.(`User ${formData.name} updated successfully!`, 'success');
        setIsEditModalOpen(false);
        loadUsers();
        if (refreshData) refreshData();
      } else {
        setFormError(res?.message || 'Failed to update user');
      }
    } catch (err) {
      setFormError(err.message || 'Error updating user');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Approve user (Super Admin only)
  const handleApproveUser = async (user) => {
    if (!isSuperAdmin) {
      addToast?.('Only Super Admin can approve users', 'error');
      return;
    }
    const userId = user._id || user.id;
    try {
      const res = await userApi.approveUser(userId);
      if (res?.success) {
        addToast?.(res.message || `User "${user.name}" approved successfully!`, 'success');
        setUserList(prev => prev.map(u => (u._id === userId || u.id === userId) ? { ...u, approvalStatus: 'Approved', isActive: true } : u));
        if (refreshData) refreshData();
      } else {
        addToast?.(res?.message || 'Failed to approve user', 'error');
      }
    } catch (err) {
      addToast?.(err.message || 'Error approving user', 'error');
    }
  };

  // Reject user (Super Admin only)
  const handleRejectUser = async (user) => {
    if (!isSuperAdmin) {
      addToast?.('Only Super Admin can reject users', 'error');
      return;
    }
    const userId = user._id || user.id;
    try {
      const res = await userApi.rejectUser(userId, 'Declined by Super Administrator');
      if (res?.success) {
        addToast?.(res.message || `User "${user.name}" registration was rejected.`, 'info');
        setUserList(prev => prev.map(u => (u._id === userId || u.id === userId) ? { ...u, approvalStatus: 'Rejected', isActive: false } : u));
        if (refreshData) refreshData();
      } else {
        addToast?.(res?.message || 'Failed to reject user', 'error');
      }
    } catch (err) {
      addToast?.(err.message || 'Error rejecting user', 'error');
    }
  };

  // Quick Toggle Active/Inactive
  const handleToggleStatus = async (user) => {
    if (!isSuperAdmin) {
      addToast?.('Forbidden: Only Super Administrator can activate or deactivate accounts.', 'warning');
      return;
    }
    if (user.approvalStatus === 'Pending Approval') {
      addToast?.('This user is pending approval. Please approve the account first.', 'warning');
      return;
    }
    const userId = user._id || user.id;
    const newStatus = !(user.isActive !== false);

    // Prevent deactivating own account or primary Super Admin
    if (user.role === 'super_admin' && (currentUser?.id === userId || currentUser?._id === userId)) {
      addToast?.('You cannot deactivate your own Super Admin account', 'warning');
      return;
    }

    try {
      const res = await userApi.updateUser(userId, { isActive: newStatus });
      if (res?.success) {
        addToast?.(`User ${user.name} is now ${newStatus ? 'Active' : 'Inactive'}`, 'success');
        setUserList(prev => prev.map(u => (u._id === userId || u.id === userId) ? { ...u, isActive: newStatus } : u));
      } else {
        addToast?.(res?.message || 'Failed to update status', 'error');
      }
    } catch (err) {
      addToast?.('Error toggling user status', 'error');
    }
  };

  // Delete User Confirmation
  const handleDeleteConfirm = async () => {
    if (!activeUser?._id && !activeUser?.id) return;
    const userId = activeUser._id || activeUser.id;

    if (activeUser.role === 'super_admin') {
      addToast?.('Super Administrator accounts cannot be deleted', 'error');
      setIsDeleteModalOpen(false);
      return;
    }

    if (userId === currentUser?.id || userId === currentUser?._id) {
      addToast?.('You cannot delete your own account', 'error');
      setIsDeleteModalOpen(false);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await userApi.deleteUser(userId);
      if (res?.success) {
        addToast?.(`User ${activeUser.name} deleted successfully`, 'success');
        setIsDeleteModalOpen(false);
        setUserList(prev => prev.filter(u => u._id !== userId && u.id !== userId));
      } else {
        addToast?.(res?.message || 'Failed to delete user', 'error');
      }
    } catch (err) {
      addToast?.('Error deleting user', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Role Badge Helper
  const renderRoleBadge = (role) => {
    const r = (role || 'employee').toLowerCase();
    if (r === 'super_admin') {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          padding: '3px 9px',
          borderRadius: 99,
          fontSize: 11,
          fontWeight: 800,
          backgroundColor: '#f5f3ff',
          color: '#7c3aed',
          border: '1px solid #ddd6fe'
        }}>
          <ShieldAlert size={12} />
          Super Admin
        </span>
      );
    }
    if (r === 'admin') {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          padding: '3px 9px',
          borderRadius: 99,
          fontSize: 11,
          fontWeight: 800,
          backgroundColor: '#eff6ff',
          color: '#2563eb',
          border: '1px solid #bfdbfe'
        }}>
          <ShieldCheck size={12} />
          Admin
        </span>
      );
    }
    if (r === 'manager' || r === 'sales_manager') {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          padding: '3px 9px',
          borderRadius: 99,
          fontSize: 11,
          fontWeight: 800,
          backgroundColor: '#fffbeb',
          color: '#d97706',
          border: '1px solid #fde68a'
        }}>
          <Award size={12} />
          Manager
        </span>
      );
    }
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '3px 9px',
        borderRadius: 99,
        fontSize: 11,
        fontWeight: 700,
        backgroundColor: '#f1f5f9',
        color: '#475569',
        border: '1px solid #e2e8f0'
      }}>
        <Users size={12} />
        Employee
      </span>
    );
  };

  return (
    <div style={{ maxWidth: 1380, margin: '0 auto', padding: '24px 20px 60px' }}>
      
      {/* ── Top Header Banner ── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 16,
        marginBottom: 24,
        background: '#ffffff',
        padding: '20px 24px',
        borderRadius: 16,
        border: '1px solid #e2e8f0',
        boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: BRAND_LIGHT,
              color: BRAND,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Users size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
                User Directory & Access Control
              </h1>
              <p style={{ fontSize: 13, color: '#64748b', margin: '3px 0 0', fontWeight: 500 }}>
                Super Admin management of employees, credentials, roles, and modular permissions
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => {
              loadUsers();
              checkCompanyPermission();
              if (refreshData) refreshData();
            }}
            disabled={isLoading}
            style={{
              padding: '9px 14px',
              borderRadius: 10,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#334155',
              fontSize: 13,
              fontWeight: 600,
              cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.15s'
            }}
            title="Refresh user data"
          >
            <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>

          {isSuperAdmin ? (
            <button
              type="button"
              onClick={handleOpenCreateModal}
              style={{
                padding: '9px 18px',
                borderRadius: 10,
                border: 'none',
                backgroundColor: BRAND,
                color: '#ffffff',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 3px 12px rgba(46,111,160,0.28)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = BRAND_HOVER}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = BRAND}
            >
              <UserPlus size={16} />
              <span>Create New User</span>
            </button>
          ) : canCompanyCreateUser ? (
            <button
              type="button"
              onClick={handleOpenCreateModal}
              style={{
                padding: '9px 18px',
                borderRadius: 10,
                border: 'none',
                backgroundColor: BRAND,
                color: '#ffffff',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 3px 12px rgba(46,111,160,0.28)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = BRAND_HOVER}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = BRAND}
            >
              <UserPlus size={16} />
              <span>Create New User</span>
            </button>
          ) : (
            <div
              style={{
                padding: '8px 14px',
                borderRadius: 8,
                backgroundColor: '#fffbeb',
                border: '1px solid #fde68a',
                color: '#92400e',
                fontSize: 12,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6
              }}
              title="Super Admin has not permitted this company to create users. Contact Super Admin to add users."
            >
              <ShieldAlert size={15} color="#d97706" />
              <span>User Creation Restricted (Contact Super Admin)</span>
            </div>
          )}
        </div>
      </div>

      {/* ── Key Metrics Cards ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 16,
        marginBottom: 24
      }}>
        <div style={{
          background: '#ffffff',
          borderRadius: 14,
          padding: '16px 20px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
          display: 'flex',
          alignItems: 'center',
          gap: 14
        }}>
          <div style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: '#eef5fa',
            color: BRAND,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Users size={22} />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Total Users
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
              {stats.total}
            </div>
          </div>
        </div>

        <div style={{
          background: '#ffffff',
          borderRadius: 14,
          padding: '16px 20px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
          display: 'flex',
          alignItems: 'center',
          gap: 14
        }}>
          <div style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: '#ecfdf5',
            color: '#10b981',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <UserCheck size={22} />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Active Accounts
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
              {stats.active}
            </div>
          </div>
        </div>

        <div style={{
          background: '#ffffff',
          borderRadius: 14,
          padding: '16px 20px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
          display: 'flex',
          alignItems: 'center',
          gap: 14
        }}>
          <div style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: '#fff1f2',
            color: '#f43f5e',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <UserX size={22} />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Suspended / Inactive
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
              {stats.inactive}
            </div>
          </div>
        </div>

        <div style={{
          background: '#ffffff',
          borderRadius: 14,
          padding: '16px 20px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
          display: 'flex',
          alignItems: 'center',
          gap: 14
        }}>
          <div style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: '#f5f3ff',
            color: '#7c3aed',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <ShieldAlert size={22} />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Admins & Leadership
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
              {stats.superAdmins + stats.admins} <span style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8' }}>({stats.superAdmins} SA)</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Filters & Search Toolbar (Single Clean Line) ── */}
      <div style={{
        background: '#ffffff',
        padding: '10px 16px',
        borderRadius: 12,
        border: '1px solid #e2e8f0',
        marginBottom: 20,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        flexWrap: 'nowrap',
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
      }}>
        {/* Search */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: '#f8fafc',
          border: '1px solid #cbd5e1',
          borderRadius: 8,
          padding: '0 12px',
          height: 38,
          flex: 1,
          minWidth: 220,
          boxSizing: 'border-box'
        }}>
          <Search size={16} color="#64748b" style={{ flexShrink: 0 }} />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by name, email or code..."
            style={{
              border: 'none',
              background: 'transparent',
              outline: 'none',
              fontSize: 13,
              width: '100%',
              color: '#0f172a'
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center' }}
            >
              <X size={14} color="#94a3b8" />
            </button>
          )}
        </div>

        {/* Filters Group - strictly 1 horizontal line */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, flexWrap: 'nowrap' }}>
          {/* Department Filter */}
          <select
            value={deptFilter}
            onChange={e => setDeptFilter(e.target.value)}
            style={{
              height: 38,
              padding: '0 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 13,
              fontWeight: 500,
              color: '#334155',
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            <option value="all">All Departments</option>
            {effectiveDepartments.map(d => (
              <option key={d._id || d.id} value={d._id || d.id}>
                {d.departmentName || d.name}
              </option>
            ))}
          </select>

          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value)}
            style={{
              height: 38,
              padding: '0 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 13,
              fontWeight: 500,
              color: '#334155',
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            <option value="all">All Roles</option>
            <option value="super_admin">Super Admin</option>
            <option value="admin">Admin</option>
            <option value="manager">Manager</option>
            <option value="employee">Employee</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{
              height: 38,
              padding: '0 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: 13,
              fontWeight: 500,
              color: '#334155',
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>

          {/* Reset Filters Button (only shows when filters are active) */}
          {(searchQuery || deptFilter !== 'all' || roleFilter !== 'all' || statusFilter !== 'all') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setDeptFilter('all');
                setRoleFilter('all');
                setStatusFilter('all');
              }}
              style={{
                height: 38,
                padding: '0 12px',
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                color: '#64748b',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5
              }}
              title="Reset all filters"
            >
              <X size={14} color="#64748b" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* ── Users Data Table ── */}
      <div style={{
        background: '#ffffff',
        borderRadius: 16,
        border: '1px solid #e2e8f0',
        overflow: 'hidden',
        boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '14px 18px', fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>User / Employee</th>
                <th style={{ padding: '14px 18px', fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Role</th>
                <th style={{ padding: '14px 18px', fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Department</th>
                <th style={{ padding: '14px 18px', fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</th>
                <th style={{ padding: '14px 18px', fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Account Validity</th>
                <th style={{ padding: '14px 18px', fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '48px 20px', textAlign: 'center', color: '#94a3b8' }}>
                    <Users size={36} color="#cbd5e1" style={{ margin: '0 auto 12px' }} />
                    <div style={{ fontSize: 15, fontWeight: 600, color: '#475569' }}>No users found matching your filters</div>
                    <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>Try clearing search keywords or role filters</div>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u, idx) => {
                  const uId = u._id || u.id;
                  const isCurrent = uId === currentUser?._id || uId === currentUser?.id;
                  const isUserSuperAdmin = (u.role || '').toLowerCase() === 'super_admin';
                  const isActive = u.isActive !== false;

                  return (
                    <tr
                      key={uId || idx}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        transition: 'background-color 0.12s ease'
                      }}
                      onMouseEnter={e => e.currentTarget.style.backgroundColor = '#fbfcfe'}
                      onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      {/* Name & Email */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{
                            width: 36,
                            height: 36,
                            borderRadius: '50%',
                            backgroundColor: isUserSuperAdmin ? '#7c3aed' : BRAND,
                            color: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 13,
                            fontWeight: 800,
                            flexShrink: 0
                          }}>
                            {u.name ? u.name[0].toUpperCase() : 'U'}
                          </div>
                          <div>
                            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span>{u.name}</span>
                              {(() => {
                                const uId = (u._id || u.id || '').toString();
                                const isUserHod = Boolean(u.isHod) || effectiveDepartments.some(d => {
                                  const hodId = (d.hodId?._id || d.hodId || d.hod?._id || d.hod || '').toString();
                                  return hodId && hodId === uId;
                                });
                                return isUserHod ? (
                                  <span style={{
                                    fontSize: 10,
                                    fontWeight: 700,
                                    backgroundColor: '#fef3c7',
                                    color: '#b45309',
                                    border: '1px solid #fde68a',
                                    padding: '1px 6px',
                                    borderRadius: 4
                                  }} title="Head of Department">
                                    HOD
                                  </span>
                                ) : null;
                              })()}
                              {isCurrent && (
                                <span style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  backgroundColor: '#dbeafe',
                                  color: '#1d4ed8',
                                  padding: '1px 6px',
                                  borderRadius: 4
                                }}>
                                  You
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                              <Mail size={11} color="#94a3b8" />
                              <span>{u.email}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td style={{ padding: '14px 18px' }}>
                        {renderRoleBadge(u.role)}
                      </td>

                      {/* Department */}
                      <td style={{ padding: '14px 18px' }}>
                        {(() => {
                          const assignedDeptIds = Array.isArray(u.departmentIds) && u.departmentIds.length > 0
                            ? u.departmentIds
                            : (u.department ? [u.department] : []);

                          if (assignedDeptIds.length === 0) {
                            return <span style={{ fontSize: 12, color: '#94a3b8' }}>—</span>;
                          }

                          return (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                              {assignedDeptIds.map((dept, dIdx) => {
                                const dName = getDepartmentName(dept);
                                return (
                                  <span
                                    key={dIdx}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 4,
                                      padding: '2px 8px',
                                      borderRadius: 6,
                                      backgroundColor: '#eff6ff',
                                      border: '1px solid #dbeafe',
                                      fontSize: 11.5,
                                      fontWeight: 600,
                                      color: '#1d4ed8'
                                    }}
                                  >
                                    <Building size={11} color="#3b82f6" />
                                    <span>{dName}</span>
                                  </span>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Status */}
                      <td style={{ padding: '14px 18px' }}>
                        {u.approvalStatus === 'Pending Approval' ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start' }}>
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              padding: '4px 10px',
                              borderRadius: 99,
                              fontSize: 11.5,
                              fontWeight: 700,
                              border: '1px solid #fde68a',
                              backgroundColor: '#fffbeb',
                              color: '#b45309',
                            }}>
                              <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#d97706' }} />
                              <span>{isSuperAdmin ? 'Pending Approval' : 'Pending Super Admin Approval'}</span>
                            </span>

                            {isSuperAdmin && (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                <button
                                  type="button"
                                  onClick={() => handleApproveUser(u)}
                                  title="Approve User (Super Admin only)"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 3,
                                    padding: '3px 8px',
                                    borderRadius: 6,
                                    border: '1px solid #86efac',
                                    backgroundColor: '#dcfce7',
                                    color: '#15803d',
                                    fontSize: 11,
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                >
                                  <Check size={12} /> Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRejectUser(u)}
                                  title="Reject User (Super Admin only)"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 3,
                                    padding: '3px 8px',
                                    borderRadius: 6,
                                    border: '1px solid #fca5a5',
                                    backgroundColor: '#fee2e2',
                                    color: '#b91c1c',
                                    fontSize: 11,
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                >
                                  <X size={12} /> Reject
                                </button>
                              </div>
                            )}
                          </div>
                        ) : u.approvalStatus === 'Rejected' ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '4px 10px',
                            borderRadius: 99,
                            fontSize: 11.5,
                            fontWeight: 700,
                            border: '1px solid #fecdd3',
                            backgroundColor: '#fff1f2',
                            color: '#e11d48',
                          }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#e11d48' }} />
                            <span>Rejected</span>
                          </span>
                        ) : isSuperAdmin ? (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(u)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '4px 10px',
                              borderRadius: 99,
                              fontSize: 11.5,
                              fontWeight: 700,
                              border: isActive ? '1px solid #bbf7d0' : '1px solid #e2e8f0',
                              backgroundColor: isActive ? '#f0fdf4' : '#f8fafc',
                              color: isActive ? '#15803d' : '#64748b',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease'
                            }}
                            title={`Click to ${isActive ? 'Deactivate' : 'Activate'}`}
                          >
                            <span style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              backgroundColor: isActive ? '#16a34a' : '#94a3b8'
                            }} />
                            <span>{isActive ? 'Active (Approved)' : 'Inactive'}</span>
                          </button>
                        ) : (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '4px 10px',
                              borderRadius: 99,
                              fontSize: 11.5,
                              fontWeight: 700,
                              border: isActive ? '1px solid #bbf7d0' : '1px solid #e2e8f0',
                              backgroundColor: isActive ? '#f0fdf4' : '#f8fafc',
                              color: isActive ? '#15803d' : '#64748b',
                            }}
                          >
                            <span style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              backgroundColor: isActive ? '#16a34a' : '#94a3b8'
                            }} />
                            <span>{isActive ? 'Active (Approved)' : 'Inactive'}</span>
                          </span>
                        )}
                      </td>

                      {/* Account Validity */}
                      <td style={{ padding: '14px 18px' }}>
                        {u.validUntil ? (() => {
                          const endOfDay = new Date(u.validUntil);
                          endOfDay.setHours(23, 59, 59, 999);
                          const isExp = new Date() > endOfDay;
                          return (
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '3px 8px',
                              borderRadius: 6,
                              fontSize: 11.5,
                              fontWeight: 600,
                              backgroundColor: isExp ? '#fff1f2' : '#ecfdf5',
                              color: isExp ? '#e11d48' : '#059669',
                              border: `1px solid ${isExp ? '#fecdd3' : '#a7f3d0'}`
                            }}>
                              {isExp ? <XCircle size={12} /> : <CheckCircle2 size={12} />}
                              {isExp ? `Expired: ${new Date(u.validUntil).toLocaleDateString()}` : `Valid: ${new Date(u.validUntil).toLocaleDateString()}`}
                            </span>
                          );
                        })() : (
                          <span style={{ color: '#64748b', fontSize: 12 }}>Company Period</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          {/* View details */}
                          <button
                            type="button"
                            onClick={() => handleOpenViewModal(u)}
                            style={{
                              padding: '6px 8px',
                              borderRadius: 6,
                              border: '1px solid #e2e8f0',
                              backgroundColor: '#ffffff',
                              color: '#475569',
                              cursor: 'pointer'
                            }}
                            title="View Profile Details"
                          >
                            <Eye size={14} />
                          </button>

                          {/* Edit user */}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(u)}
                              disabled={isUserSuperAdmin && !isSuperAdmin}
                              style={{
                                padding: '6px 8px',
                                borderRadius: 6,
                                border: '1px solid #e2e8f0',
                                backgroundColor: '#ffffff',
                                color: (isUserSuperAdmin && !isSuperAdmin) ? '#cbd5e1' : BRAND,
                                cursor: (isUserSuperAdmin && !isSuperAdmin) ? 'not-allowed' : 'pointer'
                              }}
                              title="Edit User"
                            >
                              <Edit3 size={14} />
                            </button>
                          )}

                          {/* Delete user */}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleOpenDeleteModal(u)}
                              disabled={isUserSuperAdmin || isCurrent || (u.role === 'admin' && !isSuperAdmin)}
                              style={{
                                padding: '6px 8px',
                                borderRadius: 6,
                                border: '1px solid #fee2e2',
                                backgroundColor: '#fff5f5',
                                color: (isUserSuperAdmin || isCurrent || (u.role === 'admin' && !isSuperAdmin)) ? '#cbd5e1' : '#dc2626',
                                cursor: (isUserSuperAdmin || isCurrent || (u.role === 'admin' && !isSuperAdmin)) ? 'not-allowed' : 'pointer'
                              }}
                              title={isUserSuperAdmin ? 'Cannot delete Super Admin' : isCurrent ? 'Cannot delete yourself' : 'Delete User'}
                            >
                              <Trash2 size={14} />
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
      </div>

      {/* ── CREATE USER MODAL ── */}
      {isCreateModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 16
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: 16,
            width: '100%',
            maxWidth: 580,
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            overflow: 'hidden'
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 24px', borderBottom: '1px solid #f1f5f9', backgroundColor: '#ffffff' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: `${BRAND}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: BRAND }}>
                  <Users size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>Add User to Company</h3>
                  <p style={{ margin: 0, fontSize: '12.5px', color: '#64748b' }}>
                    Workspace: {activeCompanyContext?.name || companiesList.find(c => (c._id || c.id) === formData.company)?.name || currentUser?.company?.name || 'Workspace'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 4 }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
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

                {isSuperAdmin && companiesList.length > 0 && !activeCompanyContext && (
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Company / Workspace *</label>
                    <select
                      value={formData.company || ''}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', backgroundColor: '#fff', boxSizing: 'border-box' }}
                    >
                      {companiesList.map((c) => (
                        <option key={c._id || c.id} value={c._id || c.id}>
                          {c.name} {c.companyCode ? `(${c.companyCode})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Rajesh Kumar"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Email Address *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="demo@gmail.com"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Mobile Number (Optional)</label>
                  <input
                    type="tel"
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    placeholder="e.g., 9876543210"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Password *</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="Min 6 characters"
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

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Role in Company *</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '14px', backgroundColor: '#fff', boxSizing: 'border-box' }}
                  >
                    <option value="employee">Employee / Doer</option>
                    <option value="manager">Manager / Team Leader</option>
                    <option value="admin">Company Administrator</option>
                    {isSuperAdmin && <option value="super_admin">Super Administrator</option>}
                  </select>
                </div>

                {/* HOD Designation Card */}
                <label style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  padding: '11px 14px',
                  borderRadius: 10,
                  backgroundColor: formData.isHod ? '#fef3c7' : '#f8fafc',
                  border: `1.5px solid ${formData.isHod ? '#f59e0b' : '#e2e8f0'}`,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}>
                  <input
                    type="checkbox"
                    checked={Boolean(formData.isHod)}
                    onChange={(e) => setFormData({ ...formData, isHod: e.target.checked })}
                    style={{ marginTop: 2, accentColor: '#d97706', width: 16, height: 16 }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '13px', color: formData.isHod ? '#92400e' : '#334155' }}>
                      Designate as Department Head (HOD) ★
                    </div>
                    <div style={{ fontSize: '11.5px', color: formData.isHod ? '#b45309' : '#64748b', marginTop: 2 }}>
                      Enable this to mark this user as an HOD. You can assign them to lead departments in department settings.
                    </div>
                  </div>
                </label>

                {/* Department Selection (Many-to-Many) */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <label style={{ fontSize: '13px', fontWeight: 600, color: '#475569' }}>
                      Assigned Departments ({formData.departmentIds?.length || 0})
                    </label>
                    {effectiveDepartments.length > 0 && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, departmentIds: effectiveDepartments.map(d => (d._id || d.id).toString()) })}
                          style={{ background: 'none', border: 'none', color: BRAND, fontSize: '11px', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                        >
                          Select All
                        </button>
                        <span style={{ color: '#cbd5e1' }}>|</span>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, departmentIds: [] })}
                          style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '11px', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                        >
                          Clear
                        </button>
                      </div>
                    )}
                  </div>

                  <div style={{ maxHeight: '140px', overflowY: 'auto', border: '1px solid #cbd5e1', borderRadius: 8, padding: '6px', display: 'flex', flexDirection: 'column', gap: 4, backgroundColor: '#f8fafc' }}>
                    {effectiveDepartments.length === 0 ? (
                      <div style={{ padding: '12px', textAlign: 'center', fontSize: '12px', color: '#64748b' }}>
                        <div>No departments created yet for this company.</div>
                        <button
                          type="button"
                          onClick={() => {
                            setIsCreateModalOpen(false);
                            setIsQuickDeptModalOpen(true);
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
                      effectiveDepartments.map((dept) => {
                        const deptId = (dept._id || dept.id).toString();
                        const isChecked = (formData.departmentIds || []).map(id => id.toString()).includes(deptId);
                        return (
                          <label
                            key={deptId}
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
                                const cur = (formData.departmentIds || []).map(id => id.toString());
                                if (e.target.checked) {
                                  setFormData({ ...formData, departmentIds: [...cur, deptId], department: cur[0] || deptId });
                                } else {
                                  const updated = cur.filter(id => id !== deptId);
                                  setFormData({ ...formData, departmentIds: updated, department: updated[0] || '' });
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
                    value={formData.validUntil || ''}
                    onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                  <span style={{ fontSize: '11px', color: '#64748b', marginTop: 3, display: 'block' }}>
                    If set, this user's login access will be blocked after this date, even if company subscription is active.
                  </span>
                </div>
              </div>

              {/* Sticky Modal Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '14px 24px', borderTop: '1px solid #f1f5f9', backgroundColor: '#ffffff' }}>
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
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
      )}

      {/* ── EDIT USER MODAL ── */}
      {isEditModalOpen && activeUser && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 16
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: 18,
            width: '100%',
            maxWidth: 620,
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 34,
                  height: 34,
                  borderRadius: 8,
                  backgroundColor: BRAND_LIGHT,
                  color: BRAND,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Edit3 size={18} />
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Edit User Details
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} style={{ overflowY: 'auto', padding: '20px 24px', flex: 1 }}>
              {formError && (
                <div style={{
                  padding: '10px 14px',
                  borderRadius: 8,
                  backgroundColor: '#fee2e2',
                  color: '#b91c1c',
                  fontSize: 12.5,
                  fontWeight: 600,
                  marginBottom: 16,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}>
                  <AlertTriangle size={15} />
                  <span>{formError}</span>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                    Full Name <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                    Email Address <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              {/* Password update (optional) */}
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                  Reset Password <span style={{ fontSize: 11, fontWeight: 500, color: '#94a3b8' }}>(Leave blank to keep unchanged)</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    placeholder="New password (min 6 chars)"
                    style={{
                      width: '100%',
                      padding: '8px 36px 8px 12px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      border: 'none',
                      background: 'none',
                      color: '#64748b',
                      cursor: 'pointer',
                      padding: 0
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>



              {/* Role & Department Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                    Role
                  </label>
                  <select
                    value={formData.role}
                    onChange={e => setFormData({ ...formData, role: e.target.value })}
                    disabled={activeUser.role === 'super_admin' && !isSuperAdmin}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      outline: 'none',
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      boxSizing: 'border-box'
                    }}
                  >
                    <option value="sales_executive">Employee</option>
                    <option value="sales_manager">Manager</option>
                    <option value="admin">Administrator</option>
                    {isSuperAdmin && <option value="super_admin">Super Administrator</option>}
                  </select>
                </div>

                {/* Multi-Department Selection */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                    <label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>
                      Departments ({formData.departmentIds?.length || 0})
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => { setQuickDeptError(''); setIsQuickDeptModalOpen(true); }}
                        style={{
                          background: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          color: BRAND,
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: '1px 6px',
                          borderRadius: 4
                        }}
                      >
                        + Add Dept
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData(p => ({ ...p, departmentIds: effectiveDepartments.map(d => (d._id || d.id).toString()) }))}
                        style={{ background: 'none', border: 'none', color: BRAND, fontSize: 11, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                      >
                        All
                      </button>
                      <span style={{ color: '#cbd5e1' }}>|</span>
                      <button
                        type="button"
                        onClick={() => setFormData(p => ({ ...p, departmentIds: [] }))}
                        style={{ background: 'none', border: 'none', color: '#64748b', fontSize: 11, fontWeight: 600, cursor: 'pointer', padding: 0 }}
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div style={{ maxHeight: 110, overflowY: 'auto', border: '1px solid #cbd5e1', borderRadius: 8, padding: '4px 6px', display: 'flex', flexDirection: 'column', gap: 3, backgroundColor: '#f8fafc' }}>
                    {effectiveDepartments.length === 0 ? (
                      <div style={{ padding: '8px 6px', fontSize: 11.5, color: '#64748b', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                        <span>No departments found yet.</span>
                        <button
                          type="button"
                          onClick={() => { setQuickDeptError(''); setIsQuickDeptModalOpen(true); }}
                          style={{
                            padding: '3px 8px',
                            backgroundColor: BRAND,
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: 4,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          + Create Department
                        </button>
                      </div>
                    ) : (
                      effectiveDepartments.map(d => {
                        const dId = (d._id || d.id).toString();
                        const isChecked = (formData.departmentIds || []).map(id => id.toString()).includes(dId);
                        return (
                          <label key={dId} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '3px 6px', borderRadius: 5, backgroundColor: isChecked ? '#eff6ff' : '#ffffff', border: `1px solid ${isChecked ? '#bfdbfe' : '#e2e8f0'}`, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                const cur = (formData.departmentIds || []).map(id => id.toString());
                                const updated = isChecked ? cur.filter(id => id !== dId) : [...cur, dId];
                                setFormData(p => ({ ...p, departmentIds: updated, department: updated[0] || '' }));
                              }}
                              style={{ accentColor: BRAND }}
                            />
                            <span style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>{d.departmentName || d.name}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>


              {/* Status */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                    style={{ width: 16, height: 16, accentColor: BRAND }}
                  />
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#1e293b' }}>
                    Active Account Status
                  </span>
                </label>
              </div>

              {/* Permissions */}
              <div style={{
                background: '#f8fafc',
                borderRadius: 12,
                padding: '14px 16px',
                border: '1px solid #e2e8f0',
                marginBottom: 10
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#1e293b' }}>
                    Delegated Modular Permissions
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <button
                      type="button"
                      onClick={handleSelectAllPermissions}
                      style={{ border: 'none', background: 'none', color: BRAND, fontSize: 11.5, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                    >
                      Select All
                    </button>
                    <span style={{ color: '#cbd5e1', fontSize: 12 }}>|</span>
                    <button
                      type="button"
                      onClick={handleClearPermissions}
                      style={{ border: 'none', background: 'none', color: '#64748b', fontSize: 11.5, fontWeight: 600, cursor: 'pointer', padding: 0 }}
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {AVAILABLE_PERMISSIONS.map(perm => (
                    <label key={perm.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#334155', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={formData.permissions.includes(perm.key)}
                        onChange={() => handlePermissionToggle(perm.key)}
                        style={{ accentColor: BRAND }}
                      />
                      <span>{perm.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 10,
                marginTop: 20
              }}>
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  style={{
                    padding: '8px 16px',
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
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    padding: '8px 20px',
                    borderRadius: 8,
                    border: 'none',
                    backgroundColor: BRAND,
                    color: '#ffffff',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    boxShadow: '0 2px 8px rgba(46,111,160,0.3)'
                  }}
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── VIEW USER MODAL ── */}
      {isViewModalOpen && activeUser && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 16
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: 18,
            width: '100%',
            maxWidth: 520,
            overflow: 'hidden',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)'
          }}>
            <div style={{
              padding: '24px 24px 16px',
              backgroundColor: '#f8fafc',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              gap: 16
            }}>
              <div style={{
                width: 54,
                height: 54,
                borderRadius: '50%',
                backgroundColor: (activeUser.role || '').toLowerCase() === 'super_admin' ? '#7c3aed' : BRAND,
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20,
                fontWeight: 800
              }}>
                {activeUser.name ? activeUser.name[0].toUpperCase() : 'U'}
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  {activeUser.name}
                </h3>
                <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                  {activeUser.email}
                </div>
                <div style={{ marginTop: 6 }}>
                  {renderRoleBadge(activeUser.role)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsViewModalOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>User Role</span>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#1e293b', marginTop: 2 }}>
                    {activeUser.role ? activeUser.role.toUpperCase() : 'EMPLOYEE'}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Departments</span>
                  <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {(() => {
                      const assignedDepts = Array.isArray(activeUser.departmentIds) && activeUser.departmentIds.length > 0
                        ? activeUser.departmentIds
                        : (activeUser.department ? [activeUser.department] : []);

                      if (assignedDepts.length === 0) {
                        return <span style={{ fontSize: 13, color: '#94a3b8' }}>—</span>;
                      }

                      return assignedDepts.map((d, i) => (
                        <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 6, backgroundColor: '#eff6ff', color: '#1d4ed8', fontSize: 12, fontWeight: 600 }}>
                          <Building size={12} />
                          <span>{getDepartmentName(d)}</span>
                        </span>
                      ));
                    })()}
                  </div>
                </div>

                {activeUser.isHod && (
                  <div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>HOD Status</span>
                    <div style={{ marginTop: 2 }}>
                      <span style={{ backgroundColor: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', padding: '2px 8px', borderRadius: 6, fontSize: 12, fontWeight: 700 }}>
                        ★ Head of Department (HOD)
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Account Status</span>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: activeUser.isActive !== false ? '#16a34a' : '#ef4444', marginTop: 2 }}>
                    {activeUser.isActive !== false ? 'Active Account' : 'Suspended'}
                  </div>
                </div>
              </div>

              {/* Permissions list */}
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
                  Assigned Permissions ({activeUser.permissions?.length || 0})
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                  {activeUser.permissions && activeUser.permissions.length > 0 ? (
                    activeUser.permissions.map(p => (
                      <span key={p} style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: 6,
                        backgroundColor: '#f1f5f9',
                        color: '#475569'
                      }}>
                        {p}
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }}>
                      {(activeUser.role === 'super_admin' || activeUser.role === 'admin') ? 'Full System Access (Inherited)' : 'Default base permissions'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div style={{
              padding: '14px 24px',
              backgroundColor: '#f8fafc',
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'flex-end'
            }}>
              <button
                type="button"
                onClick={() => setIsViewModalOpen(false)}
                style={{
                  padding: '8px 18px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#334155',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── DELETE USER MODAL ── */}
      {isDeleteModalOpen && activeUser && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 16
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: 16,
            width: '100%',
            maxWidth: 420,
            padding: 24,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)'
          }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              backgroundColor: '#fee2e2',
              color: '#dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px'
            }}>
              <Trash2 size={22} />
            </div>

            <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', textAlign: 'center', margin: 0 }}>
              Delete User Account?
            </h3>
            <p style={{ fontSize: 13, color: '#64748b', textAlign: 'center', margin: '8px 0 20px', lineHeight: 1.5 }}>
              Are you sure you want to permanently delete <strong>{activeUser.name}</strong> ({activeUser.email})? This action cannot be undone.
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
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
                onClick={handleDeleteConfirm}
                disabled={isSubmitting}
                style={{
                  flex: 1,
                  padding: '9px 16px',
                  borderRadius: 8,
                  border: 'none',
                  backgroundColor: '#dc2626',
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: isSubmitting ? 'not-allowed' : 'pointer'
                }}
              >
                {isSubmitting ? 'Deleting...' : 'Delete User'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add Department Modal */}
      {isQuickDeptModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 16
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            width: '100%',
            maxWidth: 420,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '16px 20px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8fafc'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building size={18} color={BRAND} />
                <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: 0 }}>Create Department</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsQuickDeptModalOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '16px 20px' }}>
              {quickDeptError && (
                <div style={{
                  padding: '8px 12px',
                  borderRadius: 6,
                  backgroundColor: '#fee2e2',
                  color: '#b91c1c',
                  fontSize: 12,
                  fontWeight: 600,
                  marginBottom: 12
                }}>
                  {quickDeptError}
                </div>
              )}

              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                  Department Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sales, Operations, IT, HR, Marketing"
                  value={quickDeptName}
                  onChange={e => setQuickDeptName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 13,
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                  autoFocus
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                  Department Code (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. SALES, OPS, IT"
                  value={quickDeptCode}
                  onChange={e => setQuickDeptCode(e.target.value.toUpperCase())}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 13,
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setIsQuickDeptModalOpen(false)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreateQuickDept}
                  disabled={isQuickDeptSubmitting}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 6,
                    border: 'none',
                    backgroundColor: BRAND,
                    color: '#ffffff',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: isQuickDeptSubmitting ? 'not-allowed' : 'pointer'
                  }}
                >
                  {isQuickDeptSubmitting ? 'Creating...' : '+ Create & Select'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default UserManagement;
