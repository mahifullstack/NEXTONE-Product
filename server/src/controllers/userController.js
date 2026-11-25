const User = require('../models/User');
const Department = require('../models/Department');
const Designation = require('../models/Designation');
const Role = require('../models/Role');
const Company = require('../models/Company');
const RegistrationRequest = require('../models/RegistrationRequest');
const rbacService = require('../services/rbacService');
const { withTenantContext, syncUserToTenantDb, deleteUserFromTenantDb } = require('../config/tenantManager');

/**
 * Helper to find a user across master DB or dedicated tenant DB
 */
const findUserInMasterOrTenant = async (userId, targetCompanyId = null) => {
  let user = await User.findById(userId);
  let tenantCompany = null;

  if (!user) {
    if (targetCompanyId) {
      const comp = await Company.findById(targetCompanyId);
      if (comp?.mongoDbUri) {
        try {
          const tUser = await withTenantContext(comp, async () => {
            return await User.findById(userId);
          });
          if (tUser) {
            user = tUser;
            tenantCompany = comp;
          }
        } catch (e) {
          console.warn('[findUserInMasterOrTenant] Tenant lookup note:', e.message);
        }
      }
    }

    if (!user) {
      const companiesWithTenant = await Company.find({ mongoDbUri: { $exists: true, $ne: '' } }).select('_id name mongoDbUri');
      for (const comp of companiesWithTenant) {
        try {
          const tUser = await withTenantContext(comp, async () => {
            return await User.findById(userId);
          });
          if (tUser) {
            user = tUser;
            tenantCompany = comp;
            break;
          }
        } catch (e) {
          // ignore
        }
      }
    }
  }

  return { user, tenantCompany };
};

/**
 * @desc    Get all users (Admin only)
 * @route   GET /api/users
 * @access  Private (Admin)
 */
