const mongoose = require('mongoose');
const Role = require('../models/Role');
const { ALL_SYSTEM_PERMISSIONS } = require('../models/Role');
const Department = require('../models/Department');
const Designation = require('../models/Designation');
const User = require('../models/User');

const TASK_PERMISSIONS = [
  'view_task',
  'create_task',
  'assign_task',
  'edit_task',
  'change_status',
  'complete_task',
  'cancel_task',
  'delete_task',
  'view_doer_score',
  'view_task_reports',
  'manage_task_settings',
  'manage_frequency',
  'manage_holidays',
  'manage_weekly_off',
];

const CRM_PERMISSIONS = [
  'view_leads',
  'create_lead',
  'edit_lead',
  'delete_lead',
  'assign_lead',
  'view_followups',
  'create_followup',
  'view_quotations',
  'create_quotation',
  'approve_quotation',
  'view_samples',
  'create_sample',
  'view_orders',
  'create_order',
  'view_payments',
  'create_payment',
  'view_tickets',
  'create_ticket',
  'view_rejections',
  'create_rejection',
  'view_crm_reports',
  'manage_settings',
];

const MASTER_PERMISSIONS = [
  'manage_users',
  'manage_roles',
  'manage_departments',
  'manage_designations',
];

/**
 * @desc    Get all available system permissions categorized
 * @route   GET /api/roles/meta/permissions
 * @access  Private (Admin)
 */
