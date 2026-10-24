const mongoose = require('mongoose');
const Department = require('../models/Department');
const Designation = require('../models/Designation');
const Role = require('../models/Role');
const User = require('../models/User');

/**
 * @desc    Get all departments
 * @route   GET /api/departments
 * @access  Private (Admin)
 */
const getDepartments = async (req, res, next) => {
  try {
    const { isActive, search } = req.query;
    const filter = {};

    if (req.user?.role !== 'super_admin' && req.user?.company) {
      filter.$or = [{ company: req.user.company }, { company: null }];
    } else if (req.query.companyId) {
      filter.company = req.query.companyId;
    }

    if (isActive !== undefined) {
      filter.isActive = isActive === 'true';
    }

    if (search) {
      const searchRegex = { $regex: search, $options: 'i' };
      const searchCond = [
        { departmentName: searchRegex },
        { departmentCode: searchRegex },
        { description: searchRegex },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchCond }];
        delete filter.$or;
      } else {
        filter.$or = searchCond;
      }
    }

    const departments = await Department.find(filter).sort({ departmentName: 1 });

    // Fetch counts for designations and roles under each department
    const departmentsWithCounts = await Promise.all(
      departments.map(async (dept) => {
        const [designationCount, roleCount, userCount] = await Promise.all([
          Designation.countDocuments({ department: dept._id }),
          Role.countDocuments({ department: dept._id }),
          User.countDocuments({ department: dept._id }),
        ]);

        return {
          ...dept.toObject(),
          designationCount,
          roleCount,
          userCount,
        };
      })
    );

    return res.status(200).json({
      success: true,
      count: departmentsWithCounts.length,
      data: departmentsWithCounts,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single department by ID
 * @route   GET /api/departments/:id
 * @access  Private (Admin)
 */
const getDepartmentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid department ID format',
      });
    }

    const department = await Department.findById(id);
    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found',
      });
    }

    const [designations, roles, userCount] = await Promise.all([
      Designation.find({ department: department._id }),
      Role.find({ department: department._id }),
      User.countDocuments({ department: department._id }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        ...department.toObject(),
        designations,
        roles,
        userCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new department
 * @route   POST /api/departments
 * @access  Private (Admin)
 */
const createDepartment = async (req, res, next) => {
  try {
    const { departmentName, departmentCode, description, isActive } = req.body;

    if (!departmentName || !departmentName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Department name is required',
      });
    }

    const cleanName = departmentName.trim();
    const company = req.user?.role === 'super_admin' ? (req.body.companyId || null) : (req.companyId || req.user?.company || null);

    const existingName = await Department.findOne({
      departmentName: { $regex: new RegExp(`^${cleanName}$`, 'i') },
      company: company || null,
    });

    if (existingName) {
      return res.status(400).json({
        success: false,
        message: `Department with name '${cleanName}' already exists`,
      });
    }

    if (departmentCode && departmentCode.trim()) {
      const cleanCode = departmentCode.trim().toUpperCase();
      const existingCode = await Department.findOne({
        departmentCode: cleanCode,
        company: company || null,
      });
      if (existingCode) {
        return res.status(400).json({
          success: false,
          message: `Department with code '${cleanCode}' already exists`,
        });
      }
    }

    const department = await Department.create({
      company,
      departmentName: cleanName,
      departmentCode: departmentCode ? departmentCode.trim().toUpperCase() : undefined,
      description: description ? description.trim() : '',
      isActive: isActive !== undefined ? isActive : true,
    });

    return res.status(201).json({
      success: true,
      message: 'Department created successfully',
      data: department,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a department
 * @route   PUT /api/departments/:id
 * @access  Private (Admin)
 */
const updateDepartment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid department ID format',
      });
    }

    const department = await Department.findById(id);
    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found',
      });
    }

    const { departmentName, departmentCode, description, isActive } = req.body;

    if (departmentName && departmentName.trim()) {
      const cleanName = departmentName.trim();
      const duplicate = await Department.findOne({
        _id: { $ne: id },
        departmentName: { $regex: new RegExp(`^${cleanName}$`, 'i') },
      });
      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: `Department with name '${cleanName}' already exists`,
        });
      }
      department.departmentName = cleanName;
    }

    if (departmentCode !== undefined) {
      const cleanCode = departmentCode ? departmentCode.trim().toUpperCase() : '';
      if (cleanCode) {
        const duplicateCode = await Department.findOne({
          _id: { $ne: id },
          departmentCode: cleanCode,
        });
        if (duplicateCode) {
          return res.status(400).json({
            success: false,
            message: `Department code '${cleanCode}' is already used by another department`,
          });
        }
        department.departmentCode = cleanCode;
      }
    }

    if (description !== undefined) {
      department.description = description.trim();
    }

    if (isActive !== undefined) {
      department.isActive = isActive;
    }

    await department.save();

    return res.status(200).json({
      success: true,
      message: 'Department updated successfully',
      data: department,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a department (safe delete)
 * @route   DELETE /api/departments/:id
 * @access  Private (Admin)
 */
const deleteDepartment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid department ID format',
      });
    }

    const department = await Department.findById(id);
    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found',
      });
    }

    // Check associations before deletion
    const [designationCount, roleCount, userCount] = await Promise.all([
      Designation.countDocuments({ department: id }),
      Role.countDocuments({ department: id }),
      User.countDocuments({ department: id }),
    ]);

    if (designationCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete department: ${designationCount} designation(s) are linked to it. Please reassign or delete them first.`,
      });
    }

    if (roleCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete department: ${roleCount} role(s) are linked to it. Please reassign or delete them first.`,
      });
    }

    if (userCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete department: ${userCount} user(s) are assigned to it. Please reassign them first.`,
      });
    }

    await Department.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: `Department '${department.departmentName}' deleted successfully`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get full hierarchy tree: Department -> Designations -> Roles
 * @route   GET /api/departments/tree or /api/role-master/tree
 * @access  Private (Admin)
 */
const getDepartmentTree = async (req, res, next) => {
  try {
    const departments = await Department.find({ isActive: true }).sort({ departmentName: 1 });

    const tree = await Promise.all(
      departments.map(async (dept) => {
        const designations = await Designation.find({ department: dept._id, isActive: true }).sort({ level: 1, designationName: 1 });

        const designationsWithRoles = await Promise.all(
          designations.map(async (desig) => {
            const roles = await Role.find({ designation: desig._id, isActive: true });
            return {
              ...desig.toObject(),
              roles,
            };
          })
        );

        return {
          ...dept.toObject(),
          designations: designationsWithRoles,
        };
      })
    );

    return res.status(200).json({
      success: true,
      count: tree.length,
      data: tree,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all designations under a specific department
 * @route   GET /api/departments/:departmentId/designations
 * @access  Private (Admin)
 */
const getDepartmentDesignations = async (req, res, next) => {
  try {
    const { departmentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(departmentId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid department ID format',
      });
    }

    const department = await Department.findById(departmentId);
    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found',
      });
    }

    const designations = await Designation.find({ department: departmentId }).sort({ level: 1, designationName: 1 });

    return res.status(200).json({
      success: true,
      department: {
        _id: department._id,
        departmentName: department.departmentName,
        departmentCode: department.departmentCode,
      },
      count: designations.length,
      data: designations,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a designation directly under a department
 * @route   POST /api/departments/:departmentId/designations
 * @access  Private (Admin)
 */
const createDepartmentDesignation = async (req, res, next) => {
  try {
    const { departmentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(departmentId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid department ID format',
      });
    }

    const department = await Department.findById(departmentId);
    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found',
      });
    }

    const { designationName, designationCode, level, description, isActive } = req.body;
    if (!designationName || !designationName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Designation name is required',
      });
    }

    const cleanName = designationName.trim();
    const existing = await Designation.findOne({
      department: departmentId,
      designationName: { $regex: new RegExp(`^${cleanName}$`, 'i') },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Designation '${cleanName}' already exists under department '${department.departmentName}'`,
      });
    }

    const designation = await Designation.create({
      designationName: cleanName,
      designationCode: designationCode ? designationCode.trim().toUpperCase() : undefined,
      department: departmentId,
      level: level ? Number(level) : 1,
      description: description ? description.trim() : '',
      isActive: isActive !== undefined ? isActive : true,
    });

    return res.status(201).json({
      success: true,
      message: `Designation '${cleanName}' created successfully under '${department.departmentName}'`,
      data: designation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all roles under a department and designation
 * @route   GET /api/departments/:departmentId/designations/:designationId/roles
 * @access  Private
 */
const getDepartmentDesignationRoles = async (req, res, next) => {
  try {
    const { departmentId, designationId } = req.params;
    const roles = await Role.find({
      department: departmentId,
      designation: designationId,
    }).populate('department', 'departmentName departmentCode')
      .populate('designation', 'designationName designationCode level');

    return res.status(200).json({
      success: true,
      count: roles.length,
      data: roles,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a role directly under a department and designation
 * @route   POST /api/departments/:departmentId/designations/:designationId/roles
 * @access  Private (Admin)
 */
const createDepartmentDesignationRole = async (req, res, next) => {
  try {
    const { departmentId, designationId } = req.params;

    const [dept, desig] = await Promise.all([
      Department.findById(departmentId),
      Designation.findById(designationId),
    ]);

    if (!dept) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }
    if (!desig) {
      return res.status(404).json({ success: false, message: 'Designation not found' });
    }

    const { roleName, roleCode, permissions, description, module: roleModule } = req.body;
    if (!roleName || !roleName.trim()) {
      return res.status(400).json({ success: false, message: 'Role name is required' });
    }

    const cleanName = roleName.trim();
    const existing = await Role.findOne({
      roleName: { $regex: new RegExp(`^${cleanName}$`, 'i') },
    });
    if (existing) {
      return res.status(400).json({ success: false, message: `Role with name '${cleanName}' already exists` });
    }

    const role = await Role.create({
      roleName: cleanName,
      roleCode: roleCode ? roleCode.trim().toUpperCase() : undefined,
      department: departmentId,
      designation: designationId,
      module: roleModule ? roleModule.toUpperCase() : 'TASK',
      permissions: Array.isArray(permissions) && permissions.length > 0 ? permissions : undefined,
      description: description ? description.trim() : '',
      isSystem: false,
      isActive: true,
    });

    await role.populate([
      { path: 'department', select: 'departmentName departmentCode' },
      { path: 'designation', select: 'designationName designationCode level' },
    ]);

    return res.status(201).json({
      success: true,
      message: `Role '${cleanName}' created successfully under '${dept.departmentName}' -> '${desig.designationName}'`,
      data: role,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentTree,
  getDepartmentDesignations,
  createDepartmentDesignation,
  getDepartmentDesignationRoles,
  createDepartmentDesignationRole,
};