const getUsers = async (req, res, next) => {
  try {
    const { role, department, designation, isActive, search, companyId } = req.query;

    // Tenant & Role-Based Access Control Filtering
    const activeCompany = req.user?.role === 'super_admin' ? (req.companyId || companyId) : null;
    const rbacFilter = await rbacService.getAuthorizedUserFilter(req.user, activeCompany);
    const query = { ...rbacFilter };

    // By default, exclude the root Company Owner account from the regular user directory
    // BUT NEVER exclude the requesting user themselves (especially HOD or logged-in personnel)
    if (req.query.includeCompanyAccount !== 'true') {
      const companyIdForExclusion = req.user?.role === 'super_admin' ? activeCompany : (req.companyId || req.user?.company);
      let compOwnerId = null;
      let compOwnerEmail = null;
      if (companyIdForExclusion) {
        const companyRec = await Company.findById(companyIdForExclusion).select('adminUser email');
        if (companyRec?.adminUser) compOwnerId = companyRec.adminUser.toString();
        if (companyRec?.email) compOwnerEmail = companyRec.email.toLowerCase();
      }

      const reqUserIdStr = req.user?._id ? req.user._id.toString() : '';
      const isSelfOwner = reqUserIdStr && (
        req.user.isCompanyAccount === true ||
        req.user.isCompanyOwner === true ||
        (compOwnerId && reqUserIdStr === compOwnerId)
      );

      // Only apply exclusion to other users, never hide the requester from their own directory
      if (!isSelfOwner) {
        query.isCompanyAccount = { $ne: true };
        query.isCompanyOwner = { $ne: true };
        if (compOwnerId) {
          query._id = { ...(query._id ? query._id : {}), $ne: compOwnerId };
        }
        if (compOwnerEmail) {
          query.email = { ...(query.email ? query.email : {}), $ne: compOwnerEmail };
        }
      }
    }

    if (role) query.role = role;
    if (department) query.department = department;
    if (designation) query.designation = designation;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (search) {
      const searchCond = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: searchCond }];
        delete query.$or;
      } else {
        query.$or = searchCond;
      }
    }

    const users = await User.find(query)
      .select('-password')
      .populate('reportingManager', 'name email role')
      .populate('department', 'departmentName name departmentCode')
      .populate('departmentIds', 'departmentName name departmentCode')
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
    let { user } = await findUserInMasterOrTenant(
      req.params.id,
      req.query.companyId || req.companyId || req.headers['x-company-id']
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Role-Based Access Control and Data Visibility check
    const canView = await rbacService.canAccessUser(req.user, user);
    if (!canView) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to view this user profile',
      });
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

    const requesterRoleType = await rbacService.getUserRoleTypeAsync(req.user);
    if (requesterRoleType === 'employee') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Employees are not authorized to create users',
      });
    }
    if (requesterRoleType === 'hod' && !req.user.permissions?.includes('manage_users')) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: HOD does not have permission to create users',
      });
    }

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

    // Parse and validate departmentIds with Company Isolation
    const rawDeptIds = Array.isArray(req.body.departmentIds)
      ? req.body.departmentIds
      : (department ? [department] : []);
    const cleanDeptIds = [];
    const mongoose = require('mongoose');
    for (const d of rawDeptIds) {
      const dId = d?._id || d?.id || d;
      if (dId && mongoose.Types.ObjectId.isValid(dId)) {
        cleanDeptIds.push(new mongoose.Types.ObjectId(dId));
      }
    }

    if (cleanDeptIds.length > 0) {
      const depts = await Department.find({ _id: { $in: cleanDeptIds } });
      if (depts.length !== cleanDeptIds.length) {
        return res.status(404).json({
          success: false,
          message: 'One or more specified departments not found',
        });
      }
      if (targetCompany) {
        const invalidDept = depts.find(
          (d) => (d.company || d.companyId) && (d.company || d.companyId).toString() !== targetCompany.toString()
        );
        if (invalidDept) {
          return res.status(400).json({
            success: false,
            message: `Cross-company assignment forbidden: Department "${invalidDept.departmentName || invalidDept.name}" belongs to another company`,
          });
        }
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
      // Strictly enforce: If Super Admin has NOT ticked allowCompanyUserCreation AND user lacks explicit create_user permission, block
      const hasUserCreatePerm = Array.isArray(req.user?.permissions) && req.user.permissions.includes('create_user');
      if (!comp.allowCompanyUserCreation && !hasUserCreatePerm) {
        return res.status(403).json({
          success: false,
          message: 'Permission Restricted: Your company is not allowed to create users. Please contact Super Administrator to add users.',
        });
      }

      // Strictly enforce User Limit:
      const allowedLimit = comp.userLimit || 5;
      const currentUsersCount = await User.countDocuments({
        company: targetCompany,
        isCompanyAccount: { $ne: true },
        isDeleted: { $ne: true },
      });

      if (currentUsersCount >= allowedLimit) {
        return res.status(403).json({
          success: false,
          isLimitExhausted: true,
          message: 'Your user limit is exhausted. Please request renewal from Super Admin.',
          userLimit: allowedLimit,
          currentUsers: currentUsersCount,
        });
      }

      // Strictly enforce User Subscription Validity:
      if (comp.userSubscriptionEndDate) {
        const subEnd = new Date(comp.userSubscriptionEndDate);
        subEnd.setHours(23, 59, 59, 999);
        if (new Date() > subEnd) {
          return res.status(403).json({
            success: false,
            isUserSubscriptionExpired: true,
            message: `Your user subscription period expired on ${new Date(comp.userSubscriptionEndDate).toLocaleDateString()}. Please request renewal from Super Admin.`,
          });
        }
      }
    }

    const isSuperAdmin = req.user?.role === 'super_admin';
    const isApproved = ['super_admin', 'admin', 'owner'].includes(req.user?.role);
    const approvalStatus = isApproved ? 'Approved' : 'Pending Approval';
    const activeState = isApproved ? (isActive !== undefined ? Boolean(isActive) : true) : false;

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: targetRole,
      company: targetCompany,
      roleRef: roleRef || null,
      department: cleanDeptIds.length > 0 ? cleanDeptIds[0] : (department || null),
      departmentIds: cleanDeptIds,
      isHod: Boolean(req.body.isHod),
      designation: designation || null,
      reportingManager: reportingManager || null,
      mobile: mobile || null,
      permissions: Array.isArray(permissions) ? permissions : [],
      isActive: activeState,
      approvalStatus: approvalStatus,
      validFrom: req.body.validFrom ? new Date(req.body.validFrom) : null,
      validUntil: req.body.validUntil ? new Date(req.body.validUntil) : null,
    });

    // Many-to-Many Sync: Add this user to all assigned departments without creating duplicates
    if (cleanDeptIds.length > 0) {
      await Department.updateMany(
        { _id: { $in: cleanDeptIds } },
        { $addToSet: { users: user._id } }
      );
    }

    // Replicate and store user directly in the company's custom Tenant Database
    if (targetCompany) {
      try {
        const { syncUserToTenantDb } = require('../config/tenantManager');
        const comp = await Company.findById(targetCompany).select('mongoDbUri');
        if (comp?.mongoDbUri) {
          await syncUserToTenantDb(user, password, comp.mongoDbUri);
          console.log(`[CreateUser] Replicated user "${user.email}" to tenant database`);
        }
      } catch (syncErr) {
        console.error('[CreateUser] Tenant database sync note:', syncErr.message);
      }
    }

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
          departmentId: cleanDeptIds.length > 0 ? cleanDeptIds[0] : (department || null),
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
      { path: 'department', select: 'departmentName name departmentCode' },
      { path: 'departmentIds', select: 'departmentName name departmentCode' },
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
        departmentIds: user.departmentIds,
        isHod: user.isHod,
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

    let { user, tenantCompany } = await findUserInMasterOrTenant(
      req.params.id,
      req.body?.companyId || req.body?.company || req.query?.companyId || req.companyId || req.headers?.['x-company-id']
    );
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // RBAC & Modification Permission Check
    const canEdit = await rbacService.canModifyUser(req.user, user);
    if (!canEdit) {
      const isSelf = req.user && req.user._id.toString() === user._id.toString();
      if (!isSelf) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You do not have permission to modify this user account',
        });
      }
      // Self-update: cannot change role, permissions, company, approvalStatus, isActive, validUntil
      if (role || permissions || req.body.approvalStatus || req.body.isActive !== undefined || req.body.validUntil !== undefined || req.body.validFrom !== undefined) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot modify your own administrative privileges or status',
        });
      }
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

    let cleanDeptIds = undefined;
    if (req.body.departmentIds !== undefined || department !== undefined) {
      const rawDeptIds = req.body.departmentIds !== undefined
        ? (Array.isArray(req.body.departmentIds) ? req.body.departmentIds : [])
        : (department !== undefined ? (department ? [department] : []) : null);

      if (rawDeptIds !== null) {
        cleanDeptIds = [];
        const mongoose = require('mongoose');
        for (const d of rawDeptIds) {
          const dId = d?._id || d?.id || d;
          if (dId && mongoose.Types.ObjectId.isValid(dId)) {
            cleanDeptIds.push(new mongoose.Types.ObjectId(dId));
          }
        }

        // Validate company isolation
        const userCompany = user.company;
        if (cleanDeptIds.length > 0 && userCompany) {
          const depts = await Department.find({ _id: { $in: cleanDeptIds } });
          const invalidDept = depts.find(
            (d) => (d.company || d.companyId) && (d.company || d.companyId).toString() !== userCompany.toString()
          );
          if (invalidDept) {
            return res.status(400).json({
              success: false,
              message: `Cross-company assignment forbidden: Department "${invalidDept.departmentName || invalidDept.name}" belongs to another company`,
            });
          }
        }

        const oldDeptIds = (user.departmentIds || []).map((d) => d.toString());
        const newDeptIds = cleanDeptIds.map((d) => d.toString());

        const addedDepts = newDeptIds.filter((id) => !oldDeptIds.includes(id));
        const removedDepts = oldDeptIds.filter((id) => !newDeptIds.includes(id));

        // Sync Department.users array
        if (addedDepts.length > 0) {
          await Department.updateMany(
            { _id: { $in: addedDepts } },
            { $addToSet: { users: user._id } }
          );
        }
        if (removedDepts.length > 0) {
          await Department.updateMany(
            { _id: { $in: removedDepts } },
            { $pull: { users: user._id } }
          );
        }

        user.departmentIds = cleanDeptIds;
        if (cleanDeptIds.length > 0) {
          if (!user.department || !cleanDeptIds.some(d => d.toString() === user.department.toString())) {
            user.department = cleanDeptIds[0];
          }
        } else {
          user.department = null;
        }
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
      const validRoles = ['super_admin', 'admin', 'company_admin', 'owner', 'manager', 'employee', 'sales_manager', 'sales_executive'];
      const r = role.toLowerCase();
      if (validRoles.includes(r)) {
        if (r === 'company_admin') {
          user.role = 'admin';
          user.companyRole = 'admin';
        } else if (r === 'owner') {
          user.role = 'owner';
          user.companyRole = 'owner';
          user.isCompanyOwner = true;
          user.isCompanyAccount = true;
        } else {
          user.role = r;
        }
      }
    }
    if (req.body.isCompanyOwner !== undefined) {
      user.isCompanyOwner = Boolean(req.body.isCompanyOwner);
      if (user.isCompanyOwner) {
        user.isCompanyAccount = true;
        user.companyRole = 'owner';
        user.role = 'owner';
      }
    }
    if (req.body.isCompanyAccount !== undefined) user.isCompanyAccount = Boolean(req.body.isCompanyAccount);
    if (req.body.companyRole !== undefined) user.companyRole = req.body.companyRole;
    if (reportingManager !== undefined) user.reportingManager = reportingManager;
    if (isActive !== undefined) {
      // Only Super Admin can approve or activate an account that is currently PENDING or REJECTED
      if (
        req.user?.role !== 'super_admin' &&
        user.approvalStatus &&
        user.approvalStatus !== 'Approved' &&
        Boolean(isActive) === true
      ) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: Only Super Administrator can approve or activate pending user accounts.',
        });
      }
      user.isActive = Boolean(isActive);
    }
    if (req.body.approvalStatus !== undefined && req.body.approvalStatus !== user.approvalStatus) {
      // Strictly enforce: Only Super Admin can change approval status (e.g. Pending to Approved)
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
    if (req.body.validUntil !== undefined) {
      user.validUntil = req.body.validUntil ? new Date(req.body.validUntil) : null;
    }
    if (req.body.validFrom !== undefined) {
      user.validFrom = req.body.validFrom ? new Date(req.body.validFrom) : null;
    }
    if (req.body.isHod !== undefined) {
      user.isHod = Boolean(req.body.isHod);
    }

    if (tenantCompany) {
      // 1. Update inside tenant database
      await withTenantContext(tenantCompany, async () => {
        const tUser = await User.findById(req.params.id);
        if (tUser) {
          if (name) tUser.name = name;
          if (email && email.toLowerCase() !== tUser.email) tUser.email = email.toLowerCase();
          if (role) {
            const validRoles = ['super_admin', 'admin', 'company_admin', 'owner', 'manager', 'employee', 'sales_manager', 'sales_executive'];
            const r = role.toLowerCase();
            if (validRoles.includes(r)) {
              if (r === 'company_admin') {
                tUser.role = 'admin';
                tUser.companyRole = 'admin';
              } else if (r === 'owner') {
                tUser.role = 'owner';
                tUser.companyRole = 'owner';
                tUser.isCompanyOwner = true;
                tUser.isCompanyAccount = true;
              } else {
                tUser.role = r;
              }
            }
          }
          if (req.body.isCompanyOwner !== undefined) {
            tUser.isCompanyOwner = Boolean(req.body.isCompanyOwner);
            if (tUser.isCompanyOwner) {
              tUser.isCompanyAccount = true;
              tUser.companyRole = 'owner';
              tUser.role = 'owner';
            }
          }
          if (req.body.isCompanyAccount !== undefined) tUser.isCompanyAccount = Boolean(req.body.isCompanyAccount);
          if (req.body.companyRole !== undefined) tUser.companyRole = req.body.companyRole;
          if (cleanDeptIds !== undefined) {
            tUser.departmentIds = cleanDeptIds;
            tUser.department = cleanDeptIds.length > 0 ? cleanDeptIds[0] : null;
          }
          if (designation !== undefined) tUser.designation = designation || null;
          if (roleRef !== undefined) tUser.roleRef = roleRef || null;
          if (reportingManager !== undefined) tUser.reportingManager = reportingManager || null;
          if (isActive !== undefined) tUser.isActive = Boolean(isActive);
          if (password && password.trim()) tUser.password = password.trim();
          if (mobile !== undefined) tUser.mobile = mobile;
          if (Array.isArray(permissions)) tUser.permissions = permissions;
          if (req.body.validUntil !== undefined) tUser.validUntil = req.body.validUntil ? new Date(req.body.validUntil) : null;
          if (req.body.isHod !== undefined) tUser.isHod = Boolean(req.body.isHod);
          await tUser.save();
        }
      });

      // 2. Also replicate to Master DB so user is kept in sync
      try {
        let masterUser = await User.findById(req.params.id);
        const plainUser = typeof user.toObject === 'function' ? user.toObject() : user;
        delete plainUser.__v;
        if (!masterUser) {
          masterUser = new User({
            ...plainUser,
            _id: req.params.id,
            company: tenantCompany._id,
          });
        }
        if (name) masterUser.name = name;
        if (email) masterUser.email = email.toLowerCase();
        if (role) {
          const r = role.toLowerCase();
          if (r === 'company_admin') {
            masterUser.role = 'admin';
            masterUser.companyRole = 'admin';
          } else if (r === 'owner') {
            masterUser.role = 'owner';
            masterUser.companyRole = 'owner';
            masterUser.isCompanyOwner = true;
            masterUser.isCompanyAccount = true;
          } else {
            masterUser.role = r;
          }
        }
        if (req.body.isCompanyOwner !== undefined) {
          masterUser.isCompanyOwner = Boolean(req.body.isCompanyOwner);
          if (masterUser.isCompanyOwner) {
            masterUser.isCompanyAccount = true;
            masterUser.companyRole = 'owner';
            masterUser.role = 'owner';
          }
        }
        if (req.body.isCompanyAccount !== undefined) masterUser.isCompanyAccount = Boolean(req.body.isCompanyAccount);
        if (req.body.companyRole !== undefined) masterUser.companyRole = req.body.companyRole;
        if (cleanDeptIds !== undefined) {
          masterUser.departmentIds = cleanDeptIds;
          masterUser.department = cleanDeptIds.length > 0 ? cleanDeptIds[0] : null;
        }
        if (designation !== undefined) masterUser.designation = designation || null;
        if (roleRef !== undefined) masterUser.roleRef = roleRef || null;
        if (reportingManager !== undefined) masterUser.reportingManager = reportingManager || null;
        if (isActive !== undefined) masterUser.isActive = Boolean(isActive);
        if (password && password.trim()) masterUser.password = password.trim();
        if (mobile !== undefined) masterUser.mobile = mobile;
        if (Array.isArray(permissions)) masterUser.permissions = permissions;
        if (req.body.validUntil !== undefined) masterUser.validUntil = req.body.validUntil ? new Date(req.body.validUntil) : null;
        if (req.body.isHod !== undefined) masterUser.isHod = Boolean(req.body.isHod);
        await masterUser.save();
      } catch (errSync) {
        console.warn('[updateUser] Master DB sync note:', errSync.message);
      }
    } else {
      await user.save();
      // Sync updated user to tenant database if company has a dedicated mongoDbUri
      if (user.company) {
        try {
          const comp = await Company.findById(user.company).select('mongoDbUri');
          if (comp?.mongoDbUri) {
            await syncUserToTenantDb(user, password ? password.trim() : null, comp.mongoDbUri);
          }
        } catch (tenantErr) {
          console.error('[updateUser] Tenant database sync error:', tenantErr.message);
        }
      }
    }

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
        departmentIds: user.departmentIds,
        isHod: user.isHod,
        designation: user.designation,
        reportingManager: user.reportingManager,
        mobile: user.mobile,
        permissions: user.permissions,
        isActive: user.isActive,
        approvalStatus: user.approvalStatus,
        validUntil: user.validUntil,
        validFrom: user.validFrom,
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

    // RBAC & Deletion Permission Check
    const canDel = await rbacService.canModifyUser(req.user, user);
    if (!canDel) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to delete this user',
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

    // 1b. Prevent deleting Company Owner / Root Company Account
    if (user.isCompanyAccount || user.isCompanyOwner) {
      return res.status(400).json({
        success: false,
        message: 'Company Owner account cannot be deleted from User Directory. Manage company status via Company Management.',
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

    // 4. If user was set as company adminUser, unlink them
    const mongoose = require('mongoose');
    const masterDb = mongoose.connection.db;
    await Company.updateMany({ adminUser: user._id }, { $set: { adminUser: null } });

    // Remove from department users arrays
    try {
      const Department = require('../models/Department');
      await Department.updateMany({ users: user._id }, { $pull: { users: user._id } });
    } catch (_) {}

    // Remove any pending registration requests for this email so it can be re-created cleanly
    if (user.email) {
      try {
        const RegistrationRequest = require('../models/RegistrationRequest');
        await RegistrationRequest.deleteMany({ email: user.email.toLowerCase().trim() });
      } catch (_) {}
    }

    // 5. Delete from tenant DB if company has dedicated mongoDbUri
    if (user.company) {
      try {
        const { deleteUserFromTenantDb } = require('../config/tenantManager');
        const companyRec = await Company.findById(user.company);
        if (companyRec && companyRec.mongoDbUri) {
          await deleteUserFromTenantDb(user._id, companyRec, user.email);
        }
      } catch (tErr) {
        console.error('Error deleting user from tenant DB:', tErr.message);
      }
    }

    // 6. Delete from current context AND explicitly from Master DB so email is freed everywhere
    await user.deleteOne();
    if (masterDb) {
      const masterDeleteFilter = user.email
        ? { $or: [{ _id: user._id }, { email: user.email.toLowerCase().trim() }] }
        : { _id: user._id };
      await masterDb.collection('users').deleteMany(masterDeleteFilter);
    }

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