const getAvailablePermissions = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: {
        taskPermissions: TASK_PERMISSIONS,
        crmPermissions: CRM_PERMISSIONS,
        masterPermissions: MASTER_PERMISSIONS,
        allPermissions: ALL_SYSTEM_PERMISSIONS,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all roles with populated Department & Designation
 * @route   GET /api/roles or /api/role-master
 * @access  Private
 */
const getRoles = async (req, res, next) => {
  try {
    const { department, designation, module, isActive, status, search } = req.query;
    const filter = {};

    if (department && mongoose.Types.ObjectId.isValid(department)) {
      filter.department = department;
    }

    if (designation && mongoose.Types.ObjectId.isValid(designation)) {
      filter.designation = designation;
    }

    if (module) {
      filter.module = module.toUpperCase();
    }

    if (status !== undefined) {
      filter.isActive = typeof status === 'string' ? status.toLowerCase() === 'active' : Boolean(status);
    } else if (isActive !== undefined) {
      filter.isActive = isActive === 'true' || isActive === true;
    }

    if (search) {
      filter.$or = [
        { roleName: { $regex: search, $options: 'i' } },
        { roleCode: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const roles = await Role.find(filter)
      .populate('department', 'departmentName departmentCode')
      .populate('designation', 'designationName designationCode level')
      .sort({ isSystem: -1, roleName: 1 });

    // Calculate user count for each role (both string role and roleRef)
    const rolesWithCounts = await Promise.all(
      roles.map(async (r) => {
        const userCount = await User.countDocuments({
          $or: [
            { role: r.roleName.toLowerCase() },
            { roleRef: r._id },
          ],
        });

        return {
          ...r.toObject(),
          userCount,
        };
      })
    );

    return res.status(200).json({
      success: true,
      count: rolesWithCounts.length,
      data: rolesWithCounts,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single role by ID
 * @route   GET /api/roles/:id
 * @access  Private (Admin)
 */
const getRoleById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role ID format',
      });
    }

    const role = await Role.findById(id)
      .populate('department', 'departmentName departmentCode')
      .populate('designation', 'designationName designationCode level');

    if (!role) {
      return res.status(404).json({
        success: false,
        message: 'Role not found',
      });
    }

    const assignedUsers = await User.find({
      $or: [{ role: role.roleName.toLowerCase() }, { roleRef: role._id }],
    }).select('name email role isActive department designation');

    return res.status(200).json({
      success: true,
      data: {
        ...role.toObject(),
        userCount: assignedUsers.length,
        assignedUsers,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new role with Department and Designation
 * @route   POST /api/roles
 * @access  Private (Admin)
 */
const createRole = async (req, res, next) => {
  try {
    const {
      roleName,
      roleCode,
      department,
      designation,
      module: roleModule,
      permissions,
      description,
      isActive,
      status,
    } = req.body;

    if (!roleName || !roleName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Role name is required',
      });
    }

    const cleanName = roleName.trim();
    const existing = await Role.findOne({
      roleName: { $regex: new RegExp(`^${cleanName}$`, 'i') },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Role with name '${cleanName}' already exists`,
      });
    }

    // Determine status / active flag
    let activeFlag = true;
    if (status !== undefined) {
      activeFlag = typeof status === 'string' ? status.trim().toLowerCase() === 'active' : Boolean(status);
    } else if (isActive !== undefined) {
      activeFlag = isActive === 'true' || isActive === true;
    }

    let resolvedDepartment = department || null;
    let resolvedDesignation = designation || null;

    // Cross-validate Designation & Department
    if (resolvedDesignation) {
      if (!mongoose.Types.ObjectId.isValid(resolvedDesignation)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid designation ID format',
        });
      }
      const desigExists = await Designation.findById(resolvedDesignation).populate('department');
      if (!desigExists) {
        return res.status(404).json({
          success: false,
          message: 'Specified designation not found',
        });
      }

      const desigDeptId = desigExists.department?._id || desigExists.department;
      if (!resolvedDepartment) {
        // Auto-link department from designation if not explicitly provided
        resolvedDepartment = desigDeptId;
      } else {
        // Verify provided department matches designation's department
        if (desigDeptId && desigDeptId.toString() !== resolvedDepartment.toString()) {
          const deptName = desigExists.department?.departmentName || 'another department';
          return res.status(400).json({
            success: false,
            message: `Designation '${desigExists.designationName}' belongs to department '${deptName}', which does not match the specified department.`,
          });
        }
      }
    } else if (resolvedDepartment) {
      if (!mongoose.Types.ObjectId.isValid(resolvedDepartment)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid department ID format',
        });
      }
      const deptExists = await Department.findById(resolvedDepartment);
      if (!deptExists) {
        return res.status(404).json({
          success: false,
          message: 'Specified department not found',
        });
      }
    }

    const role = await Role.create({
      roleName: cleanName,
      roleCode: roleCode ? roleCode.trim().toUpperCase() : undefined,
      department: resolvedDepartment,
      designation: resolvedDesignation,
      module: roleModule ? roleModule.toUpperCase() : 'TASK',
      permissions: Array.isArray(permissions) && permissions.length > 0 ? permissions : undefined,
      description: description ? description.trim() : '',
      isSystem: false,
      isActive: activeFlag,
    });

    await role.populate([
      { path: 'department', select: 'departmentName departmentCode' },
      { path: 'designation', select: 'designationName designationCode level' },
    ]);

    return res.status(201).json({
      success: true,
      message: 'Role created successfully',
      data: role,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing role
 * @route   PUT /api/roles/:id
 * @access  Private (Admin)
 */
const updateRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role ID format',
      });
    }

    const role = await Role.findById(id);
    if (!role) {
      return res.status(404).json({
        success: false,
        message: 'Role not found',
      });
    }

    const {
      roleName,
      roleCode,
      department,
      designation,
      module: roleModule,
      permissions,
      description,
      isActive,
      status,
    } = req.body;

    // Check system role name protection
    if (role.isSystem) {
      if (roleName && roleName.trim().toLowerCase() !== role.roleName.toLowerCase()) {
        return res.status(400).json({
          success: false,
          message: `Cannot rename core system role '${role.roleName}'`,
        });
      }
    } else if (roleName && roleName.trim()) {
      const cleanName = roleName.trim();
      const duplicate = await Role.findOne({
        _id: { $ne: id },
        roleName: { $regex: new RegExp(`^${cleanName}$`, 'i') },
      });
      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: `Role with name '${cleanName}' already exists`,
        });
      }
      role.roleName = cleanName;
    }

    if (roleCode !== undefined && !role.isSystem) {
      role.roleCode = roleCode ? roleCode.trim().toUpperCase() : '';
    }

    // Designation and Department validation on update
    let targetDept = department !== undefined ? department : role.department;
    let targetDesig = designation !== undefined ? designation : role.designation;

    if (designation !== undefined) {
      if (designation) {
        if (!mongoose.Types.ObjectId.isValid(designation)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid designation ID format',
          });
        }
        const desigExists = await Designation.findById(designation).populate('department');
        if (!desigExists) {
          return res.status(404).json({
            success: false,
            message: 'Specified designation not found',
          });
        }
        const desigDeptId = desigExists.department?._id || desigExists.department;
        if (!targetDept) {
          targetDept = desigDeptId;
        } else if (desigDeptId && desigDeptId.toString() !== targetDept.toString()) {
          const deptName = desigExists.department?.departmentName || 'another department';
          return res.status(400).json({
            success: false,
            message: `Designation '${desigExists.designationName}' belongs to department '${deptName}', which does not match the specified department.`,
          });
        }
        role.designation = designation;
        role.department = targetDept;
      } else {
        role.designation = null;
      }
    }

    if (department !== undefined && designation === undefined) {
      if (department) {
        if (!mongoose.Types.ObjectId.isValid(department)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid department ID format',
          });
        }
        const deptExists = await Department.findById(department);
        if (!deptExists) {
          return res.status(404).json({
            success: false,
            message: 'Specified department not found',
          });
        }
        // If role currently has a designation, check compatibility
        if (role.designation) {
          const currentDesig = await Designation.findById(role.designation);
          if (currentDesig && currentDesig.department.toString() !== department.toString()) {
            return res.status(400).json({
              success: false,
              message: `Current designation '${currentDesig.designationName}' does not belong to the newly specified department. Please update or clear the designation first.`,
            });
          }
        }
        role.department = department;
      } else {
        role.department = null;
      }
    }

    if (roleModule !== undefined) {
      role.module = roleModule.toUpperCase();
    }

    if (permissions !== undefined && Array.isArray(permissions)) {
      role.permissions = permissions;
    }

    if (description !== undefined) {
      role.description = description.trim();
    }

    if (status !== undefined || isActive !== undefined) {
      const activeFlag = status !== undefined
        ? (typeof status === 'string' ? status.trim().toLowerCase() === 'active' : Boolean(status))
        : (isActive === 'true' || isActive === true);

      if (role.isSystem && activeFlag === false) {
        return res.status(400).json({
          success: false,
          message: `Core system role '${role.roleName}' cannot be deactivated`,
        });
      }
      role.isActive = activeFlag;
    }

    await role.save();
    await role.populate([
      { path: 'department', select: 'departmentName departmentCode' },
      { path: 'designation', select: 'designationName designationCode level' },
    ]);

    return res.status(200).json({
      success: true,
      message: 'Role updated successfully',
      data: role,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a role (system roles & assigned roles protected)
 * @route   DELETE /api/roles/:id
 * @access  Private (Admin)
 */
const deleteRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role ID format',
      });
    }

    const role = await Role.findById(id);
    if (!role) {
      return res.status(404).json({
        success: false,
        message: 'Role not found',
      });
    }

    if (role.isSystem) {
      return res.status(400).json({
        success: false,
        message: `Protected Action: System role '${role.roleName}' cannot be deleted`,
      });
    }

    // Check if any active user is assigned to this role
    const assignedUserCount = await User.countDocuments({
      $or: [
        { role: role.roleName.toLowerCase() },
        { roleRef: role._id },
      ],
    });

    if (assignedUserCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete role '${role.roleName}': ${assignedUserCount} user(s) are currently assigned to this role. Please reassign them first.`,
      });
    }

    await Role.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: `Role '${role.roleName}' deleted successfully`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get permissions of a specific role
 * @route   GET /api/roles/:id/permissions
 * @access  Private
 */
const getRolePermissions = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role ID format',
      });
    }

    const role = await Role.findById(id).select('roleName roleCode module permissions isSystem');
    if (!role) {
      return res.status(404).json({
        success: false,
        message: 'Role not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        roleId: role._id,
        roleName: role.roleName,
        roleCode: role.roleCode,
        module: role.module,
        permissionsCount: role.permissions.length,
        permissions: role.permissions,
        availableSystemPermissions: {
          task: TASK_PERMISSIONS,
          crm: CRM_PERMISSIONS,
          masters: MASTER_PERMISSIONS,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Edit/Replace entire permissions of a role
 * @route   PUT /api/roles/:id/permissions
 * @access  Private (Admin)
 */
const updateRolePermissions = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { permissions } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role ID format',
      });
    }

    if (!Array.isArray(permissions)) {
      return res.status(400).json({
        success: false,
        message: 'Permissions must be an array of permission strings',
      });
    }

    const role = await Role.findById(id);
    if (!role) {
      return res.status(404).json({
        success: false,
        message: 'Role not found',
      });
    }

    // Clean and filter duplicates
    role.permissions = [...new Set(permissions.map((p) => String(p).trim()).filter(Boolean))];
    await role.save();

    return res.status(200).json({
      success: true,
      message: `Permissions updated successfully for role '${role.roleName}'`,
      count: role.permissions.length,
      data: role.permissions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add new permissions to a role (without removing existing ones)
 * @route   POST /api/roles/:id/permissions
 * @access  Private (Admin)
 */
const addRolePermissions = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { permissions } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role ID format',
      });
    }

    if (!Array.isArray(permissions) || permissions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of permissions to add',
      });
    }

    const role = await Role.findById(id);
    if (!role) {
      return res.status(404).json({
        success: false,
        message: 'Role not found',
      });
    }

    const currentSet = new Set(role.permissions || []);
    const addedList = [];

    permissions.forEach((p) => {
      const clean = String(p).trim();
      if (clean && !currentSet.has(clean)) {
        currentSet.add(clean);
        addedList.push(clean);
      }
    });

    role.permissions = Array.from(currentSet);
    await role.save();

    return res.status(200).json({
      success: true,
      message: `${addedList.length} permission(s) added to role '${role.roleName}'`,
      addedPermissions: addedList,
      count: role.permissions.length,
      data: role.permissions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete/Remove specific permissions from a role
 * @route   DELETE /api/roles/:id/permissions or DELETE /api/roles/:id/permissions/:permissionKey
 * @access  Private (Admin)
 */
const removeRolePermissions = async (req, res, next) => {
  try {
    const { id, permissionKey } = req.params;
    let permissionsToRemove = [];

    if (permissionKey) {
      permissionsToRemove = [permissionKey.trim()];
    } else if (Array.isArray(req.body.permissions)) {
      permissionsToRemove = req.body.permissions.map((p) => String(p).trim()).filter(Boolean);
    } else if (typeof req.body.permission === 'string') {
      permissionsToRemove = [req.body.permission.trim()];
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role ID format',
      });
    }

    if (permissionsToRemove.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide permission(s) to remove in request body or URL path',
      });
    }

    const role = await Role.findById(id);
    if (!role) {
      return res.status(404).json({
        success: false,
        message: 'Role not found',
      });
    }

    const removeSet = new Set(permissionsToRemove);
    const beforeCount = role.permissions.length;
    role.permissions = role.permissions.filter((p) => !removeSet.has(p));
    const removedCount = beforeCount - role.permissions.length;

    await role.save();

    return res.status(200).json({
      success: true,
      message: `${removedCount} permission(s) removed from role '${role.roleName}'`,
      removedPermissions: permissionsToRemove,
      remainingCount: role.permissions.length,
      data: role.permissions,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAvailablePermissions,
  getRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
  getRolePermissions,
  updateRolePermissions,
  addRolePermissions,
  removeRolePermissions,
};
