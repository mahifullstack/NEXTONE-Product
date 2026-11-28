import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { USERS as FALLBACK_USERS, DEFAULT_CURRENT_USER } from '../data/users.js';
import { HOLIDAY_LIST, OVERALL_WEEKLY_OFF, MEMBER_WEEKLY_OFFS } from '../data/holidays.js';
import { TASK_TYPES } from '../data/taskTypes.js';
import { SCORE_CONFIG, INITIAL_SCORE_HISTORY } from '../data/scoreConfig.js';
import { calculateScoreChange } from '../utils/score.js';
import {
  authApi,
  taskApi,
  userApi,
  holidayApi,
  scoreApi,
  settingsApi,
  notificationApi,
  reportApi,
  frequencyApi,
  healthApi,
  roleApi,
  departmentApi,
  designationApi,
  registrationRequestApi,
  ensureAuthToken,
  getStoredToken,
  setStoredToken,
  removeStoredToken
} from '../utils/api.js';
import {
  backendTaskToFrontend,
  frontendTaskToBackend,
  backendHolidayToFrontend,
  frontendHolidayToBackend,
  backendUserToFrontend,
  isTaskOverdue

} from '../utils/dataMappers.js';
import {
  getSavedRolePermissions,
  saveRolePermissions,
  getSavedUserPermissions,
  saveUserPermissions,
  getSavedDesignationPermissions,
  saveDesignationPermissions,
  checkUserPermission,
  DEFAULT_ROLE_PERMISSIONS
} from '../utils/permissions.js';

const TaskContext = createContext();

