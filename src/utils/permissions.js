// Centralized Role-Based Access Control (RBAC) System for Nexton Enterprise
// Shared across Task Management, CRM System, ERP System, and Administration modules.

export const PERMISSION_MODULES = {
  TASK: 'Task Management',
  CRM: 'CRM System',
  ERP: 'ERP System',
  ADMIN: 'Administration'
};

export const DATA_SCOPES = [
  { id: 'own', label: 'Own Data Only' },
  { id: 'team', label: 'Team / Subordinates' },
  { id: 'department', label: 'Department Level' },
  { id: 'all', label: 'All Organization Data' }
];

export const RBAC_MATRIX_SCHEMA = [
  {
    moduleKey: 'task',
    moduleTitle: 'Task Management',
    subModules: [
      { key: 'dashboard', label: 'Dashboard', actions: ['view'] },
      { key: 'tasks', label: 'Tasks Register', actions: ['view', 'create', 'edit', 'delete', 'assign', 'export'] },
      { key: 'mytasks', label: 'My Tasks', actions: ['view', 'update'] },
      { key: 'holidays', label: 'Holiday & Weekly Off', actions: ['view', 'create', 'edit', 'delete'] },
      { key: 'doerscore', label: 'Doer Performance Score', actions: ['view'] },
      { key: 'reports', label: 'Task Compliance Reports', actions: ['view', 'export'] }
    ]
  },
  {
    moduleKey: 'crm',
    moduleTitle: 'CRM System',
    subModules: [
      { key: 'dashboard', label: 'CRM Dashboard', actions: ['view'] },
      { key: 'leads', label: 'Leads Pipeline', actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'] },
      { key: 'customers', label: 'Customer Master', actions: ['view', 'create', 'edit', 'delete', 'export'] },
      { key: 'followups', label: 'Follow-ups', actions: ['view', 'create', 'edit', 'delete'] },
      { key: 'communication', label: 'Communication Log', actions: ['view', 'create', 'edit', 'delete'] },
      { key: 'quotations', label: 'Quotations', actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'] },
      { key: 'samples', label: 'Sample Requests', actions: ['view', 'create', 'edit', 'delete', 'approve'] },
      { key: 'orders', label: 'Customer Orders', actions: ['view', 'create', 'edit', 'delete', 'approve'] },
      { key: 'payments', label: 'Payment Collection', actions: ['view', 'create', 'edit'] },
      { key: 'service', label: 'Customer Service & Tickets', actions: ['view', 'create', 'edit', 'delete'] },
      { key: 'history', label: 'Customer History', actions: ['view'] },
      { key: 'reports', label: 'CRM Reports', actions: ['view', 'export'] },
      { key: 'settings', label: 'CRM Settings', actions: ['view', 'edit'] }
    ]
  },
  {
    moduleKey: 'erp',
    moduleTitle: 'ERP System',
    subModules: [
      { key: 'dashboard', label: 'ERP Dashboard', actions: ['view'] },
      { key: 'customer_orders', label: 'Customer Orders', actions: ['view', 'create', 'edit'] },
      { key: 'receiving', label: 'Material Receiving', actions: ['view', 'create', 'edit'] },
      { key: 'verification', label: 'Material Verification', actions: ['view', 'create', 'edit'] },
      { key: 'planning', label: 'Production Planning', actions: ['view', 'create', 'edit', 'approve'] },
      { key: 'trolley', label: 'Basket / Trolley', actions: ['view', 'edit'] },
      { key: 'pretreatment', label: 'Pre-treatment', actions: ['view', 'edit'] },
      { key: 'pretreatment_qc', label: 'Pre-treatment QC', actions: ['view', 'approve'] },
      { key: 'heating', label: 'Heating Process', actions: ['view', 'edit'] },
      { key: 'heating_qc', label: 'Heating QC', actions: ['view', 'approve'] },
      { key: 'segregation', label: 'Segregation', actions: ['view', 'edit'] },
      { key: 'coating', label: 'Conveyor / Coating', actions: ['view', 'edit'] },
      { key: 'oven', label: 'Oven Curing', actions: ['view', 'edit'] },
      { key: 'production_qc', label: 'Production QC', actions: ['view', 'approve'] },
      { key: 'packing', label: 'Packing', actions: ['view', 'create', 'edit'] },
      { key: 'sticker', label: 'Sticker / QR Code', actions: ['view', 'create', 'print'] },
      { key: 'final_qc', label: 'Final QC Inspection', actions: ['view', 'approve'] },
      { key: 'dispatch', label: 'Dispatch & Shipping', actions: ['view', 'create', 'approve'] },
      { key: 'inventory_colour', label: 'Colour Inventory', actions: ['view', 'create', 'edit', 'delete'] },
      { key: 'inventory_chemical', label: 'Chemical Inventory', actions: ['view', 'create', 'edit', 'delete'] },
      { key: 'inventory_packing', label: 'Packing Inventory', actions: ['view', 'create', 'edit', 'delete'] },
      { key: 'inventory_general', label: 'General Inventory', actions: ['view', 'create', 'edit', 'delete'] },
      { key: 'billing', label: 'Billing & Invoicing', actions: ['view', 'create', 'edit'] },
      { key: 'accounts', label: 'Accounts & Ledger', actions: ['view', 'create', 'edit'] },
      { key: 'payment_followup', label: 'Payment Follow-up', actions: ['view', 'edit'] },
      { key: 'settings', label: 'ERP Settings', actions: ['view', 'edit'] }
    ]
  },
  {
    moduleKey: 'admin',
    moduleTitle: 'Administration',
    subModules: [
      { key: 'users', label: 'User Master', actions: ['view', 'create', 'edit', 'delete'] },
      { key: 'departments', label: 'Departments', actions: ['view', 'create', 'edit', 'delete'] },
      { key: 'designations', label: 'Designations', actions: ['view', 'create', 'edit', 'delete'] },
      { key: 'roles', label: 'Central Role Master', actions: ['view', 'create', 'edit', 'delete'] },
      { key: 'permissions', label: 'Permissions Matrix', actions: ['view', 'edit'] }
    ]
  }
];

export const PERMISSION_CATEGORIES = {
  TASK_OPS: 'Task Management',
  TEAM_GOV: 'Team & Manager',
  ADMIN_CFG: 'System & Organization',
  INTEGRATION: 'CRM Module'
};

export const PERMISSION_DEFINITIONS = [
  // Task Management
  { key: 'canViewAllTasks', backendKey: 'view_task', label: 'View Tasks', description: 'Access master task register and company tasks', category: PERMISSION_CATEGORIES.TASK_OPS },
  { key: 'canCreateTask', backendKey: 'create_task', label: 'Create Tasks', description: 'Create and schedule new tasks', category: PERMISSION_CATEGORIES.TASK_OPS },
  { key: 'canAssignTask', backendKey: 'assign_task', label: 'Assign Tasks to Others', description: 'Delegate tasks to team members across departments', category: PERMISSION_CATEGORIES.TASK_OPS },
  { key: 'canEditTask', backendKey: 'edit_task', label: 'Edit Tasks', description: 'Modify task details, deadlines, and deliverables', category: PERMISSION_CATEGORIES.TASK_OPS },
  { key: 'canChangeStatus', backendKey: 'change_status', label: 'Change Task Status', description: 'Start tasks and transition status to In Progress', category: PERMISSION_CATEGORIES.TASK_OPS },
  { key: 'canCompleteTask', backendKey: 'complete_task', label: 'Mark Task Completed', description: 'Mark deliverables and tasks as Completed', category: PERMISSION_CATEGORIES.TASK_OPS },
  { key: 'canDeleteTask', backendKey: 'delete_task', label: 'Delete Tasks', description: 'Permanently remove tasks from master register', category: PERMISSION_CATEGORIES.TASK_OPS },
  { key: 'canViewDoerScore', backendKey: 'view_doer_score', label: 'View Doer Scores', description: 'Access performance leaderboard & SLA scores', category: PERMISSION_CATEGORIES.TEAM_GOV },
  { key: 'canViewReports', backendKey: 'view_task_reports', label: 'View Task Reports', description: 'Access compliance reports and completion analytics', category: PERMISSION_CATEGORIES.TEAM_GOV },
  { key: 'canManageHolidays', backendKey: 'manage_holidays', label: 'Manage Holiday & Weekly Off', description: 'Configure corporate holidays and weekly off schedule', category: PERMISSION_CATEGORIES.ADMIN_CFG },
  { key: 'canManageUsers', backendKey: 'manage_users', label: 'Manage User Directory', description: 'Create and manage employee accounts & departments', category: PERMISSION_CATEGORIES.ADMIN_CFG }
];

export const DEFAULT_ROLE_PERMISSIONS = {
  admin: {
    'task.dashboard.view': true,
    'task.tasks.view': true,
    'task.tasks.create': true,
    'task.tasks.edit': true,
    'task.tasks.delete': true,
    'task.tasks.assign': true,
    'task.tasks.export': true,
    'task.mytasks.view': true,
    'task.mytasks.update': true,
    'task.holidays.view': true,
    'task.holidays.create': true,
    'task.holidays.edit': true,
    'task.holidays.delete': true,
    'task.doerscore.view': true,
    'task.reports.view': true,
    'task.reports.export': true,

    'crm.dashboard.view': true,
    'crm.leads.view': true,
    'crm.leads.create': true,
    'crm.leads.edit': true,
    'crm.leads.delete': true,
    'crm.leads.approve': true,
    'crm.leads.export': true,
    'crm.customers.view': true,
    'crm.customers.create': true,
    'crm.customers.edit': true,
    'crm.customers.delete': true,
    'crm.customers.export': true,
    'crm.followups.view': true,
    'crm.followups.create': true,
    'crm.followups.edit': true,
    'crm.followups.delete': true,
    'crm.communication.view': true,
    'crm.communication.create': true,
    'crm.communication.edit': true,
    'crm.communication.delete': true,
    'crm.quotations.view': true,
    'crm.quotations.create': true,
    'crm.quotations.edit': true,
    'crm.quotations.delete': true,
    'crm.quotations.approve': true,
    'crm.quotations.export': true,
    'crm.samples.view': true,
    'crm.samples.create': true,
    'crm.samples.edit': true,
    'crm.samples.delete': true,
    'crm.samples.approve': true,
    'crm.orders.view': true,
    'crm.orders.create': true,
    'crm.orders.edit': true,
    'crm.orders.delete': true,
    'crm.orders.approve': true,
    'crm.payments.view': true,
    'crm.payments.create': true,
    'crm.payments.edit': true,
    'crm.service.view': true,
    'crm.service.create': true,
    'crm.service.edit': true,
    'crm.service.delete': true,
    'crm.history.view': true,
    'crm.reports.view': true,
    'crm.reports.export': true,
    'crm.settings.view': true,
    'crm.settings.edit': true,

    'erp.dashboard.view': true,
    'erp.customer_orders.view': true,
    'erp.receiving.view': true,
    'erp.verification.view': true,
    'erp.planning.view': true,
    'erp.trolley.view': true,
    'erp.pretreatment.view': true,
    'erp.pretreatment_qc.view': true,
    'erp.heating.view': true,
    'erp.heating_qc.view': true,
    'erp.segregation.view': true,
    'erp.coating.view': true,
    'erp.oven.view': true,
    'erp.production_qc.view': true,
    'erp.packing.view': true,
    'erp.sticker.view': true,
    'erp.final_qc.view': true,
    'erp.dispatch.view': true,
    'erp.settings.view': true,

    'admin.users.view': true,
    'admin.users.create': true,
    'admin.users.edit': true,
    'admin.users.delete': true,
    'admin.departments.view': true,
    'admin.departments.create': true,
    'admin.departments.edit': true,
    'admin.departments.delete': true,
    'admin.designations.view': true,
    'admin.designations.create': true,
    'admin.designations.edit': true,
    'admin.designations.delete': true,
    'admin.roles.view': true,
    'admin.roles.create': true,
    'admin.roles.edit': true,
    'admin.roles.delete': true,
    'admin.permissions.view': true,
    'admin.permissions.edit': true,

    // Legacy support
    canViewAllTasks: true,
    canViewMyTasks: true,
    canCreateTask: true,
    canEditTask: true,
    canChangeStatus: true,
    canCompleteTask: true,
    canCancelTask: true,
    canDeleteTask: true,
    canViewTeamTasks: true,
    canAssignTask: true,
    canReassignTask: true,
    canViewDoerScore: true,
    canViewReports: true,
    canManageFrequency: true,
    canManageHolidays: true,
    canAccessCRM: true,
    scope: 'all'
  },
  manager: {
    'task.dashboard.view': true,
    'task.tasks.view': true,
    'task.tasks.create': true,
    'task.tasks.edit': true,
    'task.tasks.assign': true,
    'task.mytasks.view': true,
    'task.mytasks.update': true,
    'task.holidays.view': true,
    'task.doerscore.view': true,
    'task.reports.view': true,

    'crm.dashboard.view': true,
    'crm.leads.view': true,
    'crm.leads.create': true,
    'crm.leads.edit': true,
    'crm.leads.approve': true,
    'crm.leads.export': true,
    'crm.customers.view': true,
    'crm.customers.create': true,
    'crm.customers.edit': true,
    'crm.customers.export': true,
    'crm.followups.view': true,
    'crm.followups.create': true,
    'crm.followups.edit': true,
    'crm.followups.delete': true,
    'crm.communication.view': true,
    'crm.communication.create': true,
    'crm.communication.edit': true,
    'crm.quotations.view': true,
    'crm.quotations.create': true,
    'crm.quotations.edit': true,
    'crm.quotations.approve': true,
    'crm.quotations.export': true,
    'crm.samples.view': true,
    'crm.samples.create': true,
    'crm.samples.edit': true,
    'crm.samples.approve': true,
    'crm.orders.view': true,
    'crm.orders.create': true,
    'crm.orders.edit': true,
    'crm.orders.approve': true,
    'crm.payments.view': true,
    'crm.payments.create': true,
    'crm.payments.edit': true,
    'crm.service.view': true,
    'crm.service.create': true,
    'crm.service.edit': true,
    'crm.history.view': true,
    'crm.reports.view': true,
    'crm.reports.export': true,

    canViewAllTasks: true,
    canViewMyTasks: true,
    canCreateTask: true,
    canEditTask: true,
    canChangeStatus: true,
    canCompleteTask: true,
    canViewTeamTasks: true,
    canAssignTask: true,
    canViewDoerScore: true,
    canViewReports: true,
    canAccessCRM: true,
    scope: 'team'
  },
  sales_manager: {
    'task.dashboard.view': true,
    'task.tasks.view': true,
    'task.tasks.create': true,
    'task.tasks.edit': true,
    'task.tasks.assign': true,
    'task.mytasks.view': true,
    'task.mytasks.update': true,
    'task.holidays.view': true,
    'task.doerscore.view': true,
    'task.reports.view': true,

    'crm.dashboard.view': true,
    'crm.leads.view': true,
    'crm.leads.create': true,
    'crm.leads.edit': true,
    'crm.leads.approve': true,
    'crm.leads.export': true,
    'crm.customers.view': true,
    'crm.customers.create': true,
    'crm.customers.edit': true,
    'crm.customers.export': true,
    'crm.followups.view': true,
    'crm.followups.create': true,
    'crm.followups.edit': true,
    'crm.followups.delete': true,
    'crm.communication.view': true,
    'crm.communication.create': true,
    'crm.communication.edit': true,
    'crm.quotations.view': true,
    'crm.quotations.create': true,
    'crm.quotations.edit': true,
    'crm.quotations.approve': true,
    'crm.quotations.export': true,
    'crm.samples.view': true,
    'crm.samples.create': true,
    'crm.samples.edit': true,
    'crm.samples.approve': true,
    'crm.orders.view': true,
    'crm.orders.create': true,
    'crm.orders.edit': true,
    'crm.orders.approve': true,
    'crm.payments.view': true,
    'crm.payments.create': true,
    'crm.payments.edit': true,
    'crm.service.view': true,
    'crm.service.create': true,
    'crm.service.edit': true,
    'crm.history.view': true,
    'crm.reports.view': true,
    'crm.reports.export': true,

    canViewAllTasks: true,
    canViewMyTasks: true,
    canCreateTask: true,
    canEditTask: true,
    canChangeStatus: true,
    canCompleteTask: true,
    canViewTeamTasks: true,
    canAssignTask: true,
    canViewDoerScore: true,
    canViewReports: true,
    canAccessCRM: true,
    scope: 'team'
  },
  user: {
    'task.dashboard.view': true,
    'task.tasks.view': true,
    'task.mytasks.view': true,
    'task.mytasks.update': true,
    'task.holidays.view': true,
    'task.doerscore.view': true,
    'task.reports.view': true,

    'crm.dashboard.view': true,
    'crm.leads.view': true,
    'crm.leads.create': true,
    'crm.leads.edit': true,
    'crm.customers.view': true,
    'crm.customers.create': true,
    'crm.followups.view': true,
    'crm.followups.create': true,
    'crm.followups.edit': true,
    'crm.communication.view': true,
    'crm.communication.create': true,
    'crm.quotations.view': true,
    'crm.quotations.create': true,
    'crm.samples.view': true,
    'crm.samples.create': true,
    'crm.orders.view': true,
    'crm.orders.create': true,
    'crm.payments.view': false,
    'crm.payments.create': false,
    'crm.payments.edit': false,
    'crm.service.view': true,
    'crm.service.create': true,
    'crm.history.view': true,
    'crm.reports.view': false,

    canViewAllTasks: true,
    canViewMyTasks: true,
    canChangeStatus: true,
    canCompleteTask: true,
    canViewDoerScore: true,
    canViewReports: true,
    canAccessCRM: true,
    scope: 'own'
  },
  sales_executive: {
    'task.dashboard.view': true,
    'task.tasks.view': true,
    'task.mytasks.view': true,
    'task.mytasks.update': true,
    'task.holidays.view': true,
    'task.doerscore.view': true,
    'task.reports.view': true,

    'crm.dashboard.view': true,
    'crm.leads.view': true,
    'crm.leads.create': true,
    'crm.leads.edit': true,
    'crm.customers.view': true,
    'crm.customers.create': true,
    'crm.followups.view': true,
    'crm.followups.create': true,
    'crm.followups.edit': true,
    'crm.communication.view': true,
    'crm.communication.create': true,
    'crm.quotations.view': true,
    'crm.quotations.create': true,
    'crm.samples.view': true,
    'crm.samples.create': true,
    'crm.orders.view': true,
    'crm.orders.create': true,
    'crm.payments.view': false,
    'crm.payments.create': false,
    'crm.payments.edit': false,
    'crm.service.view': true,
    'crm.service.create': true,
    'crm.history.view': true,
    'crm.reports.view': false,

    canViewAllTasks: true,
    canViewMyTasks: true,
    canChangeStatus: true,
    canCompleteTask: true,
    canViewDoerScore: true,
    canViewReports: true,
    canAccessCRM: true,
    scope: 'own'
  }
};

const ROLE_PERMS_KEY = 'niltone_role_permissions_v4';
const USER_PERMS_KEY = 'niltone_user_permissions_v3';
const DESIG_PERMS_KEY = 'niltone_desig_permissions_v3';

export function getSavedRolePermissions() {
  try {
    const raw = localStorage.getItem(ROLE_PERMS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        admin: { ...DEFAULT_ROLE_PERMISSIONS.admin, ...(parsed.admin || {}) },
        manager: { ...DEFAULT_ROLE_PERMISSIONS.manager, ...(parsed.manager || {}) },
        user: { ...DEFAULT_ROLE_PERMISSIONS.user, ...(parsed.user || {}) },
        ...parsed
      };
    }
  } catch (e) {
    console.warn('Could not read saved role permissions:', e);
  }
  return DEFAULT_ROLE_PERMISSIONS;
}

export function saveRolePermissions(permissions) {
  try {
    localStorage.setItem(ROLE_PERMS_KEY, JSON.stringify(permissions));
  } catch (e) {
    console.warn('Could not save role permissions:', e);
  }
}

export function getSavedUserPermissions() {
  try {
    const raw = localStorage.getItem(USER_PERMS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Could not read saved user permissions:', e);
  }
  return {};
}

export function saveUserPermissions(userPermissions) {
  try {
    localStorage.setItem(USER_PERMS_KEY, JSON.stringify(userPermissions));
  } catch (e) {
    console.warn('Could not save user permissions:', e);
  }
}

export function getSavedDesignationPermissions() {
  try {
    const raw = localStorage.getItem(DESIG_PERMS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Could not read saved designation permissions:', e);
  }
  return {};
}

export function saveDesignationPermissions(desigPermissions) {
  try {
    localStorage.setItem(DESIG_PERMS_KEY, JSON.stringify(desigPermissions));
  } catch (e) {
    console.warn('Could not save designation permissions:', e);
  }
}

/**
 * Core permission check helper supporting dot notation (e.g. 'crm.leads.create')
 * and legacy boolean flags (e.g. 'canCreateTask')
 */
export function checkUserPermission(
  user,
  permissionKey,
  rolePermissions = null,
  userPermissions = null,
  designationPermissions = null
) {
  if (!user) return false;

  const roleName = (user.roleName || user.role || user.backendRole || '').toLowerCase();
  const isSuperAdmin = roleName === 'super_admin' || roleName === 'super admin' || roleName === 'superadmin' || user.backendRole === 'super_admin';
  const isCompanyOwner = Boolean(
    user.isCompanyOwner === true ||
    user.isCompanyAccount === true ||
    roleName === 'owner' ||
    user.backendRole === 'owner' ||
    user.companyRole === 'owner'
  );

  // Super Admin and Company Owner always have full unrestricted access
  if (isSuperAdmin || isCompanyOwner) return true;

  // Company Admin compulsorily has User Management access
  const isCompanyAdmin = roleName === 'admin' || roleName === 'company_admin' || user.backendRole === 'admin';
  if (isCompanyAdmin && ['manage_users', 'canManageUsers', 'admin.users.view', 'admin.users.create', 'admin.users.edit', 'admin.users.delete'].includes(permissionKey)) {
    return true;
  }

  const rolesMap = rolePermissions || getSavedRolePermissions();
  const userOverrides = userPermissions || getSavedUserPermissions();
  const desigPerms = designationPermissions || getSavedDesignationPermissions();
  const userId = user.id || user._id;

  // Build candidate keys to resolve aliases (e.g. crm.leads.add -> crm.leads.create)
  const candidateKeys = [permissionKey];
  if (permissionKey.startsWith('crm.')) {
    const parts = permissionKey.split('.');
    if (parts.length >= 3) {
      let [modPrefix, sub, act] = parts;
      if (sub === 'customerService' || sub === 'customerservice' || sub === 'ticket' || sub === 'tickets') sub = 'service';
      if (sub === 'lead') sub = 'leads';
      if (sub === 'customer') sub = 'customers';
      if (sub === 'followup') sub = 'followups';
      if (sub === 'quotation') sub = 'quotations';
      if (sub === 'sample') sub = 'samples';
      if (sub === 'order') sub = 'orders';
      if (sub === 'payment') sub = 'payments';

      if (act === 'add') candidateKeys.push(`crm.${sub}.create`);
      if (act === 'collect') {
        candidateKeys.push(`crm.${sub}.create`);
        candidateKeys.push(`crm.${sub}.edit`);
      }
      if (act === 'manage') {
        candidateKeys.push(`crm.${sub}.edit`);
        candidateKeys.push(`crm.${sub}.create`);
      }
      if (act === 'changeStatus' || act === 'assign') {
        candidateKeys.push(`crm.${sub}.edit`);
      }
      if (act === 'reject') {
        candidateKeys.push(`crm.${sub}.approve`);
      }
      if (act === 'download') {
        candidateKeys.push(`crm.${sub}.export`);
      }
      candidateKeys.push(`crm.${sub}.${act}`);
    }
  }

  // 1. User specific override
  if (userId && userOverrides[userId]) {
    for (const ck of candidateKeys) {
      if (userOverrides[userId][ck] !== undefined) {
        return Boolean(userOverrides[userId][ck]);
      }
    }
  }

  // 2. Embedded user permissions object or array
  const rawPerms = user.permissions;
  const userPermsArray = Array.isArray(rawPerms)
    ? rawPerms
    : Array.isArray(user.permissionsList)
      ? user.permissionsList
      : (typeof rawPerms === 'object' && rawPerms !== null)
        ? Object.keys(rawPerms).filter(k => rawPerms[k] === true)
        : [];

  if (userPermsArray.length > 0 || (rawPerms && typeof rawPerms === 'object')) {
    const arrayPerms = new Set(userPermsArray);
    const matchesBackend = (key) => {
      if (arrayPerms.has(key)) return true;
      if (key === 'task.tasks.view' || key === 'canViewAllTasks' || key === 'canViewMyTasks' || key === 'view_task') {
        return arrayPerms.has('view_task');
      }
      if (key === 'task.tasks.create' || key === 'canCreateTask' || key === 'create_task') {
        return arrayPerms.has('create_task');
      }
      if (key === 'task.tasks.edit' || key === 'canEditTask' || key === 'edit_task') {
        return arrayPerms.has('edit_task');
      }
      if (key === 'task.tasks.delete' || key === 'canDeleteTask' || key === 'canCancelTask' || key === 'delete_task' || key === 'cancel_task') {
        return arrayPerms.has('delete_task') || arrayPerms.has('cancel_task');
      }
      if (key === 'task.tasks.assign' || key === 'canAssignTask' || key === 'canReassignTask' || key === 'assign_task') {
        return arrayPerms.has('assign_task');
      }
      if (key === 'task.mytasks.update' || key === 'canChangeStatus' || key === 'change_status') {
        return arrayPerms.has('change_status');
      }
      if (key === 'task.mytasks.complete' || key === 'canCompleteTask' || key === 'complete_task') {
        return arrayPerms.has('complete_task') || arrayPerms.has('change_status');
      }
      if (key === 'task.doerscore.view' || key === 'canViewDoerScore' || key === 'view_doer_score') {
        return arrayPerms.has('view_doer_score');
      }
      if (key === 'task.reports.view' || key === 'canViewReports' || key === 'view_task_reports') {
        return arrayPerms.has('view_task_reports');
      }
      if (key === 'task.holidays.view' || key === 'task.holidays.create' || key === 'task.holidays.edit' || key === 'task.holidays.delete' || key === 'canManageHolidays' || key === 'canManageWeeklyOff' || key === 'manage_holidays' || key === 'manage_weekly_off') {
        return arrayPerms.has('manage_holidays') || arrayPerms.has('manage_weekly_off');
      }
      if (key === 'admin.users.view' || key === 'admin.users.create' || key === 'admin.users.edit' || key === 'admin.users.delete' || key === 'canManageUsers' || key === 'manage_users') {
        return arrayPerms.has('manage_users');
      }
      // CRM flat backend permission mappings
      if (key === 'crm.dashboard.view') {
        return arrayPerms.has('view_crm') || arrayPerms.has('view_leads') || arrayPerms.has('view_followups') || arrayPerms.has('view_quotations') || arrayPerms.has('view_orders') || arrayPerms.has('view_crm_reports');
      }
      if (key === 'crm.leads.view' || key === 'crm.customers.view' || key === 'crm.history.view') {
        return arrayPerms.has('view_leads');
      }
      if (key === 'crm.leads.create' || key === 'crm.customers.create') {
        return arrayPerms.has('create_lead');
      }
      if (key === 'crm.leads.edit' || key === 'crm.customers.edit' || key === 'crm.leads.approve') {
        return arrayPerms.has('edit_lead') || arrayPerms.has('assign_lead');
      }
      if (key === 'crm.leads.delete' || key === 'crm.customers.delete') {
        return arrayPerms.has('delete_lead');
      }
      if (key === 'crm.followups.view' || key === 'crm.communication.view') {
        return arrayPerms.has('view_followups');
      }
      if (key === 'crm.followups.create' || key === 'crm.followups.edit' || key === 'crm.communication.create' || key === 'crm.communication.edit') {
        return arrayPerms.has('create_followup');
      }
      if (key === 'crm.quotations.view') return arrayPerms.has('view_quotations');
      if (key === 'crm.quotations.create' || key === 'crm.quotations.edit') return arrayPerms.has('create_quotation');
      if (key === 'crm.quotations.approve') return arrayPerms.has('approve_quotation');
      if (key === 'crm.samples.view') return arrayPerms.has('view_samples');
      if (key === 'crm.samples.create' || key === 'crm.samples.edit' || key === 'crm.samples.approve') return arrayPerms.has('create_sample');
      if (key === 'crm.orders.view') return arrayPerms.has('view_orders');
      if (key === 'crm.orders.create' || key === 'crm.orders.edit' || key === 'crm.orders.approve') return arrayPerms.has('create_order');
      if (key === 'crm.payments.view') return arrayPerms.has('view_payments');
      if (key === 'crm.payments.create' || key === 'crm.payments.edit') return arrayPerms.has('create_payment');
      if (key === 'crm.service.view') return arrayPerms.has('view_tickets');
      if (key === 'crm.service.create' || key === 'crm.service.edit') return arrayPerms.has('create_ticket');
      if (key === 'crm.reports.view' || key === 'crm.reports.export') return arrayPerms.has('view_crm_reports');
      if (key === 'crm.settings.view' || key === 'crm.settings.edit') return arrayPerms.has('manage_settings');
      return false;
    };

    for (const ck of candidateKeys) {
      if (matchesBackend(ck)) return true;
      if (typeof rawPerms === 'object' && rawPerms !== null && rawPerms[ck] !== undefined) {
        if (Boolean(rawPerms[ck])) return true;
      }
    }

    // If explicit user permissions are defined, actions not granted above must be strictly denied
    const isStrictOperation = candidateKeys.some(k =>
      k.startsWith('task.') ||
      k.startsWith('crm.') ||
      k.startsWith('admin.users') ||
      ['create_task', 'view_task', 'edit_task', 'change_status', 'complete_task', 'cancel_task', 'delete_task', 'view_doer_score', 'view_task_reports', 'manage_holidays', 'manage_weekly_off', 'manage_users'].includes(k) ||
      ['canCreateTask', 'canViewAllTasks', 'canViewMyTasks', 'canEditTask', 'canChangeStatus', 'canCompleteTask', 'canCancelTask', 'canDeleteTask', 'canViewDoerScore', 'canViewReports', 'canManageHolidays', 'canManageWeeklyOff', 'canManageUsers'].includes(k)
    );
    if (userPermsArray.length > 0 && isStrictOperation) {
      return false;
    }
  }

  // 3. Designation level permissions
  const desigId = user.designationId || user.designation?._id;
  const desigName = typeof user.designation === 'string' ? user.designation : user.designation?.designationName;
  if (desigId && desigPerms[desigId]) {
    for (const ck of candidateKeys) {
      if (desigPerms[desigId][ck] !== undefined) {
        return Boolean(desigPerms[desigId][ck]);
      }
    }
  }
  if (desigName && desigPerms[desigName]) {
    for (const ck of candidateKeys) {
      if (desigPerms[desigName][ck] !== undefined) {
        return Boolean(desigPerms[desigName][ck]);
      }
    }
  }

  // 4. Role level permissions
  const userRoleKey = user.roleId || user.role || user.backendRole || 'user';
  const roleRules = rolesMap[userRoleKey] || rolesMap[roleName] || DEFAULT_ROLE_PERMISSIONS[userRoleKey] || DEFAULT_ROLE_PERMISSIONS[roleName] || DEFAULT_ROLE_PERMISSIONS.user || {};

  for (const ck of candidateKeys) {
    if (roleRules[ck] !== undefined) {
      return Boolean(roleRules[ck]);
    }
  }

  // 5. Fallback mapping for sub-module views if querying sub-module base (e.g. 'crm.leads.view')
  if (permissionKey.includes('.')) {
    const parts = permissionKey.split('.');
    const moduleKey = parts[0];
    const subModuleKey = parts[1];
    const action = parts[2] || 'view';

    // Check module level access flag if set (e.g. 'crm.access')
    if (roleRules[`${moduleKey}.access`] === false) return false;

    // Check if sub-module view is allowed
    const fullKey = `${moduleKey}.${subModuleKey}.${action}`;
    for (const ck of candidateKeys) {
      if (roleRules[ck] !== undefined) return Boolean(roleRules[ck]);
    }
    return Boolean(roleRules[fullKey]);
  }

  return false;
}

/**
 * Helper to check if a user has access to a complete module (Task, CRM, ERP, Admin)
 */
export function hasModuleAccess(user, moduleKey, rolePermissions = null, userPermissions = null, designationPermissions = null) {
  if (!user) return false;
  const roleName = (user.roleName || user.role || user.backendRole || '').toLowerCase();
  if (roleName === 'admin' || roleName === 'super admin' || roleName === 'superadmin' || user.backendRole === 'admin') {
    return true;
  }

  const schemaModule = RBAC_MATRIX_SCHEMA.find(m => m.moduleKey === moduleKey);
  if (!schemaModule) return false;

  // Check if any sub-module action is allowed for this user
  return schemaModule.subModules.some(sub =>
    sub.actions.some(act => checkUserPermission(user, `${moduleKey}.${sub.key}.${act}`, rolePermissions, userPermissions, designationPermissions))
  );
}

/**
 * Get user data visibility scope ('own', 'team', 'department', 'all')
 */
export function getUserDataScope(user, moduleKey = 'crm', rolePermissions = null) {
  if (!user) return 'own';
  const roleName = (user.roleName || user.role || user.backendRole || '').toLowerCase();
  if (roleName === 'admin' || roleName === 'super admin' || roleName === 'superadmin' || user.backendRole === 'admin') {
    return 'all';
  }

  const rolesMap = rolePermissions || getSavedRolePermissions();
  const userRoleKey = user.roleId || user.role || user.backendRole || 'user';
  const roleRules = rolesMap[userRoleKey] || rolesMap[roleName] || {};
  return roleRules.scope || (roleName.includes('manager') ? 'team' : 'own');
}
