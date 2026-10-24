const User = require('../models/User');
const Department = require('../models/Department');
const Designation = require('../models/Designation');
const Role = require('../models/Role');
const Company = require('../models/Company');
const RegistrationRequest = require('../models/RegistrationRequest');

/**
 * @desc    Get all users (Admin only)
 * @route   GET /api/users
 * @access  Private (Admin)
 */
const getUsers = async (req, res, next) => {
  try {
    const { role, department, designation, isActive, search, companyId } = req.query;
    const query = {};

    // Tenant isolation: Super Admin can see all or filter by company; others can only see their own company's users
    if (req.user?.role === 'super_admin') {
      if (companyId) {
        query.company = companyId;
        query.isCompanyAccount = { $ne: true };
      }
    } else {
      const userCompany = req.companyId || req.user?.company;
      if (userCompany) {
        const Company = require('../models/Company');
        const companyRec = await Company.findById(userCompany).select('adminUser email');
        query.company = userCompany;
        // The company account itself is not an employee user; users are created by the company
        query.isCompanyAccount = { $ne: true };
        if (companyRec?.adminUser) {
          query._id = { $ne: companyRec.adminUser };
        }
        if (companyRec?.email) {
          query.email = { $ne: companyRec.email.toLowerCase() };
          // Ensure database flag is also synced
          await User.updateOne({ email: companyRec.email.toLowerCase(), isCompanyAccount: { $ne: true } }, { $set: { isCompanyAccount: true } });
        }
      }
    }

    if (role) query.role = role;
    if (department) query.department = department;
    if (designation) query.designation = designation;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const users = await User.find(query)
      .select('-password')
      .populate('reportingManager', 'name email role')
      .populate('department', 'departmentName departmentCode')
      .populate('designation', 'designationName designationCode level')
      .populate('roleRef', 'roleName roleCode permissions module')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single user by ID
 * @route   GET /api/users/:id
 * @access  Private (Admin)
 */
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('reportingManager', 'name email role')
      .populate('department', 'departmentName departmentCode')
      .populate('designation', 'designationName designationCode level')
      .populate('roleRef', 'roleName roleCode permissions module');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Tenant check
    if (req.user?.role !== 'super_admin') {
      const userCompany = req.companyId || req.user?.company;
      if (userCompany && user.company && user.company.toString() !== userCompany.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: User belongs to another company',
        });
      }
    }

    return res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new user (Admin only)
 * @route   POST /api/users
 * @access  Private (Admin)
 */