export function TaskProvider({ children }) {
  // Concurrency & fetch guards
  const isFetchingRef = useRef(false);
  const hasInitiallyFetchedRef = useRef(false);

  // 1. Current Logged-in User (strictly null unless a valid token and user exist in storage)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const savedToken = getStoredToken();
      const saved = localStorage.getItem('niltone_task_user_v1');
      if (savedToken && saved) {
        const parsed = JSON.parse(saved);
        const { password, ...safeUser } = parsed;
        return safeUser;
      }
    } catch (e) { }
    return null;
  });

  const [isAuthChecking, setIsAuthChecking] = useState(() => {
    try {
      return Boolean(getStoredToken());
    } catch (e) {
      return false;
    }
  });

  // 2. Users Master List (strictly from live backend database)
  const [users, setUsers] = useState([]);

  // 3. Tasks Master List (strictly from live backend database, instant cache for zero-delay login)
  const [tasks, setTasks] = useState(() => {
    try {
      const cached = localStorage.getItem('niltone_cached_tasks_v1');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  // 4. User Scores Dictionary (loaded from live backend)
  const [scores, setScores] = useState({});

  const currentScore = scores[currentUser?.id] ?? scores[currentUser?._id] ?? 0;

  // 5. Score History Audit Ledger (loaded from live backend)
  const [scoreHistory, setScoreHistory] = useState([]);

  // 6. Holidays & Weekly Off (loaded from live backend)
  const [holidays, setHolidays] = useState([]);

  const [selectedHolidayYear, setSelectedHolidayYear] = useState(new Date().getFullYear());
  const [holidayReminder, setHolidayReminder] = useState(null);

  const [weeklyOffs, setWeeklyOffs] = useState({
    overallWeeklyOff: ['Sunday'],
    memberWeeklyOffs: {}
  });

  // 7. Task Types (loaded from live backend)
  const [taskTypes, setTaskTypes] = useState([]);

  // 8. Integration & Status State
  const [isLiveBackend, setIsLiveBackend] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState(() => new Date());

  // 9. Dynamic Roles & Permissions State
  const [rolePermissions, setRolePermissions] = useState(getSavedRolePermissions);
  const [userPermissions, setUserPermissions] = useState(getSavedUserPermissions);
  const [designationPermissions, setDesignationPermissions] = useState(getSavedDesignationPermissions);

  // 10. Pending User Registration Requests (Self-contained approval queue)
  const [pendingRegistrations, setPendingRegistrations] = useState([]);

  // 11. Super Admin Company Workspace Context (active company whose tasks/users are being viewed)
  const [activeCompanyContext, setActiveCompanyContext] = useState(() => {
    try {
      const saved = localStorage.getItem('nexton_superadmin_active_company');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // 12. Center Company Search Modal State (Super Admin)
  const [isCompanySearchModalOpen, setIsCompanySearchModalOpen] = useState(false);
  const openCompanySearchModal = useCallback(() => setIsCompanySearchModalOpen(true), []);
  const closeCompanySearchModal = useCallback(() => setIsCompanySearchModalOpen(false), []);

  // Global Ctrl+K / Cmd+K listener for Super Admin to open center company search
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      const roleName = (currentUser?.roleName || currentUser?.role || currentUser?.backendRole || '').toLowerCase();
      const isSuper = roleName === 'super_admin' || roleName === 'super admin' || roleName === 'superadmin';
      if (isSuper && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCompanySearchModalOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [currentUser]);

  // Fetch pending registrations (admin only)
  const fetchPendingRegistrations = useCallback(async () => {
    try {
      const res = await registrationRequestApi.getAll();
      if (res?.success && Array.isArray(res.data)) {
        setPendingRegistrations(res.data);
      }
    } catch (e) {
      // Silently ignore
    }
  }, []);

  // Load registration requests ONLY for super_admin (Companies / Company Admins cannot approve registrations)
  useEffect(() => {
    const isSuper = currentUser?.role === 'super_admin' || currentUser?.backendRole === 'super_admin' || (currentUser?.roleName || '').toLowerCase() === 'super_admin';
    if (!currentUser || !isSuper) {
      setPendingRegistrations([]);
      return;
    }
    fetchPendingRegistrations();
  }, [currentUser, fetchPendingRegistrations]);

  // 11. Role Master, Department Master & Designation Master (Live Backend)
  const [roles, setRoles] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);

  const [roleTree, setRoleTree] = useState([]);
  const [permissionsMeta, setPermissionsMeta] = useState(null);
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);
  const isFetchingRolesRef = useRef(false);


  // Compute tree whenever departments or designations update
  useEffect(() => {
    const builtTree = departments.map((d) => ({
      ...d,
      _id: d._id || d.id,
      designations: designations.filter((des) => {
        const desDeptId = des.department?._id || des.departmentId || (typeof des.department === 'string' ? des.department : '');
        const curDeptId = d._id || d.id;
        return (
          (desDeptId && (desDeptId === curDeptId || desDeptId === d.departmentCode)) ||
          (typeof des.department === 'string' && (des.department === d.departmentName || des.department === d.departmentCode))
        );
      })
    }));
    setRoleTree(builtTree);
  }, [departments, designations]);

  const fetchRolesData = useCallback(async () => {
    if (isFetchingRolesRef.current) return;
    isFetchingRolesRef.current = true;
    setIsLoadingRoles(true);
    try {
      const [deptsRes, desigsRes] = await Promise.allSettled([
        departmentApi.getDepartments(),
        designationApi.getDesignations()
      ]);

      let loadedDepts = [];
      let loadedDesigs = [];

      if (deptsRes.status === 'fulfilled' && deptsRes.value?.data && Array.isArray(deptsRes.value.data)) {
        loadedDepts = deptsRes.value.data;
        setDepartments(loadedDepts);
      }
      if (desigsRes.status === 'fulfilled' && desigsRes.value?.data && Array.isArray(desigsRes.value.data)) {
        loadedDesigs = desigsRes.value.data;
        setDesignations(loadedDesigs);
      }

      // Build hierarchical organizational tree dynamically from live backend data
      if (loadedDepts.length > 0) {
        const builtTree = loadedDepts.map(d => {
          const deptId = d._id || d.id;
          const deptCode = (d.departmentCode || '').toLowerCase().trim();
          const deptName = (d.departmentName || '').toLowerCase().trim();

          const childDesigs = loadedDesigs.filter(des => {
            const desDeptId = (des.department?._id || des.departmentId || (typeof des.department === 'string' ? des.department : '')).toString().toLowerCase().trim();
            const desDeptName = (des.department?.departmentName || (typeof des.department === 'string' ? des.department : '')).toLowerCase().trim();
            const desDeptCode = (des.department?.departmentCode || '').toLowerCase().trim();

            return (
              (desDeptId && (desDeptId === String(deptId).toLowerCase() || desDeptId === deptCode)) ||
              (desDeptName && (desDeptName === deptName || desDeptName === deptCode)) ||
              (desDeptCode && (desDeptCode === deptCode || desDeptCode === deptName))
            );
          });

          return {
            ...d,
            designations: childDesigs,
            designationCount: d.designationCount ?? childDesigs.length
          };
        });

        setRoleTree(builtTree);
      }
    } catch (err) {
      console.warn('Live Department/Designation Master fetch notice:', err.message);
    } finally {
      setIsLoadingRoles(false);
      isFetchingRolesRef.current = false;
    }
  }, []);

  const updateRolePermission = (roleKey, permKey, value) => {
    setRolePermissions(prev => {
      const next = {
        ...prev,
        [roleKey]: {
          ...(prev[roleKey] || DEFAULT_ROLE_PERMISSIONS[roleKey] || {}),
          [permKey]: Boolean(value)
        }
      };
      saveRolePermissions(next);
      return next;
    });
  };

  const setAllRolePermissions = (roleKey, permsObject) => {
    setRolePermissions(prev => {
      const next = {
        ...prev,
        [roleKey]: { ...permsObject }
      };
      saveRolePermissions(next);
      return next;
    });
  };

  const updateUserPermission = (userId, permKey, value) => {
    setUserPermissions(prev => {
      const next = {
        ...prev,
        [userId]: {
          ...(prev[userId] || {}),
          [permKey]: Boolean(value)
        }
      };
      saveUserPermissions(next);
      return next;
    });
  };

  const updateDesignationPermission = (desigId, permKey, value) => {
    setDesignationPermissions(prev => {
      const next = {
        ...prev,
        [desigId]: {
          ...(prev[desigId] || {}),
          [permKey]: Boolean(value)
        }
      };
      saveDesignationPermissions(next);
      return next;
    });
  };

  const setAllDesignationPermissions = (desigId, permsObject) => {
    setDesignationPermissions(prev => {
      const next = {
        ...prev,
        [desigId]: { ...permsObject }
      };
      saveDesignationPermissions(next);
      return next;
    });
  };

  const setAllUserPermissions = (userId, permsObject) => {
    setUserPermissions(prev => {
      const next = {
        ...prev,
        [userId]: { ...permsObject }
      };
      saveUserPermissions(next);
      return next;
    });
  };

  const setUserRole = async (userId, newRole) => {
    try {
      // 1. Update backend if available
      try {
        await userApi.assignRole(userId, newRole);
      } catch (err) {
        console.warn('Backend assignRole note:', err.message);
      }

      // 2. Update local users state
      setUsers(prev => {
        const updated = prev.map(u => {
          if ((u.id || u._id) === userId) {
            return {
              ...u,
              role: newRole === 'sales_manager' ? 'manager' : newRole === 'admin' ? 'admin' : 'user',
              backendRole: newRole
            };
          }
          return u;
        });
        return updated;
      });

      // 3. If current user, update currentUser
      if (currentUser && ((currentUser.id || currentUser._id) === userId)) {
        const updatedUser = {
          ...currentUser,
          role: newRole === 'sales_manager' ? 'manager' : newRole === 'admin' ? 'admin' : 'user',
          backendRole: newRole
        };
        setCurrentUser(updatedUser);
      }
    } catch (err) {
      console.error('Failed to change user role:', err);
      throw err;
    }
  };

  const resetPermissionsToDefault = () => {
    setRolePermissions(DEFAULT_ROLE_PERMISSIONS);
    saveRolePermissions(DEFAULT_ROLE_PERMISSIONS);
    setUserPermissions({});
    saveUserPermissions({});
    setDesignationPermissions({});
    saveDesignationPermissions({});
  };

  const checkPermission = (permKey, targetUser = null) => {
    const userToCheck = targetUser || currentUser;
    return checkUserPermission(userToCheck, permKey, rolePermissions, userPermissions, designationPermissions);
  };

  // 10. In-App Notifications & Floating Toast list
  const [toasts, setToasts] = useState([]);
  const [notifications, setNotifications] = useState([]);


  // Add notification to persistent list (ensuring uniqueness and persistence)
  const addNotification = (notif) => {
    const title = notif.title || 'System Notification';
    const message = notif.message || '';
    const sig = `${title}|${message}`.trim().toLowerCase();

    // Check if this notification signature was previously deleted by the user
    try {
      const savedSig = localStorage.getItem('niltone_deleted_notification_signatures');
      if (savedSig) {
        const sigList = JSON.parse(savedSig);
        if (sigList.includes(sig) && !notif.force) {
          // Suppress resurrection of previously deleted notification
          return;
        } else if (notif.force && sigList.includes(sig)) {
          // Un-suppress if user newly executed the action
          const updated = sigList.filter(s => s !== sig);
          localStorage.setItem('niltone_deleted_notification_signatures', JSON.stringify(updated));
        }
      }
    } catch (e) { }

    // Check if previously marked as read in localStorage
    let locallyReadIds = [];
    try {
      const savedRead = localStorage.getItem('niltone_read_notification_ids');
      if (savedRead) locallyReadIds = JSON.parse(savedRead);
    } catch (e) { }

    setNotifications(prev => {
      // Don't add duplicate if matching title and message already exists
      const exists = prev.some(n => n.title === title && n.message === message);
      if (exists) return prev;

      const notifId = notif.id || `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      const isAlreadyRead = locallyReadIds.includes(notifId);

      const item = {
        id: notifId,
        _id: notif._id || notifId,
        title,
        message,
        type: notif.type || 'info', // 'info' | 'success' | 'warning' | 'danger'
        timestamp: notif.timestamp || new Date().toISOString(),
        read: isAlreadyRead ? true : Boolean(notif.read),
        source: notif.source || 'activity',
        link: notif.link || null
      };

      return [item, ...prev.slice(0, 49)]; // Keep latest 50
    });
  };

  const markNotificationAsRead = async (id) => {
    setNotifications(prev => prev.map(n => (n.id === id || n._id === id) ? { ...n, read: true } : n));

    // Persist to local read cache
    try {
      const savedRead = localStorage.getItem('niltone_read_notification_ids');
      const list = savedRead ? JSON.parse(savedRead) : [];
      if (!list.includes(id)) {
        list.push(id);
        localStorage.setItem('niltone_read_notification_ids', JSON.stringify(list));
      }
    } catch (e) { }

    const token = await ensureAuthToken();
    const target = notifications.find(n => n.id === id || n._id === id);
    const backendId = (typeof id === 'string' && id.length === 24) ? id : target?._id;
    if (token && backendId) {
      try {
        await notificationApi.markRead(backendId);
      } catch (e) { }
    }
  };

  const markAllNotificationsAsRead = async () => {
    setNotifications(prev => {
      const allIds = prev.map(n => n.id || n._id).filter(Boolean);
      try {
        const savedRead = localStorage.getItem('niltone_read_notification_ids');
        const list = savedRead ? JSON.parse(savedRead) : [];
        const merged = Array.from(new Set([...list, ...allIds]));
        localStorage.setItem('niltone_read_notification_ids', JSON.stringify(merged));
      } catch (e) { }
      return prev.map(n => ({ ...n, read: true }));
    });
    const token = await ensureAuthToken();
    if (token) {
      try {
        await notificationApi.markAllRead();
      } catch (e) { }
    }
  };

  const clearAllNotifications = async () => {
    try {
      const allIds = notifications.map(n => n.id || n._id).filter(Boolean);
      const allSigs = notifications.map(n => `${n.title || ''}|${n.message || ''}`.trim().toLowerCase()).filter(Boolean);

      const savedDeleted = localStorage.getItem('niltone_deleted_notification_ids');
      const deletedList = savedDeleted ? JSON.parse(savedDeleted) : [];
      const mergedIds = Array.from(new Set([...deletedList, ...allIds]));
      localStorage.setItem('niltone_deleted_notification_ids', JSON.stringify(mergedIds));

      const savedSig = localStorage.getItem('niltone_deleted_notification_signatures');
      const sigList = savedSig ? JSON.parse(savedSig) : [];
      const mergedSigs = Array.from(new Set([...sigList, ...allSigs]));
      localStorage.setItem('niltone_deleted_notification_signatures', JSON.stringify(mergedSigs));

      localStorage.setItem('niltone_notifications_v2', '[]');
    } catch (e) { }

    setNotifications([]);
    const token = await ensureAuthToken();
    if (token) {
      try {
        await notificationApi.clearAll();
      } catch (e) { }
    }
  };

  const removeNotification = async (id) => {
    const target = notifications.find(n => n.id === id || n._id === id);
    const sig = target ? `${target.title || ''}|${target.message || ''}`.trim().toLowerCase() : null;

    setNotifications(prev => prev.filter(n => n.id !== id && n._id !== id));

    try {
      // 1. Add ID to persistent deleted IDs list
      const savedDeleted = localStorage.getItem('niltone_deleted_notification_ids');
      const deletedList = savedDeleted ? JSON.parse(savedDeleted) : [];
      if (!deletedList.includes(id)) {
        deletedList.push(id);
        localStorage.setItem('niltone_deleted_notification_ids', JSON.stringify(deletedList));
      }

      // 2. Add signature to persistent deleted signatures list
      if (sig) {
        const savedSig = localStorage.getItem('niltone_deleted_notification_signatures');
        const sigList = savedSig ? JSON.parse(savedSig) : [];
        if (!sigList.includes(sig)) {
          sigList.push(sig);
          localStorage.setItem('niltone_deleted_notification_signatures', JSON.stringify(sigList));
        }
      }
    } catch (e) { }

    const token = await ensureAuthToken();
    const backendId = (typeof id === 'string' && id.length === 24) ? id : target?._id;
    if (token && backendId) {
      try {
        await notificationApi.deleteNotification(backendId);
      } catch (e) { }
    }
  };

  // Toast Helpers - only pushes to notification center when explicitly requested
  const addToast = useCallback((message, type = 'info', options = {}) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);

    if (options.notify || options.source === 'task') {
      let defaultTitle = 'System Update';
      if (type === 'success') defaultTitle = 'Action Successful';
      else if (type === 'error') defaultTitle = 'System Alert';
      else if (type === 'warning') defaultTitle = 'Attention Required';
      else if (type === 'info') defaultTitle = 'Update Notice';

      addNotification({
        title: options.title || defaultTitle,
        message,
        type: type === 'error' ? 'danger' : type,
        timestamp: new Date().toISOString(),
        source: options.source || 'activity',
        link: options.link || null,
        force: Boolean(options.force)
      });
    }

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = addToast;

  // Startup cleanup: Purge any legacy client-side database keys and stray local storage entries
  useEffect(() => {
    try {
      const obsoleteKeys = [
        'erp_custom_lines',
        'niltone_colour_inventory_store_v2',
        'niltone_rate_latest'
      ];
      obsoleteKeys.forEach(k => {
        try { localStorage.removeItem(k); } catch { }
      });
      // Remove any leftover rate or inventory cache keys
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('niltone_rate_') || key.startsWith('niltone_colour_'))) {
          localStorage.removeItem(key);
        }
      }
    } catch { }

    if (!getStoredToken()) {
      const keysToRemove = [
        'niltone_departments_v1',
        'niltone_designations_v1',
        'niltone_notifications_v2',
        'niltone_users_v1',
        'niltone_task_list_v1',
        'niltone_user_scores_v1',
        'niltone_score_history_v1',
        'niltone_holidays_v1',
        'niltone_weekly_offs_v1',
        'niltone_task_types_v1',
        'niltone_pending_registrations_v1',
        'niltone_crm_communications_v2',
        'niltone_system_settings',
        'crm_leads',
        'crm_followups',
        'crm_quotations',
        'crm_samples',
        'crm_orders',
        'crm_payments',
        'crm_tickets',
        'crm_customer_histories',
        'crm_areas',
        'crm_users',
        'crm_permissions',
        'crm_current_user',
        'niltone_task_user_v1',
        'niltone_user'
      ];
      keysToRemove.forEach(k => {
        try { localStorage.removeItem(k); } catch { }
      });
    }
  }, []);

  // Sync authenticated session user (without password)
  useEffect(() => {
    if (currentUser) {
      const { password, ...safeUser } = currentUser;
      localStorage.setItem('niltone_task_user_v1', JSON.stringify(safeUser));
    } else {
      localStorage.removeItem('niltone_task_user_v1');
      localStorage.removeItem('niltone_user');
    }
  }, [currentUser]);


  // -------------------------------------------------------------
  // Live Backend Data Fetching (Protected against infinite loops)
  // -------------------------------------------------------------
  const fetchLiveBackendData = useCallback(async (options = {}) => {
    const isSilent = Boolean(typeof options === 'object' && options?.silent);
    if (isFetchingRef.current) return;
    let token = getStoredToken();
    if (!token) {
      token = await ensureAuthToken();
    }
    if (!token) {
      return;
    }
    isFetchingRef.current = true;

    if (!isSilent) {
      setIsLoadingData(true);
    }

    try {
      // Fetch Core Profile, Tasks, Users, and Scores in PARALLEL for ultra-fast startup (<200ms)
      const [meResSettled, tasksResSettled, usersResSettled, scoresResSettled] = await Promise.allSettled([
        authApi.getMe(),
        taskApi.getTasks({ limit: 500, sortBy: 'createdAt', order: 'desc' }),
        userApi.getUsers(),
        scoreApi.getAllScores()
      ]);

      // Process 0. Profile
      if (meResSettled.status === 'fulfilled' && meResSettled.value?.success && meResSettled.value.data) {
        const meRes = meResSettled.value;
        const liveUser = backendUserToFrontend(meRes.data);
        const compObj = meRes.data?.company || liveUser.company || null;
        const canCreateUsers = Boolean(compObj?.allowCompanyUserCreation ?? liveUser.allowCompanyUserCreation ?? meRes.data?.allowCompanyUserCreation);
        const canCreateDepartments = Boolean(compObj?.allowCompanyDepartmentCreation ?? liveUser.allowCompanyDepartmentCreation ?? meRes.data?.allowCompanyDepartmentCreation);

        setCurrentUser(prev => {
          if (
            prev?.id === liveUser.id &&
            prev?.role === liveUser.role &&
            prev?.email === liveUser.email &&
            Boolean(prev?.allowCompanyUserCreation) === canCreateUsers &&
            Boolean(prev?.allowCompanyDepartmentCreation) === canCreateDepartments &&
            prev?.company?._id === (compObj?._id || compObj)
          ) {
            return prev;
          }
          const isOwner = Boolean(
            liveUser.isCompanyOwner === true ||
            liveUser.isCompanyAccount === true ||
            liveUser.role === 'owner' ||
            liveUser.companyRole === 'owner'
          );
          const isSuperAdm = liveUser.role === 'super_admin' || liveUser.backendRole === 'super_admin';
          const isUnrestrictedAdmin = isSuperAdm || isOwner;
          const isAdm = isUnrestrictedAdmin || liveUser.role === 'admin' || liveUser.role === 'company_admin' || liveUser.backendRole === 'admin';
          const isMgr = isAdm || liveUser.role === 'manager';
          const userPerms = Array.isArray(liveUser.permissions) ? liveUser.permissions : [];
          const hasCustomPerms = userPerms.length > 0;
          const userPermsArray = [...userPerms];
          userPermsArray.hasTaskAccess = true;
          userPermsArray.hasCrmAccess = isUnrestrictedAdmin;
          userPermsArray.canAccessCRM = isUnrestrictedAdmin;
          userPermsArray.canViewAllTasks = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_task') : isAdm);
          userPermsArray.canViewTeamTasks = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_task') : isMgr);
          userPermsArray.canCreateTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('create_task') : isAdm);
          userPermsArray.canEditTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('edit_task') : isAdm);
          userPermsArray.canDeleteTask = isUnrestrictedAdmin || (hasCustomPerms ? (userPerms.includes('delete_task') || userPerms.includes('cancel_task')) : isAdm);
          userPermsArray.canAssignTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('assign_task') : isMgr);
          userPermsArray.canChangeStatus = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('change_status') : isAdm);
          userPermsArray.canCompleteTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('complete_task') : isAdm);
          userPermsArray.canViewDoerScore = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_doer_score') : isAdm);
          userPermsArray.canViewReports = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_task_reports') : isAdm);
          userPermsArray.canManageHolidays = isUnrestrictedAdmin || (hasCustomPerms ? (userPerms.includes('manage_holidays') || userPerms.includes('manage_weekly_off')) : isAdm);
          userPermsArray.canManageUsers = isAdm || (hasCustomPerms ? userPerms.includes('manage_users') : false);
          userPermsArray.canAssignToEveryone = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('assign_task') : isMgr);

          return {
            ...prev,
            ...liveUser,
            company: compObj || prev?.company || null,
            allowCompanyUserCreation: canCreateUsers,
            allowCompanyDepartmentCreation: canCreateDepartments,
            permissions: userPermsArray,
            permissionsList: userPerms
          };
        });
        setIsLiveBackend(true);
      } else if (meResSettled.status === 'rejected' && meResSettled.reason?.status === 401) {
        setCurrentUser(null);
        localStorage.removeItem('niltone_token');
        localStorage.removeItem('niltone_task_user_v1');
      }

      // Process 1. Tasks (Immediate UI display + caching)
      if (tasksResSettled.status === 'fulfilled' && tasksResSettled.value?.success && Array.isArray(tasksResSettled.value.data)) {
        const mappedTasks = tasksResSettled.value.data.map(backendTaskToFrontend);
        setTasks(mappedTasks);
        setIsLiveBackend(true);
        try {
          localStorage.setItem('niltone_cached_tasks_v1', JSON.stringify(mappedTasks));
        } catch (e) { }
      }

      // Process 2. Users
      if (usersResSettled.status === 'fulfilled' && usersResSettled.value?.success && Array.isArray(usersResSettled.value.data)) {
        const mappedUsers = usersResSettled.value.data.map(backendUserToFrontend);
        setUsers(mappedUsers);
      }

      // Process 3. Doer Scores
      if (scoresResSettled.status === 'fulfilled' && scoresResSettled.value?.success && Array.isArray(scoresResSettled.value.data)) {
        const scoreMap = {};
        scoresResSettled.value.data.forEach((item) => {
          const uId = item.userId?._id || item.userId;
          if (uId) scoreMap[uId] = item.score;
        });
        setScores((prev) => ({ ...prev, ...scoreMap }));
      }

      // Process Secondary Data in PARALLEL (Holidays, Weekly Off, Settings, Notifications)
      const [
        holidaysResSettled,
        weeklyResSettled,
        settingsResSettled,
        notifResSettled
      ] = await Promise.allSettled([
        fetchHolidays({ year: new Date().getFullYear() }).then(() => checkHolidayReminder()).catch(() => { }),
        holidayApi.getWeeklyOff(),
        settingsApi.getSettings(),
        notificationApi.getNotifications()
      ]);

      // Process Weekly Offs
      if (weeklyResSettled.status === 'fulfilled' && weeklyResSettled.value?.success && Array.isArray(weeklyResSettled.value.data) && weeklyResSettled.value.data.length > 0) {
        const orgRule = weeklyResSettled.value.data.find((w) => w.scope === 'organization');
        const memberRules = weeklyResSettled.value.data.filter((w) => w.scope === 'user' && w.user);

        const memberMap = {};
        memberRules.forEach((rule) => {
          const uId = rule.user?._id || rule.user;
          if (uId) memberMap[uId] = rule.offDays;
        });

        let orgOffDays = orgRule?.offDays;
        if (!orgOffDays || (Array.isArray(orgOffDays) && orgOffDays.length === 0)) {
          orgOffDays = [OVERALL_WEEKLY_OFF];
        }
        setWeeklyOffs({
          overallWeeklyOff: Array.isArray(orgOffDays) ? orgOffDays : [orgOffDays],
          memberWeeklyOffs: Object.keys(memberMap).length > 0 ? memberMap : MEMBER_WEEKLY_OFFS
        });
      }

      // Process Task Settings
      if (settingsResSettled.status === 'fulfilled' && settingsResSettled.value?.success && settingsResSettled.value.data?.taskTypes?.length > 0) {
        const mappedTypes = settingsResSettled.value.data.taskTypes.map((t, idx) => ({
          id: t._id || `tt-${idx + 1}`,
          name: t.name,
          compulsoryDeliverable: t.isAttachmentCompulsory || false,
          requirements: t.description ? [t.description] : []
        }));
        setTaskTypes(mappedTypes);
      }

      // Process Live Notifications (with read & deletion persistence)
      if (notifResSettled.status === 'fulfilled' && notifResSettled.value?.success && Array.isArray(notifResSettled.value.data)) {
        let locallyReadIds = new Set();
        let locallyDeletedIds = new Set();
        let locallyDeletedSigs = new Set();
        try {
          const savedRead = localStorage.getItem('niltone_read_notification_ids');
          if (savedRead) locallyReadIds = new Set(JSON.parse(savedRead));
          const savedDeleted = localStorage.getItem('niltone_deleted_notification_ids');
          if (savedDeleted) locallyDeletedIds = new Set(JSON.parse(savedDeleted));
          const savedSig = localStorage.getItem('niltone_deleted_notification_signatures');
          if (savedSig) locallyDeletedSigs = new Set(JSON.parse(savedSig));
        } catch (e) { }

        const mappedNotifs = notifResSettled.value.data
          .filter((n) => {
            const notifId = n._id || n.id;
            if (locallyDeletedIds.has(notifId)) return false;
            const sig = `${n.title || ''}|${n.message || ''}`.trim().toLowerCase();
            if (locallyDeletedSigs.has(sig)) return false;
            return true;
          })
          .map((n) => {
            const notifId = n._id || n.id;
            const isRead = Boolean(n.read) || locallyReadIds.has(notifId);
            return {
              id: notifId,
              _id: n._id,
              title: n.title,
              message: n.message,
              type: n.type || 'info',
              timestamp: n.createdAt || n.timestamp || new Date().toISOString(),
              read: isRead,
              link: n.link,
              source: n.source || 'system'
            };
          });
        setNotifications(mappedNotifs);
      }

      // 8. Fetch Live Role Master, Departments, Designations, Tree & Permissions
      try {
        await fetchRolesData();
      } catch (err) {
        console.warn('Could not fetch live roles master:', err.message);
      }

      setLastRefreshedAt(new Date());
    } catch (overallErr) {
      console.warn('Backend sync completed with notices:', overallErr.message);
    } finally {
      isFetchingRef.current = false;
      if (!isSilent) {
        setIsLoadingData(false);
      }
    }
  }, []);

  // Verify token with live backend on initial mount
  useEffect(() => {
    let isMounted = true;
    const verifyLiveSession = async () => {
      const token = getStoredToken();

      if (!token) {
        // No token stored — user has not logged in
        if (isMounted) {
          setCurrentUser(null);
          setIsAuthChecking(false);
        }
        return;
      }

      try {
        const meRes = await authApi.getMe();
        if (meRes?.success && meRes?.data && isMounted) {
          const backendUser = meRes.data;
          const mappedUser = backendUserToFrontend(backendUser);
          const compObj = backendUser?.company || mappedUser.company || null;
          const canCreateUsers = Boolean(compObj?.allowCompanyUserCreation ?? mappedUser.allowCompanyUserCreation ?? backendUser?.allowCompanyUserCreation);
          const canCreateDepartments = Boolean(compObj?.allowCompanyDepartmentCreation ?? mappedUser.allowCompanyDepartmentCreation ?? backendUser?.allowCompanyDepartmentCreation);
          const isOwner = Boolean(
            mappedUser.isCompanyOwner === true ||
            mappedUser.isCompanyAccount === true ||
            mappedUser.role === 'owner' ||
            mappedUser.companyRole === 'owner'
          );
          const isSuperAdm = mappedUser.role === 'super_admin' || mappedUser.backendRole === 'super_admin';
          const isUnrestrictedAdmin = isSuperAdm || isOwner;
          const isAdm = isUnrestrictedAdmin || mappedUser.role === 'admin' || mappedUser.role === 'company_admin' || mappedUser.backendRole === 'admin';
          const isMgr = isAdm || mappedUser.role === 'manager';
          const userPerms = Array.isArray(mappedUser.permissions) ? mappedUser.permissions : [];
          const hasCustomPerms = userPerms.length > 0;
          const userPermsArray = [...userPerms];
          userPermsArray.hasTaskAccess = true;
          userPermsArray.hasCrmAccess = isUnrestrictedAdmin;
          userPermsArray.canAccessCRM = isUnrestrictedAdmin;
          userPermsArray.canViewAllTasks = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_task') : isAdm);
          userPermsArray.canViewTeamTasks = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_task') : isMgr);
          userPermsArray.canCreateTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('create_task') : isAdm);
          userPermsArray.canEditTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('edit_task') : isAdm);
          userPermsArray.canDeleteTask = isUnrestrictedAdmin || (hasCustomPerms ? (userPerms.includes('delete_task') || userPerms.includes('cancel_task')) : isAdm);
          userPermsArray.canAssignTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('assign_task') : isMgr);
          userPermsArray.canChangeStatus = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('change_status') : isAdm);
          userPermsArray.canCompleteTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('complete_task') : isAdm);
          userPermsArray.canViewDoerScore = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_doer_score') : isAdm);
          userPermsArray.canViewReports = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('view_task_reports') : isAdm);
          userPermsArray.canManageHolidays = isUnrestrictedAdmin || (hasCustomPerms ? (userPerms.includes('manage_holidays') || userPerms.includes('manage_weekly_off')) : isAdm);
          userPermsArray.canManageUsers = isAdm || (hasCustomPerms ? userPerms.includes('manage_users') : false);
          userPermsArray.canAssignToEveryone = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('assign_task') : isMgr);

          const authenticatedUser = {
            ...mappedUser,
            company: compObj,
            allowCompanyUserCreation: canCreateUsers,
            allowCompanyDepartmentCreation: canCreateDepartments,
            permissions: userPermsArray,
            permissionsList: userPerms
          };
          setCurrentUser(authenticatedUser);
          localStorage.setItem('niltone_task_user_v1', JSON.stringify(authenticatedUser));
          setIsLiveBackend(true);
          fetchLiveBackendData();
        } else if (isMounted) {
          // getMe returned non-success — token is invalid, clear session
          removeStoredToken();
          try {
            localStorage.removeItem('niltone_task_user_v1');
            localStorage.removeItem('niltone_user');
          } catch { }
          setCurrentUser(null);
        }
      } catch (err) {
        console.warn('Live session verify notice:', err.message);
        if (isMounted) {
          // On 401 or any auth error, clear session and force re-login
          if (err?.status === 401 || err?.message?.includes('401')) {
            removeStoredToken();
            try {
              localStorage.removeItem('niltone_task_user_v1');
              localStorage.removeItem('niltone_user');
            } catch { }
            setCurrentUser(null);
          } else {
            // Network error / server down — keep existing cached user if any
            // so user doesn't get kicked out on temporary network issue
            const cachedUser = (() => {
              try {
                const saved = localStorage.getItem('niltone_task_user_v1');
                return saved ? JSON.parse(saved) : null;
              } catch { return null; }
            })();
            if (cachedUser) {
              setCurrentUser(cachedUser);
            } else {
              setCurrentUser(null);
            }
          }
        }
      } finally {
        if (isMounted) {
          setIsAuthChecking(false);
        }
      }
    };

    verifyLiveSession();
    return () => {
      isMounted = false;
    };
  }, [fetchLiveBackendData]);

  // -------------------------------------------------------------
  // Automatic Real-Time Data Refresh (Periodic Polling & Focus Sync)
  // Automatically keeps tasks, scores, users, and notifications fresh!
  // -------------------------------------------------------------
  useEffect(() => {
    const token = getStoredToken();
    if (!token || !currentUser) return;

    let isSubscribed = true;
    let lastRefreshTimestamp = Date.now();
    const AUTO_REFRESH_INTERVAL_MS = 20000; // 20 seconds auto refresh for latest data

    const runSilentAutoRefresh = async () => {
      if (!isSubscribed) return;
      if (document.hidden) return; // Do not poll if user minimized or switched tab
      lastRefreshTimestamp = Date.now();
      try {
        await fetchLiveBackendData({ silent: true });
      } catch (err) {
        console.warn('Auto refresh notice:', err?.message || err);
      }
    };

    // 1. Regular 20s interval
    const timer = setInterval(() => {
      runSilentAutoRefresh();
    }, AUTO_REFRESH_INTERVAL_MS);

    // 2. Immediate auto-refresh when user switches back to this browser tab
    const handleVisibilityOrFocus = () => {
      if (!document.hidden && Date.now() - lastRefreshTimestamp > 6000) {
        runSilentAutoRefresh();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      isSubscribed = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [currentUser?.id, fetchLiveBackendData]);

  // Role and Auth Actions
  const switchRole = async (roleName) => {
    // Note: switchRole is only a UI view switch. Actual auth is done via login page.
    const target = users.find((u) => u.role === roleName || u.backendRole === roleName) || users[2];
    setCurrentUser(target);
    addToast(`Switched active workspace to: ${target.roleLabel || target.role} (${target.name})`, 'info');
  };

  const loginUser = (userObj, token = null) => {
    if (token) {
      setStoredToken(token);
    }
    setCurrentUser(userObj);
    setIsLiveBackend(true);
    addToast(`Welcome, ${userObj.name}! Signed in successfully.`, 'success');
    // Pre-fetch live data in parallel right at login moment for zero perceived latency
    try {
      fetchLiveBackendData({ silent: true }).catch(() => { });
    } catch (e) { }
  };

  const registerUser = async (userData) => {
    try {
      const res = await authApi.register(userData);
      if (res?.success && res.data) {
        const mapped = backendUserToFrontend(res.data);
        setUsers(prev => [mapped, ...prev]);
        addToast(`User ${mapped.name} registered successfully!`, 'success');
        return mapped;
      }
      return null;
    } catch (err) {
      addToast(err.message || 'User registration failed', 'error');
      throw err;
    }
  };

  const logoutUser = () => {
    // 1. Immediately purge tokens and state synchronously to prevent UI flicker/bouncing
    removeStoredToken();
    localStorage.removeItem('nexton_superadmin_active_company');
    setActiveCompanyContext(null);
    setCurrentUser(null);
    setIsLiveBackend(false);
    setUsers([]);
    setTasks([]);
    setScores({});
    setScoreHistory([]);
    setHolidays([]);
    setWeeklyOffs({ overallWeeklyOff: ['Sunday'], memberWeeklyOffs: {} });
    setTaskTypes([]);
    setDepartments([]);
    setDesignations([]);
    setNotifications([]);
    setRoleTree([]);
    setPendingRegistrations([]);

    const keysToRemove = [
      'nexton_superadmin_active_company',
      'nexton_token',
      'niltone_token',
      'token',
      'crm_token',
      'niltone_task_user_v1',
      'niltone_user',
      'crm_current_user',
      'niltone_departments_v1',
      'niltone_designations_v1',
      'niltone_notifications_v2',
      'niltone_users_v1',
      'niltone_task_list_v1',
      'niltone_user_scores_v1',
      'niltone_score_history_v1',
      'niltone_holidays_v1',
      'niltone_weekly_offs_v1',
      'niltone_task_types_v1',
      'niltone_pending_registrations_v1',
      'niltone_crm_communications_v2',
      'crm_leads',
      'crm_followups',
      'crm_quotations',
      'crm_samples',
      'crm_orders',
      'crm_payments',
      'crm_tickets',
      'crm_customer_histories',
      'crm_areas',
      'crm_users',
      'crm_permissions',
      'crm_offline_queue',
      'niltone_read_notification_ids',
      'niltone_deleted_notification_ids',
      'niltone_deleted_notification_signatures',
      'niltone_dismissed_task_alerts',
      'erp_custom_lines',
      'niltone_colour_inventory_store_v2',
      'niltone_rate_latest'
    ];
    keysToRemove.forEach(k => {
      try { localStorage.removeItem(k); } catch { }
    });

    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('niltone_') || key.startsWith('crm_') || key.startsWith('erp_'))) {
          localStorage.removeItem(key);
        }
      }
    } catch { }

    // 2. Fire backend logout in background without blocking route transitions
    authApi.logout().catch(() => { });
    addToast('Signed out successfully.', 'info');
  };


  // Helper to reliably find a 24-char MongoDB ObjectId
  const getBackendTaskId = (taskId) => {
    if (!taskId) return null;
    if (typeof taskId === 'string' && taskId.length === 24 && /^[0-9a-fA-F]{24}$/.test(taskId)) {
      return taskId;
    }
    const target = tasks.find(t => t.id === taskId || t._id === taskId || t.code === taskId);
    if (target?._id && typeof target._id === 'string' && target._id.length === 24) return target._id;
    if (target?.id && typeof target.id === 'string' && target.id.length === 24 && /^[0-9a-fA-F]{24}$/.test(target.id)) return target.id;
    return null;
  };

  // -------------------------------------------------------------
  // Task Actions (Pure Live Database Storage)
  // -------------------------------------------------------------
  const addTask = async (newTaskData) => {
    const token = await ensureAuthToken();

    if (!token) {
      addToast('Authentication session required to save tasks to database.', 'error');
      throw new Error('Authentication required');
    }

    try {
      const backendPayload = frontendTaskToBackend(newTaskData, users);
      const res = await taskApi.createTask(backendPayload);

      if (res?.success && res.data) {
        const mappedTask = backendTaskToFrontend(res.data);
        setTasks((prev) => [mappedTask, ...prev.filter(t => t.id !== mappedTask.id && t.code !== mappedTask.code)]);
        setIsLiveBackend(true);
        addToast('Task saved to database successfully!', 'success');
        return mappedTask;
      } else {
        throw new Error(res?.message || 'Failed to save task to database');
      }
    } catch (apiErr) {
      console.error('Database task creation error:', apiErr);
      addToast(`Database error: ${apiErr.message || 'Failed to save task'}`, 'error');
      throw apiErr;
    }
  };

  const createTask = addTask;

  const addTasksBatch = async (tasksArray) => {
    if (!Array.isArray(tasksArray) || tasksArray.length === 0) return [];
    const results = [];
    for (const t of tasksArray) {
      try {
        const created = await addTask(t);
        if (created) results.push(created);
      } catch (err) {
        console.warn('Batch task creation item warning:', err?.message || err);
      }
    }
    return results;
  };

  const importTasksFromExcel = async (rows) => {
    const companyId = activeCompanyContext?._id || activeCompanyContext?.id || currentUser?.company?._id || currentUser?.company || null;
    const res = await taskApi.importTasks(rows, companyId);
    if (res?.success) {
      await fetchLiveBackendData();
    }
    return res;
  };

  const updateTask = async (taskId, updateFields) => {
    const userPerms = Array.isArray(currentUser?.permissions)
      ? currentUser.permissions
      : (Array.isArray(currentUser?.permissionsList) ? currentUser.permissionsList : []);
    const hasCustomPerms = userPerms.length > 0;
    const isSuperAdm = currentUser?.role === 'super_admin' || currentUser?.backendRole === 'super_admin';
    const isOwner = currentUser?.isCompanyOwner || currentUser?.isCompanyAccount || currentUser?.role === 'owner';
    const isUnrestrictedAdmin = isSuperAdm || isOwner;

    if (updateFields?.status) {
      const st = String(updateFields.status).toLowerCase();
      if ((st === 'completed') && !(isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('complete_task') : true))) {
        if (typeof addToast === 'function') {
          addToast('Access Denied: You do not have permission to complete tasks. Please contact your administrator.', 'error');
        }
        return false;
      }
      if ((st === 'in progress' || st === 'in_progress') && !(isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('change_status') : true))) {
        if (typeof addToast === 'function') {
          addToast('Access Denied: You do not have permission to change task status. Please contact your administrator.', 'error');
        }
        return false;
      }
      if ((st === 'cancelled') && !(isUnrestrictedAdmin || (hasCustomPerms ? (userPerms.includes('cancel_task') || userPerms.includes('delete_task')) : true))) {
        if (typeof addToast === 'function') {
          addToast('Access Denied: You do not have permission to cancel tasks. Please contact your administrator.', 'error');
        }
        return false;
      }
    } else {
      const canEditTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('edit_task') : true);
      if (!canEditTask) {
        if (typeof addToast === 'function') {
          addToast('Access Denied: You do not have permission to edit tasks. Please contact your administrator.', 'error');
        }
        return false;
      }
    }

    // 1. Resolve the actual task and its backend MongoDB _id
    const target = tasks.find(t => t.id === taskId || t._id === taskId || t.code === taskId);
    const backendId = getBackendTaskId(taskId);

    // 2. Optimistic local update
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId || t.code === taskId || t._id === taskId) {
          const updated = { ...t, ...updateFields };
          // If assignedTo is passed, update doerId/doerName as well
          if (updateFields.assignedTo) {
            const doerObj = typeof updateFields.assignedTo === 'object'
              ? updateFields.assignedTo
              : users.find(u => (u.id || u._id) === updateFields.assignedTo);
            if (doerObj) {
              updated.doerId = doerObj.id || doerObj._id;
              updated.doerName = doerObj.name;
              updated.assignedTo = doerObj;
            }
          }
          return updated;
        }
        return t;
      })
    );

    // 3. Call backend if we have a valid 24-char MongoDB ObjectId
    if (!backendId) {
      console.warn('No backend ID found for task, skipping API call:', taskId);
      return;
    }

    let token = await ensureAuthToken();
    if (!token) {
      console.warn('No auth token available for task update');
      return;
    }

    try {
      // Allowed fields for PUT /api/tasks/:id
      const allowedFields = ['title', 'description', 'assignedTo', 'dueDate', 'dueTime', 'priority', 'frequency', 'frequencyConfig', 'attachmentRule', 'isRevised', 'revisedDate', 'revisionCount', 'revisions'];
      const mainPayload = {};
      let hasMainUpdate = false;

      allowedFields.forEach(field => {
        if (updateFields[field] !== undefined) {
          let val = updateFields[field];
          // Normalize object references to ID strings
          if (field === 'assignedTo' && typeof val === 'object') {
            val = val._id || val.id;
          }
          // Backend expects lowercase for these fields
          if (['priority', 'attachmentRule', 'frequency'].includes(field) && typeof val === 'string') {
            val = val.toLowerCase();
            // Map 'Once' frontend value to backend 'one_time'
            if (field === 'frequency' && val === 'once') val = 'one_time';
          }
          mainPayload[field] = val;
          hasMainUpdate = true;
        }
      });

      // Only call PUT /api/tasks/:id if there are allowed fields to update
      if (hasMainUpdate) {
        await taskApi.updateTask(backendId, mainPayload);
      }

      // If status needs to be changed, call the status endpoint separately
      if (updateFields.status) {
        const bStatus = updateFields.status.toLowerCase().replace(' ', '_');
        const remarksText = typeof updateFields.remarks === 'string'
          ? updateFields.remarks
          : (Array.isArray(updateFields.remarks) ? (updateFields.remarks[updateFields.remarks.length - 1]?.text || '') : '');
        await taskApi.updateStatus(backendId, bStatus, remarksText).catch(e =>
          console.warn('Status update notice:', e.message)
        );
      }
    } catch (err) {
      console.warn('Could not update task on backend:', err.message);
    }
  };

  const updateTaskStatus = async (taskId, status, remarks) => {
    return updateTask(taskId, { status, remarks });
  };

  const reviseTask = async (arg1, arg2) => {
    // 1. Resolve payload and target ID safely from any calling signature
    let payload = {};
    let resolvedId = null;

    if (arg2 && typeof arg2 === 'object') {
      payload = arg2;
      resolvedId = typeof arg1 === 'string' ? arg1 : (arg1?.id || arg1?._id || arg1?.code);
    } else if (arg1 && typeof arg1 === 'object') {
      payload = arg1;
      resolvedId = arg1.id || arg1._id || arg1.taskId || arg1.code;
    } else if (typeof arg1 === 'string') {
      resolvedId = arg1;
      payload = (typeof arg2 === 'object' && arg2 !== null) ? arg2 : {};
    }

    const targetTask = tasks.find(t =>
      t.id === resolvedId ||
      t._id === resolvedId ||
      t.code === resolvedId ||
      t.taskCode === resolvedId ||
      String(t.id) === String(resolvedId) ||
      String(t._id) === String(resolvedId) ||
      (t.code && String(t.code).toLowerCase() === String(resolvedId).toLowerCase())
    );

    const prevCount = Number(
      targetTask?.revisionCount ||
      (Array.isArray(targetTask?.revisions) ? targetTask.revisions.length : (targetTask?.isRevised ? 1 : 0))
    );
    const newCount = prevCount + 1;

    const newDueDate = payload.newDueDate || payload.dueDate || payload.date || payload.revisedDate || '';
    const newDueTime = payload.newDueTime || payload.dueTime || payload.time || targetTask?.dueTime || '18:00';
    const prevDueDate = payload.previousDueDate || payload.prevDueDate || targetTask?.revisedDate || targetTask?.dueDate || '';
    const prevDueTime = payload.previousDueTime || payload.prevDueTime || targetTask?.dueTime || '';
    const reason = (payload.reason || '').trim();
    const nowIso = new Date().toISOString();

    const revRecord = {
      revisionNumber: newCount,
      previousDate: prevDueDate,
      newDate: newDueDate,
      previousTime: prevDueTime,
      newTime: newDueTime,
      reason,
      revisedBy: currentUser?.name || 'User',
      revisedById: currentUser?.id || currentUser?._id,
      revisedAt: nowIso
    };
    const remarkText = `[REVISED #${newCount}] Due date changed from ${prevDueDate || 'N/A'} to ${newDueDate}. Reason: ${reason}`;

    // 1. Optimistic local update in tasks
    setTasks(prev => prev.map(t => {
      const isMatch = t.id === resolvedId ||
        t._id === resolvedId ||
        t.code === resolvedId ||
        t.taskCode === resolvedId ||
        String(t.id) === String(resolvedId) ||
        String(t._id) === String(resolvedId) ||
        (t.code && String(t.code).toLowerCase() === String(resolvedId).toLowerCase());

      if (isMatch) {
        const existingRevs = Array.isArray(t.revisions) ? t.revisions : [];
        const existingRemarks = Array.isArray(t.remarks)
          ? t.remarks
          : (typeof t.remarks === 'string' && t.remarks ? [{ text: t.remarks, createdAt: t.createdAt }] : []);

        return {
          ...t,
          dueDate: newDueDate || t.dueDate,
          dueTime: newDueTime || t.dueTime,
          isRevised: true,
          revisedDate: newDueDate || t.revisedDate || t.dueDate,
          latestRevisionAt: nowIso,
          revisionCount: newCount,
          revisionReason: reason,
          latestRevisionReason: reason,
          revisions: [...existingRevs, revRecord],
          remarks: [
            ...existingRemarks,
            {
              text: remarkText,
              reason,
              createdAt: nowIso,
              addedAt: nowIso,
              addedBy: { name: currentUser?.name || 'User' }
            }
          ]
        };
      }
      return t;
    }));

    // 2. Call live backend API
    const backendId = getBackendTaskId(resolvedId);
    if (backendId) {
      try {
        let isoDueDate = newDueDate;
        try {
          if (newDueDate && !newDueDate.includes('T')) {
            const time = newDueTime || '18:00';
            const d = new Date(`${newDueDate}T${time}:00`);
            if (!isNaN(d.getTime())) isoDueDate = d.toISOString();
          }
        } catch (e) { }

        const updatedRevs = [...(targetTask?.revisions || []), revRecord];

        await taskApi.updateTask(backendId, {
          dueDate: isoDueDate,
          dueTime: newDueTime || undefined,
          isRevised: true,
          revisedDate: isoDueDate,
          latestRevisionAt: nowIso,
          revisionCount: newCount,
          revisionReason: reason,
          revisions: updatedRevs
        });
        await taskApi.addRemark(backendId, remarkText).catch(e => console.warn('Remark API note:', e.message));
      } catch (err) {
        console.warn('Backend revise task notice:', err.message);
      }
    }

    addToast(`Task due date revised to ${newDueDate} (Rev #${newCount}).`, 'success');
    return true;
  };

  const deleteTask = async (taskId) => {
    // taskId might be a raw task object or a string ID — normalize it
    const resolvedId = typeof taskId === 'object' && taskId !== null
      ? (taskId._id || taskId.backendId || taskId.id || taskId.code)
      : taskId;

    const backendId = (typeof taskId === 'object' && taskId !== null && (taskId._id || taskId.backendId))
      ? (taskId._id || taskId.backendId)
      : getBackendTaskId(resolvedId);

    // 1. Optimistic local remove with rollback backup
    let prevTasksBackup;
    setTasks((prev) => {
      prevTasksBackup = prev;
      return prev.filter((t) => t.id !== resolvedId && t.code !== resolvedId && t._id !== resolvedId && (backendId ? t._id !== backendId : true));
    });

    // 2. Call backend if we have a valid MongoDB ID
    if (!backendId) {
      console.warn('No backend ID found for delete, skipping API call:', resolvedId);
      addToast('Task removed from local view.', 'info');
      return;
    }

    const token = await ensureAuthToken();
    if (!token) {
      console.warn('No auth token available for task delete');
      addToast('Authentication session required to delete task.', 'error');
      if (prevTasksBackup) setTasks(prevTasksBackup);
      return;
    }

    try {
      const res = await taskApi.deleteTask(backendId);
      if (res?.success) {
        addToast('Task deleted successfully from database.', 'success');
      } else {
        throw new Error(res?.message || 'Failed to delete task');
      }
    } catch (err) {
      console.error('Could not delete task on backend:', err.message);
      addToast('Delete failed: ' + (err.message || 'Permission denied'), 'error');
      // Revert optimistic removal on error
      if (prevTasksBackup) setTasks(prevTasksBackup);
      throw err;
    }
  };

  const completeTask = async (arg1, arg2, arg3) => {
    const userPerms = Array.isArray(currentUser?.permissions)
      ? currentUser.permissions
      : (Array.isArray(currentUser?.permissionsList) ? currentUser.permissionsList : []);
    const hasCustomPerms = userPerms.length > 0;
    const isSuperAdm = currentUser?.role === 'super_admin' || currentUser?.backendRole === 'super_admin';
    const isOwner = currentUser?.isCompanyOwner || currentUser?.isCompanyAccount || currentUser?.role === 'owner';
    const isUnrestrictedAdmin = isSuperAdm || isOwner;
    const canCompleteTask = isUnrestrictedAdmin || (hasCustomPerms ? userPerms.includes('complete_task') : true);

    if (!canCompleteTask) {
      if (typeof addToast === 'function') {
        addToast('Access Denied: You do not have permission to complete tasks. Please contact your administrator.', 'error');
      }
      return false;
    }

    let taskId, completionNotes, attachments, scoreDelta, scoreStatus, completionDate, proofFile, proofFileName;

    if (typeof arg1 === 'object' && arg1 !== null) {
      taskId = arg1.taskId || arg1.id;
      completionNotes = arg1.completionNotes || arg1.notes || arg1.remarks;
      attachments = arg1.attachments || [];
      scoreDelta = arg1.scoreDelta;
      scoreStatus = arg1.scoreStatus;
      completionDate = arg1.completionDate || new Date().toISOString().slice(0, 10);
      // proofFile = actual File object for upload; proofFileName = display name
      proofFile = (arg1.proofFile instanceof File || arg1.proofFile instanceof Blob) ? arg1.proofFile : null;
      proofFileName = arg1.proofFileName || (arg1.proofFile instanceof File ? arg1.proofFile.name : null);
      // Build attachments from proofFile if not already set
      if (proofFileName && attachments.length === 0) {
        const fileBlobUrl = proofFile ? URL.createObjectURL(proofFile) : null;
        attachments = [{
          name: proofFileName,
          size: proofFile?.size || 0,
          type: proofFile?.type || '',
          url: fileBlobUrl,
          file: proofFile
        }];
      }
    } else {
      taskId = arg1;
      completionNotes = arg2;
      attachments = arg3 ? [arg3] : [];
    }

    const targetTask = tasks.find((t) => t.id === taskId || t.code === taskId || t._id === taskId);
    if (!targetTask) return false;

    const doerId = targetTask.doerId || currentUser?.id || 'usr-3';
    const doerUser = users.find((u) => u.id === doerId || u._id === doerId);

    // Compute SLA outcome if not provided
    if (scoreDelta === undefined) {
      const now = new Date();
      const isDelayed = isTaskOverdue(targetTask, now);
      scoreStatus = isDelayed ? 'delayed' : 'onTime';
      scoreDelta = calculateScoreChange(scoreStatus);
      completionDate = now.toISOString().slice(0, 10);
    }

    const prevUserScore = scores[doerId] ?? 0;
    const nextUserScore = prevUserScore + scoreDelta;

    // 1. Update Scores dictionary locally
    setScores((prev) => ({
      ...prev,
      [doerId]: nextUserScore
    }));

    // 2. Append to Score History ledger locally
    const historyEntry = {
      id: `hist-${Date.now()}`,
      date: new Date().toISOString().replace('T', ' ').slice(0, 16),
      taskId: targetTask.code || targetTask.id,
      taskTitle: targetTask.title,
      doerId: doerId,
      doerName: doerUser?.name || targetTask.doerName || 'Staff Member',
      scoreStatus: scoreStatus,
      scoreDelta: scoreDelta,
      balanceAfter: nextUserScore,
      notes: completionNotes || 'Completed task deliverables'
    };

    setScoreHistory((prev) => [historyEntry, ...prev]);

    // 3. Update task locally
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId || t.code === taskId || t._id === taskId) {
          return {
            ...t,
            status: 'Completed',
            completedAt: completionDate,
            completionDate: completionDate,
            completionNotes: completionNotes,
            proofAttached: attachments.length > 0 || !!proofFileName,
            proofFileName: proofFileName || t.proofFileName,
            proofFile: proofFile || t.proofFile,
            attachments: attachments.length > 0 ? attachments : t.attachments,
            scoreDelta: scoreDelta,
            scoreStatus: scoreStatus,
            isOnTime: scoreStatus === 'onTime',
            isDelayed: scoreStatus === 'delayed' || scoreStatus === 'late'
          };
        }
        return t;
      })
    );

    // 4. Send completion to Live Backend
    const backendId = getBackendTaskId(taskId);
    const token = await ensureAuthToken();

    if (token && backendId) {
      try {
        let payload;
        if (arg1 && arg1.fileUrl) {
          // File was uploaded via /api/tasks/upload
          payload = {
            remarks: completionNotes || 'Completed task deliverables',
            completionRemarks: completionNotes,
            completionDate: completionDate,
            fileUrl: arg1.fileUrl,
            proofFileUrl: arg1.fileUrl,
            proofFileName: arg1.proofFileName || proofFileName,
            attachments: arg1.attachments || [{
              fileUrl: arg1.fileUrl,
              publicId: arg1.publicId || null,
              originalName: arg1.proofFileName || proofFileName || 'Proof Document',
              fileType: 'pdf',
              fileSize: 0
            }]
          };
        } else if (proofFile instanceof File || proofFile instanceof Blob) {
          // Upload via /api/tasks/upload first
          let uploadRes = null;
          try {
            uploadRes = await taskApi.uploadTaskFile(proofFile);
          } catch (upErr) {
            console.warn('Upload via /tasks/upload notice:', upErr.message);
          }
          const uploadedUrl = uploadRes?.data?.fileUrl || uploadRes?.fileUrl || uploadRes?.url || '';
          const uploadedPublicId = uploadRes?.data?.publicId || uploadRes?.publicId || null;
          payload = {
            remarks: completionNotes || 'Completed task deliverables',
            completionRemarks: completionNotes,
            completionDate: completionDate,
            fileUrl: uploadedUrl,
            proofFileUrl: uploadedUrl,
            proofFileName: proofFileName || proofFile.name,
            attachments: [{
              fileUrl: uploadedUrl,
              publicId: uploadedPublicId,
              originalName: proofFileName || proofFile.name,
              fileType: proofFile.type || 'pdf',
              fileSize: proofFile.size || 0
            }]
          };
        } else {
          payload = {
            remarks: completionNotes || 'Marked as completed from task console',
            completionRemarks: completionNotes,
            completionDate: completionDate
          };
        }

        const completeRes = await taskApi.completeTask(backendId, payload);

        // Update local task state with real Cloudinary URL from backend response
        if (completeRes) {
          const rawAttachments = completeRes?.data?.attachments || completeRes?.task?.attachments || completeRes?.attachments || [];
          const backendBase = import.meta.env.VITE_BACKEND_URL || '';
          const cloudinaryAttachments = rawAttachments.map(att => {
            const rUrl = att.fileUrl || att.url || att.secure_url || att.path || '';
            const fUrl = rUrl.startsWith('http') ? rUrl : (rUrl ? `${backendBase}${rUrl.startsWith('/') ? '' : '/'}${rUrl}` : '');
            const rName = att.originalName || att.name || att.fileName || proofFileName || 'attachment';
            return {
              id: att._id || att.id,
              _id: att._id || att.id,
              name: rName,
              originalName: rName,
              fileName: rName,
              url: fUrl,
              fileUrl: fUrl,
              secure_url: fUrl,
              size: att.fileSize || att.size || proofFile?.size || 0,
              fileSize: att.fileSize || att.size || proofFile?.size || 0,
              type: att.fileType || att.type || proofFile?.type || '',
              fileType: att.fileType || att.type || proofFile?.type || '',
              uploadedAt: att.uploadedAt || new Date().toISOString(),
              publicId: att.publicId || null,
              isCloudinary: !!(att.publicId || (fUrl && fUrl.includes('cloudinary')))
            };
          });

          if (cloudinaryAttachments.length > 0) {
            const latestAtt = cloudinaryAttachments[cloudinaryAttachments.length - 1];
            setTasks((prev) =>
              prev.map((t) => {
                if (t.id === taskId || t.code === taskId || t._id === taskId) {
                  return {
                    ...t,
                    status: 'Completed',
                    proofAttached: true,
                    proofFileName: latestAtt.name,
                    proofFileUrl: latestAtt.fileUrl,
                    attachments: cloudinaryAttachments
                  };
                }
                return t;
              })
            );
          }
          if (completeRes?.success || completeRes?.data || completeRes?.task) {
            addToast('Task marked as completed with attachment saved to backend!', 'success');
          }

          // Trigger a background sync with live backend
          setTimeout(() => {
            fetchLiveBackendData();
          }, 400);
        }
      } catch (err) {
        console.warn('Backend complete task call notice:', err.message);
        // If backend rejected (e.g., attachment required), revert local state
        if (err?.status === 400) {
          addToast(err?.data?.message || 'Could not complete task: ' + err.message, 'error');
          // Revert local state back to original status
          setTasks((prev) =>
            prev.map((t) => {
              if (t.id === taskId || t.code === taskId || t._id === taskId) {
                return { ...t, status: targetTask.status, completedAt: targetTask.completedAt };
              }
              return t;
            })
          );
          // Revert score
          setScores((prev) => ({ ...prev, [doerId]: prevUserScore }));
          return false;
        }
      }
    }

    return true;
  };

  const cancelTask = async (taskId, remarks = 'Task cancelled by authority') => {
    // 1. Optimistic update
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId || t.code === taskId || t._id === taskId ? { ...t, status: 'Cancelled', cancelRemarks: remarks } : t))
    );
    addToast('Task cancelled.', 'info');

    // 2. Call backend
    const backendId = getBackendTaskId(taskId);
    const token = await ensureAuthToken();
    if (token && backendId) {
      try {
        await taskApi.cancelTask(backendId, remarks);
      } catch (err) {
        console.warn('Backend cancel task call notice:', err.message);
      }
    }
  };

  const addRemark = async (taskId, text) => {
    if (!text || !text.trim()) return;
    const remarkObj = {
      id: `rem-${Date.now()}`,
      text: text.trim(),
      user: { name: currentUser?.name || 'User', role: currentUser?.role || 'user' },
      createdAt: new Date().toISOString()
    };

    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId || t.code === taskId || t._id === taskId) {
          return {
            ...t,
            remarks: [...(t.remarks || []), remarkObj]
          };
        }
        return t;
      })
    );

    const backendId = getBackendTaskId(taskId);
    const token = await ensureAuthToken();
    if (token && backendId) {
      try {
        const res = await taskApi.addRemark(backendId, text.trim());
        if (res?.success) {
          addToast('Remark added and saved to backend!', 'success');
        }
      } catch (err) {
        console.warn('Backend add remark notice:', err.message);
      }
    }
  };

  const uploadTaskAttachment = async (taskId, file) => {
    if (!file) return null;
    const backendId = getBackendTaskId(taskId);
    const token = await ensureAuthToken();
    if (token && backendId) {
      try {
        const res = await taskApi.uploadAttachment(backendId, file);
        if (res?.success) {
          addToast('Attachment uploaded to backend!', 'success');
          return res.data;
        }
      } catch (err) {
        console.warn('Backend upload attachment notice:', err.message);
        addToast(err.message || 'Failed to upload attachment', 'error');
      }
    }
    return null;
  };

  const [taskDashboardData, setTaskDashboardData] = useState(null);

  const fetchTasks = async (params = {}) => {
    try {
      const res = await taskApi.getTasks(params);
      if (res?.success && Array.isArray(res.data)) {
        const mapped = res.data.map(backendTaskToFrontend);
        setTasks(mapped);
        return { success: true, data: mapped, pagination: res.pagination };
      }
    } catch (err) {
      console.warn('fetchTasks note:', err.message);
    }
    return { success: false, data: tasks };
  };

  const fetchTaskDashboard = async () => {
    try {
      const res = await taskApi.getDashboard();
      if (res?.success && res.data) {
        setTaskDashboardData(res.data);
        return res.data;
      }
    } catch (err) {
      console.warn('fetchTaskDashboard note:', err.message);
    }
    return null;
  };

  // -------------------------------------------------------------
  // Holiday & Weekly Off Actions (Live Backend /api/holidays)
  // -------------------------------------------------------------
  const fetchHolidays = async (params = {}) => {
    try {
      const targetYear = params.year || selectedHolidayYear || new Date().getFullYear();
      const cleanParams = { year: targetYear, ...params };
      const holRes = await holidayApi.getHolidays(cleanParams);
      if (holRes?.success && Array.isArray(holRes.data)) {
        const mappedHolidays = holRes.data.map(backendHolidayToFrontend);
        setHolidays(mappedHolidays);
        return mappedHolidays;
      }
    } catch (err) {
      console.warn('Could not fetch live holidays:', err.message);
    }
    return [];
  };

  const checkHolidayReminder = async (simulateDate = null) => {
    try {
      const params = simulateDate ? { simulateDate } : {};
      const res = await holidayApi.getReminderStatus(params);
      if (res?.success) {
        setHolidayReminder(res);
        return res;
      }
    } catch (err) {
      console.warn('Could not check holiday reminder status:', err.message);
    }
    return null;
  };

  const handleHolidayReminderAction = async (action, targetYear, simulateDate = null) => {
    try {
      const payload = {
        action,
        targetYear: targetYear || (new Date().getFullYear() + 1),
        ...(simulateDate ? { simulateDate } : {})
      };
      const res = await holidayApi.handleReminderAction(payload);
      setHolidayReminder((prev) => (prev ? { ...prev, shouldShow: false } : null));
      if (action === 'CREATE_TODAY' && payload.targetYear) {
        setSelectedHolidayYear(payload.targetYear);
        await fetchHolidays({ year: payload.targetYear });
      }
      return res;
    } catch (err) {
      console.warn('Could not record holiday reminder action:', err.message);
      throw err;
    }
  };

  const addHoliday = async (newHoliday) => {
    const tempId = `hol-${Date.now()}`;
    const holidayWithId = { ...newHoliday, id: tempId };
    setHolidays((prev) => [...prev, holidayWithId]);

    const token = await ensureAuthToken();
    if (token) {
      try {
        const payload = frontendHolidayToBackend(newHoliday);
        const res = await holidayApi.createHoliday(payload);
        if (res?.success && res.data) {
          const mapped = backendHolidayToFrontend(res.data);
          setHolidays((prev) => prev.map((h) => (h.id === tempId ? mapped : h)));
          addToast?.(`Holiday "${mapped.name}" added to calendar!`, 'success');
          return mapped;
        }
      } catch (err) {
        console.warn('Could not save holiday to backend:', err.message);
        setHolidays((prev) => prev.filter((h) => h.id !== tempId));
        addToast?.(err?.data?.message || err?.message || 'Failed to add holiday to backend.', 'error');
        return { success: false, error: err };
      }
    }
    return holidayWithId;
  };

  const updateHoliday = async (holidayId, updatedHoliday) => {
    const target = holidays.find(h => h.id === holidayId || h._id === holidayId);
    const backendId = (typeof holidayId === 'string' && /^[0-9a-fA-F]{24}$/.test(holidayId)) ? holidayId : target?._id;

    setHolidays(prev => prev.map(h => (h.id === holidayId || h._id === holidayId) ? { ...h, ...updatedHoliday } : h));
    const token = await ensureAuthToken();
    if (token && backendId) {
      try {
        const payload = frontendHolidayToBackend(updatedHoliday);
        const res = await holidayApi.updateHoliday(backendId, payload);
        if (res?.success && res.data) {
          const mapped = backendHolidayToFrontend(res.data);
          setHolidays(prev => prev.map(h => (h.id === holidayId || h._id === holidayId) ? mapped : h));
        }
        addToast?.('Holiday updated successfully!', 'success');
        return res;
      } catch (err) {
        console.warn('Could not update holiday on backend:', err.message);
        addToast?.(err?.data?.message || err?.message || 'Failed to update holiday.', 'error');
        return { success: false, error: err };
      }
    }
  };

  const deleteHoliday = async (holidayId) => {
    const target = holidays.find(h => h.id === holidayId || h._id === holidayId || h.date === holidayId);
    const backendId = (typeof holidayId === 'string' && /^[0-9a-fA-F]{24}$/.test(holidayId)) ? holidayId : target?._id;

    // Eagerly remove from local state
    setHolidays((prev) => prev.filter((h) => (h.id || h.date) !== holidayId && h._id !== holidayId));

    const token = await ensureAuthToken();
    if (token && backendId) {
      try {
        await holidayApi.deleteHoliday(backendId);
        addToast?.('Holiday removed from corporate calendar.', 'info');
        return { success: true };
      } catch (err) {
        const isNotFound = err?.status === 404 ||
          err?.message?.toLowerCase().includes('not found') ||
          err?.data?.message?.toLowerCase().includes('not found');

        if (isNotFound) {
          // Holiday was already deleted on server - keep local state clean
          addToast?.('Holiday removed from corporate calendar.', 'info');
          return { success: true };
        }

        console.warn('Could not delete holiday on backend:', err.message);
        if (target) setHolidays((prev) => [...prev, target]);
        addToast?.(err?.data?.message || err?.message || 'Failed to delete holiday on backend.', 'error');
        return { success: false, error: err };
      }
    } else {
      addToast?.('Holiday removed from corporate calendar.', 'info');
      return { success: true };
    }
  };

  const updateWeeklyOffs = async (newWeeklyOffs) => {
    setWeeklyOffs(newWeeklyOffs);

    const token = await ensureAuthToken();
    if (token) {
      try {
        // Fetch existing weekly-off rules first so we can upsert correctly
        let existingRules = [];
        try {
          const existingRes = await holidayApi.getWeeklyOff();
          if (existingRes?.success && Array.isArray(existingRes.data)) {
            existingRules = existingRes.data;
          }
        } catch (_) { /* ignore fetch errors, fall back to create */ }

        // Helper: find an existing rule by scope and optionally userId
        const findRule = (scope, userId = null) =>
          existingRules.find((r) =>
            r.scope === scope && (scope === 'organization' || (r.user?._id || r.user) === userId)
          );

        // 1. Overall / organization weekly off (supports up to 2 days)
        if (newWeeklyOffs.overallWeeklyOff) {
          const existing = findRule('organization');
          const offDaysArray = Array.isArray(newWeeklyOffs.overallWeeklyOff)
            ? newWeeklyOffs.overallWeeklyOff
            : [newWeeklyOffs.overallWeeklyOff];
          if (existing) {
            await holidayApi.updateWeeklyOff(existing._id, {
              scope: 'organization',
              offDays: offDaysArray
            });
          } else {
            await holidayApi.createWeeklyOff({
              scope: 'organization',
              offDays: offDaysArray
            });
          }
        }

        // 2. Member-specific weekly offs
        if (newWeeklyOffs.memberWeeklyOffs) {
          for (const [userId, days] of Object.entries(newWeeklyOffs.memberWeeklyOffs)) {
            if (Array.isArray(days) && days.length > 0) {
              const matchedUser = users.find(u => u.id === userId || u._id === userId);
              const backendUserId = (typeof userId === 'string' && userId.length === 24) ? userId : matchedUser?._id;
              if (backendUserId) {
                const existing = findRule('user', backendUserId);
                if (existing) {
                  await holidayApi.updateWeeklyOff(existing._id, {
                    scope: 'user',
                    user: backendUserId,
                    offDays: days
                  });
                } else {
                  await holidayApi.createWeeklyOff({
                    scope: 'user',
                    user: backendUserId,
                    offDays: days
                  });
                }
              }
            }
          }
        }

        addToast('Weekly off settings saved!', 'success');
      } catch (err) {
        console.warn('Could not save weekly off to backend:', err.message);
      }
    }
  };


  const updateTaskTypes = (newTypes) => {
    setTaskTypes(newTypes);
  };

  // -------------------------------------------------------------
  // Frequency & Doer Score & Settings Backend Actions
  // -------------------------------------------------------------
  const recalculateScores = async () => {
    try {
      const res = await scoreApi.recalculate();
      if (res?.success) {
        addToast(res.message || 'Doer scores recalculated across all tasks!', 'success');
        // Refresh scores after recalculation
        try {
          const scoresRes = await scoreApi.getAllScores();
          if (scoresRes?.success && Array.isArray(scoresRes.data)) {
            const scoreMap = {};
            scoresRes.data.forEach((item) => {
              const uId = item.userId?._id || item.userId;
              if (uId) scoreMap[uId] = item.score;
            });
            setScores((prev) => ({ ...prev, ...scoreMap }));
          }
        } catch (e) { }
        return res;
      }
    } catch (err) {
      addToast(err.message || 'Failed to recalculate scores', 'error');
    }
    return null;
  };

  const triggerRecurringTasks = async () => {
    try {
      const res = await frequencyApi.triggerRun();
      if (res?.success) {
        addToast(res.message || 'Recurring tasks generated successfully!', 'success');
        // Reload tasks since new recurring tasks may have been generated
        isFetchingRef.current = false; // Reset guard before re-fetch
        fetchLiveBackendData();
        return res;
      }
    } catch (err) {
      addToast(err.message || 'Failed to run recurring task generator', 'error');
    }
    return null;
  };

  const saveFrequencyConfig = async (config) => {
    try {
      const res = await frequencyApi.saveConfig(config);
      if (res?.success) {
        addToast('Task frequency configuration saved!', 'success');
        return res;
      }
    } catch (err) {
      addToast(err.message || 'Failed to save frequency configuration', 'error');
    }
    return null;
  };

  const updateTaskSettings = async (settingsData) => {
    try {
      const res = await settingsApi.updateSettings(settingsData);
      if (res?.success) {
        addToast('Task settings and score formula updated on backend!', 'success');
        return res;
      }
    } catch (err) {
      addToast(err.message || 'Failed to update task settings', 'error');
    }
    return null;
  };

  const checkHealth = async () => {
    try {
      const res = await healthApi.checkHealth();
      return res;
    } catch (err) {
      console.warn('Health check note:', err.message);
      return { success: false, status: 'OFFLINE' };
    }
  };

  // -------------------------------------------------------------
  // User Management APIs (/api/users)
  // -------------------------------------------------------------
  const isFetchingUsersRef = useRef(false);

  const fetchUsersList = useCallback(async (params = {}) => {
    if (isFetchingUsersRef.current) return [];
    isFetchingUsersRef.current = true;
    try {
      const res = await userApi.getUsers(params);
      if (res?.success && Array.isArray(res.data)) {
        const mapped = res.data.map(backendUserToFrontend);
        setUsers(prev => {
          if (
            prev &&
            prev.length === mapped.length &&
            prev.every((u, i) => (u.id || u._id) === (mapped[i]?.id || mapped[i]?._id) && u.name === mapped[i]?.name)
          ) {
            return prev;
          }
          return mapped;
        });
        return mapped;
      }
    } catch (err) {
      console.warn('fetchUsersList note:', err.message);
    } finally {
      isFetchingUsersRef.current = false;
    }
    return [];
  }, []);

  const createUser = async (userData) => {
    try {
      const res = await userApi.createUser(userData);
      if (res?.success && res.data) {
        const mapped = backendUserToFrontend(res.data);
        setUsers((prev) => [mapped, ...prev.filter(u => (u.id || u._id) !== (mapped.id || mapped._id))]);
        addToast(res.message || 'User created successfully', 'success');
        if (typeof fetchRolesData === 'function') fetchRolesData();
        return { success: true, data: mapped };
      }
      return { success: false, message: res?.message || 'Failed to create user' };
    } catch (err) {
      addToast(err.message || 'Error creating user', 'error');
      throw err;
    }
  };

  const updateUser = async (id, userData) => {
    try {
      const res = await userApi.updateUser(id, userData);
      if (res?.success && res.data) {
        const mapped = backendUserToFrontend(res.data);
        setUsers((prev) =>
          prev.map((u) => ((u.id || u._id) === id ? { ...u, ...mapped } : u))
        );
        if (currentUser && (currentUser.id === id || currentUser._id === id)) {
          setCurrentUser((prev) => ({ ...prev, ...mapped }));
        }
        addToast(res.message || 'User updated successfully', 'success');
        if (typeof fetchRolesData === 'function') fetchRolesData();
        return { success: true, data: mapped };
      }
      return { success: false, message: res?.message || 'Failed to update user' };
    } catch (err) {
      addToast(err.message || 'Error updating user', 'error');
      throw err;
    }
  };

  const deleteUser = async (id) => {
    try {
      const res = await userApi.deleteUser(id);
      if (res?.success) {
        setUsers((prev) => prev.filter((u) => (u.id || u._id) !== id));
        addToast(res.message || 'User deleted successfully', 'success');
        if (typeof fetchRolesData === 'function') fetchRolesData();
        return { success: true };
      }
      return { success: false, message: res?.message || 'Failed to delete user' };
    } catch (err) {
      addToast(err.message || 'Error deleting user', 'error');
      throw err;
    }
  };

  const assignUserRole = async (id, role) => {
    try {
      const res = await userApi.assignRole(id, role);
      if (res?.success) {
        const roleMapped = (role === 'super_admin' || role === 'superadmin') ? 'super_admin' : (role === 'admin') ? 'admin' : (role === 'sales_manager' || role === 'manager') ? 'manager' : 'employee';
        setUsers((prev) =>
          prev.map((u) =>
            (u.id || u._id) === id
              ? { ...u, role: roleMapped, backendRole: role }
              : u
          )
        );
        if (currentUser && (currentUser.id === id || currentUser._id === id)) {
          setCurrentUser((prev) => ({ ...prev, role: roleMapped, backendRole: role }));
        }
        addToast(res.message || `Role updated to ${role} successfully`, 'success');
        return { success: true, data: res.data };
      }
      return { success: false, message: res?.message || 'Failed to assign role' };
    } catch (err) {
      addToast(err.message || 'Error assigning role', 'error');
      throw err;
    }
  };

  // -------------------------------------------------------------
  // User Registration & Approval Workflow (Backend-Driven)
  // -------------------------------------------------------------
  const submitRegistrationRequest = async (userData) => {
    const cleanEmail = (userData.email || '').trim().toLowerCase();
    const cleanName = (userData.name || '').trim();

    // Check if user already exists in active users (local check first for speed)
    const existingUser = users.find(u => (u.email || '').toLowerCase() === cleanEmail);
    if (existingUser) {
      return { success: false, message: 'An active account with this email already exists. Please sign in.' };
    }

    // Check if request already pending locally
    const existingPending = pendingRegistrations.find(
      r => (r.email || '').toLowerCase() === cleanEmail && r.status === 'Pending Approval'
    );
    if (existingPending) {
      return { success: false, message: 'A registration request for this email is already awaiting Administrator approval.' };
    }

    try {
      const res = await registrationRequestApi.submit({
        name: cleanName,
        email: cleanEmail,
        password: userData.password?.trim() || 'password123',
        role: userData.backendRole || userData.role || 'sales_executive',
        department: userData.department || 'Sales Operations',
        departmentId: userData.departmentId || undefined,
        designation: userData.designation || 'Sales Executive',
        designationId: userData.designationId || undefined,
        reportingManager: userData.reportingManager || undefined,
      });

      if (!res?.success) {
        return { success: false, message: res?.message || 'Registration request failed.' };
      }

      // Refresh pending registrations for admin users on same device
      await fetchPendingRegistrations();

      return {
        success: true,
        data: res.data,
        message: res.message || 'Registration request submitted successfully! Your account is currently pending Administrator approval.'
      };
    } catch (err) {
      const msg = err?.message || 'Failed to submit registration request.';
      // Check for duplicate error from backend
      if (msg.includes('already exists') || msg.includes('already awaiting')) {
        return { success: false, message: msg };
      }
      return { success: false, message: msg };
    }
  };

  const approveRegistrationRequest = async (requestId, overrides = {}) => {
    const target = pendingRegistrations.find(r => r.id === requestId || r._id === requestId);
    if (!target) {
      addToast('Registration request not found', 'error');
      return { success: false, message: 'Request not found' };
    }

    try {
      const res = await registrationRequestApi.approve(requestId, overrides);
      if (!res?.success) {
        addToast(res?.message || 'Failed to approve registration request', 'error');
        return { success: false, message: res?.message };
      }

      // Refresh users list from backend
      try {
        const usersRes = await userApi.getUsers();
        if (usersRes?.success && Array.isArray(usersRes.data)) {
          setUsers(usersRes.data.map(u => backendUserToFrontend(u)));
        }
      } catch (e) { }

      // Refresh pending registrations
      await fetchPendingRegistrations();

      addToast(res.message || `User "${target.name}" has been approved & activated successfully!`, 'success');
      return { success: true, data: res.data };
    } catch (err) {
      addToast(`Error approving user: ${err.message}`, 'error');
      return { success: false, message: err.message };
    }
  };

  const rejectRegistrationRequest = async (requestId, reason = '') => {
    const target = pendingRegistrations.find(r => r.id === requestId || r._id === requestId);
    if (!target) return { success: false };

    try {
      const res = await registrationRequestApi.reject(requestId, reason);
      if (res?.success) {
        await fetchPendingRegistrations();
        addToast(`Registration request for "${target.name}" was declined.`, 'info');
        return { success: true };
      }
      addToast(res?.message || 'Failed to reject request', 'error');
      return { success: false };
    } catch (err) {
      addToast(`Error rejecting request: ${err.message}`, 'error');
      return { success: false };
    }
  };

  // ── Role Master Operations ──
  const createRole = async (roleData) => {
    try {
      const res = await roleApi.createRole(roleData);
      if (res?.success) {
        addToast(res.message || 'Role created successfully in Role Master', 'success');
        await fetchRolesData();
        return { success: true, data: res.data };
      }
      addToast(res?.message || 'Failed to create role', 'error');
      return { success: false, message: res?.message };
    } catch (err) {
      addToast(err?.message || 'Error creating role', 'error');
      throw err;
    }
  };

  const updateRole = async (id, roleData) => {
    try {
      const res = await roleApi.updateRole(id, roleData);
      if (res?.success) {
        addToast(res.message || 'Role updated successfully', 'success');
        await fetchRolesData();
        return { success: true, data: res.data };
      }
      addToast(res?.message || 'Failed to update role', 'error');
      return { success: false, message: res?.message };
    } catch (err) {
      addToast(err?.message || 'Error updating role', 'error');
      throw err;
    }
  };

  const deleteRole = async (id) => {
    try {
      const res = await roleApi.deleteRole(id);
      if (res?.success) {
        addToast(res.message || 'Role deleted successfully', 'success');
        await fetchRolesData();
        return { success: true };
      }
      addToast(res?.message || 'Failed to delete role', 'error');
      return { success: false, message: res?.message };
    } catch (err) {
      addToast(err?.message || 'Error deleting role', 'error');
      throw err;
    }
  };

  const updateRolePermissions = async (roleId, permissionsArray) => {
    try {
      const res = await roleApi.updateRole(roleId, { permissions: permissionsArray });
      if (res?.success) {
        setRoles(prev => prev.map(r => (r._id === roleId || r.id === roleId ? { ...r, permissions: permissionsArray } : r)));
        addToast('Role permissions saved to live backend', 'success');
        return { success: true, data: res.data };
      }
      addToast(res?.message || 'Failed to update role permissions', 'error');
      return { success: false, message: res?.message };
    } catch (err) {
      addToast(err?.message || 'Error saving role permissions', 'error');
      throw err;
    }
  };

  // ── Department Master Operations (Live Backend API + Robust Sync) ──
  const getDepartmentDetails = async (id) => {
    try {
      const res = await departmentApi.getDepartmentById(id);
      return res?.data || null;
    } catch (err) {
      console.warn('Error fetching department details:', err);
      return null;
    }
  };

  const getDesignationsByDepartment = async (deptId) => {
    try {
      const res = await departmentApi.getDesignationsByDepartment(deptId);
      return res?.data || [];
    } catch (err) {
      console.warn('Error fetching department designations:', err);
      return [];
    }
  };

  const createDesignationUnderDepartment = async (deptId, desigData) => {
    try {
      const res = await departmentApi.createDesignationUnderDepartment(deptId, desigData);
      if (res?.success) {
        addToast(res.message || 'Designation created successfully under department', 'success');
        await fetchRolesData();
        return { success: true, data: res.data };
      }
      addToast(res?.message || 'Failed to create designation', 'error');
      return { success: false, message: res?.message };
    } catch (err) {
      const msg = err?.data?.message || err?.message || 'Error creating designation under department';
      addToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const createDepartment = async (deptData) => {
    try {
      const res = await departmentApi.createDepartment(deptData);
      if (res?.success) {
        addToast(res.message || 'Department created successfully', 'success');
        if (res.data) {
          setDepartments(prev => [res.data, ...prev]);
        }
        await fetchRolesData();
        return { success: true, data: res.data };
      }
      addToast(res?.message || 'Failed to create department', 'error');
      return { success: false, message: res?.message };
    } catch (err) {
      const msg = err?.data?.message || err?.message || 'Error creating department';
      addToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const updateDepartment = async (id, deptData) => {
    try {
      const res = await departmentApi.updateDepartment(id, deptData);
      if (res?.success) {
        addToast(res.message || 'Department updated successfully', 'success');
        setDepartments(prev => prev.map(d => (d._id === id || d.id === id) ? { ...d, ...(res.data || deptData) } : d));
        await fetchRolesData();
        return { success: true, data: res.data };
      }
      addToast(res?.message || 'Failed to update department', 'error');
      return { success: false, message: res?.message };
    } catch (err) {
      const msg = err?.data?.message || err?.message || 'Error updating department';
      addToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const deleteDepartment = async (id) => {
    try {
      const deptIdStr = String(id).toLowerCase();
      const deptObj = departments.find(d => (d._id || d.id) === id);
      const deptCodeStr = (deptObj?.departmentCode || '').toLowerCase().trim();
      const deptNameStr = (deptObj?.departmentName || '').toLowerCase().trim();

      // 1. Gather all designations linked to this department from state and live API
      let allDesigs = [...designations];
      try {
        const freshDesigsRes = await designationApi.getDesignations();
        if (freshDesigsRes?.success && Array.isArray(freshDesigsRes.data)) {
          allDesigs = freshDesigsRes.data;
        }
      } catch (e) { }

      const childDesigs = allDesigs.filter(des => {
        const desDeptId = (des.department?._id || des.departmentId || (typeof des.department === 'string' ? des.department : '')).toString().toLowerCase().trim();
        const desDeptName = (des.department?.departmentName || (typeof des.department === 'string' ? des.department : '')).toLowerCase().trim();
        const desDeptCode = (des.department?.departmentCode || '').toLowerCase().trim();

        return (
          (desDeptId && (desDeptId === deptIdStr || (deptCodeStr && desDeptId === deptCodeStr))) ||
          (deptNameStr && desDeptName === deptNameStr) ||
          (deptCodeStr && desDeptCode === deptCodeStr)
        );
      });

      const childDesigIds = new Set(childDesigs.map(d => (d._id || d.id)?.toString()).filter(Boolean));
      const childDesigNames = new Set(childDesigs.map(d => (d.designationName || d.name)?.toLowerCase().trim()).filter(Boolean));

      // 2. Unlink any users assigned to this department or child designations so backend doesn't reject
      const linkedUsers = users.filter(u => {
        const uDeptId = (u.department?._id || u.departmentId || (typeof u.department === 'string' ? u.department : '')).toString().toLowerCase().trim();
        const uDeptName = (u.department?.departmentName || (typeof u.department === 'string' ? u.department : '')).toLowerCase().trim();
        const uDesigId = (u.designation?._id || u.designationId || (typeof u.designation === 'string' ? u.designation : '')).toString().toLowerCase().trim();
        const uDesigName = (u.designation?.designationName || (typeof u.designation === 'string' ? u.designation : '')).toLowerCase().trim();

        const isDeptMatch = (uDeptId && (uDeptId === deptIdStr || (deptCodeStr && uDeptId === deptCodeStr))) || (deptNameStr && uDeptName === deptNameStr);
        const isDesigMatch = (uDesigId && childDesigIds.has(uDesigId)) || (uDesigName && childDesigNames.has(uDesigName));

        return isDeptMatch || isDesigMatch;
      });

      for (const u of linkedUsers) {
        const uid = u._id || u.id;
        if (uid) {
          try {
            await userApi.updateUser(uid, { department: null, designation: null });
          } catch (uErr) {
            console.warn('Could not unlink user before department deletion:', uid, uErr);
          }
        }
      }

      // 3. Cascade delete each child designation first
      for (const desig of childDesigs) {
        const desigId = desig._id || desig.id;
        if (desigId) {
          try {
            await designationApi.deleteDesignation(desigId);
          } catch (dErr) {
            console.warn('Could not delete child designation during cascade:', desigId, dErr);
          }
        }
      }

      // 4. Delete department itself on backend
      const res = await departmentApi.deleteDepartment(id);
      if (res?.success) {
        addToast(res.message || 'Department and associated designations deleted successfully', 'success');
        setDepartments(prev => prev.filter(d => (d._id || d.id) !== id));
        setDesignations(prev => prev.filter(d => !childDesigIds.has((d._id || d.id)?.toString())));
        await fetchRolesData();
        if (typeof fetchUsersList === 'function') {
          await fetchUsersList();
        }
        return { success: true };
      }
      addToast(res?.message || 'Cannot delete department', 'error');
      return { success: false, message: res?.message };
    } catch (err) {
      if (err?.status === 404 || err?.message?.toLowerCase().includes('not found')) {
        setDepartments(prev => prev.filter(d => (d._id || d.id) !== id));
        await fetchRolesData();
        addToast('Department deleted successfully', 'success');
        return { success: true };
      }
      const msg = err?.data?.message || err?.message || 'Error deleting department';
      addToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  // ── Designation Master Operations (Live Backend API + Robust Sync) ──
  const createDesignation = async (desigData) => {
    try {
      let res;
      if (desigData.department) {
        // If department ID is present, we can call either createDesignationUnderDepartment or createDesignation
        res = await designationApi.createDesignation(desigData);
      } else {
        res = await designationApi.createDesignation(desigData);
      }
      if (res?.success) {
        addToast(res.message || 'Designation created successfully', 'success');
        if (res.data) {
          setDesignations(prev => [res.data, ...prev]);
        }
        await fetchRolesData();
        return { success: true, data: res.data };
      }
      addToast(res?.message || 'Failed to create designation', 'error');
      return { success: false, message: res?.message };
    } catch (err) {
      const msg = err?.data?.message || err?.message || 'Error creating designation';
      addToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const updateDesignation = async (id, desigData) => {
    try {
      const res = await designationApi.updateDesignation(id, desigData);
      if (res?.success) {
        addToast(res.message || 'Designation updated successfully', 'success');
        setDesignations(prev => prev.map(d => (d._id === id || d.id === id) ? { ...d, ...(res.data || desigData) } : d));
        await fetchRolesData();
        return { success: true, data: res.data };
      }
      addToast(res?.message || 'Failed to update designation', 'error');
      return { success: false, message: res?.message };
    } catch (err) {
      const msg = err?.data?.message || err?.message || 'Error updating designation';
      addToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const deleteDesignation = async (id) => {
    try {
      const desigIdStr = String(id).toLowerCase();
      const desigObj = designations.find(d => (d._id || d.id) === id);
      const desigNameStr = (desigObj?.designationName || desigObj?.name || '').toLowerCase().trim();

      // Unlink users who have this designation
      const linkedUsers = users.filter(u => {
        const uDesigId = (u.designation?._id || u.designationId || (typeof u.designation === 'string' ? u.designation : '')).toString().toLowerCase().trim();
        const uDesigName = (u.designation?.designationName || (typeof u.designation === 'string' ? u.designation : '')).toLowerCase().trim();
        return (uDesigId && uDesigId === desigIdStr) || (desigNameStr && uDesigName === desigNameStr);
      });

      for (const u of linkedUsers) {
        const uid = u._id || u.id;
        if (uid) {
          try {
            await userApi.updateUser(uid, { designation: null });
          } catch (uErr) {
            console.warn('Could not unlink user before designation deletion:', uid, uErr);
          }
        }
      }

      const res = await designationApi.deleteDesignation(id);
      if (res?.success) {
        addToast(res.message || 'Designation deleted successfully', 'success');
        setDesignations(prev => prev.filter(d => d._id !== id && d.id !== id));
        await fetchRolesData();
        if (typeof fetchUsersList === 'function') {
          await fetchUsersList();
        }
        return { success: true };
      }
      addToast(res?.message || 'Cannot delete designation', 'error');
      return { success: false, message: res?.message };
    } catch (err) {
      if (err?.status === 404 || err?.message?.toLowerCase().includes('not found')) {
        setDesignations(prev => prev.filter(d => (d._id || d.id) !== id));
        await fetchRolesData();
        addToast('Designation deleted successfully', 'success');
        return { success: true };
      }
      const msg = err?.data?.message || err?.message || 'Error deleting designation';
      addToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const refreshData = fetchLiveBackendData;

  const selectCompanyContext = useCallback(async (company) => {
    // Immediately clear current tasks & users so old company data never flashes
    setTasks([]);
    setUsers([]);
    setScores({});

    if (!company) {
      localStorage.removeItem('nexton_superadmin_active_company');
      setActiveCompanyContext(null);
    } else {
      localStorage.setItem('nexton_superadmin_active_company', JSON.stringify(company));
      setActiveCompanyContext(company);
    }
    try {
      await fetchLiveBackendData();
    } catch (err) {
      console.warn('Error refreshing data after company select:', err);
    }
  }, [fetchLiveBackendData]);

  const clearCompanyContext = useCallback(async () => {
    localStorage.removeItem('nexton_superadmin_active_company');
    setActiveCompanyContext(null);
    setTasks([]);
    setUsers([]);
    setScores({});
    try {
      await fetchLiveBackendData();
    } catch (err) {
      console.warn('Error refreshing data after company clear:', err);
    }
  }, [fetchLiveBackendData]);

  return (
    <TaskContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        activeCompanyContext,
        setActiveCompanyContext,
        selectCompanyContext,
        clearCompanyContext,
        isCompanySearchModalOpen,
        setIsCompanySearchModalOpen,
        openCompanySearchModal,
        closeCompanySearchModal,
        isAuthChecking,
        users,
        switchRole,
        loginUser,
        registerUser,
        logoutUser,
        logout: logoutUser,
        tasks,
        setTasks,
        addTask,
        createTask,
        addTasksBatch,
        importTasksFromExcel,
        updateTask,
        updateTaskStatus,
        reviseTask,
        deleteTask,
        completeTask,
        cancelTask,
        addRemark,
        uploadTaskAttachment,
        fetchTasks,
        fetchTaskDashboard,
        taskDashboardData,
        scores,
        setScores,
        currentScore,
        scoreHistory,
        scoreConfig: SCORE_CONFIG,
        holidays,
        fetchHolidays,
        addHoliday,
        updateHoliday,
        deleteHoliday,
        selectedHolidayYear,
        setSelectedHolidayYear,
        holidayReminder,
        checkHolidayReminder,
        handleHolidayReminderAction,
        weeklyOffs,
        updateWeeklyOffs,
        overallWeeklyOff: weeklyOffs.overallWeeklyOff,
        memberWeeklyOffs: weeklyOffs.memberWeeklyOffs,
        taskTypes,
        updateTaskTypes,
        recalculateScores,
        triggerRecurringTasks,
        saveFrequencyConfig,
        updateTaskSettings,
        checkHealth,
        notificationApi,
        reportApi,
        frequencyApi,
        holidayApi,
        scoreApi,
        settingsApi,
        healthApi,
        roleApi,
        departmentApi,
        designationApi,
        roles,
        setRoles,
        departments,
        setDepartments,
        designations,
        setDesignations,
        roleTree,
        setRoleTree,
        permissionsMeta,
        setPermissionsMeta,
        isLoadingRoles,
        fetchRolesData,
        createRole,
        updateRole,
        deleteRole,
        updateRolePermissions,
        createDepartment,
        updateDepartment,
        deleteDepartment,
        getDepartmentDetails,
        getDesignationsByDepartment,
        createDesignationUnderDepartment,
        createDesignation,
        updateDesignation,
        deleteDesignation,
        toasts,
        addToast,
        removeToast,
        showToast,
        notifications,
        addNotification,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        clearAllNotifications,
        removeNotification,
        refreshData,
        fetchLiveBackendData,
        isLiveBackend,
        isLoadingData,
        lastRefreshedAt,
        rolePermissions,
        userPermissions,
        designationPermissions,
        updateRolePermission,
        setAllRolePermissions,
        updateUserPermission,
        updateDesignationPermission,
        setAllDesignationPermissions,
        setAllUserPermissions,
        setUserRole,
        fetchUsersList,
        createUser,
        updateUser,
        deleteUser,
        assignUserRole,
        pendingRegistrations,
        fetchPendingRegistrations,
        submitRegistrationRequest,
        approveRegistrationRequest,
        rejectRegistrationRequest,
        resetPermissionsToDefault,
        checkPermission
      }}
    >
      {children}
    </TaskContext.Provider>
  );
}

export function useTaskContext() {
  const context = useContext(TaskContext);
  if (!context) {
    // Graceful fallback during Vite HMR transitions to prevent white-screen crashes
    try {
      const savedToken = localStorage.getItem('niltone_token');
      const savedUser = localStorage.getItem('niltone_task_user_v1');
      const currentUser = (savedToken && savedUser) ? JSON.parse(savedUser) : null;
      return {
        currentUser,
        activeCompanyContext: null,
        selectCompanyContext: async () => { },
        clearCompanyContext: async () => { },
        isCompanySearchModalOpen: false,
        openCompanySearchModal: () => { },
        closeCompanySearchModal: () => { },
        tasks: [],
        users: FALLBACK_USERS,
        scores: {},
        currentScore: 0,
        scoreHistory: [],
        holidays: HOLIDAY_LIST,
        weeklyOffs: { overallWeeklyOff: OVERALL_WEEKLY_OFF, memberWeeklyOffs: MEMBER_WEEKLY_OFFS },
        taskTypes: TASK_TYPES,
        toasts: [],
        notifications: [],
        addToast: () => { },
        removeToast: () => { },
        showToast: () => { },
        addNotification: () => { },
        markNotificationAsRead: () => { },
        markAllNotificationsAsRead: () => { },
        clearAllNotifications: () => { },
        removeNotification: () => { },
        checkPermission: () => true,
        isLiveBackend: false,
        isLoadingData: false,
        addTask: async () => { },
        createTask: async () => { },
        addTasksBatch: async () => [],
        updateTask: async () => { },
        updateTaskStatus: async () => { },
        reviseTask: async () => { },
        deleteTask: async () => { },
        completeTask: async () => { },
        cancelTask: async () => { },
        addRemark: async () => { },
        uploadTaskAttachment: async () => { },
        fetchTasks: async () => ({ success: false, data: [] }),
        fetchTaskDashboard: async () => null,
        taskDashboardData: null,
        addHoliday: async () => { },
        updateHoliday: async () => { },
        deleteHoliday: async () => { },
        updateWeeklyOffs: async () => { },
        recalculateScores: async () => null,
        triggerRecurringTasks: async () => null,
        saveFrequencyConfig: async () => null,
        updateTaskSettings: async () => null,
        checkHealth: async () => ({ success: false }),
        notificationApi,
        reportApi,
        frequencyApi,
        holidayApi,
        scoreApi,
        settingsApi,
        healthApi,
        roleApi,
        departmentApi,
        designationApi,
        roles: [],
        departments: [],
        designations: [],
        roleTree: [],
        permissionsMeta: null,
        isLoadingRoles: false,
        fetchRolesData: async () => { },
        createRole: async () => ({ success: false }),
        updateRole: async () => ({ success: false }),
        deleteRole: async () => ({ success: false }),
        updateRolePermissions: async () => ({ success: false }),
        createDepartment: async () => ({ success: false }),
        updateDepartment: async () => ({ success: false }),
        deleteDepartment: async () => ({ success: false }),
        getDepartmentDetails: async () => null,
        getDesignationsByDepartment: async () => [],
        createDesignationUnderDepartment: async () => ({ success: false }),
        createDesignation: async () => ({ success: false }),
        updateDesignation: async () => ({ success: false }),
        deleteDesignation: async () => ({ success: false }),
        refreshData: async () => { },
        fetchLiveBackendData: async () => { },
        fetchUsersList: async () => FALLBACK_USERS,
        createUser: async () => ({ success: false }),
        updateUser: async () => ({ success: false }),
        deleteUser: async () => ({ success: false }),
        assignUserRole: async () => ({ success: false }),
        pendingRegistrations: [],
        submitRegistrationRequest: async () => ({ success: false }),
        approveRegistrationRequest: async () => ({ success: false }),
        rejectRegistrationRequest: async () => ({ success: false })
      };
    } catch {
      return {
        currentUser: null,
        tasks: [],
        users: FALLBACK_USERS,
        toasts: [],
        notifications: [],
        checkPermission: () => true,
        addToast: () => { },
        removeToast: () => { },
        refreshData: async () => { },
        fetchUsersList: async () => FALLBACK_USERS,
        createUser: async () => ({ success: false }),
        updateUser: async () => ({ success: false }),
        deleteUser: async () => ({ success: false }),
        assignUserRole: async () => ({ success: false }),
        pendingRegistrations: [],
        submitRegistrationRequest: async () => ({ success: false }),
        approveRegistrationRequest: async () => ({ success: false }),
        rejectRegistrationRequest: async () => ({ success: false })
      };
    }
  }
  return context;
}
