const mongoose = require('mongoose');
const User = require('../models/User');

/**
 * Role-Based Access Control middleware
 * @param  {...string} roles - Allowed roles ('super_admin', 'admin', 'manager', 'employee', 'sales_manager', 'sales_executive')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: No role assigned to user',
      });
    }

    const userRole = req.user.role.toLowerCase();

    // 1. Super Admin has unrestricted access to everything
    if (userRole === 'super_admin') {
      return next();
    }

    // 2. Owner & Admin role inheritance (owner/admin satisfies 'admin', 'manager', 'employee', 'owner')
    if (userRole === 'owner' || userRole === 'admin' || req.user.isCompanyOwner === true || req.user.isCompanyAccount === true) {
      if (roles.includes('super_admin') && !roles.includes('admin') && !roles.includes('owner')) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: Super Admin privilege is required',
        });
      }
      return next();
    }

    // 3. Manager role inheritance
    if ((userRole === 'manager' || userRole === 'sales_manager') && (roles.includes('manager') || roles.includes('sales_manager'))) {
      return next();
    }

    // 4. Employee role
    if ((userRole === 'employee' || userRole === 'sales_executive') && (roles.includes('employee') || roles.includes('sales_executive'))) {
      return next();
    }

    // 5. Direct exact match check
    if (roles.includes(userRole)) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: `Forbidden: Role '${req.user.role}' is not authorized to access this route`,
      allowedRoles: roles,
    });
  };
};

const rbacService = require('../services/rbacService');

/**
 * Scopes tasks and reports based on user role and data visibility rules:
 * - super_admin: unrestricted or tenant context
 * - company_owner: all tasks in company
 * - company_admin: all tasks in company
 * - hod: tasks belonging to employees of their managed department(s), other HODs, or self
 * - employee: only tasks assigned to or created by the employee
 */
const scopeTasksByRole = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      req.taskScope = { _id: null };
      return next();
    }

    const requestedCompanyId = user.role === 'super_admin' ? (req.companyId || req.query.companyId) : null;
    req.taskScope = await rbacService.getAuthorizedTaskFilter(user, requestedCompanyId);
    next();
  } catch (error) {
    next(error);
  }
};

const authorizeWithPermission = (roles = [], requiredPerms = []) => {
  return (req, res, next) => {
    const userPerms = Array.isArray(req.user?.permissions) ? req.user.permissions : [];
    if (requiredPerms.some((p) => userPerms.includes(p))) {
      return next();
    }
    return authorize(...roles)(req, res, next);
  };
};

module.exports = {
  authorize,
  authorizeWithPermission,
  scopeTasksByRole,
  checkPermission: authorize, // alias for compatibility
};