const createUser = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role,
      roleRef,
      department,
      designation,
      reportingManager,
      isActive,
      mobile,
      permissions,
    } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email address already exists',
      });
    }

    // Role normalization & validation
    const validRoles = ['super_admin', 'admin', 'manager', 'employee', 'sales_manager', 'sales_executive'];
    let targetRole = (role || 'employee').toLowerCase();
    if (!validRoles.includes(targetRole)) {
      targetRole = 'employee';
    }

    // Security check: Only Super Admin can create another Super Admin or Admin
    if ((targetRole === 'super_admin' || targetRole === 'admin') && req.user?.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Super Administrators can create Admin or Super Admin accounts',
      });
    }

    // If reportingManager specified, ensure it exists
    if (reportingManager) {
      const manager = await User.findById(reportingManager);
      if (!manager) {
        return res.status(404).json({
          success: false,
          message: 'Reporting manager user not found',
        });
      }
    }

    // Validate department if supplied
    if (department) {
      const deptExists = await Department.findById(department);
      if (!deptExists) {
        return res.status(404).json({
          success: false,
          message: 'Specified department not found',
        });
      }
    }

    // Validate designation if supplied
    if (designation) {
      const desigExists = await Designation.findById(designation);
      if (!desigExists) {
        return res.status(404).json({
          success: false,
          message: 'Specified designation not found',
        });
      }
    }

    // Validate roleRef if supplied
    if (roleRef) {
      const roleExists = await Role.findById(roleRef);
      if (!roleExists) {
        return res.status(404).json({
          success: false,
          message: 'Specified role not found',
        });
      }
    }

    // Determine target company for multi-tenancy
    let targetCompany = null;
    if (req.user?.role === 'super_admin') {
      targetCompany = req.body.company || req.body.companyId || null;
      if (targetCompany) {
        const compExists = await Company.findById(targetCompany);
        if (!compExists) {
          return res.status(404).json({
            success: false,
            message: 'Specified company not found',
          });
        }
      }
    } else {
      targetCompany = req.companyId || req.user?.company?._id || req.user?.company || null;
      if (!targetCompany) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: No company assigned to your account.',
        });
      }
      const comp = await Company.findById(targetCompany);
      if (!comp) {
        return res.status(404).json({
          success: false,
          message: 'Company not found for your account.',
        });
      }
      // Strictly enforce: If Super Admin has NOT ticked allowCompanyUserCreation, company CANNOT create users!
      if (!comp.allowCompanyUserCreation) {
        return res.status(403).json({
          success: false,
          message: 'Permission Restricted: Your company is not allowed to create users. Please contact Super Administrator to add users.',
        });
      }
    }

    const isSuperAdmin = req.user?.role === 'super_admin';
    const isApproved = isSuperAdmin;
    const approvalStatus = isApproved ? 'Approved' : 'Pending Approval';
    const activeState = isApproved ? (isActive !== undefined ? Boolean(isActive) : true) : false;

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: targetRole,
      company: targetCompany,
      roleRef: roleRef || null,
      department: department || null,
      designation: designation || null,
      reportingManager: reportingManager || null,
      mobile: mobile || null,
      permissions: Array.isArray(permissions) ? permissions : [],
      isActive: activeState,
      approvalStatus: approvalStatus,
    });

    // If created by Company Admin, also submit to RegistrationRequest for Super Admin approval
    if (!isSuperAdmin) {
      try {
        const RegistrationRequest = require('../models/RegistrationRequest');
        let compName = 'Company';
        if (targetCompany) {
          const comp = await Company.findById(targetCompany).select('name');
          if (comp) compName = comp.name;
        }
        await RegistrationRequest.create({
          company: targetCompany || null,
          name: name.trim(),
          email: email.toLowerCase().trim(),
          password,
          role: targetRole,
          roleRef: roleRef || null,
          departmentId: department || null,
          designationId: designation || null,
          mobile: mobile ? mobile.trim() : '',
          status: 'Pending Approval',
          reason: `User creation submitted by ${compName} Admin. Awaiting Super Admin approval.`,
        });
      } catch (errReq) {
        console.warn('[RegistrationRequest] Queue notice:', errReq.message);
      }
    }

    await user.populate([
      { path: 'reportingManager', select: 'name email role' },
      { path: 'department', select: 'departmentName departmentCode' },
      { path: 'designation', select: 'designationName designationCode level' },
      { path: 'roleRef', select: 'roleName roleCode permissions module' },
    ]);

    const responseMsg = isSuperAdmin
      ? `User "${user.name}" created successfully (Directly Approved).`
      : `User "${user.name}" created successfully and submitted to Super Admin for approval.`;

    res.status(201).json({
      success: true,
      message: responseMsg,
      isApproved,
      approvalStatus: user.approvalStatus,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        roleRef: user.roleRef,
        department: user.department,
        designation: user.designation,
        reportingManager: user.reportingManager,
        mobile: user.mobile,
        permissions: user.permissions,
        isActive: user.isActive,
        approvalStatus: user.approvalStatus,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user details (Admin only)
 * @route   PUT /api/users/:id
 * @access  Private (Admin)
 */
const updateUser = async (req, res, next) => {
  try {
    const {
      name,
      email,
      role,
      roleRef,
      department,
      designation,
      reportingManager,
      isActive,
      password,
      mobile,
      permissions,
    } = req.body;

    let user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Tenant check
    if (req.user?.role !== 'super_admin') {
      const userCompany = req.companyId || req.user?.company;
      if (userCompany && user.company && user.company.toString() !== userCompany.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: User belongs to another company',
        });
      }
    }

    // Security check: Only Super Admin can modify a Super Admin account
    if (user.role === 'super_admin' && req.user?.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Super Administrators can modify Super Admin accounts',
      });
    }

    // Security check: Only Super Admin can promote someone to Super Admin or Admin
    if (role && (role === 'super_admin' || role === 'admin') && user.role !== role && req.user?.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Super Administrators can assign Admin or Super Admin privileges',
      });
    }

    if (email && email.toLowerCase() !== user.email) {
      const duplicate = await User.findOne({ email: email.toLowerCase() });
      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: 'Email is already taken by another user',
        });
      }
      user.email = email.toLowerCase();
    }

    if (department !== undefined) {
      if (department) {
        const deptExists = await Department.findById(department);
        if (!deptExists) {
          return res.status(404).json({
            success: false,
            message: 'Specified department not found',
          });
        }
        user.department = department;
      } else {
        user.department = null;
      }
    }

    if (designation !== undefined) {
      if (designation) {
        const desigExists = await Designation.findById(designation);
        if (!desigExists) {
          return res.status(404).json({
            success: false,
            message: 'Specified designation not found',
          });
        }
        user.designation = designation;
      } else {
        user.designation = null;
      }
    }

    if (roleRef !== undefined) {
      if (roleRef) {
        const roleExists = await Role.findById(roleRef);
        if (!roleExists) {
          return res.status(404).json({
            success: false,
            message: 'Specified role not found',
          });
        }
        user.roleRef = roleRef;
      } else {
        user.roleRef = null;
      }
    }

    if (name) user.name = name;
    if (role) {
      const validRoles = ['super_admin', 'admin', 'manager', 'employee', 'sales_manager', 'sales_executive'];
      if (validRoles.includes(role.toLowerCase())) {
        user.role = role.toLowerCase();
      }
    }
    if (reportingManager !== undefined) user.reportingManager = reportingManager;
    if (isActive !== undefined) {
      // Strictly enforce: Only Super Admin can approve / activate users or change active status
      if (req.user?.role !== 'super_admin') {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: Only Super Administrator can approve or activate user accounts.',
        });
      }
      user.isActive = Boolean(isActive);
    }
    if (req.body.approvalStatus !== undefined) {
      // Strictly enforce: Only Super Admin can change approval status
      if (req.user?.role !== 'super_admin') {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: Only Super Administrator can approve company users.',
        });
      }
      user.approvalStatus = req.body.approvalStatus;
      if (user.approvalStatus === 'Approved') {
        user.isActive = true;
      }
    }
    if (password && password.trim()) user.password = password.trim();
    if (mobile !== undefined) user.mobile = mobile;
    if (Array.isArray(permissions)) user.permissions = permissions;

    await user.save();
    await user.populate([
      { path: 'reportingManager', select: 'name email role' },
      { path: 'department', select: 'departmentName departmentCode' },
      { path: 'designation', select: 'designationName designationCode level' },
      { path: 'roleRef', select: 'roleName roleCode permissions module' },
    ]);

    res.json({
      success: true,
      message: 'User updated successfully',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        roleRef: user.roleRef,
        department: user.department,
        designation: user.designation,
        reportingManager: user.reportingManager,
        mobile: user.mobile,
        permissions: user.permissions,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete user (Admin only, Super Admin cannot be deleted)
 * @route   DELETE /api/users/:id
 * @access  Private (Admin)
 */
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Tenant check
    if (req.user?.role !== 'super_admin') {
      const userCompany = req.companyId || req.user?.company;
      if (userCompany && user.company && user.company.toString() !== userCompany.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: User belongs to another company',
        });
      }
    }

    // 1. Prevent deleting Super Admin
    if (user.role === 'super_admin') {
      return res.status(400).json({
        success: false,
        message: 'Super Administrator accounts cannot be deleted',
      });
    }

    // 2. Prevent deleting yourself
    if (user._id.toString() === req.user?._id?.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account',
      });
    }

    // 3. Only Super Admin can delete other Admins
    if (user.role === 'admin' && req.user?.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Super Administrators can delete Admin accounts',
      });
    }

    await user.deleteOne();

    res.json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Assign role, department & designation to user (Admin only)
 * @route   PUT /api/users/:id/assign-role
 * @access  Private (Admin)
 */
