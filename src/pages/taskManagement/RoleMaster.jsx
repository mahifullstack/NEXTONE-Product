import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Shield, Users, Briefcase, Award, Plus, RefreshCw, Search, Edit3, Trash2,
  Check, X, ChevronRight, ChevronDown, Layers, Lock, AlertTriangle,
  Building, ArrowRight, Eye, CheckCircle2, Sparkles, Sliders,
  Key, Copy, UserPlus, Mail, EyeOff, CheckCheck, UserCheck, ShieldCheck,
  ShieldAlert, Settings, HelpCircle, CheckSquare, Square, Clock, UserX,
  Loader2, LayoutGrid, List, Factory, MapPin, Building2
} from 'lucide-react';
import AreaMasterTab from './AreaMasterTab.jsx';
import CityMasterTab from './CityMasterTab.jsx';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { userApi } from '../../utils/api.js';
import {
  PERMISSION_CATEGORIES,
  PERMISSION_DEFINITIONS,
  DEFAULT_ROLE_PERMISSIONS,
  RBAC_MATRIX_SCHEMA,
  DATA_SCOPES
} from '../../utils/permissions.js';

const BRAND = '#2E6FA0';
const BRAND_LIGHT = '#eef5fa';

// ── Auto Code Generator Helper ──
const generateAutoCode = (name) => {
  if (!name || !name.trim()) return '';
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    const word = words[0].replace(/[^a-zA-Z0-9]/g, '');
    return word.slice(0, 5).toUpperCase();
  }
  return words
    .map(w => w.replace(/[^a-zA-Z0-9]/g, '')[0])
    .filter(Boolean)
    .join('')
    .slice(0, 6)
    .toUpperCase();
};

// ── Corporate Clean Checkbox ──
const CorporateCheckbox = ({ checked, onChange, disabled = false, labelOn = 'Allowed', labelOff = 'Off' }) => {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled && onChange) onChange(!checked);
      }}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        background: 'none',
        border: 'none',
        padding: '3px 6px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        borderRadius: 6,
        outline: 'none',
        transition: 'all 0.12s ease'
      }}
      title={disabled ? 'Locked' : `Toggle permission (${checked ? labelOn : labelOff})`}
    >
      <div
        style={{
          width: 18,
          height: 18,
          borderRadius: 4,
          border: `2px solid ${checked ? BRAND : '#cbd5e1'}`,
          backgroundColor: checked ? BRAND : '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.12s ease',
          boxShadow: checked ? '0 2px 4px rgba(46, 111, 160, 0.25)' : 'none',
          flexShrink: 0
        }}
      >
        {checked && <Check size={13} color="#ffffff" strokeWidth={3.5} />}
      </div>
      {labelOff !== '-' && (
        <span
          style={{
            fontSize: 12,
            fontWeight: checked ? 700 : 500,
            color: checked ? BRAND : '#64748b',
            userSelect: 'none'
          }}
        >
          {checked ? labelOn : labelOff}
        </span>
      )}
    </button>
  );
};

