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

    // 2. Admin role inheritance (admin satisfies 'admin' or 'manager' or 'employee')
    if (userRole === 'admin') {
      if (roles.includes('super_admin') && !roles.includes('admin')) {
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

/**
 * Scopes tasks and reports based on user role:
 * - super_admin / admin: no filter ({})
 * - manager / sales_manager: assignedTo IN (team members under this manager) OR assignedBy = managerId
 * - employee / sales_executive: assignedTo = executiveId only
 */
const scopeTasksByRole = async (req, res, next) => {
  try {
    const user = req.user;

    if (!user) {
      req.taskScope = {};
      return next();
    }

    const role = (user.role || '').toLowerCase();
    const companyId = req.companyId || user.company;
    const companyFilter = companyId ? { company: companyId } : {};

    if (role === 'super_admin') {
      req.taskScope = req.query.companyId ? { company: req.query.companyId } : {};
      return next();
    }

    if (role === 'admin') {
      req.taskScope = { ...companyFilter };
      return next();
    }

    if (role === 'manager' || role === 'sales_manager') {
      // Find all team members reporting to this manager within same company
      const teamMembers = await User.find({ reportingManager: user._id, isActive: true, ...companyFilter }).select('_id');
      const teamMemberIds = teamMembers.map((m) => m._id);
      teamMemberIds.push(user._id); // Include manager's own tasks

      req.teamMemberIds = teamMemberIds;
      req.taskScope = {
        ...companyFilter,
        $or: [
          { assignedTo: { $in: teamMemberIds } },
          { assignedBy: user._id },
        ],
      };
      return next();
    }

    // Default to individual employee scope (assigned to or assigned by user)
    req.taskScope = {
      ...companyFilter,
      $or: [
        { assignedTo: user._id },
        { assignedBy: user._id },
      ],
    };
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  authorize,
  scopeTasksByRole,
  checkPermission: authorize, // alias for compatibility
};
