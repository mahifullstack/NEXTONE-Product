const { DEFAULT_ROLE_PERMISSIONS } = require('../../models/crm/CrmRolePermission');
const User = require('../../models/User');

const ADMIN_ROLES = new Set(['admin', 'super_admin', 'superadmin', 'super admin', 'owner', 'company_admin']);

const isAdminUser = (user) => {
  if (!user) return false;
  const role = String(user.role || '').toLowerCase().trim();
  const roleName = String(user.roleName || user.roleRef?.roleName || '').toLowerCase().trim();
  return (
    ADMIN_ROLES.has(role) ||
    ADMIN_ROLES.has(roleName) ||
    user.isCompanyOwner === true ||
    user.isCompanyAccount === true
  );
};

// Map CRM middleware permission keys to User Management flat permission keys
const PERMISSION_ALIASES = {
  add_lead: ['create_lead', 'crm.leads.create'],
  view_leads: ['view_leads', 'crm.leads.view'],
  edit_lead: ['edit_lead', 'crm.leads.edit'],
  change_status: ['edit_lead', 'change_status', 'crm.leads.edit'],
  delete_lead: ['delete_lead', 'crm.leads.delete'],
  assign_lead: ['assign_lead', 'edit_lead', 'crm.leads.edit'],
  approve_material_rejection: ['create_ticket', 'edit_lead', 'crm.service.edit'],
  view_followups: ['view_followups', 'crm.followups.view'],
  add_followup: ['create_followup', 'crm.followups.create'],
  edit_followup: ['create_followup', 'crm.followups.edit'],
  delete_followup: ['create_followup', 'crm.followups.delete'],
  view_quotations: ['view_quotations', 'crm.quotations.view'],
  create_quotation: ['create_quotation', 'crm.quotations.create'],
  approve_quotation: ['approve_quotation', 'crm.quotations.approve'],
  view_samples: ['view_samples', 'crm.samples.view'],
  create_sample: ['create_sample', 'crm.samples.create'],
  view_orders: ['view_orders', 'crm.orders.view'],
  create_order: ['create_order', 'crm.orders.create'],
  view_payments: ['view_payments', 'crm.payments.view'],
  record_payment: ['create_payment', 'crm.payments.create'],
  view_tickets: ['view_tickets', 'crm.service.view'],
  create_ticket: ['create_ticket', 'crm.service.create'],
  view_reports: ['view_crm_reports', 'crm.reports.view'],
  manage_settings: ['manage_settings', 'crm.settings.edit'],
};

/**
 * Check if the authenticated user has the required CRM permission
 * @param {string} permissionKey
 */
const checkCrmPermission = (permissionKey) => {
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.role) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: User is not authenticated with a valid role',
        });
      }

      if (isAdminUser(req.user)) {
        return next();
      }

      const role = req.user.role;
      const allowedPermissions = DEFAULT_ROLE_PERMISSIONS[role] || [];
      if (allowedPermissions.includes(permissionKey)) {
        return next();
      }

      // Check user's flat permissions array or roleRef permissions
      const userPerms = Array.isArray(req.user.permissions) ? req.user.permissions : [];
      const rolePerms = Array.isArray(req.user.roleRef?.permissions) ? req.user.roleRef.permissions : [];
      const combined = new Set([...userPerms, ...rolePerms]);

      if (combined.has(permissionKey)) {
        return next();
      }

      const aliases = PERMISSION_ALIASES[permissionKey] || [];
      if (aliases.some((alias) => combined.has(alias))) {
        return next();
      }

      return res.status(403).json({
        success: false,
        message: `Forbidden: Role '${role}' lacks the required CRM permission '${permissionKey}'`,
      });
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Middleware to enforce sales visibility rule:
 * A salesperson can see the production status of only the orders/sales they personally handled
 */
const scopeOrdersByRole = async (req, res, next) => {
  try {
    const user = req.user;

    if (isAdminUser(user)) {
      req.orderScope = {};
      return next();
    }

    if (user.role === 'sales_manager') {
      // Manager can see their own orders and orders of executives reporting to them
      const teamMembers = await User.find({ reportingManager: user._id, isActive: true }).select('_id');
      const teamMemberIds = teamMembers.map((m) => m._id);
      teamMemberIds.push(user._id);

      req.orderScope = { responsible_employee: { $in: teamMemberIds } };
      return next();
    }

    if (user.role === 'sales_executive') {
      // Sales executive sees only their own orders
      req.orderScope = { responsible_employee: user._id };
      return next();
    }

    // Users with explicit view_orders permission can see orders
    const userPerms = Array.isArray(user.permissions) ? user.permissions : [];
    if (userPerms.includes('view_orders') || userPerms.includes('view_crm')) {
      req.orderScope = {};
      return next();
    }

    req.orderScope = { responsible_employee: user._id };
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware to scope leads visibility:
 * - admin: all leads
 * - sales_manager: leads assigned to them or their team members or in their area
 * - admin / super_admin / owner: all leads
 * - sales_manager: leads assigned to them or their team members
 * - sales_executive: leads where they are owner
 */
const scopeLeadsByRole = async (req, res, next) => {
  try {
    const user = req.user;

    if (isAdminUser(user)) {
      req.leadScope = {};
      return next();
    }

    if (user.role === 'sales_manager') {
      const teamMembers = await User.find({ reportingManager: user._id, isActive: true }).select('_id');
      const teamMemberIds = teamMembers.map((m) => m._id);
      teamMemberIds.push(user._id);

      req.leadScope = {
        $or: [
          { owner: { $in: teamMemberIds } },
          { assignedManager: user._id },
        ],
      };
      return next();
    }

    if (user.role === 'sales_executive') {
      req.leadScope = {
        $or: [
          { owner: user._id },
          { jointOwner: user._id },
        ],
      };
      return next();
    }

    // Users with explicit view_leads permission can see leads
    const userPerms = Array.isArray(user.permissions) ? user.permissions : [];
    if (userPerms.includes('view_leads') || userPerms.includes('view_crm')) {
      req.leadScope = {};
      return next();
    }

    req.leadScope = {
      $or: [
        { owner: user._id },
        { jointOwner: user._id },
      ],
    };
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  checkCrmPermission,
  scopeOrdersByRole,
  scopeLeadsByRole,
};