export const RoleMaster = ({ embedded = false }) => {
  const {
    departments = [],
    designations = [],
    roleTree = [],
    permissionsMeta,
    isLoadingRoles,
    fetchRolesData,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    getDepartmentDetails,
    getDesignationsByDepartment,
    createDesignationUnderDepartment,
    createDesignation,
    updateDesignation,
    deleteDesignation,
    addToast,
    users = [],
    createUser,
    updateUser,
    deleteUser,
    fetchUsersList,
    currentUser,
    rolePermissions = {},
    designationPermissions = {},
    userPermissions = {},
    setAllRolePermissions,
    setAllDesignationPermissions,
    setAllUserPermissions,
    updateDesignationPermission,
    updateUserPermission,
    pendingRegistrations = [],
    approveRegistrationRequest,
    rejectRegistrationRequest,
    submitRegistrationRequest
  } = useTaskContext();

  const isSuperAdmin = currentUser?.role === 'super_admin' || currentUser?.backendRole === 'super_admin' || (currentUser?.roleName || '').toLowerCase() === 'super_admin';
  const canCompanyCreateDept = isSuperAdmin || Boolean(
    currentUser?.allowCompanyDepartmentCreation ||
    currentUser?.company?.allowCompanyDepartmentCreation
  );

  const [searchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const validTabs = isSuperAdmin
    ? ['roles', 'credentials', 'approvals', 'departments', 'designations', 'plants', 'cities', 'areas', 'settings', 'system']
    : ['roles', 'credentials', 'departments', 'designations', 'plants', 'cities', 'areas', 'settings', 'system'];
  const initialTab = (rawTab && validTabs.includes(rawTab)) ? (rawTab === 'system' ? 'settings' : rawTab) : 'roles';

  // Active Main Tab: Roles Matrix, Departments, Designations, Credentials, Approvals, Cities, Areas, Settings
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    if (!isSuperAdmin && activeTab === 'approvals') {
      setActiveTab('credentials');
    }
  }, [isSuperAdmin, activeTab]);
  const [selectedCityForArea, setSelectedCityForArea] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('all');
  const [filterDesignation, setFilterDesignation] = useState('all');
  const [approvalRoleFilter, setApprovalRoleFilter] = useState('all');
  const [activePermModule, setActivePermModule] = useState('task');

  // System Settings State & Persistence
  const [sysSettings, setSysSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('nexton_system_settings');
      if (saved) return JSON.parse(saved);
    } catch (e) { }
    return {
      companyName: 'Nexton Enterprise Solutions',
      supportEmail: 'admin@nexton.com',
      timezone: 'Asia/Kolkata (IST +5:30)',
      currency: 'INR (₹)',
      defaultTaskPriority: 'Medium',
      defaultDueDays: 7,
      allowSubtasks: true,
      autoAssignManager: true,
      overdueAlerts: true,
      workingDays: 'mon_fri',
      shiftHours: '09:30 AM - 06:30 PM',
      excludeHolidays: true,
      requireSignupApproval: true,
      strongPassword: true,
      sessionTimeout: '8h'
    };
  });

  const handleSaveSysSettings = () => {
    try {
      localStorage.setItem('nexton_system_settings', JSON.stringify(sysSettings));
      addToast('System & Task Settings saved successfully!', 'success');
    } catch (e) {
      addToast('Failed to save settings: ' + e.message, 'error');
    }
  };

  // Central Enterprise RBAC Matrix State
  const [matrixTargetType, setMatrixTargetType] = useState('role'); // 'role' | 'desig' | 'user'
  const [matrixTargetId, setMatrixTargetId] = useState('admin'); // 'admin' | 'sales_manager' | 'sales_executive' | 'user' or id
  const [matrixPerms, setMatrixPerms] = useState({});
  const [matrixScope, setMatrixScope] = useState('all');
  const [matrixSearch, setMatrixSearch] = useState('');
  const [matrixExpandedModules, setMatrixExpandedModules] = useState({ task: true, crm: true, erp: true, admin: true });

  // Department View Mode: 'cards' or 'table'
  const [deptViewMode, setDeptViewMode] = useState('cards');

  // Department Details Modal state (Endpoint #3 GET /api/departments/{id} & #6 GET /api/departments/{id}/designations)
  const [showDeptDetailModal, setShowDeptDetailModal] = useState(false);
  const [selectedDeptDetail, setSelectedDeptDetail] = useState(null);
  const [isLoadingDeptDetail, setIsLoadingDeptDetail] = useState(false);
  const [deptDetailDesignations, setDeptDetailDesignations] = useState([]);

  // Keep activeTab in sync if URL query ?tab= changes
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && validTabs.includes(tabParam)) {
      setActiveTab(tabParam === 'system' ? 'settings' : tabParam);
    }
  }, [searchParams]);

  // Sync matrix permissions whenever target type or target ID changes
  useEffect(() => {
    let sourcePerms = {};
    let scope = 'all';

    if (matrixTargetType === 'role') {
      sourcePerms = rolePermissions?.[matrixTargetId] || DEFAULT_ROLE_PERMISSIONS[matrixTargetId] || {};
      scope = sourcePerms.scope || (matrixTargetId === 'admin' ? 'all' : matrixTargetId === 'sales_manager' ? 'team' : 'own');
    } else if (matrixTargetType === 'desig') {
      sourcePerms = designationPermissions[matrixTargetId] || {};
      scope = sourcePerms.scope || 'department';
    } else if (matrixTargetType === 'user') {
      const userObj = users.find(u => (u.id || u._id) === matrixTargetId);
      const userOverrides = userPermissions[matrixTargetId] || {};
      const desigId = userObj?.designationId || userObj?.designation?._id;
      const desigPerms = desigId ? (designationPermissions[desigId] || {}) : {};
      const roleKey = userObj?.backendRole || userObj?.role || 'user';
      const roleDefaults = rolePermissions?.[roleKey] || DEFAULT_ROLE_PERMISSIONS[roleKey] || {};

      // Map user's array permissions (like 'view_task', 'create_task') to matrix keys
      const userDirect = {};
      if (Array.isArray(userObj?.permissions)) {
        userObj.permissions.forEach(p => {
          userDirect[p] = true;
          if (p === 'view_task') userDirect['task.tasks.view'] = true;
          if (p === 'create_task') userDirect['task.tasks.create'] = true;
          if (p === 'assign_task') userDirect['task.tasks.assign'] = true;
          if (p === 'edit_task') userDirect['task.tasks.edit'] = true;
          if (p === 'change_status' || p === 'complete_task') userDirect['task.mytasks.update'] = true;
          if (p === 'manage_holidays' || p === 'manage_weekly_off') {
            userDirect['task.holidays.create'] = true;
            userDirect['task.holidays.edit'] = true;
          }
          if (p === 'view_doer_score') userDirect['task.doerscore.view'] = true;
          if (p === 'view_task_reports') userDirect['task.reports.view'] = true;
          if (p === 'manage_users') {
            userDirect['admin.users.view'] = true;
            userDirect['admin.users.create'] = true;
            userDirect['admin.users.edit'] = true;
          }
        });
      }

      sourcePerms = { ...roleDefaults, ...desigPerms, ...userDirect, ...userOverrides };
      scope = sourcePerms.scope || 'own';
    }

    setMatrixPerms(sourcePerms || {});
    setMatrixScope(scope || 'all');
  }, [matrixTargetType, matrixTargetId, rolePermissions, designationPermissions, userPermissions, users]);

  // Modals state: Department
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [deptForm, setDeptForm] = useState({
    departmentName: '',
    departmentCode: '',
    description: ''
  });

  // Modals state: Designation
  const [showDesigModal, setShowDesigModal] = useState(false);
  const [editingDesig, setEditingDesig] = useState(null);
  const [desigForm, setDesigForm] = useState({
    designationName: '',
    designationCode: '',
    department: '',
    level: 1,
    description: ''
  });

  // Modals state: Credentials (User Account)
  const [showCredModal, setShowCredModal] = useState(false);
  const [editingCred, setEditingCred] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [credForm, setCredForm] = useState({
    name: '',
    email: '',
    password: '',
    department: '',
    designation: '',
    reportingManager: '',
    isActive: true,
    requireApproval: false
  });

  // Modals state: Review & Approve Registration
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalTarget, setApprovalTarget] = useState(null);
  const [approvalForm, setApprovalForm] = useState({
    name: '',
    email: '',
    department: '',
    designation: '',
    role: 'sales_executive',
    reportingManager: ''
  });

  // Modals state: Change Password
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordTarget, setPasswordTarget] = useState(null);
  const [newPasswordValue, setNewPasswordValue] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Modals state: Access Permissions
  const [showPermModal, setShowPermModal] = useState(false);
  const [permTarget, setPermTarget] = useState(null); // { type: 'desig' | 'user', id, title, subTitle, item }
  const [permValues, setPermValues] = useState({});
  const [permSearch, setPermSearch] = useState('');
  const [permCategoryFilter, setPermCategoryFilter] = useState('all');

  // Modals state: Delete Confirmation
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'dept' | 'desig' | 'cred', item }
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Tree expansion state
  const [expandedDepts, setExpandedDepts] = useState({});
  const [expandedDesigs, setExpandedDesigs] = useState({});
  const hasExpandedRef = useRef(false);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    // Auto-expand all departments & designations once when roleTree first loads
    if (!hasExpandedRef.current && Array.isArray(roleTree) && roleTree.length > 0) {
      hasExpandedRef.current = true;
      const depts = {};
      const desigs = {};
      roleTree.forEach(d => {
        depts[d._id] = true;
        (d.designations || []).forEach(des => {
          desigs[des._id] = true;
        });
      });
      setExpandedDepts(depts);
      setExpandedDesigs(desigs);
    }
  }, [roleTree]);

  // Load live data strictly once on mount
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      fetchRolesData();
      if (fetchUsersList) fetchUsersList();
    }
  }, []);

  /**
   * Helper: Matches user credentials to a specific department and designation
   */
  const getCredentialsForDesig = (dept, desig) => {
    if (!dept || !desig) return [];
    return users.filter(u => {
      // 1. Department matching
      const uDept = (u.department || '').toLowerCase().trim();
      const uDeptId = (u.departmentId || u.department?._id || '').toString();
      const dName = (dept.departmentName || '').toLowerCase().trim();
      const dCode = (dept.departmentCode || '').toLowerCase().trim();
      const dId = (dept._id || dept.id || '').toString();

      const deptMatch =
        (uDeptId && uDeptId === dId) ||
        (uDept && (uDept === dName || uDept.includes(dName) || dName.includes(uDept))) ||
        (dCode && uDept === dCode);

      if (!deptMatch) return false;

      // 2. Designation matching
      const uDesig = (u.designation || '').toLowerCase().trim();
      const uDesigId = (u.designationId || u.designation?._id || '').toString();
      const desName = (desig.designationName || '').toLowerCase().trim();
      const desCode = (desig.designationCode || '').toLowerCase().trim();
      const desId = (desig._id || desig.id || '').toString();

      const desigMatch =
        (uDesigId && uDesigId === desId) ||
        (uDesig && (uDesig === desName || uDesig.includes(desName) || desName.includes(uDesig))) ||
        (desCode && uDesig === desCode);

      // 3. Fallback role-based matching if user has generic designation
      if (!desigMatch && !uDesigId) {
        const uRole = (u.backendRole || u.role || '').toLowerCase();
        if (desName.includes('manager') && (uRole === 'sales_manager' || uRole === 'manager')) return true;
        if ((desName.includes('executive') || desName.includes('sales')) && (uRole === 'sales_executive' || uRole === 'user')) return true;
        if (desName.includes('admin') && uRole === 'admin') return true;
      }

      return desigMatch;
    });
  };

  /**
   * Helper: Get all credentials in a department
   */
  const getCredentialsForDept = (dept) => {
    if (!dept) return [];
    return users.filter(u => {
      const uDept = (u.department || '').toLowerCase().trim();
      const uDeptId = (u.departmentId || u.department?._id || '').toString();
      const dName = (dept.departmentName || '').toLowerCase().trim();
      const dCode = (dept.departmentCode || '').toLowerCase().trim();
      const dId = (dept._id || dept.id || '').toString();

      return (
        (uDeptId && uDeptId === dId) ||
        (uDept && (uDept === dName || uDept.includes(dName) || dName.includes(uDept))) ||
        (dCode && uDept === dCode)
      );
    });
  };

  // Filtered lists
  const filteredDepartments = useMemo(() => {
    return departments.filter(d =>
      !searchQuery ||
      (d.departmentName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.departmentCode || '').toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [departments, searchQuery]);

  const filteredDesignations = useMemo(() => {
    return designations.filter(des => {
      const matchSearch =
        !searchQuery ||
        (des.designationName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (des.designationCode || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (des.department?.departmentName || '').toLowerCase().includes(searchQuery.toLowerCase());

      const desDeptId = (des.department?._id || des.departmentId || (typeof des.department === 'string' ? des.department : '')).toString();
      const matchDept = filterDepartment === 'all' || desDeptId === String(filterDepartment);
      return matchSearch && matchDept;
    });
  }, [designations, searchQuery, filterDepartment]);

  const filteredCredentials = useMemo(() => {
    return users.filter(u => {
      const uDeptName = (u.department || (departments.find(d => (d._id || d.id) === u.departmentId)?.departmentName) || '').toLowerCase();
      const uDesigName = (u.designation || (designations.find(d => (d._id || d.id) === u.designationId)?.designationName) || '').toLowerCase();

      const matchSearch =
        !searchQuery ||
        (u.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (u.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        uDeptName.includes(searchQuery.toLowerCase()) ||
        uDesigName.includes(searchQuery.toLowerCase());

      const matchDept =
        filterDepartment === 'all' ||
        (u.departmentId === filterDepartment) ||
        (u.department && (u.department === filterDepartment || u.department.toLowerCase() === filterDepartment.toLowerCase())) ||
        (departments.find(d => (d._id || d.id) === filterDepartment)?.departmentName.toLowerCase() === uDeptName);

      const matchDesig =
        filterDesignation === 'all' ||
        (u.designationId === filterDesignation) ||
        (u.designation && (u.designation === filterDesignation || u.designation.toLowerCase() === filterDesignation.toLowerCase())) ||
        (designations.find(des => (des._id || des.id) === filterDesignation)?.designationName.toLowerCase() === uDesigName);

      return matchSearch && matchDept && matchDesig;
    });
  }, [users, searchQuery, filterDepartment, filterDesignation, departments, designations]);

  const filteredRegistrations = useMemo(() => {
    return pendingRegistrations.filter(r => {
      const q = (searchQuery || '').toLowerCase().trim();
      const matchSearch =
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.email || '').toLowerCase().includes(q) ||
        (r.role || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.designation || '').toLowerCase().includes(q);

      const roleVal = (r.backendRole || r.role || '').toLowerCase();
      const matchRole =
        approvalRoleFilter === 'all' ||
        roleVal === approvalRoleFilter.toLowerCase() ||
        (approvalRoleFilter === 'sales_executive' && (roleVal === 'user' || roleVal === 'sales_executive')) ||
        (approvalRoleFilter === 'sales_manager' && (roleVal === 'manager' || roleVal === 'sales_manager')) ||
        (approvalRoleFilter === 'admin' && roleVal === 'admin');

      return matchSearch && matchRole;
    });
  }, [pendingRegistrations, searchQuery, approvalRoleFilter]);

  // ── Handlers for Department Modal ──
  const handleOpenCreateDept = () => {
    setEditingDept(null);
    setDeptForm({
      departmentName: '',
      departmentCode: '',
      description: '',
      hodId: '',
      userIds: []
    });
    setShowDeptModal(true);
  };

  const handleOpenEditDept = (dept) => {
    setEditingDept(dept);
    const assignedUserIds = Array.isArray(dept.users)
      ? dept.users.map(u => (u?._id || u?.id || u).toString())
      : [];
    const hod = dept.hodId?._id || dept.hodId?.id || dept.hod?._id || dept.hod?.id || (typeof dept.hodId === 'string' ? dept.hodId : (typeof dept.hod === 'string' ? dept.hod : ''));

    setDeptForm({
      departmentName: dept.departmentName || dept.name || '',
      departmentCode: dept.departmentCode || '',
      description: dept.description || '',
      hodId: hod ? hod.toString() : '',
      userIds: assignedUserIds
    });
    setShowDeptModal(true);
  };

  const handleSaveDept = async (e) => {
    e.preventDefault();
    if (!deptForm.departmentName.trim() || !deptForm.departmentCode.trim()) {
      addToast('Department Name and Code are required', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        ...deptForm,
        name: deptForm.departmentName.trim(),
        departmentName: deptForm.departmentName.trim(),
        departmentCode: deptForm.departmentCode.trim().toUpperCase(),
        hodId: deptForm.hodId || null,
        users: deptForm.userIds || [],
        userIds: deptForm.userIds || []
      };

      let savedDept = null;
      if (editingDept) {
        await updateDepartment(editingDept._id || editingDept.id, payload);
      } else {
        savedDept = await createDepartment(payload);
        if (savedDept?.data) {
          const newDeptId = savedDept.data._id || savedDept.data.id;
          if (showCredModal) {
            setCredForm(p => ({ ...p, department: newDeptId, designation: '' }));
          }
          if (showApprovalModal) {
            setApprovalForm(p => ({ ...p, department: newDeptId, designation: '' }));
          }
        }
      }
      setShowDeptModal(false);
      fetchRolesData();
    } catch (err) {
      // Handled
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Handler for Department Details Modal (Endpoint #3 GET /api/departments/{id} & #6 GET /api/departments/{id}/designations) ──
  const handleOpenDeptDetail = async (dept) => {
    setSelectedDeptDetail(dept);
    setDeptDetailDesignations([]);
    setShowDeptDetailModal(true);
    setIsLoadingDeptDetail(true);
    try {
      const deptId = dept._id || dept.id;
      const [detailRes, desigsRes] = await Promise.allSettled([
        getDepartmentDetails ? getDepartmentDetails(deptId) : null,
        getDesignationsByDepartment ? getDesignationsByDepartment(deptId) : []
      ]);

      if (detailRes.status === 'fulfilled' && detailRes.value) {
        setSelectedDeptDetail(prev => ({
          ...(prev || {}),
          ...detailRes.value
        }));
      }

      if (desigsRes.status === 'fulfilled' && Array.isArray(desigsRes.value) && desigsRes.value.length > 0) {
        setDeptDetailDesignations(desigsRes.value);
      } else if (detailRes.status === 'fulfilled' && Array.isArray(detailRes.value?.designations) && detailRes.value.designations.length > 0) {
        setDeptDetailDesignations(detailRes.value.designations);
      } else {
        // Match from live state designations
        const filtered = designations.filter(des => {
          const desDeptId = (des.department?._id || des.departmentId || des.department || '').toString();
          return desDeptId === String(deptId);
        });
        setDeptDetailDesignations(filtered);
      }
    } catch (err) {
      console.warn('Notice loading dept details:', err);
    } finally {
      setIsLoadingDeptDetail(false);
    }
  };

  // ── Handlers for Designation Modal ──
  const handleOpenCreateDesig = (preselectedDept = '') => {
    setEditingDesig(null);
    setDesigForm({
      designationName: '',
      designationCode: '',
      department: preselectedDept || (departments[0]?._id || departments[0]?.id || ''),
      level: 1,
      description: '',
      enableTask: true,
      enableCrm: true,
      enableErp: true
    });
    setShowDesigModal(true);
  };

  const handleOpenEditDesig = (desig) => {
    const desigId = desig._id || desig.id;
    const existing = designationPermissions[desigId] || {};
    const hasTask = Object.keys(existing).some(k => k.startsWith('task.') && existing[k]);
    const hasCrm = Object.keys(existing).some(k => k.startsWith('crm.') && existing[k]);
    const hasErp = Object.keys(existing).some(k => k.startsWith('erp.') && existing[k]);

    setEditingDesig(desig);
    setDesigForm({
      designationName: desig.designationName || '',
      designationCode: desig.designationCode || '',
      department: desig.department?._id || desig.department || '',
      level: desig.level || 1,
      description: desig.description || '',
      enableTask: existing.enableTask !== undefined ? Boolean(existing.enableTask) : (hasTask || true),
      enableCrm: existing.enableCrm !== undefined ? Boolean(existing.enableCrm) : (hasCrm || true),
      enableErp: existing.enableErp !== undefined ? Boolean(existing.enableErp) : (hasErp || true)
    });
    setShowDesigModal(true);
  };

  const handleSaveDesig = async (e) => {
    e.preventDefault();
    if (!desigForm.designationName.trim() || !desigForm.designationCode.trim() || !desigForm.department) {
      addToast('Designation Name, Code, and Department are required', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      let savedDesig = null;
      if (editingDesig) {
        savedDesig = await updateDesignation(editingDesig._id || editingDesig.id, desigForm);
      } else {
        savedDesig = await createDesignation(desigForm);
      }

      const desigId = savedDesig?.data?._id || savedDesig?.data?.id || savedDesig?._id || savedDesig?.id || editingDesig?._id || editingDesig?.id;
      if (desigId && !editingDesig) {
        if (showCredModal) {
          setCredForm(p => ({
            ...p,
            department: desigForm.department || p.department,
            designation: desigId
          }));
        }
        if (showApprovalModal) {
          setApprovalForm(p => ({
            ...p,
            department: desigForm.department || p.department,
            designation: desigId
          }));
        }
      }

      if (desigId && setAllDesignationPermissions) {
        const perms = { ...(designationPermissions[desigId] || {}) };
        RBAC_MATRIX_SCHEMA.forEach(mod => {
          const isAllowed =
            (mod.moduleKey === 'task' && desigForm.enableTask) ||
            (mod.moduleKey === 'crm' && desigForm.enableCrm) ||
            (mod.moduleKey === 'erp' && desigForm.enableErp) ||
            mod.moduleKey === 'admin';

          mod.subModules.forEach(sm => {
            sm.actions.forEach(act => {
              const k = `${mod.moduleKey}.${sm.key}.${act}`;
              if (isAllowed) perms[k] = true;
              else delete perms[k];
            });
          });
        });
        setAllDesignationPermissions(desigId, perms);
      }

      setShowDesigModal(false);
      fetchRolesData();
      addToast(`Designation "${desigForm.designationName}" saved successfully with module permissions!`, 'success');
    } catch (err) {
      // Handled
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Handlers for Credentials (User Account) Modal ──
  const handleOpenCreateCred = (preselectedDept = '', preselectedDesig = '', defaultRequireApproval = false) => {
    setEditingCred(null);

    let defaultDept = preselectedDept;
    if (!defaultDept && departments.length > 0) {
      defaultDept = departments[0]._id || departments[0].id || '';
    }

    let defaultDesig = preselectedDesig;
    if (!defaultDesig && defaultDept) {
      const match = designations.find(d => (d.department?._id || d.department) === defaultDept);
      if (match) defaultDesig = match._id || match.id;
    }

    setCredForm({
      name: '',
      email: '',
      password: '',
      department: defaultDept || '',
      designation: defaultDesig || '',
      reportingManager: '',
      isActive: true,
      requireApproval: defaultRequireApproval
    });
    setShowPassword(false);
    setShowCredModal(true);
  };

  const handleOpenEditCred = (cred) => {
    setEditingCred(cred);

    let deptVal = '';
    if (cred.departmentId) {
      deptVal = cred.departmentId;
    } else if (cred.department) {
      const dName = typeof cred.department === 'string' ? cred.department : cred.department.departmentName;
      const dId = cred.department?._id || cred.department?.id;
      const matchedDept = departments.find(d => (d._id || d.id) === dId || d.departmentName === dName || d.departmentCode === dName);
      deptVal = matchedDept ? (matchedDept._id || matchedDept.id) : (dId || '');
    }

    let desigVal = '';
    if (cred.designationId) {
      desigVal = cred.designationId;
    } else if (cred.designation) {
      const desName = typeof cred.designation === 'string' ? cred.designation : cred.designation.designationName;
      const desId = cred.designation?._id || cred.designation?.id;
      const matchedDesig = designations.find(d => (d._id || d.id) === desId || d.designationName === desName || d.designationCode === desName);
      desigVal = matchedDesig ? (matchedDesig._id || matchedDesig.id) : (desId || '');
    }

    setCredForm({
      name: cred.name || '',
      email: cred.email || '',
      password: '',
      department: deptVal,
      designation: desigVal,
      reportingManager: cred.reportingManager?._id || cred.reportingManager || '',
      isActive: cred.isActive !== false,
      requireApproval: false
    });
    setShowCredModal(true);
  };

  const handleSaveCred = async (e) => {
    e.preventDefault();
    if (!credForm.name.trim() || !credForm.email.trim()) {
      addToast('Full Name and Login Email are required', 'error');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(credForm.email.trim())) {
      addToast('Please enter a valid email address (e.g. user@company.com)', 'error');
      return;
    }

    if (!editingCred && (!credForm.password || credForm.password.length < 6)) {
      addToast('Password must be at least 6 characters long', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const matchedDept = departments.find(d => (d._id || d.id) === credForm.department || d.departmentName === credForm.department);
      const matchedDesig = designations.find(d => (d._id || d.id) === credForm.designation || d.designationName === credForm.designation);

      const deptIdVal = matchedDept ? (matchedDept._id || matchedDept.id) : (/^[0-9a-fA-F]{24}$/.test(credForm.department) ? credForm.department : undefined);
      const desigIdVal = matchedDesig ? (matchedDesig._id || matchedDesig.id) : (/^[0-9a-fA-F]{24}$/.test(credForm.designation) ? credForm.designation : undefined);

      // Dynamically resolve safe backend role to ensure backend Swagger API schema compliance
      const desigName = (matchedDesig?.designationName || credForm.designation || '').toLowerCase();
      let autoBackendRole = 'sales_executive';
      if (desigName.includes('admin') || desigName.includes('director')) {
        autoBackendRole = 'admin';
      } else if (desigName.includes('manager') || desigName.includes('lead') || desigName.includes('head')) {
        autoBackendRole = 'sales_manager';
      }

      // If registered with "Require Admin Approval"
      if (!editingCred && credForm.requireApproval) {
        const regPayload = {
          name: credForm.name.trim(),
          email: credForm.email.trim().toLowerCase(),
          password: credForm.password?.trim() || 'password123',
          role: autoBackendRole,
          backendRole: autoBackendRole,
          department: matchedDept ? matchedDept.departmentName : credForm.department,
          departmentId: deptIdVal,
          designation: matchedDesig ? matchedDesig.designationName : credForm.designation,
          designationId: desigIdVal,
          reportingManager: credForm.reportingManager || undefined
        };
        const res = await submitRegistrationRequest(regPayload);
        if (res?.success) {
          addToast(`Registration for "${credForm.name}" submitted! Awaiting Admin Approval.`, 'success');
          setShowCredModal(false);
          setActiveTab('approvals');
          return;
        } else {
          addToast(res?.message || 'Could not submit registration request', 'error');
          return;
        }
      }

      const payload = {
        name: credForm.name.trim(),
        email: credForm.email.trim().toLowerCase(),
        role: autoBackendRole,
        department: deptIdVal,
        departmentId: deptIdVal,
        designation: desigIdVal,
        designationId: desigIdVal,
        reportingManager: credForm.reportingManager || undefined,
        isActive: Boolean(credForm.isActive)
      };

      if (credForm.password && credForm.password.trim()) {
        payload.password = credForm.password.trim();
      }

      if (editingCred) {
        await updateUser(editingCred.id || editingCred._id, payload);
      } else {
        await createUser(payload);
      }

      setShowCredModal(false);
      if (fetchUsersList) await fetchUsersList();
      if (fetchRolesData) await fetchRolesData();
    } catch (err) {
      // Handled
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Handlers for Pending Registration Approvals ──
  const handleOpenApprovalModal = (request) => {
    setApprovalTarget(request);

    // Auto-match department
    let deptId = request.departmentId || '';
    if (!deptId && request.department) {
      const matchDept = departments.find(d => d.departmentName === request.department || d.departmentCode === request.department);
      if (matchDept) deptId = matchDept._id || matchDept.id;
    }
    if (!deptId && departments.length > 0) {
      deptId = departments[0]._id || departments[0].id;
    }

    // Auto-match designation
    let desigId = request.designationId || '';
    if (!desigId && request.designation) {
      const matchDesig = designations.find(d => d.designationName === request.designation || d.designationCode === request.designation);
      if (matchDesig) desigId = matchDesig._id || matchDesig.id;
    }
    if (!desigId && deptId) {
      const matchDesig = designations.find(d => (d.department?._id || d.department) === deptId);
      if (matchDesig) desigId = matchDesig._id || matchDesig.id;
    }

    setApprovalForm({
      name: request.name || '',
      email: request.email || '',
      department: deptId || '',
      designation: desigId || '',
      role: request.backendRole || request.role || 'sales_executive',
      reportingManager: request.reportingManager || ''
    });
    setShowApprovalModal(true);
  };

  const handleConfirmApproval = async (e) => {
    e.preventDefault();
    if (!approvalTarget) return;

    setIsSubmitting(true);
    try {
      const matchedDept = departments.find(d => (d._id || d.id) === approvalForm.department || d.departmentName === approvalForm.department);
      const matchedDesig = designations.find(d => (d._id || d.id) === approvalForm.designation || d.designationName === approvalForm.designation);

      const overrides = {
        name: approvalForm.name.trim(),
        email: approvalForm.email.trim().toLowerCase(),
        role: approvalForm.role,
        backendRole: approvalForm.role,
        department: matchedDept ? matchedDept.departmentName : approvalForm.department,
        departmentId: matchedDept ? (matchedDept._id || matchedDept.id) : undefined,
        designation: matchedDesig ? matchedDesig.designationName : approvalForm.designation,
        designationId: matchedDesig ? (matchedDesig._id || matchedDesig.id) : undefined,
        reportingManager: approvalForm.reportingManager || undefined
      };

      if (!isSuperAdmin) {
        addToast('Only Super Administrator can approve registration requests', 'error');
        return;
      }

      const res = await approveRegistrationRequest(approvalTarget.id, overrides);
      if (res?.success) {
        setShowApprovalModal(false);
        setApprovalTarget(null);
        if (fetchUsersList) await fetchUsersList();
      }
    } catch (err) {
      addToast(err?.message || 'Failed to approve registration request', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeclineApproval = async (requestId, name) => {
    if (!isSuperAdmin) {
      addToast('Only Super Administrator can decline registration requests', 'error');
      return;
    }
    if (window.confirm(`Are you sure you want to decline registration for "${name}"? This request will be deleted.`)) {
      await rejectRegistrationRequest(requestId);
    }
  };

  // ── Handlers for Password Reset Modal ──
  const handleOpenPasswordModal = (cred) => {
    setPasswordTarget(cred);
    setNewPasswordValue('');
    setShowNewPassword(false);
    setShowPasswordModal(true);
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (!newPasswordValue || newPasswordValue.length < 6) {
      addToast('Password must be at least 6 characters', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await updateUser(passwordTarget.id || passwordTarget._id, { password: newPasswordValue });
      addToast(`Password updated for ${passwordTarget.name}`, 'success');
      setShowPasswordModal(false);
    } catch (err) {
      // Handled
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Helper to resolve initial permissions for modal target ──
  const getInitialPermissionsForTarget = (type, targetItem, existingPerms = {}, desigPerms = {}) => {
    const titleLower = (targetItem?.designationName || targetItem?.name || targetItem?.title || '').toLowerCase();
    const roleLower = (targetItem?.backendRole || targetItem?.role || '').toLowerCase();
    const isAdmin = roleLower === 'admin' || titleLower.includes('admin') || (targetItem?.level && targetItem?.level >= 5);
    const isMgr = roleLower.includes('manager') || roleLower.includes('lead') || titleLower.includes('manager') || titleLower.includes('head') || (targetItem?.level && targetItem?.level >= 3);

    const roleKey = isAdmin ? 'admin' : isMgr ? 'manager' : 'user';
    const roleDefaults = DEFAULT_ROLE_PERMISSIONS[roleKey] || DEFAULT_ROLE_PERMISSIONS.user || {};

    const initial = { ...roleDefaults };

    // If target is user, apply designation permissions first
    if (type === 'user' && desigPerms && typeof desigPerms === 'object') {
      Object.assign(initial, desigPerms);
    }

    // Apply embedded permissions on the item (e.g. user.permissions or desig.permissions)
    if (targetItem?.permissions && typeof targetItem.permissions === 'object') {
      Object.assign(initial, targetItem.permissions);
    }

    // Apply existing overrides/saved permissions
    if (existingPerms && typeof existingPerms === 'object') {
      Object.assign(initial, existingPerms);
    }

    // Ensure all RBAC_MATRIX_SCHEMA keys are populated
    RBAC_MATRIX_SCHEMA.forEach(mod => {
      (mod.subModules || []).forEach(sub => {
        (sub.actions || []).forEach(act => {
          const k = `${mod.moduleKey}.${sub.key}.${act}`;
          if (initial[k] === undefined) {
            initial[k] = Boolean(roleDefaults[k] ?? (isAdmin || (isMgr && act !== 'delete')));
          }
        });
      });
    });

    // Ensure all legacy PERMISSION_DEFINITIONS keys are populated
    PERMISSION_DEFINITIONS.forEach(p => {
      if (initial[p.key] === undefined) {
        initial[p.key] = Boolean(roleDefaults[p.key] ?? (isAdmin || (isMgr && p.key !== 'canDeleteTask')));
      }
    });

    return initial;
  };

  // ── Handlers for Access Permissions Modal ──
  const handleOpenDesigPermissions = (desig, deptName = '') => {
    const desigId = desig._id || desig.id;
    const existing = designationPermissions[desigId] || desig.permissions || {};
    const initial = getInitialPermissionsForTarget('desig', desig, existing);

    setPermTarget({
      type: 'desig',
      item: desig,
      id: desigId,
      title: desig.designationName || 'Designation',
      subTitle: `Department: ${deptName || desig.department?.departmentName || 'General'}`
    });
    setPermValues(initial);
    setPermSearch('');
    setPermCategoryFilter('all');
    setShowPermModal(true);
  };

  const handleOpenUserPermissions = (user) => {
    const uid = user.id || user._id;
    const userOverrides = userPermissions[uid] || user.permissions || {};
    const desigId = user.designationId || user.designation?._id;
    const desigPerms = (desigId && designationPermissions[desigId]) || {};
    const initial = getInitialPermissionsForTarget('user', user, userOverrides, desigPerms);

    setPermTarget({
      type: 'user',
      item: user,
      id: uid,
      title: user.name || 'User',
      subTitle: `Email: ${user.email} • Designation: ${user.designation || 'Staff'} (${user.department || 'Operations'})`
    });
    setPermValues(initial);
    setPermSearch('');
    setPermCategoryFilter('all');
    setShowPermModal(true);
  };

  const handleTogglePerm = (key) => {
    setPermValues(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleGrantAll = () => {
    const all = {};
    RBAC_MATRIX_SCHEMA.forEach(mod => {
      mod.subModules.forEach(sm => {
        sm.actions.forEach(act => {
          all[`${mod.moduleKey}.${sm.key}.${act}`] = true;
        });
      });
    });
    PERMISSION_DEFINITIONS.forEach(p => {
      all[p.key] = true;
    });
    setPermValues(all);
    addToast('Granted all permissions', 'info');
  };

  const handleRevokeAll = () => {
    const none = {};
    RBAC_MATRIX_SCHEMA.forEach(mod => {
      mod.subModules.forEach(sm => {
        sm.actions.forEach(act => {
          none[`${mod.moduleKey}.${sm.key}.${act}`] = false;
        });
      });
    });
    PERMISSION_DEFINITIONS.forEach(p => {
      none[p.key] = false;
    });
    setPermValues(none);
    addToast('Revoked all permissions', 'info');
  };

  const handleResetDefaults = () => {
    if (!permTarget?.item) return;
    const defaults = getInitialPermissionsForTarget(
      permTarget.type,
      permTarget.item,
      {},
      permTarget.type === 'user' ? (designationPermissions[permTarget.item.designationId || permTarget.item.designation?._id] || {}) : {}
    );
    setPermValues(defaults);
    addToast('Reset to role defaults', 'info');
  };

  const handleSavePermissionsModal = async () => {
    if (!permTarget) return;
    setIsSubmitting(true);
    try {
      if (permTarget.type === 'desig') {
        if (setAllDesignationPermissions) {
          setAllDesignationPermissions(permTarget.id, permValues);
        }
        if (permTarget.id && /^[0-9a-fA-F]{24}$/.test(String(permTarget.id))) {
          try {
            await updateDesignation(permTarget.id, { permissions: permValues });
          } catch (apiErr) {
            console.warn('Backend designation permissions sync note:', apiErr?.message);
          }
        }
        addToast(`Access permissions saved & synced for Designation: ${permTarget.title}`, 'success');
      } else if (permTarget.type === 'user') {
        if (setAllUserPermissions) {
          setAllUserPermissions(permTarget.id, permValues);
        }
        if (permTarget.id && /^[0-9a-fA-F]{24}$/.test(String(permTarget.id))) {
          try {
            await updateUser(permTarget.id, { permissions: permValues });
          } catch (apiErr) {
            console.warn('Backend user permissions sync note:', apiErr?.message);
          }
        }
        // If updating the currently logged-in user, synchronize current user state
        if (currentUser && ((currentUser.id || currentUser._id) === permTarget.id)) {
          const updatedCurrentUser = {
            ...currentUser,
            permissions: permValues
          };
          if (setCurrentUser) setCurrentUser(updatedCurrentUser);
          try {
            localStorage.setItem('nexton_task_user_v1', JSON.stringify(updatedCurrentUser));
            localStorage.setItem('crm_current_user', JSON.stringify(updatedCurrentUser));
          } catch (e) { }
        }
        addToast(`Access permissions saved & synced for ${permTarget.title}`, 'success');
      }
      setShowPermModal(false);
    } catch (err) {
      addToast('Failed to save permissions: ' + err.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Copy Credential Info
  const handleCopyCred = (cred) => {
    const text = `Name: ${cred.name}\nEmail: ${cred.email}\nDepartment: ${cred.department || 'N/A'}\nDesignation: ${cred.designation || 'N/A'}`;
    navigator.clipboard.writeText(text);
    addToast(`Credentials for ${cred.name} copied to clipboard!`, 'success');
  };

  // Handlers for Delete
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsSubmitting(true);
    try {
      let res;
      if (deleteTarget.type === 'dept') {
        res = await deleteDepartment(deleteTarget.item._id || deleteTarget.item.id);
      } else if (deleteTarget.type === 'desig') {
        res = await deleteDesignation(deleteTarget.item._id || deleteTarget.item.id);
      } else if (deleteTarget.type === 'cred') {
        const uid = deleteTarget.item.id || deleteTarget.item._id;
        const currentUserId = currentUser?.id || currentUser?._id;
        if (uid === currentUserId) {
          addToast('Cannot delete currently logged-in administrator', 'error');
          setShowDeleteModal(false);
          return;
        }
        res = await deleteUser(uid);
        if (fetchUsersList) await fetchUsersList();
      }
      if (res?.success !== false) {
        setShowDeleteModal(false);
        setDeleteTarget(null);
        if (showDeptDetailModal && deleteTarget.type === 'dept') {
          setShowDeptDetailModal(false);
        }
      }
      fetchRolesData();
    } catch (err) {
      // Handled
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered permissions list for Modal
  const modalFilteredPermissions = useMemo(() => {
    return PERMISSION_DEFINITIONS.filter(p => {
      const matchSearch =
        !permSearch ||
        p.label.toLowerCase().includes(permSearch.toLowerCase()) ||
        p.description.toLowerCase().includes(permSearch.toLowerCase()) ||
        p.key.toLowerCase().includes(permSearch.toLowerCase());

      const matchCat =
        permCategoryFilter === 'all' || p.category === permCategoryFilter;

      return matchSearch && matchCat;
    });
  }, [permSearch, permCategoryFilter]);

  // Count active permissions in modal
  const activePermCount = useMemo(() => {
    return Object.values(permValues).filter(Boolean).length;
  }, [permValues]);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 14,
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      fontSize: 13,
      color: '#0f172a'
    }}>

      {/* ── Top Header Title ── */}
      {!embedded && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: 19, fontWeight: 700, color: '#0f172a', letterSpacing: '-0.01em' }}>
                {activeTab === 'roles' ? 'Central Role Master & Access Matrix' :
                  activeTab === 'departments' ? 'Departments' :
                    activeTab === 'designations' ? 'Designations' :
                      activeTab === 'credentials' ? 'User Directory' :
                        activeTab === 'plants' ? 'Plant Master & Multi-Unit Facilities' :
                          activeTab === 'areas' ? 'Area Master & Territories' :
                            activeTab === 'approvals' ? 'Pending Approvals' :
                              'Global System & Task Settings'}
              </h1>
            </div>
            <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#64748b' }}>
              {activeTab === 'roles' ? 'Configure enterprise roles and module permissions.' :
                activeTab === 'departments' ? 'Organizational hierarchy, departments, designations, and access.' :
                  activeTab === 'designations' ? 'Manage designations, job levels, and department linkages.' :
                    activeTab === 'credentials' ? 'Manage login credentials, user access status, security roles, and passwords.' :
                      activeTab === 'plants' ? 'Foundational Master defining multi-unit physical production facilities (Unit 1, Unit 2, Unit 3).' :
                        activeTab === 'areas' ? 'Manage geographical territories, city mapping, and automated CRM lead assignments.' :
                          activeTab === 'approvals' ? 'Review and approve new registration requests before granting access.' :
                            'Configure company defaults, working days, task rules, and notification preferences.'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {activeTab === 'roles' && (
              <button
                type="button"
                onClick={handleOpenCreateDept}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 14px',
                  borderRadius: 7,
                  border: 'none',
                  backgroundColor: BRAND,
                  color: '#ffffff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(46,111,160,0.2)'
                }}
              >
                <Plus size={14} />
                <span>Add Department</span>
              </button>
            )}

            {activeTab === 'departments' && (
              <>
                {canCompanyCreateDept ? (
                  <button
                    type="button"
                    onClick={handleOpenCreateDept}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '7px 14px',
                      borderRadius: 7,
                      border: 'none',
                      backgroundColor: BRAND,
                      color: '#ffffff',
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      boxShadow: '0 1px 3px rgba(46,111,160,0.2)'
                    }}
                  >
                    <Plus size={14} />
                    <span>Add Department</span>
                  </button>
                ) : (
                  <div
                    style={{
                      padding: '6px 12px',
                      borderRadius: 7,
                      backgroundColor: '#fffbeb',
                      border: '1px solid #fde68a',
                      color: '#92400e',
                      fontSize: 12,
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                    title="Department creation is restricted. Contact Super Admin."
                  >
                    <ShieldAlert size={14} color="#d97706" />
                    <span>Department Creation Restricted (Contact Super Admin)</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleOpenCreateDesig()}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '7px 14px',
                    borderRadius: 7,
                    border: '1px solid #c0d8ec',
                    backgroundColor: '#edf5fb',
                    color: BRAND,
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#deeaf4'; }}
                  onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#edf5fb'; }}
                >
                  <Plus size={14} />
                  <span>Add Designation</span>
                </button>
              </>
            )}

            {activeTab === 'designations' && (
              <button
                type="button"
                onClick={() => handleOpenCreateDesig()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 14px',
                  borderRadius: 7,
                  border: 'none',
                  backgroundColor: BRAND,
                  color: '#ffffff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(46,111,160,0.2)'
                }}
              >
                <Plus size={14} />
                <span>Add Designation</span>
              </button>
            )}

            {activeTab === 'credentials' && (
              <button
                type="button"
                onClick={() => handleOpenCreateCred()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 14px',
                  borderRadius: 7,
                  border: 'none',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(2,132,199,0.2)'
                }}
              >
                <UserPlus size={14} />
                <span>New User Account</span>
              </button>
            )}

            {activeTab === 'approvals' && (
              <button
                type="button"
                onClick={() => handleOpenCreateCred('', '', true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 14px',
                  borderRadius: 7,
                  border: 'none',
                  backgroundColor: '#059669',
                  color: '#ffffff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(5,150,105,0.2)'
                }}
              >
                <UserPlus size={14} />
                <span>Register User</span>
              </button>
            )}

            {activeTab === 'settings' && (
              <button
                type="button"
                onClick={handleSaveSysSettings}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 16px',
                  borderRadius: 7,
                  border: 'none',
                  backgroundColor: BRAND,
                  color: '#ffffff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(46,111,160,0.25)'
                }}
              >
                <Check size={14} />
                <span>Save System Settings</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── KPI Metrics Bar: Compact, Lightweight & Modern ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: 10
      }}>
        {/* Permissions Matrix */}
        <div
          onClick={() => setActiveTab('roles')}
          style={{
            background: activeTab === 'roles' ? '#edf5fb' : '#ffffff',
            borderRadius: 8,
            border: `1px solid ${activeTab === 'roles' ? '#c0d8ec' : '#e2e8f0'}`,
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ width: 34, height: 34, borderRadius: 7, background: '#ede9fe', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <ShieldCheck size={16} />
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>Access Control</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>Permissions Matrix</div>
          </div>
        </div>

        {/* Departments */}
        <div
          onClick={() => setActiveTab('departments')}
          style={{
            background: activeTab === 'departments' ? '#edf5fb' : '#ffffff',
            borderRadius: 8,
            border: `1px solid ${activeTab === 'departments' ? '#c0d8ec' : '#e2e8f0'}`,
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ width: 34, height: 34, borderRadius: 7, background: '#dbeafe', color: '#1e40af', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Building size={16} />
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>Departments</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
              {isLoadingRoles ? '...' : `${departments.length} Units`}
            </div>
          </div>
        </div>

        {/* Designations */}
        <div
          onClick={() => setActiveTab('designations')}
          style={{
            background: activeTab === 'designations' ? '#edf5fb' : '#ffffff',
            borderRadius: 8,
            border: `1px solid ${activeTab === 'designations' ? '#c0d8ec' : '#e2e8f0'}`,
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ width: 34, height: 34, borderRadius: 7, background: '#e0f2fe', color: BRAND, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Briefcase size={16} />
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>Designations</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
              {isLoadingRoles ? '...' : `${designations.length} Active`}
            </div>
          </div>
        </div>

        {/* Credentials */}
        <div
          onClick={() => setActiveTab('credentials')}
          style={{
            background: activeTab === 'credentials' ? '#edf5fb' : '#ffffff',
            borderRadius: 8,
            border: `1px solid ${activeTab === 'credentials' ? '#c0d8ec' : '#e2e8f0'}`,
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ width: 34, height: 34, borderRadius: 7, background: '#f1f5f9', color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Users size={16} />
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>Credentials</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>{users.length} Accounts</div>
          </div>
        </div>

        {/* Plant Master */}
        <div
          onClick={() => setActiveTab('plants')}
          style={{
            background: activeTab === 'plants' ? '#edf5fb' : '#ffffff',
            borderRadius: 8,
            border: `1px solid ${activeTab === 'plants' ? '#c0d8ec' : '#e2e8f0'}`,
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ width: 34, height: 34, borderRadius: 7, background: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Factory size={16} />
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>Plant Master</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>Units & Lines</div>
          </div>
        </div>

        {/* Pending Approvals (Super Admin Only) */}
        {isSuperAdmin && (
          <div
            onClick={() => setActiveTab('approvals')}
            style={{
              background: pendingRegistrations.length > 0 ? '#fffbeb' : (activeTab === 'approvals' ? '#edf5fb' : '#ffffff'),
              borderRadius: 8,
              border: `1px solid ${pendingRegistrations.length > 0 ? '#fde68a' : (activeTab === 'approvals' ? '#c0d8ec' : '#e2e8f0')}`,
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <div style={{
              width: 34,
              height: 34,
              borderRadius: 7,
              background: pendingRegistrations.length > 0 ? '#fef3c7' : '#f8fafc',
              color: pendingRegistrations.length > 0 ? '#d97706' : '#64748b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <UserCheck size={16} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: pendingRegistrations.length > 0 ? '#92400e' : '#64748b' }}>
                Pending Approvals
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: pendingRegistrations.length > 0 ? '#b45309' : '#0f172a' }}>
                {pendingRegistrations.length}
              </div>
            </div>
          </div>
        )}

        {/* System Settings */}
        <div
          onClick={() => setActiveTab('settings')}
          style={{
            background: activeTab === 'settings' ? '#edf5fb' : '#ffffff',
            borderRadius: 8,
            border: `1px solid ${activeTab === 'settings' ? '#c0d8ec' : '#e2e8f0'}`,
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ width: 34, height: 34, borderRadius: 7, background: '#f0f9ff', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Settings size={16} />
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>System Rules</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>Configured</div>
          </div>
        </div>
      </div>

      {/* ── Pending Approvals Alert Banner (Visible only to Super Admin when there are pending registrations) ── */}
      {isSuperAdmin && pendingRegistrations.length > 0 && activeTab !== 'approvals' && (
        <div style={{
          background: 'linear-gradient(90deg, #fffbeb 0%, #fef3c7 100%)',
          border: '1px solid #fde68a',
          borderRadius: 10,
          padding: '12px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          flexWrap: 'wrap',
          boxShadow: '0 1px 3px rgba(217, 119, 6, 0.08)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 8,
              background: '#f59e0b', color: '#ffffff',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
            }}>
              <AlertTriangle size={18} />
            </div>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 800, color: '#92400e' }}>
                Action Required: {pendingRegistrations.length} User Registration {pendingRegistrations.length === 1 ? 'Request' : 'Requests'} Awaiting Approval
              </div>
              <div style={{ fontSize: 12, color: '#b45309', marginTop: 1 }}>
                Users registered through the signup portal or registration forms require Admin approval and role/department assignment before they can sign in.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('approvals')}
            style={{
              padding: '7px 16px',
              borderRadius: 7,
              backgroundColor: '#d97706',
              color: '#ffffff',
              border: 'none',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 2px 4px rgba(217, 119, 6, 0.2)'
            }}
          >
            <span>Review &amp; Approve Requests</span>
            <ArrowRight size={14} />
          </button>
        </div>
      )}

      {/* ── Main View Container with Navigation Tabs ── */}
      <div style={{
        background: '#ffffff',
        borderRadius: 12,
        border: '1px solid #e2e8f0',
        overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
      }}>
        {/* Navigation Tabs Header */}
        <div
          className="role-master-nav-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #e2e8f0',
            padding: '0 20px',
            background: '#f8fafc',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          <div
            className="touch-scroll-row"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              overflowX: 'auto',
              WebkitOverflowScrolling: 'touch',
              maxWidth: '100%',
              flexWrap: 'nowrap'
            }}
          >
            {[
              { id: 'roles', label: 'Permissions Matrix', icon: ShieldCheck },
              { id: 'credentials', label: 'User Directory', icon: Users, count: users.length },
              { id: 'departments', label: 'Departments', icon: Building, count: isLoadingRoles ? '...' : departments.length },
              { id: 'designations', label: 'Designations', icon: Briefcase, count: isLoadingRoles ? '...' : designations.length },
              { id: 'plants', label: 'Plant Master', icon: Factory },
              { id: 'cities', label: 'City Master', icon: Building2 },
              { id: 'areas', label: 'Area Master', icon: MapPin },
              ...(isSuperAdmin ? [{
                id: 'approvals',
                label: 'Pending Approvals',
                icon: UserCheck,
                count: pendingRegistrations.length,
                isAlert: pendingRegistrations.length > 0
              }] : [])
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
                    padding: '13px 14px',
                    fontSize: 13,
                    fontWeight: 700,
                    color: isActive ? BRAND : tab.isAlert ? '#b45309' : '#64748b',
                    background: 'none',
                    border: 'none',
                    borderBottom: isActive ? `2.5px solid ${BRAND}` : '2.5px solid transparent',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    position: 'relative'
                  }}
                >
                  <Icon size={15} color={tab.isAlert && !isActive ? '#d97706' : undefined} />
                  <span>{tab.label}</span>
                  {tab.isAlert && (
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        backgroundColor: '#ef4444',
                        display: 'inline-block',
                        boxShadow: '0 0 0 2px #ffffff'
                      }}
                    />
                  )}
                  <span style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: 99,
                    backgroundColor: tab.isAlert
                      ? (isActive ? '#dc2626' : '#fee2e2')
                      : (isActive ? '#dbeafe' : '#e2e8f0'),
                    color: tab.isAlert
                      ? (isActive ? '#ffffff' : '#b91c1c')
                      : (isActive ? '#1d4ed8' : '#475569')
                  }}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Actions Bar */}
          <div
            className="role-master-toolbar"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 0',
              flexWrap: 'wrap',
              maxWidth: '100%'
            }}
          >
            <div
              className="role-master-search-box"
              style={{ position: 'relative', width: 220, minWidth: 150, flexShrink: 0 }}
            >
              <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={
                  activeTab === 'roles' ? 'Enter module or permission to search...' :
                    activeTab === 'departments' ? 'Enter department name to search...' :
                      activeTab === 'designations' ? 'Enter designation name to search...' :
                        activeTab === 'credentials' ? 'Enter name or email to search...' :
                          activeTab === 'approvals' ? 'Enter applicant name or email...' :
                            'Enter setting keyword to search...'
                }
                style={{
                  width: '100%',
                  height: 36,
                  padding: '0 30px 0 32px',
                  borderRadius: 7,
                  border: '1px solid #cbd5e1',
                  fontSize: 12.5,
                  color: '#1e293b',
                  backgroundColor: '#ffffff',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.15s ease'
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    padding: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                  title="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Department Filter for Designations Tab */}
            {activeTab === 'designations' && (
              <div style={{ position: 'relative', width: 'auto', minWidth: 165, maxWidth: 210, flexShrink: 0 }}>
                <select
                  value={filterDepartment}
                  onChange={e => setFilterDepartment(e.target.value)}
                  style={{
                    width: '100%',
                    height: 36,
                    padding: '0 28px 0 11px',
                    borderRadius: 7,
                    border: '1px solid #cbd5e1',
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: '#334155',
                    backgroundColor: '#ffffff',
                    outline: 'none',
                    cursor: 'pointer',
                    boxSizing: 'border-box',
                    appearance: 'none',
                    WebkitAppearance: 'none',
                    MozAppearance: 'none',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden'
                  }}
                >
                  <option value="all">All Departments ({departments.length})</option>
                  {departments.map(d => (
                    <option key={d._id || d.id} value={d._id || d.id}>{d.departmentName}</option>
                  ))}
                </select>
                <ChevronDown size={14} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#64748b', pointerEvents: 'none' }} />
              </div>
            )}

            {/* Quick Action button dependent on active tab */}
            {activeTab === 'departments' && (
              <button
                type="button"
                className="role-master-action-btn"
                onClick={handleOpenCreateDept}
                style={{
                  height: 36,
                  padding: '0 16px',
                  borderRadius: 7,
                  border: 'none',
                  backgroundColor: BRAND,
                  color: '#ffffff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  boxShadow: '0 1px 3px rgba(46,111,160,0.25)',
                  transition: 'all 0.15s ease'
                }}
              >
                <Plus size={14} /> <span>Add Department</span>
              </button>
            )}

            {activeTab === 'designations' && (
              <button
                type="button"
                className="role-master-action-btn"
                onClick={() => handleOpenCreateDesig(filterDepartment !== 'all' ? filterDepartment : '')}
                style={{
                  height: 36,
                  padding: '0 16px',
                  borderRadius: 7,
                  border: 'none',
                  backgroundColor: BRAND,
                  color: '#ffffff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  boxShadow: '0 1px 3px rgba(46,111,160,0.25)',
                  transition: 'all 0.15s ease'
                }}
              >
                <Plus size={14} /> <span>Add Designation</span>
              </button>
            )}

            {activeTab === 'credentials' && (
              <button
                type="button"
                className="role-master-action-btn"
                onClick={() => handleOpenCreateCred()}
                style={{
                  height: 36,
                  padding: '0 16px',
                  borderRadius: 7,
                  border: 'none',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  boxShadow: '0 1px 3px rgba(2,132,199,0.25)',
                  transition: 'all 0.15s ease'
                }}
              >
                <UserPlus size={14} /> <span>New Credential</span>
              </button>
            )}

            {activeTab === 'approvals' && (
              <button
                type="button"
                className="role-master-action-btn"
                onClick={() => handleOpenCreateCred('', '', true)}
                style={{
                  height: 36,
                  padding: '0 16px',
                  borderRadius: 7,
                  border: 'none',
                  backgroundColor: '#059669',
                  color: '#ffffff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  boxShadow: '0 1px 3px rgba(5,150,105,0.25)',
                  transition: 'all 0.15s ease'
                }}
              >
                <UserPlus size={14} /> <span>Register User</span>
              </button>
            )}
          </div>
        </div>

        {/* ── Main Tab Content with Loader ── */}
        {isLoadingRoles ? (
          <div style={{
            padding: '80px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            minHeight: 360
          }}>
            <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
            <div style={{
              width: 58,
              height: 58,
              borderRadius: '50%',
              backgroundColor: '#eff6ff',
              border: '2px solid #bfdbfe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
              boxShadow: '0 4px 14px rgba(46, 111, 160, 0.12)'
            }}>
              <Loader2 size={28} color={BRAND} style={{ animation: 'spin 1s linear infinite' }} />
            </div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
              Loading Organizational Hierarchy &amp; Master Data...
            </div>
            <div style={{ fontSize: 13, color: '#64748b', marginTop: 6, maxWidth: 440 }}>
              Loading departments, designations, and permissions...
            </div>
          </div>
        ) : (
          <>

            {/* ══════════════════════════════════════════════════════════════
            TAB 1: CENTRAL ROLE MASTER & ENTERPRISE PERMISSIONS MATRIX
           ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'roles' && (
              <div style={{
                display: 'grid',
                gridTemplateColumns: '320px 1fr',
                gap: 20,
                padding: '20px',
                alignItems: 'start'
              }}>
                {/* ── LEFT SIDEBAR: MASTER SELECTOR PANEL ── */}
                <div style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 12,
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                  position: 'sticky',
                  top: 20
                }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Sliders size={16} color={BRAND} />
                      <span>Permissions Target Selector</span>
                    </h3>
                    <p style={{ margin: '4px 0 0', fontSize: 11.5, color: '#64748b' }}>
                      Select a Role, Department/Designation, or User to view & manage access.
                    </p>
                  </div>

                  {/* Segmented Category Buttons */}
                  <div style={{ display: 'flex', backgroundColor: '#f1f5f9', padding: 3, borderRadius: 8, gap: 2 }}>
                    {[
                      { id: 'role', label: 'Roles', icon: ShieldCheck },
                      { id: 'desig', label: 'Depts & Desigs', icon: Briefcase },
                      { id: 'user', label: 'Users', icon: Users }
                    ].map(cat => {
                      const Icon = cat.icon;
                      const isActive = matrixTargetType === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setMatrixTargetType(cat.id);
                            if (cat.id === 'role') setMatrixTargetId('admin');
                            else if (cat.id === 'desig' && designations[0]) setMatrixTargetId(designations[0]._id || designations[0].id);
                            else if (cat.id === 'user' && users[0]) setMatrixTargetId(users[0].id || users[0]._id);
                          }}
                          style={{
                            flex: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 5,
                            padding: '7px 6px',
                            borderRadius: 6,
                            border: 'none',
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                            backgroundColor: isActive ? '#ffffff' : 'transparent',
                            color: isActive ? BRAND : '#64748b',
                            boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <Icon size={13} />
                          <span>{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* LIST ITEM VIEW 1: SECURITY ROLES */}
                  {matrixTargetType === 'role' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>
                        Standard System Roles
                      </div>
                      {[
                        { id: 'admin', title: 'Super Administrator', sub: 'Full access across all modules', icon: ShieldCheck },
                        { id: 'sales_manager', title: 'Sales Manager', sub: 'Team management & approvals', icon: Users },
                        { id: 'sales_executive', title: 'Sales Executive', sub: 'Standard operational access', icon: Briefcase },
                        { id: 'user', title: 'General User', sub: 'Basic restricted user access', icon: Lock }
                      ].map(r => {
                        const isSelected = matrixTargetId === r.id;
                        const Icon = r.icon;
                        return (
                          <div
                            key={r.id}
                            onClick={() => setMatrixTargetId(r.id)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '10px 12px',
                              borderRadius: 8,
                              border: isSelected ? `2px solid ${BRAND}` : '1px solid #e2e8f0',
                              backgroundColor: isSelected ? '#eef5fa' : '#ffffff',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div style={{
                                width: 32,
                                height: 32,
                                borderRadius: 7,
                                backgroundColor: isSelected ? BRAND : '#f1f5f9',
                                color: isSelected ? '#ffffff' : '#475569',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}>
                                <Icon size={16} />
                              </div>
                              <div>
                                <div style={{ fontSize: 13, fontWeight: 700, color: isSelected ? BRAND : '#0f172a' }}>
                                  {r.title}
                                </div>
                                <div style={{ fontSize: 11, color: '#64748b' }}>{r.sub}</div>
                              </div>
                            </div>
                            {isSelected && <Check size={16} color={BRAND} strokeWidth={3} />}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* LIST ITEM VIEW 2: DEPARTMENTS & DESIGNATIONS */}
                  {matrixTargetType === 'desig' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Departments &amp; Designations
                      </div>

                      {departments.length === 0 ? (
                        <div style={{ padding: 12, textAlign: 'center', color: '#94a3b8', fontSize: 12 }}>
                          No departments configured yet.
                        </div>
                      ) : (
                        departments.map(dept => {
                          const deptDesigs = designations.filter(d => (d.department?._id || d.department?.id || d.department) === (dept._id || dept.id));
                          const isDeptSelected = matrixTargetId === (dept._id || dept.id);

                          return (
                            <div key={dept._id || dept.id} style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
                              {/* Department Header Row */}
                              <div
                                onClick={() => setMatrixTargetId(dept._id || dept.id)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '9px 12px',
                                  backgroundColor: isDeptSelected ? '#eef5fa' : '#f8fafc',
                                  borderBottom: deptDesigs.length > 0 ? '1px solid #e2e8f0' : 'none',
                                  cursor: 'pointer'
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <Building size={15} color={isDeptSelected ? BRAND : '#475569'} />
                                  <span style={{ fontSize: 12.5, fontWeight: 800, color: isDeptSelected ? BRAND : '#0f172a' }}>
                                    {dept.departmentName}
                                  </span>
                                </div>
                                <span style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', background: '#e2e8f0', padding: '1px 6px', borderRadius: 4 }}>
                                  {deptDesigs.length} Desigs
                                </span>
                              </div>

                              {/* Designations List Under Department */}
                              {deptDesigs.map(des => {
                                const isDesSelected = matrixTargetId === (des._id || des.id);
                                return (
                                  <div
                                    key={des._id || des.id}
                                    onClick={() => setMatrixTargetId(des._id || des.id)}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      padding: '8px 12px 8px 30px',
                                      backgroundColor: isDesSelected ? '#eef5fa' : '#ffffff',
                                      borderTop: '1px solid #f1f5f9',
                                      cursor: 'pointer',
                                      transition: 'all 0.15s ease'
                                    }}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                      <Briefcase size={13} color={isDesSelected ? BRAND : '#94a3b8'} />
                                      <span style={{ fontSize: 12, fontWeight: isDesSelected ? 700 : 500, color: isDesSelected ? BRAND : '#334155' }}>
                                        {des.designationName}
                                      </span>
                                    </div>
                                    {isDesSelected && <Check size={14} color={BRAND} strokeWidth={3} />}
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}

                  {/* LIST ITEM VIEW 3: USER ACCOUNTS */}
                  {matrixTargetType === 'user' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Select User Override
                      </div>
                      {users.map(u => {
                        const uId = u.id || u._id;
                        const isSelected = matrixTargetId === uId;
                        return (
                          <div
                            key={uId}
                            onClick={() => setMatrixTargetId(uId)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '9px 12px',
                              borderRadius: 8,
                              border: isSelected ? `2px solid ${BRAND}` : '1px solid #e2e8f0',
                              backgroundColor: isSelected ? '#eef5fa' : '#ffffff',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div style={{
                                width: 30,
                                height: 30,
                                borderRadius: '50%',
                                backgroundColor: isSelected ? BRAND : '#cbd5e1',
                                color: '#ffffff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 12,
                                fontWeight: 700
                              }}>
                                {u.name ? u.name[0].toUpperCase() : 'U'}
                              </div>
                              <div style={{ overflow: 'hidden' }}>
                                <div style={{ fontSize: 12.5, fontWeight: 700, color: isSelected ? BRAND : '#0f172a', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                                  {u.name}
                                </div>
                                <div style={{ fontSize: 10.5, color: '#64748b', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                                  {u.email}
                                </div>
                              </div>
                            </div>
                            {isSelected && <Check size={15} color={BRAND} strokeWidth={3} />}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* ── RIGHT MAIN PANEL: PERMISSIONS MATRIX ── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* Header Banner for Currently Selected Target */}
                  <div style={{
                    background: 'linear-gradient(135deg, #1e4b70 0%, #2E6FA0 100%)',
                    borderRadius: 12,
                    padding: '18px 22px',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 14,
                    boxShadow: '0 4px 14px rgba(46, 111, 160, 0.25)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{
                        width: 44,
                        height: 44,
                        borderRadius: 10,
                        backgroundColor: 'rgba(255,255,255,0.18)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#ffffff'
                      }}>
                        <ShieldCheck size={26} />
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{
                            fontSize: 10.5,
                            fontWeight: 800,
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            backgroundColor: 'rgba(255,255,255,0.22)',
                            color: '#ffffff',
                            padding: '2px 8px',
                            borderRadius: 4
                          }}>
                            {matrixTargetType === 'role' ? 'Security Role' : matrixTargetType === 'desig' ? 'Department / Designation' : 'User Account'}
                          </span>
                        </div>
                        <h2 style={{ margin: '4px 0 0', fontSize: 18, fontWeight: 800, color: '#ffffff' }}>
                          {matrixTargetType === 'role'
                            ? (matrixTargetId === 'admin' ? 'Super Administrator' : matrixTargetId === 'sales_manager' ? 'Sales Manager' : matrixTargetId === 'sales_executive' ? 'Sales Executive' : 'General User')
                            : matrixTargetType === 'desig'
                              ? (designations.find(d => (d._id || d.id) === matrixTargetId)?.designationName || departments.find(d => (d._id || d.id) === matrixTargetId)?.departmentName || 'Designation Access')
                              : (users.find(u => (u.id || u._id) === matrixTargetId)?.name || 'User Specific Overrides')
                          }
                        </h2>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      {/* Scope dropdown */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)', fontWeight: 600 }}>Data Scope:</span>
                        <select
                          value={matrixScope}
                          onChange={e => setMatrixScope(e.target.value)}
                          style={{
                            height: 34,
                            padding: '0 10px',
                            borderRadius: 7,
                            border: '1px solid rgba(255,255,255,0.3)',
                            backgroundColor: 'rgba(255,255,255,0.15)',
                            color: '#ffffff',
                            fontSize: 12,
                            fontWeight: 700,
                            outline: 'none',
                            cursor: 'pointer'
                          }}
                        >
                          {DATA_SCOPES.map(s => (
                            <option key={s.id} value={s.id} style={{ color: '#0f172a', background: '#ffffff' }}>{s.label}</option>
                          ))}
                        </select>
                      </div>

                      {/* Save Button */}
                      <button
                        type="button"
                        onClick={async () => {
                          setIsSubmitting(true);
                          try {
                            const payload = { ...matrixPerms, scope: matrixScope };
                            if (matrixTargetType === 'role') {
                              if (setAllRolePermissions) setAllRolePermissions(matrixTargetId, payload);
                              else localStorage.setItem(`nexton_role_perms_${matrixTargetId}`, JSON.stringify(payload));
                              addToast('Role permissions saved successfully!', 'success');
                            } else if (matrixTargetType === 'desig') {
                              if (setAllDesignationPermissions) setAllDesignationPermissions(matrixTargetId, payload);
                              addToast('Designation permissions saved successfully!', 'success');
                            } else if (matrixTargetType === 'user') {
                              if (setAllUserPermissions) setAllUserPermissions(matrixTargetId, payload);

                              // Sync mapped permissions array to the user record in database
                              try {
                                const userPermsArray = [];
                                if (matrixPerms['task.tasks.view'] || matrixPerms['view_task']) userPermsArray.push('view_task');
                                if (matrixPerms['task.tasks.create'] || matrixPerms['create_task']) userPermsArray.push('create_task');
                                if (matrixPerms['task.tasks.assign'] || matrixPerms['assign_task']) userPermsArray.push('assign_task');
                                if (matrixPerms['task.tasks.edit'] || matrixPerms['edit_task']) userPermsArray.push('edit_task');
                                if (matrixPerms['task.mytasks.update'] || matrixPerms['change_status']) userPermsArray.push('change_status');
                                if (matrixPerms['task.mytasks.complete'] || matrixPerms['task.mytasks.update'] || matrixPerms['complete_task']) userPermsArray.push('complete_task');
                                if (matrixPerms['task.tasks.delete'] || matrixPerms['cancel_task']) userPermsArray.push('cancel_task');
                                if (matrixPerms['task.doerscore.view'] || matrixPerms['view_doer_score']) userPermsArray.push('view_doer_score');
                                if (matrixPerms['task.reports.view'] || matrixPerms['view_task_reports']) userPermsArray.push('view_task_reports');
                                if (matrixPerms['task.settings.manage'] || matrixPerms['manage_task_settings']) userPermsArray.push('manage_task_settings');
                                if (matrixPerms['task.settings.frequencies'] || matrixPerms['manage_frequency']) userPermsArray.push('manage_frequency');
                                if (matrixPerms['task.holidays.create'] || matrixPerms['task.holidays.edit'] || matrixPerms['manage_holidays']) userPermsArray.push('manage_holidays');
                                if (matrixPerms['task.holidays.create'] || matrixPerms['manage_weekly_off']) userPermsArray.push('manage_weekly_off');
                                if (matrixPerms['admin.users.view'] || matrixPerms['admin.users.create'] || matrixPerms['admin.users.edit'] || matrixPerms['manage_users']) userPermsArray.push('manage_users');

                                await userApi.updateUser(matrixTargetId, { permissions: Array.from(new Set(userPermsArray)) });
                                if (fetchUsersList) fetchUsersList();
                              } catch (syncErr) {
                                console.warn('Could not sync user permissions to database:', syncErr);
                              }

                              addToast('User permissions saved successfully!', 'success');
                            }
                          } catch (err) {
                            addToast('Error saving permissions: ' + err.message, 'error');
                          } finally {
                            setIsSubmitting(false);
                          }
                        }}
                        disabled={isSubmitting}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '9px 18px',
                          borderRadius: 8,
                          border: 'none',
                          backgroundColor: '#ffffff',
                          color: BRAND,
                          fontSize: 12.5,
                          fontWeight: 800,
                          cursor: isSubmitting ? 'not-allowed' : 'pointer',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <CheckCheck size={16} color={BRAND} />
                        <span>{isSubmitting ? 'Saving...' : 'Save Permissions'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick Module Access Cards (Task Management, CRM, ERP, Admin) */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: 12,
                    marginTop: 14,
                    marginBottom: 14
                  }}>
                    {RBAC_MATRIX_SCHEMA.map(mod => {
                      let totalActions = 0;
                      let activeActions = 0;
                      mod.subModules.forEach(sm => {
                        sm.actions.forEach(act => {
                          totalActions++;
                          if (matrixPerms[`${mod.moduleKey}.${sm.key}.${act}`]) {
                            activeActions++;
                          }
                        });
                      });

                      const isAll = totalActions > 0 && activeActions === totalActions;
                      const isNone = activeActions === 0;

                      const toggleModule = (enable) => {
                        const updated = { ...matrixPerms };
                        mod.subModules.forEach(sm => {
                          sm.actions.forEach(act => {
                            if (enable) {
                              updated[`${mod.moduleKey}.${sm.key}.${act}`] = true;
                            } else {
                              delete updated[`${mod.moduleKey}.${sm.key}.${act}`];
                            }
                          });
                        });
                        setMatrixPerms(updated);
                        addToast(
                          enable
                            ? `Granted all permissions for ${mod.moduleTitle}`
                            : `Revoked all permissions for ${mod.moduleTitle}`,
                          'info'
                        );
                      };

                      return (
                        <div
                          key={mod.moduleKey}
                          style={{
                            backgroundColor: isAll ? '#f0f7fc' : '#ffffff',
                            border: `1px solid ${isAll ? '#bde0fe' : '#e2e8f0'}`,
                            borderRadius: 10,
                            padding: '12px 14px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: 10,
                            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div style={{
                                width: 30,
                                height: 30,
                                borderRadius: 6,
                                backgroundColor: isAll ? BRAND : '#f1f5f9',
                                color: isAll ? '#ffffff' : BRAND,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}>
                                {mod.moduleKey === 'task' && <CheckSquare size={16} />}
                                {mod.moduleKey === 'crm' && <Users size={16} />}
                                {mod.moduleKey === 'erp' && <Layers size={16} />}
                                {mod.moduleKey === 'admin' && <ShieldCheck size={16} />}
                              </div>
                              <div>
                                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>
                                  {mod.moduleTitle}
                                </div>
                                <div style={{ fontSize: 11, color: '#64748b' }}>
                                  {activeActions} / {totalActions} Enabled
                                </div>
                              </div>
                            </div>
                            <span style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: 12,
                              backgroundColor: isAll ? '#dbeafe' : (isNone ? '#f1f5f9' : '#fef3c7'),
                              color: isAll ? BRAND : (isNone ? '#64748b' : '#d97706')
                            }}>
                              {isAll ? 'Full Access' : (isNone ? 'No Access' : 'Partial')}
                            </span>
                          </div>

                          <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                            <button
                              type="button"
                              onClick={() => toggleModule(true)}
                              style={{
                                flex: 1,
                                padding: '5px 8px',
                                borderRadius: 6,
                                border: isAll ? `1px solid ${BRAND}` : '1px solid #cbd5e1',
                                backgroundColor: isAll ? BRAND : '#ffffff',
                                color: isAll ? '#ffffff' : BRAND,
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              Allow All
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleModule(false)}
                              style={{
                                flex: 1,
                                padding: '5px 8px',
                                borderRadius: 6,
                                border: '1px solid #e2e8f0',
                                backgroundColor: '#f8fafc',
                                color: '#64748b',
                                fontSize: 11,
                                fontWeight: 600,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              Revoke
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Quick Actions Bar & Search */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10,
                    padding: '10px 14px',
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: 8
                  }}>
                    <div style={{ position: 'relative', width: 260 }}>
                      <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                      <input
                        type="text"
                        value={matrixSearch}
                        onChange={e => setMatrixSearch(e.target.value)}
                        placeholder="Enter module or action to search..."
                        style={{ width: '100%', padding: '6px 10px 6px 30px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12, outline: 'none', boxSizing: 'border-box' }}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => {
                          const full = {};
                          RBAC_MATRIX_SCHEMA.forEach(m => {
                            m.subModules.forEach(sm => {
                              sm.actions.forEach(act => {
                                full[`${m.moduleKey}.${sm.key}.${act}`] = true;
                              });
                            });
                          });
                          setMatrixPerms(prev => ({ ...prev, ...full }));
                          addToast('Granted full access across all enterprise modules', 'info');
                        }}
                        style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #a7f3d0', backgroundColor: '#ecfdf5', color: '#059669', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                      >
                        Allow All Modules
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMatrixPerms({});
                          addToast('Revoked all module permissions', 'info');
                        }}
                        style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', color: '#475569', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                      >
                        Revoke All Access
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const defaults = DEFAULT_ROLE_PERMISSIONS[matrixTargetId] || DEFAULT_ROLE_PERMISSIONS.user;
                          setMatrixPerms(defaults);
                          setMatrixScope(defaults.scope || 'own');
                          addToast('Reset to standard default permissions', 'info');
                        }}
                        style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#334155', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                      >
                        Reset Defaults
                      </button>
                    </div>
                  </div>

                  {/* Modules Matrix Grid */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {RBAC_MATRIX_SCHEMA.map(mod => {
                      const isExpanded = matrixExpandedModules[mod.moduleKey] !== false;
                      const filteredSubModules = mod.subModules.filter(sm =>
                        !matrixSearch ||
                        sm.label.toLowerCase().includes(matrixSearch.toLowerCase()) ||
                        sm.key.toLowerCase().includes(matrixSearch.toLowerCase())
                      );

                      if (matrixSearch && filteredSubModules.length === 0) return null;

                      // Count active actions in module
                      let activeInModule = 0;
                      let totalInModule = 0;
                      mod.subModules.forEach(sm => {
                        sm.actions.forEach(act => {
                          totalInModule++;
                          if (matrixPerms[`${mod.moduleKey}.${sm.key}.${act}`] || (act === 'view' && matrixPerms[`canViewAllTasks`])) {
                            activeInModule++;
                          }
                        });
                      });

                      return (
                        <div
                          key={mod.moduleKey}
                          style={{
                            border: '1px solid #e2e8f0',
                            borderRadius: 10,
                            backgroundColor: '#ffffff',
                            overflow: 'hidden',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                          }}
                        >
                          {/* Module Header */}
                          <div style={{
                            padding: '12px 18px',
                            background: '#f8fafc',
                            borderBottom: isExpanded ? '1px solid #e2e8f0' : 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            cursor: 'pointer'
                          }} onClick={() => setMatrixExpandedModules(p => ({ ...p, [mod.moduleKey]: !isExpanded }))}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div style={{
                                width: 32,
                                height: 32,
                                borderRadius: 7,
                                backgroundColor: '#eef5fa',
                                color: BRAND,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 800
                              }}>
                                {mod.moduleTitle[0]}
                              </div>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0f172a' }}>
                                    {mod.moduleTitle}
                                  </h3>
                                  <span style={{ fontSize: 11, fontWeight: 700, color: BRAND, background: '#eef5fa', border: '1px solid #deeaf4', padding: '1px 7px', borderRadius: 99 }}>
                                    {activeInModule} / {totalInModule} Granted
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }} onClick={e => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => {
                                  const modPerms = {};
                                  mod.subModules.forEach(sm => {
                                    sm.actions.forEach(act => {
                                      modPerms[`${mod.moduleKey}.${sm.key}.${act}`] = true;
                                    });
                                  });
                                  setMatrixPerms(p => ({ ...p, ...modPerms }));
                                }}
                                style={{ padding: '3px 8px', borderRadius: 5, border: '1px solid #a7f3d0', background: '#ecfdf5', color: '#059669', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                              >
                                Allow All {mod.moduleTitle}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const modPerms = {};
                                  mod.subModules.forEach(sm => {
                                    sm.actions.forEach(act => {
                                      modPerms[`${mod.moduleKey}.${sm.key}.${act}`] = false;
                                    });
                                  });
                                  setMatrixPerms(p => ({ ...p, ...modPerms }));
                                }}
                                style={{ padding: '3px 8px', borderRadius: 5, border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
                              >
                                Revoke Module
                              </button>
                              {isExpanded ? <ChevronDown size={18} color="#64748b" /> : <ChevronRight size={18} color="#64748b" />}
                            </div>
                          </div>

                          {/* Sub-modules Table */}
                          {isExpanded && (
                            <div style={{ overflowX: 'auto' }}>
                              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 12.5 }}>
                                <thead>
                                  <tr style={{ background: '#ffffff', borderBottom: '1px solid #f1f5f9', color: '#64748b' }}>
                                    <th style={{ padding: '10px 18px', fontWeight: 700, width: 220 }}>Sub-Module / Screen</th>
                                    <th style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'center', width: 90 }}>View</th>
                                    <th style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'center', width: 90 }}>Create</th>
                                    <th style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'center', width: 90 }}>Edit</th>
                                    <th style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'center', width: 90 }}>Delete</th>
                                    <th style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'center', width: 100 }}>Approve</th>
                                    <th style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'center', width: 130 }}>Assign / Export</th>
                                    <th style={{ padding: '10px 18px', fontWeight: 700, textAlign: 'right' }}>Quick Toggle</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {filteredSubModules.map(sm => {
                                    const getActVal = (act) => {
                                      const fullKey = `${mod.moduleKey}.${sm.key}.${act}`;
                                      if (matrixPerms[fullKey] !== undefined) return Boolean(matrixPerms[fullKey]);
                                      return Boolean(matrixPerms[act]);
                                    };

                                    const toggleAct = (act) => {
                                      const fullKey = `${mod.moduleKey}.${sm.key}.${act}`;
                                      setMatrixPerms(p => ({
                                        ...p,
                                        [fullKey]: !getActVal(act)
                                      }));
                                    };

                                    const allActionsGranted = sm.actions.every(act => getActVal(act));

                                    return (
                                      <tr key={sm.key} style={{ borderBottom: '1px solid #f8fafc' }}>
                                        <td style={{ padding: '10px 18px', fontWeight: 700, color: '#0f172a' }}>
                                          <div>{sm.label}</div>
                                          <div style={{ fontSize: 10.5, color: '#94a3b8', fontFamily: 'monospace' }}>{mod.moduleKey}.{sm.key}</div>
                                        </td>

                                        {/* View Action */}
                                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                                          {sm.actions.includes('view') ? (
                                            <CorporateCheckbox checked={getActVal('view')} onChange={() => toggleAct('view')} labelOn="View" labelOff="-" />
                                          ) : <span style={{ color: '#cbd5e1' }}>N/A</span>}
                                        </td>

                                        {/* Create Action */}
                                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                                          {sm.actions.includes('create') ? (
                                            <CorporateCheckbox checked={getActVal('create')} onChange={() => toggleAct('create')} labelOn="Create" labelOff="-" />
                                          ) : <span style={{ color: '#cbd5e1' }}>N/A</span>}
                                        </td>

                                        {/* Edit Action */}
                                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                                          {sm.actions.includes('edit') || sm.actions.includes('update') ? (
                                            <CorporateCheckbox checked={getActVal('edit') || getActVal('update')} onChange={() => toggleAct(sm.actions.includes('edit') ? 'edit' : 'update')} labelOn="Edit" labelOff="-" />
                                          ) : <span style={{ color: '#cbd5e1' }}>N/A</span>}
                                        </td>

                                        {/* Delete Action */}
                                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                                          {sm.actions.includes('delete') ? (
                                            <CorporateCheckbox checked={getActVal('delete')} onChange={() => toggleAct('delete')} labelOn="Delete" labelOff="-" />
                                          ) : <span style={{ color: '#cbd5e1' }}>N/A</span>}
                                        </td>

                                        {/* Approve Action */}
                                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                                          {sm.actions.includes('approve') ? (
                                            <CorporateCheckbox checked={getActVal('approve')} onChange={() => toggleAct('approve')} labelOn="Approve" labelOff="-" />
                                          ) : <span style={{ color: '#cbd5e1' }}>N/A</span>}
                                        </td>

                                        {/* Assign / Export / Print Action */}
                                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                                          {sm.actions.includes('assign') ? (
                                            <CorporateCheckbox checked={getActVal('assign')} onChange={() => toggleAct('assign')} labelOn="Assign" labelOff="-" />
                                          ) : sm.actions.includes('export') ? (
                                            <CorporateCheckbox checked={getActVal('export')} onChange={() => toggleAct('export')} labelOn="Export" labelOff="-" />
                                          ) : sm.actions.includes('print') ? (
                                            <CorporateCheckbox checked={getActVal('print')} onChange={() => toggleAct('print')} labelOn="Print" labelOff="-" />
                                          ) : <span style={{ color: '#cbd5e1' }}>N/A</span>}
                                        </td>

                                        {/* Quick Toggle Submodule */}
                                        <td style={{ padding: '8px 18px', textAlign: 'right' }}>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const newVal = !allActionsGranted;
                                              const subPerms = {};
                                              sm.actions.forEach(act => {
                                                subPerms[`${mod.moduleKey}.${sm.key}.${act}`] = newVal;
                                              });
                                              setMatrixPerms(p => ({ ...p, ...subPerms }));
                                            }}
                                            style={{
                                              padding: '3px 8px',
                                              borderRadius: 5,
                                              border: `1px solid ${allActionsGranted ? '#fca5a5' : '#deeaf4'}`,
                                              backgroundColor: allActionsGranted ? '#fef2f2' : '#eef5fa',
                                              color: allActionsGranted ? '#dc2626' : BRAND,
                                              fontSize: 11,
                                              fontWeight: 700,
                                              cursor: 'pointer'
                                            }}
                                          >
                                            {allActionsGranted ? 'Revoke All' : 'Grant All'}
                                          </button>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
            TAB 2: CREDENTIALS DIRECTORY TABLE (ALL USER ACCOUNTS)
           ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'credentials' && (
              <div>
                {/* Filter Bar */}
                <div style={{
                  padding: '12px 20px',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12,
                  background: '#ffffff'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Building size={14} color="#64748b" />
                      <select
                        value={filterDepartment}
                        onChange={e => {
                          const newDept = e.target.value;
                          setFilterDepartment(newDept);
                          if (newDept !== 'all' && filterDesignation !== 'all') {
                            const desigBelongs = designations.some(des =>
                              (des._id || des.id) === filterDesignation &&
                              (des.department?._id || des.department) === newDept
                            );
                            if (!desigBelongs) setFilterDesignation('all');
                          }
                        }}
                        style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12, fontWeight: 600, color: '#334155' }}
                      >
                        <option value="all">All Departments</option>
                        {departments.map(d => (
                          <option key={d._id || d.id} value={d._id || d.id}>{d.departmentName}</option>
                        ))}
                      </select>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Briefcase size={14} color="#64748b" />
                      <select
                        value={filterDesignation}
                        onChange={e => setFilterDesignation(e.target.value)}
                        style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12, fontWeight: 600, color: '#334155' }}
                      >
                        <option value="all">All Designations</option>
                        {designations
                          .filter(des => filterDepartment === 'all' || (des.department?._id || des.department) === filterDepartment)
                          .map(des => (
                            <option key={des._id || des.id} value={des._id || des.id}>{des.designationName}</option>
                          ))}
                      </select>
                    </div>
                  </div>

                  <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>
                    Showing <strong style={{ color: '#0f172a' }}>{filteredCredentials.length}</strong> of {users.length} credentials
                  </div>
                </div>

                {/* Table (Desktop View) */}
                <div className="task-desktop-only" style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                        <th style={{ padding: '12px 16px', fontWeight: 700 }}>Employee User</th>
                        <th style={{ padding: '12px 16px', fontWeight: 700 }}>Department</th>
                        <th style={{ padding: '12px 16px', fontWeight: 700 }}>Designation</th>
                        <th style={{ padding: '12px 16px', fontWeight: 700 }}>Status</th>
                        <th style={{ padding: '12px 16px', fontWeight: 700, textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCredentials.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                            No credential accounts match your search filters.
                          </td>
                        </tr>
                      ) : (
                        filteredCredentials.map(cred => (
                          <tr key={cred.id || cred._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '12px 16px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div style={{
                                  width: 32, height: 32, borderRadius: '50%',
                                  backgroundColor: BRAND, color: '#ffffff',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  fontWeight: 800, fontSize: 13
                                }}>
                                  {cred.name.charAt(0)}
                                </div>
                                <div>
                                  <div style={{ fontWeight: 700, color: '#0f172a' }}>{cred.name}</div>
                                  <div style={{ fontSize: 11.5, color: '#64748b' }}>{cred.email}</div>
                                </div>
                              </div>
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                              {(() => {
                                const deptName = cred.department || (departments.find(d => (d._id || d.id) === cred.departmentId)?.departmentName);
                                if (!deptName) {
                                  return <span style={{ fontSize: 11.5, color: '#94a3b8', fontStyle: 'italic' }}>Unassigned</span>;
                                }
                                return (
                                  <span style={{
                                    fontSize: 12,
                                    fontWeight: 700,
                                    color: '#1e40af',
                                    background: '#eff6ff',
                                    padding: '3px 9px',
                                    borderRadius: 5,
                                    border: '1px solid #bfdbfe',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5
                                  }}>
                                    <Building size={12} color="#3b82f6" />
                                    {deptName}
                                  </span>
                                );
                              })()}
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                              {(() => {
                                const desigName = cred.designation || (designations.find(des => (des._id || des.id) === cred.designationId)?.designationName);
                                if (!desigName) {
                                  return <span style={{ fontSize: 11.5, color: '#94a3b8', fontStyle: 'italic' }}>Unassigned</span>;
                                }
                                return (
                                  <span style={{
                                    fontSize: 12,
                                    fontWeight: 700,
                                    color: '#0369a1',
                                    background: '#f0f9ff',
                                    padding: '3px 9px',
                                    borderRadius: 5,
                                    border: '1px solid #bae6fd',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5
                                  }}>
                                    <Briefcase size={12} color="#0284c7" />
                                    {desigName}
                                  </span>
                                );
                              })()}
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                              <span style={{
                                fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 4,
                                background: cred.isActive !== false ? '#ecfdf5' : '#fef2f2',
                                color: cred.isActive !== false ? '#059669' : '#dc2626',
                                border: `1px solid ${cred.isActive !== false ? '#a7f3d0' : '#fecaca'}`
                              }}>
                                {cred.isActive !== false ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                {/* Permissions Button */}
                                <button
                                  type="button"
                                  onClick={() => handleOpenUserPermissions(cred)}
                                  style={{ padding: '4px 8px', borderRadius: 5, border: '1px solid #a7f3d0', background: '#ecfdf5', color: '#059669', fontSize: 11.5, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                  title="Configure Access Permissions"
                                >
                                  <ShieldCheck size={12} /> Permissions
                                </button>

                                {/* Password Button */}
                                <button
                                  type="button"
                                  onClick={() => handleOpenPasswordModal(cred)}
                                  style={{ padding: '4px 8px', borderRadius: 5, border: '1px solid #fed7aa', background: '#fff7ed', color: '#c2410c', fontSize: 11.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                  title="Reset / Set Password"
                                >
                                  <Key size={11} /> Password
                                </button>

                                {/* Edit Button */}
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditCred(cred)}
                                  style={{ padding: '4px 8px', borderRadius: 5, border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontSize: 11.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                  title="Edit Details"
                                >
                                  <Edit3 size={11} /> Edit
                                </button>

                                {/* Copy Button */}
                                <button
                                  type="button"
                                  onClick={() => handleCopyCred(cred)}
                                  style={{ padding: '4px 8px', borderRadius: 5, border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}
                                  title="Copy Credentials"
                                >
                                  <Copy size={11} />
                                </button>

                                {/* Delete Button */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteTarget({ type: 'cred', item: cred });
                                    setShowDeleteModal(true);
                                  }}
                                  style={{ padding: '4px 8px', borderRadius: 5, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}
                                  title="Delete Account"
                                >
                                  <Trash2 size={11} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card View */}
                <div className="task-mobile-only" style={{ padding: '12px' }}>
                  {filteredCredentials.length === 0 ? (
                    <div style={{ padding: 30, textAlign: 'center', color: '#94a3b8', background: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0' }}>
                      No credential accounts match your search filters.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {filteredCredentials.map(cred => {
                        const deptName = cred.department || (departments.find(d => (d._id || d.id) === cred.departmentId)?.departmentName);
                        const desigName = cred.designation || (designations.find(des => (des._id || des.id) === cred.designationId)?.designationName);
                        return (
                          <div
                            key={cred.id || cred._id}
                            className="task-mobile-card"
                            style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: 10 }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                                <div style={{
                                  width: 36, height: 36, borderRadius: '50%',
                                  backgroundColor: BRAND, color: '#ffffff',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  fontWeight: 800, fontSize: 13, flexShrink: 0
                                }}>
                                  {cred.name ? cred.name.charAt(0).toUpperCase() : 'U'}
                                </div>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {cred.name}
                                  </div>
                                  <div style={{ fontSize: 11.5, color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {cred.email}
                                  </div>
                                </div>
                              </div>
                              <span style={{
                                fontSize: 10.5, fontWeight: 700, padding: '2px 7px', borderRadius: 4,
                                background: cred.isActive !== false ? '#ecfdf5' : '#fef2f2',
                                color: cred.isActive !== false ? '#059669' : '#dc2626',
                                border: `1px solid ${cred.isActive !== false ? '#a7f3d0' : '#fecaca'}`,
                                flexShrink: 0
                              }}>
                                {cred.isActive !== false ? 'Active' : 'Inactive'}
                              </span>
                            </div>

                            {/* Dept & Designation badges */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              {deptName ? (
                                <span style={{
                                  fontSize: 11, fontWeight: 700, color: '#1e40af', background: '#eff6ff',
                                  padding: '2px 7px', borderRadius: 5, border: '1px solid #bfdbfe',
                                  display: 'inline-flex', alignItems: 'center', gap: 4
                                }}>
                                  <Building size={11} color="#3b82f6" />
                                  {deptName}
                                </span>
                              ) : (
                                <span style={{ fontSize: 11, color: '#94a3b8', fontStyle: 'italic' }}>No Dept</span>
                              )}

                              {desigName ? (
                                <span style={{
                                  fontSize: 11, fontWeight: 700, color: '#0369a1', background: '#f0f9ff',
                                  padding: '2px 7px', borderRadius: 5, border: '1px solid #bae6fd',
                                  display: 'inline-flex', alignItems: 'center', gap: 4
                                }}>
                                  <Briefcase size={11} color="#0284c7" />
                                  {desigName}
                                </span>
                              ) : (
                                <span style={{ fontSize: 11, color: '#94a3b8', fontStyle: 'italic' }}>No Designation</span>
                              )}
                            </div>

                            {/* Actions */}
                            <div style={{
                              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                              gap: 6, paddingTop: 10, borderTop: '1px solid #f1f5f9', flexWrap: 'wrap'
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  onClick={() => handleOpenUserPermissions(cred)}
                                  style={{ padding: '5px 8px', borderRadius: 5, border: '1px solid #a7f3d0', background: '#ecfdf5', color: '#059669', fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                >
                                  <ShieldCheck size={11} /> Permissions
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenPasswordModal(cred)}
                                  style={{ padding: '5px 7px', borderRadius: 5, border: '1px solid #fed7aa', background: '#fff7ed', color: '#c2410c', fontSize: 11, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 2 }}
                                >
                                  <Key size={10} /> Pass
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditCred(cred)}
                                  style={{ padding: '5px 7px', borderRadius: 5, border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontSize: 11, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 2 }}
                                >
                                  <Edit3 size={10} /> Edit
                                </button>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                <button
                                  type="button"
                                  onClick={() => handleCopyCred(cred)}
                                  style={{ padding: '5px 7px', borderRadius: 5, border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: 11, cursor: 'pointer' }}
                                  title="Copy Credentials"
                                >
                                  <Copy size={11} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteTarget({ type: 'cred', item: cred });
                                    setShowDeleteModal(true);
                                  }}
                                  style={{ padding: '5px 7px', borderRadius: 5, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: 11, cursor: 'pointer' }}
                                  title="Delete Account"
                                >
                                  <Trash2 size={11} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
            TAB: PENDING REGISTRATION APPROVALS QUEUE (ADMIN APPROVAL)
           ══════════════════════════════════════════════════════════════ */}
            {isSuperAdmin && activeTab === 'approvals' && (
              <div>
                {/* Approvals Header & Sub-bar */}
                <div style={{
                  padding: '14px 20px',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12,
                  background: '#f8fafc'
                }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span>User Registration Approval Queue</span>
                      <span style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 99,
                        backgroundColor: pendingRegistrations.length > 0 ? '#fee2e2' : '#f1f5f9',
                        color: pendingRegistrations.length > 0 ? '#b91c1c' : '#64748b'
                      }}>
                        {pendingRegistrations.length} {pendingRegistrations.length === 1 ? 'Request' : 'Requests'} Pending
                      </span>
                    </h3>
                    <p style={{ margin: '3px 0 0', fontSize: 12, color: '#64748b' }}>
                      Users who registered on the login portal or submitted for approval require an Admin to verify, assign department/designation, and activate.
                    </p>
                  </div>

                  {/* Filters & Action */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <select
                      value={approvalRoleFilter}
                      onChange={e => setApprovalRoleFilter(e.target.value)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 6,
                        border: '1px solid #cbd5e1',
                        fontSize: 12,
                        fontWeight: 600,
                        color: '#334155',
                        backgroundColor: '#ffffff'
                      }}
                    >
                      <option value="all">All Requested Roles</option>
                      <option value="sales_executive">Sales Executive</option>
                      <option value="sales_manager">Sales Manager</option>
                      <option value="admin">Administrator</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => handleOpenCreateCred('', '', true)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 6,
                        border: 'none',
                        backgroundColor: '#059669',
                        color: '#ffffff',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        boxShadow: '0 1px 3px rgba(5,150,105,0.2)'
                      }}
                    >
                      <UserPlus size={13} />
                      <span>Register User for Approval</span>
                    </button>
                  </div>
                </div>

                {/* Approvals Table (Desktop View) */}
                <div className="task-desktop-only" style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                        <th style={{ padding: '12px 18px', fontWeight: 700 }}>Applicant Details</th>
                        <th style={{ padding: '12px 16px', fontWeight: 700 }}>Requested Role</th>
                        <th style={{ padding: '12px 16px', fontWeight: 700 }}>Department / Manager</th>
                        <th style={{ padding: '12px 16px', fontWeight: 700 }}>Submission Time</th>
                        <th style={{ padding: '12px 16px', fontWeight: 700 }}>Status</th>
                        <th style={{ padding: '12px 18px', fontWeight: 700, textAlign: 'right' }}>Admin Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRegistrations.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ padding: '48px 24px', textAlign: 'center' }}>
                            <div style={{ maxWidth: 420, margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                              <div style={{
                                width: 52,
                                height: 52,
                                borderRadius: '50%',
                                backgroundColor: '#ecfdf5',
                                color: '#059669',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: '0 4px 12px rgba(5,150,105,0.15)'
                              }}>
                                <CheckCircle2 size={26} />
                              </div>
                              <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>
                                {pendingRegistrations.length === 0 ? 'All Caught Up! No Pending Approvals' : 'No Matching Requests'}
                              </div>
                              <p style={{ margin: 0, fontSize: 12.5, color: '#64748b', lineHeight: 1.5 }}>
                                {pendingRegistrations.length === 0
                                  ? 'All registered users have been reviewed and activated. When new users register through the signup portal or an admin invites a user for approval, their requests will appear here.'
                                  : 'No pending registration requests matched your search query or role filter.'}
                              </p>
                              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                                {searchQuery && (
                                  <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    style={{
                                      padding: '6px 12px',
                                      borderRadius: 6,
                                      border: '1px solid #cbd5e1',
                                      background: '#ffffff',
                                      fontSize: 12,
                                      fontWeight: 600,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Clear Search
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleOpenCreateCred('', '', true)}
                                  style={{
                                    padding: '6px 14px',
                                    borderRadius: 6,
                                    border: 'none',
                                    background: BRAND,
                                    color: '#ffffff',
                                    fontSize: 12,
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5
                                  }}
                                >
                                  <UserPlus size={13} /> + Test Register User
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredRegistrations.map((reg) => {
                          const initials = (reg.name || 'U')
                            .split(' ')
                            .map(n => n[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase();

                          const formattedDate = reg.submittedAt
                            ? new Date(reg.submittedAt).toLocaleDateString('en-US', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                            : 'Recently';

                          const roleLabel =
                            (reg.backendRole || reg.role) === 'sales_manager'
                              ? 'Sales Manager'
                              : (reg.backendRole || reg.role) === 'admin'
                                ? 'Administrator'
                                : 'Sales Executive';

                          const roleBg =
                            (reg.backendRole || reg.role) === 'admin'
                              ? '#ffedd5'
                              : (reg.backendRole || reg.role) === 'sales_manager'
                                ? '#f3e8ff'
                                : '#e0f2fe';

                          const roleColor =
                            (reg.backendRole || reg.role) === 'admin'
                              ? '#c2410c'
                              : (reg.backendRole || reg.role) === 'sales_manager'
                                ? '#7c3aed'
                                : '#0284c7';

                          return (
                            <tr
                              key={reg.id}
                              style={{
                                borderBottom: '1px solid #f1f5f9',
                                backgroundColor: '#ffffff',
                                transition: 'background-color 0.15s'
                              }}
                            >
                              {/* Applicant Details */}
                              <td style={{ padding: '12px 18px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <div style={{
                                    width: 36,
                                    height: 36,
                                    borderRadius: '50%',
                                    backgroundColor: '#fef3c7',
                                    color: '#b45309',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: 13,
                                    fontWeight: 800,
                                    flexShrink: 0
                                  }}>
                                    {initials}
                                  </div>
                                  <div>
                                    <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 13.5 }}>
                                      {reg.name}
                                    </div>
                                    <div style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                                      <Mail size={11} />
                                      <span>{reg.email}</span>
                                    </div>
                                    {(reg.company?.name || reg.companyName) && (
                                      <div style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 4,
                                        marginTop: 3,
                                        padding: '1px 6px',
                                        borderRadius: 4,
                                        fontSize: 11,
                                        fontWeight: 600,
                                        backgroundColor: '#f0fdf4',
                                        color: '#166534',
                                        border: '1px solid #bbf7d0'
                                      }}>
                                        <Building2 size={10} />
                                        <span>Company: {reg.company?.name || reg.companyName}</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </td>

                              {/* Requested Role */}
                              <td style={{ padding: '12px 16px' }}>
                                <span style={{
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  padding: '3px 8px',
                                  borderRadius: 6,
                                  backgroundColor: roleBg,
                                  color: roleColor,
                                  border: `1px solid ${roleColor}33`,
                                  display: 'inline-block'
                                }}>
                                  {roleLabel}
                                </span>
                              </td>

                              {/* Department & Reporting Manager */}
                              <td style={{ padding: '12px 16px' }}>
                                <div style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
                                  {reg.department || 'Sales Operations'}
                                </div>
                                <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 1 }}>
                                  {reg.reportingManager ? `Reports to: ${reg.reportingManager}` : 'Independent'}
                                </div>
                              </td>

                              {/* Submission Time */}
                              <td style={{ padding: '12px 16px' }}>
                                <div style={{ fontSize: 12, color: '#475569', display: 'flex', alignItems: 'center', gap: 5 }}>
                                  <Clock size={12} color="#94a3b8" />
                                  <span>{formattedDate}</span>
                                </div>
                              </td>

                              {/* Status */}
                              <td style={{ padding: '12px 16px' }}>
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  padding: '3px 8px',
                                  borderRadius: 99,
                                  backgroundColor: '#fffbeb',
                                  color: '#b45309',
                                  border: '1px solid #fde68a'
                                }}>
                                  <span style={{
                                    width: 6,
                                    height: 6,
                                    borderRadius: '50%',
                                    backgroundColor: '#f59e0b',
                                    display: 'inline-block'
                                  }} />
                                  Pending Approval
                                </span>
                              </td>

                              {/* Actions */}
                              <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                  {isSuperAdmin ? (
                                    <>
                                      {/* Review & Approve Button */}
                                      <button
                                        type="button"
                                        onClick={() => handleOpenApprovalModal(reg)}
                                        style={{
                                          padding: '6px 14px',
                                          borderRadius: 7,
                                          border: 'none',
                                          backgroundColor: '#059669',
                                          color: '#ffffff',
                                          fontSize: 12,
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: 5,
                                          boxShadow: '0 1px 3px rgba(5,150,105,0.25)',
                                          transition: 'all 0.15s ease'
                                        }}
                                        title="Review details and assign department/designation to approve"
                                      >
                                        <CheckCircle2 size={13} />
                                        <span>Review &amp; Approve</span>
                                      </button>

                                      {/* Decline Button */}
                                      <button
                                        type="button"
                                        onClick={() => handleDeclineApproval(reg.id, reg.name)}
                                        style={{
                                          padding: '6px 10px',
                                          borderRadius: 7,
                                          border: '1px solid #fecaca',
                                          backgroundColor: '#fef2f2',
                                          color: '#dc2626',
                                          fontSize: 12,
                                          fontWeight: 600,
                                          cursor: 'pointer',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: 4
                                        }}
                                        title="Decline and remove registration request"
                                      >
                                        <X size={13} />
                                        <span>Decline</span>
                                      </button>
                                    </>
                                  ) : (
                                    <span style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 4,
                                      padding: '4px 10px',
                                      borderRadius: 6,
                                      fontSize: 11.5,
                                      fontWeight: 600,
                                      backgroundColor: '#fef3c7',
                                      color: '#92400e',
                                      border: '1px solid #fde68a'
                                    }}>
                                      Awaiting Super Admin Approval
                                    </span>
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

                {/* Mobile Card View */}
                <div className="task-mobile-only" style={{ padding: '12px' }}>
                  {filteredRegistrations.length === 0 ? (
                    <div style={{ padding: '32px 16px', textAlign: 'center', background: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0' }}>
                      <div style={{
                        width: 44, height: 44, borderRadius: '50%', backgroundColor: '#ecfdf5', color: '#059669',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px'
                      }}>
                        <CheckCircle2 size={22} />
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a' }}>
                        {pendingRegistrations.length === 0 ? 'No Pending Approvals' : 'No Matching Requests'}
                      </div>
                      <p style={{ margin: '6px 0 0', fontSize: 12, color: '#64748b' }}>
                        {pendingRegistrations.length === 0
                          ? 'All registered users have been reviewed and activated.'
                          : 'Try clearing your search query or role filter.'}
                      </p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {filteredRegistrations.map((reg) => {
                        const initials = (reg.name || 'U')
                          .split(' ')
                          .map(n => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase();
                        const formattedDate = reg.submittedAt
                          ? new Date(reg.submittedAt).toLocaleDateString('en-US', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          })
                          : 'Recently';
                        const roleLabel =
                          (reg.backendRole || reg.role) === 'sales_manager'
                            ? 'Sales Manager'
                            : (reg.backendRole || reg.role) === 'admin'
                              ? 'Administrator'
                              : 'Sales Executive';
                        const roleBg =
                          (reg.backendRole || reg.role) === 'admin'
                            ? '#ffedd5'
                            : (reg.backendRole || reg.role) === 'sales_manager'
                              ? '#f3e8ff'
                              : '#e0f2fe';
                        const roleColor =
                          (reg.backendRole || reg.role) === 'admin'
                            ? '#c2410c'
                            : (reg.backendRole || reg.role) === 'sales_manager'
                              ? '#7c3aed'
                              : '#0284c7';

                        return (
                          <div
                            key={reg.id}
                            className="task-mobile-card"
                            style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: 10 }}
                          >
                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                                <div style={{
                                  width: 36, height: 36, borderRadius: '50%',
                                  backgroundColor: '#fef3c7', color: '#b45309',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  fontSize: 13, fontWeight: 800, flexShrink: 0
                                }}>
                                  {initials}
                                </div>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {reg.name}
                                  </div>
                                  <div style={{ fontSize: 11.5, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4, marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    <Mail size={11} />
                                    <span>{reg.email}</span>
                                  </div>
                                  {(reg.company?.name || reg.companyName) && (
                                    <div style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 4,
                                      marginTop: 3,
                                      padding: '1px 6px',
                                      borderRadius: 4,
                                      fontSize: 10.5,
                                      fontWeight: 600,
                                      backgroundColor: '#f0fdf4',
                                      color: '#166534',
                                      border: '1px solid #bbf7d0'
                                    }}>
                                      <Building2 size={10} />
                                      <span>Company: {reg.company?.name || reg.companyName}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                              <span style={{
                                fontSize: 10.5, fontWeight: 700, padding: '2px 7px', borderRadius: 99,
                                backgroundColor: '#fffbeb', color: '#b45309', border: '1px solid #fde68a',
                                flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 4
                              }}>
                                <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: '#f59e0b' }} />
                                Pending
                              </span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span style={{
                                fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 5,
                                backgroundColor: roleBg, color: roleColor, border: `1px solid ${roleColor}33`
                              }}>
                                {roleLabel}
                              </span>
                              <span style={{ fontSize: 11.5, color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <Building size={11} /> {reg.department || 'Sales Operations'}
                              </span>
                              <span style={{ fontSize: 11, color: '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: 3, marginLeft: 'auto' }}>
                                <Clock size={11} /> {formattedDate}
                              </span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
                              <button
                                type="button"
                                onClick={() => handleOpenApprovalModal(reg)}
                                style={{
                                  flex: 1, padding: '7px 12px', borderRadius: 6, border: 'none',
                                  backgroundColor: '#059669', color: '#ffffff', fontSize: 12,
                                  fontWeight: 700, cursor: 'pointer', display: 'flex',
                                  alignItems: 'center', justifyContent: 'center', gap: 5
                                }}
                              >
                                <CheckCircle2 size={13} />
                                <span>Review &amp; Approve</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeclineApproval(reg.id, reg.name)}
                                style={{
                                  padding: '7px 12px', borderRadius: 6, border: '1px solid #fecaca',
                                  backgroundColor: '#fef2f2', color: '#dc2626', fontSize: 12,
                                  fontWeight: 600, cursor: 'pointer', display: 'flex',
                                  alignItems: 'center', gap: 4
                                }}
                              >
                                <X size={13} />
                                <span>Decline</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
            TAB 3: DEPARTMENTS (CARDS & TABLE VIEWS)
           ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'departments' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* View Mode & Count Bar */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 10,
                  padding: '10px 14px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8
                }}>
                  <div style={{ fontSize: 13, color: '#475569', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>{filteredDepartments.length} Departments</span>
                    <span style={{ color: '#cbd5e1' }} className="task-desktop-only">|</span>
                    <span style={{ fontSize: 12, color: '#64748b' }} className="task-desktop-only">Live from database with child designations &amp; accounts</span>
                  </div>

                  {/* Toggle Buttons */}
                  <div style={{ display: 'inline-flex', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: 6, padding: 2 }}>
                    <button
                      type="button"
                      onClick={() => setDeptViewMode('cards')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '4px 10px',
                        borderRadius: 4,
                        border: 'none',
                        background: deptViewMode === 'cards' ? BRAND : 'transparent',
                        color: deptViewMode === 'cards' ? '#ffffff' : '#64748b',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      <LayoutGrid size={13} />
                      <span>Cards View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeptViewMode('table')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '4px 10px',
                        borderRadius: 4,
                        border: 'none',
                        background: deptViewMode === 'table' ? BRAND : 'transparent',
                        color: deptViewMode === 'table' ? '#ffffff' : '#64748b',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      <List size={13} />
                      <span>Table View</span>
                    </button>
                  </div>
                </div>

                {/* Empty State */}
                {filteredDepartments.length === 0 ? (
                  <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8', background: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0' }}>
                    <Building size={40} style={{ margin: '0 auto 10px', opacity: 0.35 }} />
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#475569' }}>No departments found</div>
                    <div style={{ fontSize: 13, marginTop: 4 }}>
                      {searchQuery ? 'Try clearing your search query' : 'Get started by adding your first organizational department.'}
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenCreateDept}
                      style={{
                        marginTop: 14,
                        padding: '8px 18px',
                        borderRadius: 7,
                        border: 'none',
                        backgroundColor: BRAND,
                        color: '#ffffff',
                        fontSize: 13,
                        fontWeight: 700,
                        cursor: 'pointer',
                        boxShadow: '0 2px 6px rgba(46,111,160,0.25)'
                      }}
                    >
                      + Add Department
                    </button>
                  </div>
                ) : deptViewMode === 'cards' ? (
                  /* ── Grid / Cards View ── */
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
                    gap: 14
                  }}>
                    {filteredDepartments.map(dept => {
                      const deptId = dept._id || dept.id;
                      const desigsCount = (dept.designationCount !== undefined && dept.designationCount !== null)
                        ? dept.designationCount
                        : designations.filter(des => {
                          const dId = (des.department?._id || des.departmentId || des.department || '').toString();
                          return dId === String(deptId);
                        }).length;
                      const credsCount = getCredentialsForDept(dept).length;
                      const isSafeDeletable = desigsCount === 0 && credsCount === 0;

                      return (
                        <div
                          key={deptId}
                          style={{
                            background: '#ffffff',
                            border: '1px solid #e2e8f0',
                            borderRadius: 12,
                            padding: 16,
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: 14,
                            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                            transition: 'all 0.18s ease'
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.borderColor = '#93c5fd';
                            e.currentTarget.style.boxShadow = '0 6px 18px -3px rgba(46,111,160,0.12)';
                            e.currentTarget.style.transform = 'translateY(-2px)';
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.borderColor = '#e2e8f0';
                            e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.03)';
                            e.currentTarget.style.transform = 'none';
                          }}
                        >
                          {/* Top Header inside Card */}
                          <div>
                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div style={{
                                  width: 38,
                                  height: 38,
                                  borderRadius: 9,
                                  background: '#eff6ff',
                                  color: BRAND,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0
                                }}>
                                  <Building size={20} />
                                </div>
                                <div>
                                  <div
                                    style={{
                                      fontSize: 15,
                                      fontWeight: 800,
                                      color: '#0f172a',
                                      lineHeight: 1.2
                                    }}
                                  >
                                    {dept.departmentName}
                                  </div>
                                  <div style={{ marginTop: 3 }}>
                                    <span style={{
                                      fontSize: 10.5,
                                      fontWeight: 800,
                                      color: '#1e40af',
                                      background: '#eff6ff',
                                      border: '1px solid #bfdbfe',
                                      padding: '1px 6px',
                                      borderRadius: 4,
                                      letterSpacing: '0.04em'
                                    }}>
                                      {dept.departmentCode}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <span style={{
                                fontSize: 10.5,
                                fontWeight: 700,
                                padding: '2px 7px',
                                borderRadius: 999,
                                background: dept.isActive !== false ? '#ecfdf5' : '#f1f5f9',
                                color: dept.isActive !== false ? '#047857' : '#64748b',
                                border: `1px solid ${dept.isActive !== false ? '#a7f3d0' : '#e2e8f0'}`
                              }}>
                                {dept.isActive !== false ? 'Active' : 'Inactive'}
                              </span>
                            </div>

                            {/* Description */}
                            <div style={{
                              fontSize: 12.5,
                              color: '#64748b',
                              marginTop: 10,
                              lineHeight: 1.45,
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                              minHeight: 36
                            }}>
                              {dept.description || 'Organizational department units & staff roles'}
                            </div>
                          </div>

                          {/* Middle: Metrics & Safe Delete Status */}
                          <div>
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              padding: '8px 10px',
                              background: '#f8fafc',
                              borderRadius: 8,
                              border: '1px solid #f1f5f9'
                            }}>
                              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <Briefcase size={14} color={BRAND} />
                                <span style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>
                                  {desigsCount} {desigsCount === 1 ? 'Designation' : 'Designations'}
                                </span>
                              </div>

                              <div style={{ width: 1, height: 16, background: '#cbd5e1' }} />

                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <Users size={14} color="#0284c7" />
                                <span style={{ fontSize: 12, fontWeight: 700, color: '#0284c7' }}>
                                  {credsCount} Users
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons Bar */}
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            gap: 6,
                            paddingTop: 10,
                            borderTop: '1px solid #f1f5f9'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                              <button
                                type="button"
                                onClick={() => handleOpenCreateDesig(deptId)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '5px 10px',
                                  borderRadius: 6,
                                  border: '1px solid #bfdbfe',
                                  background: '#eff6ff',
                                  color: '#1e40af',
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                                title="Add Designation inside this Department (Endpoint POST /api/departments/{id}/designations)"
                              >
                                <Plus size={12} />
                                <span>Desig</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenEditDept(dept)}
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: 6,
                                  border: '1px solid #cbd5e1',
                                  background: '#ffffff',
                                  color: '#475569',
                                  fontSize: 11.5,
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                                title="Edit department (Endpoint PUT /api/departments/{id})"
                              >
                                <Edit3 size={12} />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteTarget({ type: 'dept', item: dept });
                                  setShowDeleteModal(true);
                                }}
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: 6,
                                  border: '1px solid #fecaca',
                                  background: '#fef2f2',
                                  color: '#dc2626',
                                  fontSize: 11.5,
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                                title="Safe Delete Department (Endpoint DELETE /api/departments/{id})"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* ── Table View ── */
                  <div style={{ overflowX: 'auto', background: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                      <thead>
                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                          <th style={{ padding: '12px 16px', fontWeight: 700 }}>Department Name</th>
                          <th style={{ padding: '12px 16px', fontWeight: 700 }}>Code</th>
                          <th style={{ padding: '12px 16px', fontWeight: 700 }}>Description</th>
                          <th style={{ padding: '12px 16px', fontWeight: 700 }}>Child Designations</th>
                          <th style={{ padding: '12px 16px', fontWeight: 700 }}>Accounts</th>
                          <th style={{ padding: '12px 16px', fontWeight: 700 }}>Safe Delete</th>
                          <th style={{ padding: '12px 16px', fontWeight: 700, textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredDepartments.map(dept => {
                          const deptId = dept._id || dept.id;
                          const desigsCount = (dept.designationCount !== undefined && dept.designationCount !== null)
                            ? dept.designationCount
                            : designations.filter(des => {
                              const dId = (des.department?._id || des.departmentId || des.department || '').toString();
                              return dId === String(deptId);
                            }).length;
                          const credsCount = getCredentialsForDept(dept).length;
                          const isSafeDeletable = desigsCount === 0 && credsCount === 0;

                          return (
                            <tr key={deptId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <Building size={16} color={BRAND} />
                                  <span>
                                    {dept.departmentName}
                                  </span>
                                </div>
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                <span style={{ fontSize: 11, fontWeight: 700, color: '#1e40af', background: '#eff6ff', border: '1px solid #bfdbfe', padding: '2px 7px', borderRadius: 4 }}>
                                  {dept.departmentCode}
                                </span>
                              </td>
                              <td style={{ padding: '12px 16px', color: '#64748b', maxWidth: 220 }}>
                                <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {dept.description || 'Organizational department'}
                                </div>
                              </td>
                              <td style={{ padding: '12px 16px', color: '#334155', fontWeight: 600 }}>
                                <span>
                                  {desigsCount} {desigsCount === 1 ? 'Designation' : 'Designations'}
                                </span>
                              </td>
                              <td style={{ padding: '12px 16px', color: '#0284c7', fontWeight: 700 }}>
                                {credsCount} accounts
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                <span style={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                  padding: '2px 6px',
                                  borderRadius: 4,
                                  background: isSafeDeletable ? '#ecfdf5' : '#fef3c7',
                                  color: isSafeDeletable ? '#047857' : '#b45309'
                                }}>
                                  {isSafeDeletable ? 'Safe' : 'Protected'}
                                </span>
                              </td>
                              <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', gap: 6 }}>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenCreateDesig(deptId)}
                                    style={{ padding: '4px 8px', borderRadius: 5, border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1e40af', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
                                    title="Add Designation"
                                  >
                                    + Desig
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditDept(dept)}
                                    style={{ padding: '4px 8px', borderRadius: 5, border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}
                                    title="Edit Department"
                                  >
                                    <Edit3 size={11} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeleteTarget({ type: 'dept', item: dept });
                                      setShowDeleteModal(true);
                                    }}
                                    style={{ padding: '4px 8px', borderRadius: 5, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}
                                    title="Safe Delete Department"
                                  >
                                    <Trash2 size={11} />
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
            )}

            {/* ══════════════════════════════════════════════════════════════
            TAB 4: DESIGNATIONS TABLE
           ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'designations' && (
              <div>
                {/* Desktop Table View */}
                <div className="task-desktop-only" style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                        <th style={{ padding: '12px 16px', fontWeight: 700 }}>Designation</th>
                        <th style={{ padding: '12px 16px', fontWeight: 700 }}>Code</th>
                        <th style={{ padding: '12px 16px', fontWeight: 700 }}>Department</th>
                        <th style={{ padding: '12px 16px', fontWeight: 700 }}>Credentials</th>
                        <th style={{ padding: '12px 16px', fontWeight: 700, textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDesignations.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
                            <Briefcase size={36} style={{ margin: '0 auto 10px', opacity: 0.4 }} />
                            <div style={{ fontSize: 14, fontWeight: 700, color: '#475569' }}>No designations found</div>
                            <div style={{ fontSize: 12.5, marginTop: 4 }}>
                              {searchQuery || filterDepartment !== 'all' ? 'Try changing your search query or department filter' : 'Create designations to define organizational roles.'}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleOpenCreateDesig(filterDepartment !== 'all' ? filterDepartment : '')}
                              style={{
                                marginTop: 14,
                                padding: '7px 16px',
                                borderRadius: 6,
                                border: 'none',
                                backgroundColor: BRAND,
                                color: '#ffffff',
                                fontSize: 12.5,
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              + Add Designation
                            </button>
                          </td>
                        </tr>
                      ) : (
                        filteredDesignations.map(desig => {
                          const deptObj = departments.find(d => (d._id || d.id) === (desig.department?._id || desig.department)) || desig.department;
                          const creds = getCredentialsForDesig(deptObj, desig);

                          return (
                            <tr key={desig._id || desig.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>
                                {desig.designationName}
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                <span style={{ fontSize: 11, fontWeight: 700, color: '#0369a1', background: '#f0f9ff', border: '1px solid #bae6fd', padding: '2px 7px', borderRadius: 4 }}>
                                  {desig.designationCode}
                                </span>
                              </td>
                              <td style={{ padding: '12px 16px', color: '#334155' }}>
                                {deptObj?.departmentName || desig.department?.departmentName || 'Operations'}
                              </td>
                              <td style={{ padding: '12px 16px', color: '#0284c7', fontWeight: 700 }}>
                                {creds.length} users
                              </td>
                              <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', gap: 6 }}>
                                  {/* Permissions Button for Designation */}
                                  <button
                                    type="button"
                                    onClick={() => handleOpenDesigPermissions(desig, deptObj?.departmentName || desig.department?.departmentName)}
                                    style={{ padding: '4px 8px', borderRadius: 5, border: '1px solid #a7f3d0', background: '#ecfdf5', color: '#059669', fontSize: 11.5, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                    title="Configure Access Permissions"
                                  >
                                    <ShieldCheck size={12} /> Permissions
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleOpenCreateCred(desig.department?._id || desig.department, desig._id || desig.id)}
                                    style={{ padding: '4px 8px', borderRadius: 5, border: '1px solid #bae6fd', background: '#f0f9ff', color: '#0284c7', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}
                                  >
                                    + Cred
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditDesig(desig)}
                                    style={{ padding: '4px 8px', borderRadius: 5, border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}
                                  >
                                    <Edit3 size={11} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeleteTarget({ type: 'desig', item: desig });
                                      setShowDeleteModal(true);
                                    }}
                                    style={{ padding: '4px 8px', borderRadius: 5, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards for Designations */}
                <div className="task-mobile-only" style={{ padding: '12px' }}>
                  {filteredDesignations.length === 0 ? (
                    <div style={{ padding: 30, textAlign: 'center', color: '#94a3b8', background: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0' }}>
                      <Briefcase size={32} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: '#475569' }}>No designations found</div>
                      <button
                        type="button"
                        onClick={() => handleOpenCreateDesig(filterDepartment !== 'all' ? filterDepartment : '')}
                        style={{
                          marginTop: 10, padding: '6px 14px', borderRadius: 6, border: 'none',
                          backgroundColor: BRAND, color: '#ffffff', fontSize: 12, fontWeight: 700, cursor: 'pointer'
                        }}
                      >
                        + Add Designation
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {filteredDesignations.map(desig => {
                        const deptObj = departments.find(d => (d._id || d.id) === (desig.department?._id || desig.department)) || desig.department;
                        const creds = getCredentialsForDesig(deptObj, desig);
                        return (
                          <div
                            key={desig._id || desig.id}
                            className="task-mobile-card"
                            style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: 10 }}
                          >
                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                              <div>
                                <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 14 }}>
                                  {desig.designationName}
                                </div>
                                <div style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4, marginTop: 3 }}>
                                  <Building size={11} color="#3b82f6" />
                                  <span>{deptObj?.departmentName || desig.department?.departmentName || 'Operations'}</span>
                                </div>
                              </div>
                              <span style={{ fontSize: 11, fontWeight: 700, color: '#0369a1', background: '#f0f9ff', border: '1px solid #bae6fd', padding: '2px 7px', borderRadius: 4, flexShrink: 0 }}>
                                {desig.designationCode}
                              </span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#0284c7', background: '#f0f9ff', padding: '2px 8px', borderRadius: 4, border: '1px solid #bae6fd', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <Users size={12} /> {creds.length} users
                              </span>
                            </div>

                            <div style={{
                              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                              gap: 6, paddingTop: 10, borderTop: '1px solid #f1f5f9', flexWrap: 'wrap'
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                <button
                                  type="button"
                                  onClick={() => handleOpenDesigPermissions(desig, deptObj?.departmentName || desig.department?.departmentName)}
                                  style={{ padding: '5px 8px', borderRadius: 5, border: '1px solid #a7f3d0', background: '#ecfdf5', color: '#059669', fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                >
                                  <ShieldCheck size={11} /> Permissions
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenCreateCred(desig.department?._id || desig.department, desig._id || desig.id)}
                                  style={{ padding: '5px 8px', borderRadius: 5, border: '1px solid #bae6fd', background: '#f0f9ff', color: '#0284c7', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
                                >
                                  + Cred
                                </button>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditDesig(desig)}
                                  style={{ padding: '5px 8px', borderRadius: 5, border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
                                >
                                  <Edit3 size={11} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteTarget({ type: 'desig', item: desig });
                                    setShowDeleteModal(true);
                                  }}
                                  style={{ padding: '5px 8px', borderRadius: 5, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
                                >
                                  <Trash2 size={11} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
            TAB: PLANT MASTER (MULTI-UNIT PRODUCTION FACILITIES)
           ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'plants' && (
              <div style={{ padding: '0 4px' }}>
                <ErpPlantMaster embedded={true} />
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
            TAB: CITY MASTER
           ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'cities' && (
              <CityMasterTab onNavigateToAreas={(cityName) => {
                setSelectedCityForArea(cityName || 'all');
                setActiveTab('areas');
              }} />
            )}

            {/* ══════════════════════════════════════════════════════════════
            TAB 5: AREA MASTER & TERRITORIES (CRM LEAD ASSIGNMENT)
           ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'areas' && (
              <AreaMasterTab initialCityFilter={selectedCityForArea} />
            )}

            {/* ══════════════════════════════════════════════════════════════
            TAB 6: GLOBAL SYSTEM & TASK SETTINGS
           ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'settings' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: 20 }}>
                {/* Header Banner */}
                <div style={{
                  background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                  borderRadius: 12,
                  padding: '20px 24px',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 16,
                  boxShadow: '0 4px 14px rgba(15,23,42,0.15)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 10,
                      backgroundColor: 'rgba(255,255,255,0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#38bdf8'
                    }}>
                      <Settings size={24} />
                    </div>
                    <div>
                      <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#ffffff' }}>
                        Global System &amp; Task Preferences
                      </h2>
                      <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#94a3b8' }}>
                        Configure enterprise defaults, task automation rules, office hours, public holidays, and security policies.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveSysSettings}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '9px 20px',
                      borderRadius: 8,
                      border: 'none',
                      backgroundColor: '#0284c7',
                      color: '#ffffff',
                      fontSize: 13,
                      fontWeight: 800,
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(2,132,199,0.4)',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <CheckCheck size={16} />
                    <span>Save All Settings</span>
                  </button>
                </div>

                {/* 2-Column Cards Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>

                  {/* Section 1: Company Profile & Workspace Defaults */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 12, borderBottom: '1px solid #f1f5f9' }}>
                      <Building size={18} color={BRAND} />
                      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0f172a' }}>Organization &amp; Workspace</h3>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 5 }}>Company / Workspace Name</label>
                      <input
                        type="text"
                        value={sysSettings.companyName}
                        onChange={e => setSysSettings({ ...sysSettings, companyName: e.target.value })}
                        style={{ width: '100%', height: 38, padding: '0 12px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13, outline: 'none' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 5 }}>Admin Support Email</label>
                      <input
                        type="email"
                        value={sysSettings.supportEmail}
                        onChange={e => setSysSettings({ ...sysSettings, supportEmail: e.target.value })}
                        style={{ width: '100%', height: 38, padding: '0 12px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13, outline: 'none' }}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div>
                        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 5 }}>Timezone</label>
                        <select
                          value={sysSettings.timezone}
                          onChange={e => setSysSettings({ ...sysSettings, timezone: e.target.value })}
                          style={{ width: '100%', height: 38, padding: '0 8px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12.5, fontWeight: 600, outline: 'none' }}
                        >
                          <option value="Asia/Kolkata (IST +5:30)">IST (+5:30)</option>
                          <option value="UTC">UTC (+0:00)</option>
                          <option value="America/New_York (EST -5:00)">EST (-5:00)</option>
                          <option value="Europe/London (GMT +0:00)">GMT (+0:00)</option>
                        </select>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 5 }}>Currency</label>
                        <select
                          value={sysSettings.currency}
                          onChange={e => setSysSettings({ ...sysSettings, currency: e.target.value })}
                          style={{ width: '100%', height: 38, padding: '0 8px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12.5, fontWeight: 600, outline: 'none' }}
                        >
                          <option value="INR (₹)">INR (₹)</option>
                          <option value="USD ($)">USD ($)</option>
                          <option value="EUR (€)">EUR (€)</option>
                          <option value="GBP (£)">GBP (£)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Task Management & Automation Defaults */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 12, borderBottom: '1px solid #f1f5f9' }}>
                      <CheckSquare size={18} color="#0284c7" />
                      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0f172a' }}>Task Management Rules</h3>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div>
                        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 5 }}>Default Priority</label>
                        <select
                          value={sysSettings.defaultTaskPriority}
                          onChange={e => setSysSettings({ ...sysSettings, defaultTaskPriority: e.target.value })}
                          style={{ width: '100%', height: 38, padding: '0 8px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12.5, fontWeight: 600, outline: 'none' }}
                        >
                          <option value="Low">Low</option>
                          <option value="Medium">Medium</option>
                          <option value="High">High</option>
                          <option value="Urgent">Urgent</option>
                        </select>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 5 }}>Default Due Days</label>
                        <select
                          value={sysSettings.defaultDueDays}
                          onChange={e => setSysSettings({ ...sysSettings, defaultDueDays: Number(e.target.value) })}
                          style={{ width: '100%', height: 38, padding: '0 8px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12.5, fontWeight: 600, outline: 'none' }}
                        >
                          <option value={1}>1 Day (24 Hours)</option>
                          <option value={3}>3 Days</option>
                          <option value={7}>7 Days (1 Week)</option>
                          <option value={14}>14 Days (2 Weeks)</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0' }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Allow Sub-tasks</div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>Permit assigning breakdown checklist items</div>
                      </div>
                      <CorporateCheckbox
                        checked={sysSettings.allowSubtasks}
                        onChange={val => setSysSettings({ ...sysSettings, allowSubtasks: val })}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0' }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Auto-assign Manager as Reviewer</div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>CC reporting manager on task completion</div>
                      </div>
                      <CorporateCheckbox
                        checked={sysSettings.autoAssignManager}
                        onChange={val => setSysSettings({ ...sysSettings, autoAssignManager: val })}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0' }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Overdue Task Escalations</div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>Send daily reminders for overdue tasks</div>
                      </div>
                      <CorporateCheckbox
                        checked={sysSettings.overdueAlerts}
                        onChange={val => setSysSettings({ ...sysSettings, overdueAlerts: val })}
                      />
                    </div>
                  </div>

                  {/* Section 3: Operating Schedule & Working Days */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 12, borderBottom: '1px solid #f1f5f9' }}>
                      <Clock size={18} color="#d97706" />
                      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0f172a' }}>Working Days &amp; Calendar</h3>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 5 }}>Official Working Days</label>
                      <select
                        value={sysSettings.workingDays}
                        onChange={e => setSysSettings({ ...sysSettings, workingDays: e.target.value })}
                        style={{ width: '100%', height: 38, padding: '0 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12.5, fontWeight: 600, outline: 'none' }}
                      >
                        <option value="mon_fri">Monday – Friday (5 Days Work Week)</option>
                        <option value="mon_sat">Monday – Saturday (6 Days Work Week)</option>
                        <option value="mon_sat_alt">Mon – Sat (Alternate Saturdays Off)</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 5 }}>Office Shift Hours</label>
                      <input
                        type="text"
                        value={sysSettings.shiftHours}
                        onChange={e => setSysSettings({ ...sysSettings, shiftHours: e.target.value })}
                        placeholder="e.g. 09:30 AM - 06:30 PM"
                        style={{ width: '100%', height: 38, padding: '0 12px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 13, outline: 'none' }}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0' }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Exclude Holidays from Due Dates</div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>Skip public holidays in deadline calculations</div>
                      </div>
                      <CorporateCheckbox
                        checked={sysSettings.excludeHolidays}
                        onChange={val => setSysSettings({ ...sysSettings, excludeHolidays: val })}
                      />
                    </div>
                  </div>

                  {/* Section 4: Security & User Sign-up Governance */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 12, borderBottom: '1px solid #f1f5f9' }}>
                      <Lock size={18} color="#059669" />
                      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0f172a' }}>Security &amp; User Governance</h3>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0' }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Require Admin Approval for Signup</div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>New signups go to Pending Approvals</div>
                      </div>
                      <CorporateCheckbox
                        checked={sysSettings.requireSignupApproval}
                        onChange={val => setSysSettings({ ...sysSettings, requireSignupApproval: val })}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0' }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Enforce Strong Passwords</div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>Require numbers, symbols, and min 8 chars</div>
                      </div>
                      <CorporateCheckbox
                        checked={sysSettings.strongPassword}
                        onChange={val => setSysSettings({ ...sysSettings, strongPassword: val })}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 5 }}>Inactivity Session Timeout</label>
                      <select
                        value={sysSettings.sessionTimeout}
                        onChange={e => setSysSettings({ ...sysSettings, sessionTimeout: e.target.value })}
                        style={{ width: '100%', height: 38, padding: '0 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12.5, fontWeight: 600, outline: 'none' }}
                      >
                        <option value="30m">30 Minutes</option>
                        <option value="1h">1 Hour</option>
                        <option value="4h">4 Hours</option>
                        <option value="8h">8 Hours (Standard Shift)</option>
                        <option value="never">Never (Stay Signed In)</option>
                      </select>
                    </div>
                  </div>

                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════
          ACCESS PERMISSIONS MANAGEMENT MODAL (MODULE TABBED & SUPER ADMIN)
         ══════════════════════════════════════════════════════════════ */}
      {showPermModal && permTarget && (() => {
        const isSuperAdmin = Boolean(
          currentUser?.backendRole === 'super_admin' ||
          currentUser?.role === 'super_admin' ||
          currentUser?.backendRole === 'admin' ||
          currentUser?.role === 'admin' ||
          currentUser?.isAdmin === true
        );
        const activeModuleSchema = RBAC_MATRIX_SCHEMA.find(m => m.moduleKey === activePermModule) || RBAC_MATRIX_SCHEMA[0];
        const moduleActionKeys = (activeModuleSchema?.subModules || []).flatMap(sm => (sm.actions || []).map(act => `${activePermModule}.${sm.key}.${act}`));
        const isModuleEnabled = moduleActionKeys.length > 0
          ? moduleActionKeys.every(k => Boolean(permValues[k]))
          : (activePermModule === 'crm' ? Boolean(permValues.canAccessCRM) : false);

        const toggleModuleMaster = (moduleKey, enable) => {
          setPermValues(prev => {
            const next = { ...prev };
            if (moduleKey === 'task') {
              next.canViewMyTasks = Boolean(enable);
              next.canViewAllTasks = Boolean(enable);
              next.canCreateTask = Boolean(enable);
              next.canEditTask = Boolean(enable);
            }
            if (moduleKey === 'crm') {
              next.canAccessCRM = Boolean(enable);
            }
            if (moduleKey === 'admin') {
              next.canManageUsers = Boolean(enable);
              next.canManageDepartments = Boolean(enable);
              next.canManageDesignations = Boolean(enable);
            }

            const schemaMod = RBAC_MATRIX_SCHEMA.find(m => m.moduleKey === moduleKey);
            if (schemaMod) {
              schemaMod.subModules.forEach(sm => {
                sm.actions.forEach(act => {
                  const k = `${moduleKey}.${sm.key}.${act}`;
                  next[k] = Boolean(enable);
                });
              });
            }
            return next;
          });
        };

        return (
          <div style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)',
            backdropFilter: 'blur(4px)', zIndex: 9999,
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
          }} onClick={() => setShowPermModal(false)}>
            <div
              className="modal-container"
              style={{
                backgroundColor: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 860,
                maxHeight: '90vh', overflow: 'hidden', boxSizing: 'border-box',
                boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column'
              }}
              onClick={e => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div style={{
                padding: '16px 22px', borderBottom: '1px solid #e2e8f0',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                backgroundColor: '#f8fafc'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{
                    width: 38, height: 38, borderRadius: 10,
                    backgroundColor: '#eef5fa', color: BRAND,
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <ShieldCheck size={22} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800, color: '#0f172a' }}>
                        Access Permissions: {permTarget.title}
                      </h3>
                      <span style={{
                        fontSize: 10.5, fontWeight: 700,
                        padding: '2px 8px', borderRadius: 99,
                        backgroundColor: '#eef5fa', color: BRAND,
                        border: '1px solid #cbe0f0'
                      }}>
                        {permTarget.type === 'desig' ? 'Designation Level' : 'User Account Override'}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                      {permTarget.subTitle} &bull; <strong style={{ color: BRAND }}>Super Admin Governance</strong>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPermModal(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: 4 }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Module Selector Tabs Bar (Task Mgmt, CRM, ERP, Admin) */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '12px 22px',
                backgroundColor: '#ffffff',
                borderBottom: '1.5px solid #e2e8f0',
                overflowX: 'auto'
              }}>
                {[
                  { id: 'task', label: 'Task Management', icon: CheckSquare },
                  { id: 'crm', label: 'CRM System', icon: Users },
                  { id: 'erp', label: 'ERP System', icon: Factory },
                  { id: 'admin', label: 'Administration', icon: ShieldCheck }
                ].map(tab => {
                  const TabIcon = tab.icon;
                  const isSelected = activePermModule === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActivePermModule(tab.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '9px 16px',
                        borderRadius: 8,
                        border: isSelected ? `1.5px solid ${BRAND}` : '1px solid #e2e8f0',
                        backgroundColor: isSelected ? BRAND : '#f8fafc',
                        color: isSelected ? '#ffffff' : '#475569',
                        fontSize: 13,
                        fontWeight: isSelected ? 800 : 600,
                        cursor: 'pointer',
                        boxShadow: isSelected ? '0 2px 6px rgba(46,111,160,0.22)' : 'none',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <TabIcon size={16} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Module Content Body */}
              <div style={{ padding: '14px 18px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>

                {/* Super Admin Notice if not admin */}
                {!isSuperAdmin && (
                  <div style={{
                    padding: '8px 12px',
                    borderRadius: 6,
                    backgroundColor: '#fffbeb',
                    border: '1px solid #fde68a',
                    color: '#b45309',
                    fontSize: 12,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8
                  }}>
                    <Lock size={14} />
                    <span>Super Admin Control Only: Roles & permissions management is restricted to Super Admin accounts.</span>
                  </div>
                )}

                {/* Module Master Checkbox Bar */}
                <div style={{
                  padding: '8px 14px',
                  borderRadius: 8,
                  backgroundColor: isModuleEnabled ? '#eef5fa' : '#f8fafc',
                  border: `1px solid ${isModuleEnabled ? BRAND : '#e2e8f0'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10
                }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: isSuperAdmin ? 'pointer' : 'not-allowed' }}>
                    <input
                      type="checkbox"
                      id="moduleMasterCheck"
                      checked={isModuleEnabled}
                      disabled={!isSuperAdmin}
                      onChange={e => toggleModuleMaster(activePermModule, e.target.checked)}
                      style={{ width: 16, height: 16, accentColor: BRAND, cursor: isSuperAdmin ? 'pointer' : 'not-allowed' }}
                    />
                    <span style={{ fontSize: 13, fontWeight: 800, color: isModuleEnabled ? BRAND : '#334155' }}>
                      Enable All {activeModuleSchema.moduleTitle} Permissions
                    </span>
                  </label>

                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      disabled={!isSuperAdmin}
                      onClick={() => toggleModuleMaster(activePermModule, true)}
                      style={{ padding: '4px 10px', borderRadius: 5, border: '1px solid #a7f3d0', backgroundColor: '#ecfdf5', color: '#059669', fontSize: 11.5, fontWeight: 700, cursor: isSuperAdmin ? 'pointer' : 'not-allowed' }}
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      disabled={!isSuperAdmin}
                      onClick={() => toggleModuleMaster(activePermModule, false)}
                      style={{ padding: '4px 10px', borderRadius: 5, border: '1px solid #fecaca', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: 11.5, fontWeight: 700, cursor: isSuperAdmin ? 'pointer' : 'not-allowed' }}
                    >
                      Deselect All
                    </button>
                  </div>
                </div>

                {/* Sub-modules Compact Side-by-Side Listing */}
                <div style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  overflow: 'hidden',
                  backgroundColor: '#ffffff'
                }}>
                  {activeModuleSchema.subModules.map((sub, idx) => (
                    <div
                      key={sub.key}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        borderBottom: idx < activeModuleSchema.subModules.length - 1 ? '1px solid #f1f5f9' : 'none',
                        backgroundColor: idx % 2 === 0 ? '#ffffff' : '#fafafa',
                        flexWrap: 'wrap',
                        gap: 10
                      }}
                    >
                      <div style={{ minWidth: 160, fontWeight: 700, fontSize: 13, color: '#0f172a' }}>
                        {sub.label}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
                        {sub.actions.map(act => {
                          const key = `${activePermModule}.${sub.key}.${act}`;
                          const isChecked = Boolean(permValues[key]);
                          const actionLabel = act === 'view' ? 'View' : act === 'create' ? 'Create' : act === 'edit' ? 'Edit' : act === 'delete' ? 'Delete' : act === 'approve' ? 'Approve' : act === 'export' ? 'Export' : act === 'print' ? 'Print' : act === 'assign' ? 'Assign' : act === 'update' ? 'Update' : act;

                          return (
                            <label
                              key={act}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                fontSize: 12.5,
                                fontWeight: isChecked ? 700 : 500,
                                color: isChecked ? BRAND : '#475569',
                                cursor: isSuperAdmin ? 'pointer' : 'not-allowed',
                                userSelect: 'none',
                                padding: '3px 7px',
                                borderRadius: 5,
                                backgroundColor: isChecked ? '#eef5fa' : 'transparent',
                                border: isChecked ? '1px solid #cbe0f0' : '1px solid transparent',
                                transition: 'all 0.1s ease'
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                disabled={!isSuperAdmin}
                                onChange={e => {
                                  setPermValues(p => ({ ...p, [key]: e.target.checked }));
                                }}
                                style={{ width: 15, height: 15, accentColor: BRAND, cursor: isSuperAdmin ? 'pointer' : 'not-allowed' }}
                              />
                              <span>{actionLabel}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

              </div>

              {/* Modal Footer */}
              <div style={{
                padding: '14px 22px',
                borderTop: '1px solid #e2e8f0',
                backgroundColor: '#f8fafc',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>
                  Total Enabled Permissions: <strong style={{ color: BRAND, fontSize: 13.5 }}>{Object.keys(permValues).filter(k => permValues[k]).length}</strong>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setShowPermModal(false)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 7,
                      border: '1px solid #cbd5e1',
                      backgroundColor: '#ffffff',
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: '#475569',
                      cursor: 'pointer'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSavePermissionsModal}
                    disabled={isSubmitting}
                    style={{
                      padding: '8px 22px',
                      borderRadius: 7,
                      border: 'none',
                      backgroundColor: BRAND,
                      color: '#ffffff',
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: isSubmitting ? 'not-allowed' : 'pointer',
                      boxShadow: '0 2px 6px rgba(46,111,160,0.25)'
                    }}
                  >
                    {isSubmitting ? 'Saving...' : 'Save Permissions'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ══════════════════════════════════════════════════════════════
          CREATE / EDIT DEPARTMENT MODAL
         ══════════════════════════════════════════════════════════════ */}
      {showDeptModal && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)',
          backdropFilter: 'blur(3px)', zIndex: 10005,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
        }} onClick={() => setShowDeptModal(false)}>
          <div style={{
            backgroundColor: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 480,
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building size={18} color={BRAND} />
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
                  {editingDept ? 'Edit Department' : 'Add Department'}
                </h3>
              </div>
              <button type="button" onClick={() => setShowDeptModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveDept} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Department Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={deptForm.departmentName}
                  onChange={e => {
                    const nameVal = e.target.value;
                    setDeptForm(p => ({
                      ...p,
                      departmentName: nameVal,
                      departmentCode: generateAutoCode(nameVal)
                    }));
                  }}
                  placeholder="Enter department name..."
                  style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Department Code <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={deptForm.departmentCode}
                  onChange={e => setDeptForm(p => ({ ...p, departmentCode: e.target.value.toUpperCase() }))}
                  placeholder="Enter department code..."
                  style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Description
                </label>
                <textarea
                  rows={2}
                  value={deptForm.description}
                  onChange={e => setDeptForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Enter description..."
                  style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 7, resize: 'none' }}
                />
              </div>

              {/* Head of Department (HOD) */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Department Head (HOD)
                </label>
                <select
                  value={deptForm.hodId || ''}
                  onChange={e => setDeptForm(p => ({ ...p, hodId: e.target.value }))}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7, backgroundColor: '#ffffff' }}
                >
                  <option value="">-- No HOD Assigned --</option>
                  {users.map(u => (
                    <option key={u._id || u.id} value={u._id || u.id}>
                      {u.name} ({u.email}) {u.isHod ? '★ Existing HOD' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Multi-User Selection (Department ↔ User Many-to-Many) */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>
                    Assign Users ({deptForm.userIds?.length || 0} selected)
                  </label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => setDeptForm(p => ({ ...p, userIds: users.map(u => (u._id || u.id).toString()) }))}
                      style={{ background: 'none', border: 'none', color: BRAND, fontSize: 11, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                    >
                      All
                    </button>
                    <span style={{ color: '#cbd5e1' }}>|</span>
                    <button
                      type="button"
                      onClick={() => setDeptForm(p => ({ ...p, userIds: [] }))}
                      style={{ background: 'none', border: 'none', color: '#64748b', fontSize: 11, fontWeight: 600, cursor: 'pointer', padding: 0 }}
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div style={{ maxHeight: 120, overflowY: 'auto', border: '1px solid #cbd5e1', borderRadius: 7, padding: '4px 6px', display: 'flex', flexDirection: 'column', gap: 3, backgroundColor: '#f8fafc' }}>
                  {users.length === 0 ? (
                    <div style={{ padding: 6, fontSize: 11, color: '#94a3b8', textAlign: 'center' }}>No users found</div>
                  ) : (
                    users.map(u => {
                      const uId = (u._id || u.id).toString();
                      const isChecked = (deptForm.userIds || []).map(id => id.toString()).includes(uId);
                      return (
                        <label key={uId} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '3px 6px', borderRadius: 5, backgroundColor: isChecked ? '#eff6ff' : '#ffffff', border: `1px solid ${isChecked ? '#bfdbfe' : '#e2e8f0'}`, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              const cur = (deptForm.userIds || []).map(id => id.toString());
                              const updated = isChecked ? cur.filter(id => id !== uId) : [...cur, uId];
                              setDeptForm(p => ({ ...p, userIds: updated }));
                            }}
                            style={{ accentColor: BRAND }}
                          />
                          <span style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>{u.name}</span>
                          <span style={{ fontSize: 11, color: '#64748b', marginLeft: 'auto' }}>{u.email}</span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  onClick={() => setShowDeptModal(false)}
                  style={{ padding: '8px 16px', borderRadius: 7, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontSize: 13, fontWeight: 600, color: '#475569', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{ padding: '8px 20px', borderRadius: 7, border: 'none', backgroundColor: BRAND, color: '#ffffff', fontSize: 13, fontWeight: 700, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                >
                  {isSubmitting ? 'Saving...' : editingDept ? 'Update Department' : 'Create Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          CREATE / EDIT DESIGNATION MODAL
         ══════════════════════════════════════════════════════════════ */}
      {showDesigModal && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)',
          backdropFilter: 'blur(3px)', zIndex: 10005,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
        }} onClick={() => setShowDesigModal(false)}>
          <div style={{
            backgroundColor: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 500,
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Briefcase size={18} color={BRAND} />
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
                  {editingDesig ? 'Edit Designation' : 'Add Designation'}
                </h3>
              </div>
              <button type="button" onClick={() => setShowDesigModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveDesig} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Department <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  required
                  value={desigForm.department}
                  onChange={e => setDesigForm(p => ({ ...p, department: e.target.value }))}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7, backgroundColor: '#ffffff' }}
                >
                  <option value="">-- Select Department --</option>
                  {departments.map(d => (
                    <option key={d._id || d.id} value={d._id || d.id}>{d.departmentName} ({d.departmentCode})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Designation Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={desigForm.designationName}
                  onChange={e => {
                    const nameVal = e.target.value;
                    setDesigForm(p => ({
                      ...p,
                      designationName: nameVal,
                      designationCode: generateAutoCode(nameVal)
                    }));
                  }}
                  placeholder="Enter designation name..."
                  style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Designation Code <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={desigForm.designationCode}
                  onChange={e => setDesigForm(p => ({ ...p, designationCode: e.target.value.toUpperCase() }))}
                  placeholder="Enter designation code..."
                  style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Description
                </label>
                <textarea
                  rows={2}
                  value={desigForm.description}
                  onChange={e => setDesigForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Enter description..."
                  style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 7, resize: 'none' }}
                />
              </div>

              {/* Module Access Assignment Checkboxes */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a' }}>
                  Module Access Permissions for this Designation:
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={desigForm.enableTask}
                      onChange={e => setDesigForm(p => ({ ...p, enableTask: e.target.checked }))}
                    />
                    <span>Task Mgmt</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={desigForm.enableCrm}
                      onChange={e => setDesigForm(p => ({ ...p, enableCrm: e.target.checked }))}
                    />
                    <span>CRM System</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={desigForm.enableErp}
                      onChange={e => setDesigForm(p => ({ ...p, enableErp: e.target.checked }))}
                    />
                    <span>ERP System</span>
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  onClick={() => setShowDesigModal(false)}
                  style={{ padding: '8px 16px', borderRadius: 7, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontSize: 13, fontWeight: 600, color: '#475569', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{ padding: '8px 20px', borderRadius: 7, border: 'none', backgroundColor: BRAND, color: '#ffffff', fontSize: 13, fontWeight: 700, cursor: isSubmitting ? 'not-allowed' : 'pointer', boxShadow: '0 1px 3px rgba(46,111,160,0.2)' }}
                >
                  {isSubmitting ? 'Saving...' : editingDesig ? 'Update Designation' : 'Create Designation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          CREATE / EDIT CREDENTIAL (USER ACCOUNT) MODAL
         ══════════════════════════════════════════════════════════════ */}
      {showCredModal && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)',
          backdropFilter: 'blur(3px)', zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
        }} onClick={() => setShowCredModal(false)}>
          <div style={{
            backgroundColor: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 540,
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserPlus size={18} color="#0284c7" />
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
                  {editingCred ? 'Edit Credential Account' : 'New Employee Credential'}
                </h3>
              </div>
              <button type="button" onClick={() => setShowCredModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCred} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Full Employee Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={credForm.name}
                  onChange={e => setCredForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="Enter full name..."
                  style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Login Email ID <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="email"
                  required
                  value={credForm.email}
                  onChange={e => setCredForm(p => ({ ...p, email: e.target.value }))}
                  placeholder="Enter email address..."
                  style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7 }}
                />
              </div>

              {/* Password field */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  {editingCred ? 'New Password (leave blank to keep current)' : 'Login Password *'}
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required={!editingCred}
                    value={credForm.password}
                    onChange={e => setCredForm(p => ({ ...p, password: e.target.value }))}
                    placeholder={editingCred ? 'Enter new password (optional)...' : 'Enter password...'}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '8px 36px 8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Department & Designation Selectors */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Department <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    required
                    value={credForm.department}
                    onChange={e => {
                      const newDept = e.target.value;
                      if (newDept === '__add_new_department__') {
                        handleOpenCreateDept();
                        return;
                      }
                      const desigMatches = designations.filter(des => (des.department?._id || des.department) === newDept);
                      setCredForm(p => ({
                        ...p,
                        department: newDept,
                        designation: desigMatches[0] ? (desigMatches[0]._id || desigMatches[0].id) : ''
                      }));
                    }}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7, backgroundColor: '#ffffff' }}
                  >
                    <option value="">-- Select Department --</option>
                    {departments.map(d => (
                      <option key={d._id || d.id} value={d._id || d.id}>{d.departmentName}</option>
                    ))}
                    <option value="__add_new_department__" style={{ color: BRAND, fontWeight: 700 }}>
                      + Add Department
                    </option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Designation <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    required
                    value={credForm.designation}
                    onChange={e => {
                      const newDesig = e.target.value;
                      if (newDesig === '__add_new_designation__') {
                        handleOpenCreateDesig(credForm.department || '');
                        return;
                      }
                      setCredForm(p => ({ ...p, designation: newDesig }));
                    }}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7, backgroundColor: '#ffffff' }}
                  >
                    <option value="">-- Select Designation --</option>
                    {designations
                      .filter(des => !credForm.department || (des.department?._id || des.department) === credForm.department)
                      .map(des => (
                        <option key={des._id || des.id} value={des._id || des.id}>{des.designationName}</option>
                      ))}
                    <option value="__add_new_designation__" style={{ color: BRAND, fontWeight: 700 }}>
                      + Add Designation
                    </option>
                  </select>
                  {credForm.department && designations.filter(des => (des.department?._id || des.department) === credForm.department).length === 0 && (
                    <div style={{ fontSize: 11, color: '#d97706', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <AlertTriangle size={12} /> No designations linked to this department yet. Please add one under Designation Master.
                    </div>
                  )}
                </div>
              </div>

              {/* Reporting Manager */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Reporting Manager
                </label>
                <select
                  value={credForm.reportingManager}
                  onChange={e => setCredForm(p => ({ ...p, reportingManager: e.target.value }))}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7, backgroundColor: '#ffffff' }}
                >
                  <option value="">-- None / Independent --</option>
                  {users
                    .filter(u => (u.id || u._id) !== (editingCred?.id || editingCred?._id))
                    .map(u => (
                      <option key={u.id || u._id} value={u.id || u._id}>{u.name} ({u.designation || u.roleLabel || u.role})</option>
                    ))}
                </select>
              </div>

              {/* Active Toggle */}
              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={credForm.isActive}
                    onChange={e => setCredForm(p => ({ ...p, isActive: e.target.checked }))}
                  />
                  <span>Active Credential Account (User can log in)</span>
                </label>
              </div>

              {/* Approval vs Direct Activation Choice */}
              {!editingCred && (
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8
                }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>
                    Account Activation &amp; Approval Flow:
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="approvalMode"
                      checked={!credForm.requireApproval}
                      onChange={() => setCredForm(p => ({ ...p, requireApproval: false, isActive: true }))}
                    />
                    <span>Direct Activation (Active immediately, user can sign in)</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 700, color: '#b45309', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="approvalMode"
                      checked={credForm.requireApproval}
                      onChange={() => setCredForm(p => ({ ...p, requireApproval: true, isActive: false }))}
                    />
                    <span>Submit to Admin Approval Queue (Requires Admin verification before sign in)</span>
                  </label>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  onClick={() => setShowCredModal(false)}
                  style={{ padding: '8px 16px', borderRadius: 7, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontSize: 13, fontWeight: 600, color: '#475569', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{ padding: '8px 20px', borderRadius: 7, border: 'none', backgroundColor: '#0284c7', color: '#ffffff', fontSize: 13, fontWeight: 700, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                >
                  {isSubmitting ? 'Saving...' : editingCred ? 'Update Credential' : credForm.requireApproval ? 'Submit for Approval' : 'Create Credential'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          REVIEW & APPROVE USER REGISTRATION MODAL
         ══════════════════════════════════════════════════════════════ */}
      {showApprovalModal && approvalTarget && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)',
          backdropFilter: 'blur(3px)', zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
        }} onClick={() => setShowApprovalModal(false)}>
          <div style={{
            backgroundColor: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 540,
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column'
          }} onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f8fafc' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 8, background: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <UserCheck size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
                    Review &amp; Approve Registration
                  </h3>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 1 }}>
                    Assign official department, designation &amp; system role to activate account
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setShowApprovalModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleConfirmApproval} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Applicant Card */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '12px 14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#64748b' }}>Applicant Information</span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: '#fffbeb', color: '#b45309', border: '1px solid #fde68a' }}>
                    Pending Verification
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 3 }}>Full Name</label>
                    <input
                      type="text"
                      required
                      value={approvalForm.name}
                      onChange={e => setApprovalForm(p => ({ ...p, name: e.target.value }))}
                      style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', fontSize: 13, fontWeight: 700, border: '1px solid #cbd5e1', borderRadius: 6 }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 3 }}>Official Email</label>
                    <input
                      type="email"
                      required
                      value={approvalForm.email}
                      onChange={e => setApprovalForm(p => ({ ...p, email: e.target.value }))}
                      style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 6 }}
                    />
                  </div>
                </div>
              </div>

              {/* Department & Designation Selectors */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Assign Department <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    required
                    value={approvalForm.department}
                    onChange={e => {
                      const newDept = e.target.value;
                      if (newDept === '__add_new_department__') {
                        handleOpenCreateDept();
                        return;
                      }
                      const desigMatches = designations.filter(des => (des.department?._id || des.department) === newDept);
                      setApprovalForm(p => ({
                        ...p,
                        department: newDept,
                        designation: desigMatches[0] ? (desigMatches[0]._id || desigMatches[0].id) : p.designation
                      }));
                    }}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7, backgroundColor: '#ffffff' }}
                  >
                    <option value="">-- Select Department --</option>
                    {departments.map(d => (
                      <option key={d._id || d.id} value={d._id || d.id}>{d.departmentName}</option>
                    ))}
                    <option value="__add_new_department__" style={{ color: BRAND, fontWeight: 700 }}>
                      + Add Department
                    </option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Assign Designation <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    required
                    value={approvalForm.designation}
                    onChange={e => {
                      const newDesig = e.target.value;
                      if (newDesig === '__add_new_designation__') {
                        handleOpenCreateDesig(approvalForm.department || '');
                        return;
                      }
                      setApprovalForm(p => ({ ...p, designation: newDesig }));
                    }}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7, backgroundColor: '#ffffff' }}
                  >
                    <option value="">-- Select Designation --</option>
                    {designations
                      .filter(des => !approvalForm.department || (des.department?._id || des.department) === approvalForm.department)
                      .map(des => (
                        <option key={des._id || des.id} value={des._id || des.id}>{des.designationName}</option>
                      ))}
                    <option value="__add_new_designation__" style={{ color: BRAND, fontWeight: 700 }}>
                      + Add Designation
                    </option>
                  </select>
                </div>
              </div>

              {/* System Role Selection */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  System Security Role <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  required
                  value={approvalForm.role}
                  onChange={e => setApprovalForm(p => ({ ...p, role: e.target.value }))}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7, backgroundColor: '#ffffff' }}
                >
                  <option value="sales_executive">Sales Executive (Standard User Access)</option>
                  <option value="sales_manager">Sales Manager (Team Management &amp; Approvals Access)</option>
                  <option value="admin">Super Administrator (Full System Control)</option>
                </select>
              </div>

              {/* Reporting Manager */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Reporting Manager
                </label>
                <select
                  value={approvalForm.reportingManager}
                  onChange={e => setApprovalForm(p => ({ ...p, reportingManager: e.target.value }))}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7, backgroundColor: '#ffffff' }}
                >
                  <option value="">-- None / Independent --</option>
                  {users.map(u => (
                    <option key={u.id || u._id} value={u.name}>{u.name} ({u.designation || u.roleLabel || u.role})</option>
                  ))}
                </select>
              </div>

              {/* Approval Notice */}
              <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: '#065f46', lineHeight: 1.4 }}>
                <strong>Account Activation:</strong> Approving will activate this user account immediately with active status. The user will be permitted to log in using their credentials and access authorized modules.
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setShowApprovalModal(false)}
                  style={{ padding: '8px 16px', borderRadius: 7, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontSize: 13, fontWeight: 600, color: '#475569', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    padding: '8px 22px',
                    borderRadius: 7,
                    border: 'none',
                    backgroundColor: '#059669',
                    color: '#ffffff',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    boxShadow: '0 2px 5px rgba(5,150,105,0.25)'
                  }}
                >
                  {isSubmitting ? 'Approving...' : 'Confirm Approval & Activate Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          CHANGE PASSWORD MODAL
         ══════════════════════════════════════════════════════════════ */}
      {showPasswordModal && passwordTarget && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)',
          backdropFilter: 'blur(3px)', zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
        }} onClick={() => setShowPasswordModal(false)}>
          <div style={{
            backgroundColor: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 440,
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Key size={18} color="#c2410c" />
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
                  Change Account Password
                </h3>
              </div>
              <button type="button" onClick={() => setShowPasswordModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSavePassword} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>{passwordTarget.name}</div>
                <div style={{ fontSize: 11.5, color: '#64748b' }}>{passwordTarget.email}</div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  New Password <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    value={newPasswordValue}
                    onChange={e => setNewPasswordValue(e.target.value)}
                    placeholder="Enter new password..."
                    style={{ width: '100%', boxSizing: 'border-box', padding: '8px 36px 8px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 7 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                  >
                    {showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  style={{ padding: '8px 16px', borderRadius: 7, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontSize: 13, fontWeight: 600, color: '#475569', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{ padding: '8px 20px', borderRadius: 7, border: 'none', backgroundColor: '#c2410c', color: '#ffffff', fontSize: 13, fontWeight: 700, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                >
                  {isSubmitting ? 'Updating...' : 'Set New Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          DEPARTMENT DETAILS MODAL (Endpoint #3 GET /api/departments/{id} & #6 GET /api/departments/{id}/designations)
         ══════════════════════════════════════════════════════════════ */}
      {showDeptDetailModal && selectedDeptDetail && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)',
          backdropFilter: 'blur(3px)', zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
        }} onClick={() => setShowDeptDetailModal(false)}>
          <div style={{
            backgroundColor: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 660,
            maxHeight: '90vh', overflowY: 'auto',
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column'
          }} onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div style={{
              padding: '16px 20px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#f8fafc',
              borderTopLeftRadius: 14,
              borderTopRightRadius: 14
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  backgroundColor: '#eff6ff',
                  color: BRAND,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Building size={20} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
                      {selectedDeptDetail.departmentName}
                    </h3>
                    <span style={{
                      fontSize: 11,
                      fontWeight: 800,
                      color: '#1e40af',
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      padding: '2px 7px',
                      borderRadius: 4
                    }}>
                      {selectedDeptDetail.departmentCode}
                    </span>
                  </div>
                  <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                    API: GET /api/departments/{selectedDeptDetail._id || selectedDeptDetail.id}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDeptDetailModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 4,
                  cursor: 'pointer',
                  color: '#94a3b8',
                  borderRadius: 6,
                  display: 'flex'
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Description */}
              {selectedDeptDetail.description && (
                <div style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.5, padding: '10px 14px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  {selectedDeptDetail.description}
                </div>
              )}

              {/* Statistics Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                <div style={{ padding: '10px 14px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#166534', textTransform: 'uppercase' }}>Status</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: '#15803d', marginTop: 2 }}>
                    {selectedDeptDetail.isActive !== false ? 'Active Unit' : 'Inactive'}
                  </div>
                </div>
                <div style={{ padding: '10px 14px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#1e40af', textTransform: 'uppercase' }}>Child Designations</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: '#1d4ed8', marginTop: 2 }}>
                    {deptDetailDesignations.length} Active
                  </div>
                </div>
                <div style={{ padding: '10px 14px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Employee Accounts</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                    {getCredentialsForDept(selectedDeptDetail).length} Users
                  </div>
                </div>
              </div>

              {/* Child Designations Section */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden' }}>
                <div style={{
                  padding: '10px 14px',
                  background: '#f8fafc',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Briefcase size={15} color={BRAND} />
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                      Designations under {selectedDeptDetail.departmentName}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeptDetailModal(false);
                      handleOpenCreateDesig(selectedDeptDetail._id || selectedDeptDetail.id);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '4px 9px',
                      borderRadius: 6,
                      border: 'none',
                      backgroundColor: BRAND,
                      color: '#ffffff',
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <Plus size={12} />
                    <span>Add Designation</span>
                  </button>
                </div>

                <div style={{ padding: 10 }}>
                  {isLoadingDeptDetail ? (
                    <div style={{ padding: 20, textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
                      <Loader2 size={20} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 6px' }} />
                      Loading child designations from live backend...
                    </div>
                  ) : deptDetailDesignations.length === 0 ? (
                    <div style={{ padding: 20, textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
                      No designations created under this department yet. Click "+ Add Designation" to create one.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {deptDetailDesignations.map(desig => (
                        <div
                          key={desig._id || desig.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 12px',
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            borderRadius: 7
                          }}
                        >
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                              {desig.designationName}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                              <span style={{ fontSize: 10.5, fontWeight: 700, color: '#1e40af', background: '#eff6ff', padding: '1px 5px', borderRadius: 4 }}>
                                {desig.designationCode}
                              </span>
                              {desig.description && (
                                <>
                                  <span style={{ color: '#cbd5e1' }}>•</span>
                                  <span style={{ fontSize: 11, color: '#64748b' }}>{desig.description}</span>
                                </>
                              )}
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <button
                              type="button"
                              onClick={() => {
                                setShowDeptDetailModal(false);
                                handleOpenEditDesig(desig);
                              }}
                              style={{ padding: '4px 7px', borderRadius: 5, border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: 11, cursor: 'pointer' }}
                              title="Edit Designation"
                            >
                              <Edit3 size={11} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowDeptDetailModal(false);
                                setDeleteTarget({ type: 'desig', item: desig });
                                setShowDeleteModal(true);
                              }}
                              style={{ padding: '4px 7px', borderRadius: 5, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: 11, cursor: 'pointer' }}
                              title="Safe Delete Designation"
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Safe Delete Policy Indicator */}
              <div style={{
                padding: '10px 14px',
                borderRadius: 8,
                background: deptDetailDesignations.length > 0 || getCredentialsForDept(selectedDeptDetail).length > 0 ? '#fffbeb' : '#f0fdf4',
                border: `1px solid ${deptDetailDesignations.length > 0 || getCredentialsForDept(selectedDeptDetail).length > 0 ? '#fde68a' : '#bbf7d0'}`,
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10
              }}>
                <Shield size={16} color={deptDetailDesignations.length > 0 || getCredentialsForDept(selectedDeptDetail).length > 0 ? '#d97706' : '#16a34a'} style={{ marginTop: 2, flexShrink: 0 }} />
                <div style={{ fontSize: 12, lineHeight: 1.45, color: deptDetailDesignations.length > 0 || getCredentialsForDept(selectedDeptDetail).length > 0 ? '#92400e' : '#15803d' }}>
                  <strong>Backend Safe Delete Policy:</strong>{' '}
                  {deptDetailDesignations.length > 0 || getCredentialsForDept(selectedDeptDetail).length > 0
                    ? `This department is protected. The live backend will reject deletion because it has ${deptDetailDesignations.length} child designation(s) and ${getCredentialsForDept(selectedDeptDetail).length} user account(s). Please delete or reassign child items first.`
                    : 'This department currently has no child designations or users. It can be safely deleted.'}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div style={{
              padding: '14px 20px',
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8fafc',
              borderBottomLeftRadius: 14,
              borderBottomRightRadius: 14
            }}>
              <button
                type="button"
                onClick={() => setShowDeptDetailModal(false)}
                style={{ padding: '7px 16px', borderRadius: 6, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontSize: 12.5, fontWeight: 600, color: '#475569', cursor: 'pointer' }}
              >
                Close
              </button>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeptDetailModal(false);
                    handleOpenEditDept(selectedDeptDetail);
                  }}
                  style={{ padding: '7px 14px', borderRadius: 6, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontSize: 12.5, fontWeight: 600, color: '#334155', cursor: 'pointer' }}
                >
                  Edit Department
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeptDetailModal(false);
                    setDeleteTarget({ type: 'dept', item: selectedDeptDetail });
                    setShowDeleteModal(true);
                  }}
                  style={{ padding: '7px 14px', borderRadius: 6, border: '1px solid #fecaca', backgroundColor: '#fef2f2', fontSize: 12.5, fontWeight: 600, color: '#dc2626', cursor: 'pointer' }}
                >
                  Delete...
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          CONFIRM DELETE MODAL (Live Backend Safe Delete Enabled)
         ══════════════════════════════════════════════════════════════ */}
      {showDeleteModal && deleteTarget && (() => {
        const isDept = deleteTarget.type === 'dept';
        const isDesig = deleteTarget.type === 'desig';

        let childCount = 0;
        let userCount = 0;

        if (isDept) {
          const deptId = deleteTarget.item._id || deleteTarget.item.id;
          childCount = (deleteTarget.item.designationCount !== undefined && deleteTarget.item.designationCount !== null)
            ? deleteTarget.item.designationCount
            : designations.filter(des => {
              const dId = (des.department?._id || des.departmentId || des.department || '').toString();
              return dId === String(deptId);
            }).length;
          userCount = getCredentialsForDept(deleteTarget.item).length;
        } else if (isDesig) {
          const desigId = (deleteTarget.item._id || deleteTarget.item.id || '').toString();
          userCount = users.filter(u => {
            const uDesigId = (u.designationId || u.designation?._id || '').toString();
            return uDesigId === desigId || u.designation === deleteTarget.item.designationName;
          }).length;
        }

        const isBlockedBySafeDelete = (isDept && (childCount > 0 || userCount > 0)) || (isDesig && userCount > 0);

        return (
          <div style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)',
            backdropFilter: 'blur(3px)', zIndex: 9999,
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
          }} onClick={() => setShowDeleteModal(false)}>
            <div style={{
              backgroundColor: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 460,
              boxShadow: '0 20px 40px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column'
            }} onClick={e => e.stopPropagation()}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: isBlockedBySafeDelete ? '#fef3c7' : '#fef2f2', color: isBlockedBySafeDelete ? '#d97706' : '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AlertTriangle size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
                    Confirm Deletion
                  </h3>
                  <div style={{ fontSize: 11.5, color: '#64748b' }}>
                    Live Backend Safe Delete Protection
                  </div>
                </div>
              </div>

              <div style={{ padding: 20 }}>
                <p style={{ margin: 0, fontSize: 13.5, color: '#475569', lineHeight: 1.5 }}>
                  Are you sure you want to permanently delete this{' '}
                  <strong style={{ color: '#0f172a' }}>
                    {isDept ? 'Department' : isDesig ? 'Designation' : 'Credential Account'}
                  </strong>
                  ?
                </p>
                <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 7, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                  {deleteTarget.item.departmentName || deleteTarget.item.designationName || deleteTarget.item.name}
                </div>

                {/* Safe Delete Protection Information Banner */}
                {isBlockedBySafeDelete ? (
                  <div style={{
                    marginTop: 12,
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: '#fffbeb',
                    border: '1px solid #fde68a',
                    color: '#92400e',
                    fontSize: 12,
                    lineHeight: 1.45
                  }}>
                    <strong>⚠️ Cascade Deletion Notice:</strong>
                    {isDept && ` This department currently has ${childCount} child designation(s) and ${userCount} employee account(s) attached.`}
                    {isDesig && ` This designation currently has ${userCount} employee account(s) assigned.`}
                    <div style={{ marginTop: 4, fontWeight: 600 }}>
                      Proceeding will automatically delete associated child designation(s) and unassign employees so the backend deletion completes cleanly.
                    </div>
                  </div>
                ) : (
                  <div style={{
                    marginTop: 12,
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    color: '#15803d',
                    fontSize: 12
                  }}>
                    ✓ <strong>Safe to Delete:</strong> No child items or active user accounts are linked. Deletion will proceed cleanly.
                  </div>
                )}
              </div>

              <div style={{ padding: '14px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: 10, backgroundColor: '#f8fafc' }}>
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  style={{ padding: '7px 16px', borderRadius: 6, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontSize: 12.5, fontWeight: 600, color: '#475569', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={isSubmitting}
                  style={{ padding: '7px 18px', borderRadius: 6, border: 'none', backgroundColor: '#dc2626', color: '#ffffff', fontSize: 12.5, fontWeight: 700, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                >
                  {isSubmitting ? 'Deleting & Cleaning Up...' : isBlockedBySafeDelete ? 'Proceed with Delete' : 'Yes, Delete Permanently'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
