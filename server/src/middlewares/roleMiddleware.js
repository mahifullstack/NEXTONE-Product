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
    const rawCompanyId = req.companyId || user.company;
    let companyFilter = {};
    if (rawCompanyId && mongoose.Types.ObjectId.isValid(rawCompanyId)) {
      companyFilter = { company: new mongoose.Types.ObjectId(rawCompanyId) };
    }

    if (role === 'super_admin') {
      const targetCompany = req.companyId || req.query.companyId;
      if (targetCompany && mongoose.Types.ObjectId.isValid(targetCompany)) {
        req.taskScope = { company: new mongoose.Types.ObjectId(targetCompany) };
      } else {
        req.taskScope = {};
      }
      return next();
    }

    if (role === 'admin') {
      req.taskScope = { ...companyFilter };
      return next();
    }

    if (role === 'manager' || role === 'sales_manager' || user.isHod) {
      // Find all team members reporting to this manager or belonging to departments managed by this HOD
      let deptUserIds = [];
      try {
        const Department = require('../models/Department');
        const managedDepts = await Department.find({
          $or: [{ hodId: user._id }, { hod: user._id }],
          ...companyFilter,
        }).select('_id users');
        const deptIds = managedDepts.map((d) => d._id);
        const directUsers = managedDepts.flatMap((d) => d.users || []);
        const usersInDepts = await User.find({
          $or: [{ departmentIds: { $in: deptIds } }, { department: { $in: deptIds } }],
          ...companyFilter,
        }).select('_id');
        deptUserIds = [...directUsers, ...usersInDepts.map((u) => u._id)];
      } catch (e) {
        console.warn('[scopeTasksByRole] HOD lookup notice:', e.message);
      }

      const teamMembers = await User.find({
        $or: [
          { reportingManager: user._id },
          { _id: { $in: deptUserIds } },
        ],
        isActive: true,
        ...companyFilter,
      }).select('_id');
      const teamMemberIds = teamMembers.map((m) => m._id);
      teamMemberIds.push(user._id); // Include manager's/HOD's own tasks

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