const assignRole = async (req, res, next) => {
  try {
    const { role, roleRef, department, designation } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const validRoles = ['super_admin', 'admin', 'manager', 'employee', 'sales_manager', 'sales_executive'];

    if (role) {
      const normalizedRole = role.toLowerCase();
      if (!validRoles.includes(normalizedRole)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role specified',
        });
      }

      if ((normalizedRole === 'super_admin' || normalizedRole === 'admin') && req.user?.role !== 'super_admin') {
        return res.status(403).json({
          success: false,
          message: 'Only Super Administrators can assign Admin or Super Admin privileges',
        });
      }

      user.role = normalizedRole;
    }

    if (roleRef !== undefined) {
      user.roleRef = roleRef || null;
    }

    if (department !== undefined) {
      user.department = department || null;
    }

    if (designation !== undefined) {
      user.designation = designation || null;
    }

    await user.save();
    await user.populate([
      { path: 'reportingManager', select: 'name email role' },
      { path: 'department', select: 'departmentName departmentCode' },
      { path: 'designation', select: 'designationName designationCode level' },
      { path: 'roleRef', select: 'roleName roleCode permissions module' },
    ]);

    res.json({
      success: true,
      message: 'Role, department and designation updated successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user permissions
 * @route   GET /api/users/:id/permissions
 * @access  Private (Admin)
 */
const getUserPermissions = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .select('name email role permissions department designation')
      .populate('department', 'departmentName departmentCode')
      .populate('designation', 'designationName designationCode level');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        userId: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        designation: user.designation,
        permissions: user.permissions || [],
        totalAllowed: (user.permissions || []).length,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user permissions (Save Permissions from Frontend UI modal)
 * @route   PUT /api/users/:id/permissions
 * @access  Private (Admin)
 */
const updateUserPermissions = async (req, res, next) => {
  try {
    const { permissions } = req.body;

    if (!Array.isArray(permissions)) {
      return res.status(400).json({
        success: false,
        message: 'Permissions must be an array of permission keys or strings',
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Clean and normalize strings
    user.permissions = permissions.map((p) => String(p).trim()).filter(Boolean);
    await user.save();

    await user.populate([
      { path: 'department', select: 'departmentName departmentCode' },
      { path: 'designation', select: 'designationName designationCode level' },
    ]);

    return res.status(200).json({
      success: true,
      message: 'User permissions saved successfully',
      data: {
        userId: user._id,
        name: user.name,
        email: user.email,
        department: user.department,
        designation: user.designation,
        permissions: user.permissions,
        totalAllowed: user.permissions.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Approve user account (Super Admin only)
 * @route   PATCH /api/users/:id/approve
 * @access  Private (Super Admin)
 */
const approveUser = async (req, res, next) => {
  try {
    if (req.user.role !== 'super_admin') {
      return res.status(403).json({ success: false, message: 'Super Admin privilege required to approve users' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.approvalStatus = 'Approved';
    user.isActive = true;
    await user.save();

    try {
      const RegistrationRequest = require('../models/RegistrationRequest');
      await RegistrationRequest.updateMany(
        { email: user.email.toLowerCase() },
        { status: 'Approved', approvedAt: new Date(), approvedBy: req.user._id }
      );
    } catch (e) { }

    res.json({
      success: true,
      message: `User "${user.name}" approved and activated successfully!`,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        approvalStatus: user.approvalStatus,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject user registration (Super Admin only)
 * @route   PATCH /api/users/:id/reject
 * @access  Private (Super Admin)
 */
const rejectUser = async (req, res, next) => {
  try {
    if (req.user.role !== 'super_admin') {
      return res.status(403).json({ success: false, message: 'Super Admin privilege required to reject users' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.approvalStatus = 'Rejected';
    user.isActive = false;
    await user.save();

    try {
      const RegistrationRequest = require('../models/RegistrationRequest');
      await RegistrationRequest.updateMany(
        { email: user.email.toLowerCase() },
        { status: 'Rejected', rejectionReason: req.body.reason || 'Declined by Super Administrator' }
      );
    } catch (e) { }

    res.json({
      success: true,
      message: `User "${user.name}" registration was rejected.`,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        approvalStatus: user.approvalStatus,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  assignRole,
  getUserPermissions,
  updateUserPermissions,
  approveUser,
  rejectUser,
};
