const mongoose = require('mongoose');
const Department = require('../models/Department');
const Designation = require('../models/Designation');
const Role = require('../models/Role');
const User = require('../models/User');
const Company = require('../models/Company');

/**
 * @desc    Get all departments
 * @route   GET /api/departments
 * @access  Private
 */
const getDepartments = async (req, res, next) => {
  try {
    const { isActive, search, companyId } = req.query;
    const filter = {};

    // Strict Company Isolation
    if (req.user?.role !== 'super_admin') {
      const userCompany = req.companyId || req.user?.company;
      if (userCompany) {
        filter.$or = [{ company: userCompany }, { companyId: userCompany }];
      } else {
        return res.status(200).json({ success: true, count: 0, data: [] });
      }
    } else {
      const activeComp = companyId || req.companyId;
      if (activeComp) {
        filter.$or = [{ company: activeComp }, { companyId: activeComp }];
      }
    }

    if (isActive !== undefined) {
      filter.isActive = isActive === 'true';
    }

    if (search) {
      const searchRegex = { $regex: search, $options: 'i' };
      const searchCond = [
        { departmentName: searchRegex },
        { name: searchRegex },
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

    const departments = await Department.find(filter)
      .populate('hodId', 'name email role mobile isHod')
      .populate('hod', 'name email role mobile isHod')
      .populate('users', 'name email role mobile isHod departmentIds')
      .sort({ departmentName: 1 });

    // Fetch counts for designations, roles, and users under each department
    const departmentsWithCounts = await Promise.all(
      departments.map(async (dept) => {
        const [designationCount, roleCount, userCount] = await Promise.all([
          Designation.countDocuments({ department: dept._id }),
          Role.countDocuments({ department: dept._id }),
          User.countDocuments({
            $or: [
              { department: dept._id },
              { departmentIds: dept._id },
              { _id: { $in: dept.users || [] } },
            ],
            isCompanyAccount: { $ne: true },
          }),
        ]);

        return {
          ...dept.toObject(),
          designationCount,
          roleCount,
          userCount: Math.max(userCount, (dept.users || []).length),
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
 * @access  Private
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

    const department = await Department.findById(id)
      .populate('hodId', 'name email role mobile isHod')
      .populate('hod', 'name email role mobile isHod')
      .populate('users', 'name email role mobile isHod departmentIds');

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found',
      });
    }

    // Company isolation check
    if (req.user?.role !== 'super_admin') {
      const userCompany = req.companyId || req.user?.company;
      const deptCompany = department.company || department.companyId;
      if (userCompany && deptCompany && deptCompany.toString() !== userCompany.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: Department belongs to another company',
        });
      }
    }

    const [designations, roles, userCount] = await Promise.all([
      Designation.find({ department: department._id }),
      Role.find({ department: department._id }),
      User.countDocuments({
        $or: [
          { department: department._id },
          { departmentIds: department._id },
          { _id: { $in: department.users || [] } },
        ],
        isCompanyAccount: { $ne: true },
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        ...department.toObject(),
        designations,
        roles,
        userCount: Math.max(userCount, (department.users || []).length),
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
    const {
      departmentName,
      name,
      departmentCode,
      description,
      isActive,
      hodId,
      hod,
      users,
      userIds,
      companyId,
    } = req.body;

    const rawName = departmentName || name;
    if (!rawName || !rawName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Department name is required',
      });
    }

    const cleanName = rawName.trim();

    // Determine target company
    const company = req.user?.role === 'super_admin'
      ? (companyId || req.body.company || req.companyId || null)
      : (req.companyId || req.user?.company || null);

    if (!company && req.user?.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: No company assigned to account.',
      });
    }

    if (req.user?.role !== 'super_admin' && company) {
      let compDoc = await Company.findById(company);
      if (!compDoc) {
        try {
          const masterCompModel = require('../models/Company');
          compDoc = await masterCompModel.findById(company);
        } catch (e) { }
      }
      const isAllowed = compDoc
        ? Boolean(compDoc.allowCompanyDepartmentCreation)
        : Boolean(req.user?.allowCompanyDepartmentCreation || req.user?.company?.allowCompanyDepartmentCreation);

      const hasDeptCreatePerm = Array.isArray(req.user?.permissions) && req.user.permissions.includes('create_department');
      if (!isAllowed && !hasDeptCreatePerm) {
        return res.status(403).json({
          success: false,
          message: 'Department creation is restricted for this company. Please contact Super Admin.',
        });
      }
    }

    // Check duplicate name within the same company
    const existingName = await Department.findOne({
      $or: [
        { departmentName: { $regex: new RegExp(`^${cleanName}$`, 'i') } },
        { name: { $regex: new RegExp(`^${cleanName}$`, 'i') } },
      ],
      $and: [
        company ? { $or: [{ company }, { companyId: company }] } : { company: null },
      ],
    });

    if (existingName) {
      return res.status(400).json({
        success: false,
        message: `Department with name '${cleanName}' already exists in this company`,
      });
    }

    // Department code check
    if (departmentCode && departmentCode.trim()) {
      const cleanCode = departmentCode.trim().toUpperCase();
      const existingCode = await Department.findOne({
        departmentCode: cleanCode,
        $and: [
          company ? { $or: [{ company }, { companyId: company }] } : { company: null },
        ],
      });
      if (existingCode) {
        return res.status(400).json({
          success: false,
          message: `Department with code '${cleanCode}' already exists in this company`,
        });
      }
    }

    // Validate HOD if provided - MUST belong to the same company
    let targetHodId = hodId || hod || null;
    if (targetHodId) {
      if (!mongoose.Types.ObjectId.isValid(targetHodId)) {
        return res.status(400).json({ success: false, message: 'Invalid HOD ID format' });
      }
      const hodUser = await User.findById(targetHodId);
      if (!hodUser) {
        return res.status(404).json({ success: false, message: 'Selected HOD user not found' });
      }
      const hodCompId = (hodUser.company?._id || hodUser.company?.id || hodUser.company || hodUser.companyId || '').toString();
      const compStr = company ? company.toString() : '';
      if (req.user.role === 'super_admin' && compStr && (!hodCompId || hodCompId !== compStr)) {
        hodUser.company = company;
        hodUser.companyId = company;
        await hodUser.save();
      } else if (req.user.role !== 'super_admin' && compStr && hodCompId && hodCompId !== compStr) {
        return res.status(400).json({
          success: false,
          message: 'Cross-company assignment forbidden: HOD must belong to the same company',
        });
      }
      // Flag user as HOD if not set
      if (!hodUser.isHod) {
        hodUser.isHod = true;
        await hodUser.save();
      }
    }

    // Validate Users if provided - ALL must belong to the same company
    const rawUsers = Array.isArray(users) ? users : (Array.isArray(userIds) ? userIds : []);
    const cleanUserIds = [];
    for (const u of rawUsers) {
      const uId = u?._id || u?.id || u;
      if (uId && mongoose.Types.ObjectId.isValid(uId)) {
        cleanUserIds.push(new mongoose.Types.ObjectId(uId));
      }
    }

    if (cleanUserIds.length > 0) {
      const userDocs = await User.find({ _id: { $in: cleanUserIds } }).select('company name email');
      const compStr = company ? company.toString() : '';
      if (compStr) {
        for (const u of userDocs) {
          const uCompId = (u.company?._id || u.company?.id || u.company || u.companyId || '').toString();
          if (req.user.role === 'super_admin' && (!uCompId || uCompId !== compStr)) {
            u.company = company;
            u.companyId = company;
            await u.save();
          } else if (req.user.role !== 'super_admin' && uCompId && uCompId !== compStr) {
            return res.status(400).json({
              success: false,
              message: `Cross-company assignment forbidden: User "${u.name}" belongs to another company`,
            });
          }
        }
      }
    }

    const department = await Department.create({
      company,
      companyId: company,
      departmentName: cleanName,
      name: cleanName,
      departmentCode: departmentCode ? departmentCode.trim().toUpperCase() : undefined,
      description: description ? description.trim() : '',
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      hodId: targetHodId,
      hod: targetHodId,
      users: cleanUserIds,
    });

    // Many-to-Many Sync: Link this department to all selected users without duplicating user accounts
    if (cleanUserIds.length > 0) {
      await User.updateMany(
        { _id: { $in: cleanUserIds } },
        { $addToSet: { departmentIds: department._id } }
      );
      // Ensure primary department is set if null
      const assignedUsers = await User.find({ _id: { $in: cleanUserIds }, department: null });
      for (const u of assignedUsers) {
        u.department = department._id;
        await u.save();
      }
    }

    // Tenant DB Sync
    try {
      const { syncDepartmentToTenantDb } = require('../config/tenantManager');
      await syncDepartmentToTenantDb(department, company);
    } catch (errSync) {
      console.warn('[Department] Tenant DB sync notice:', errSync.message);
    }

    await department.populate([
      { path: 'hodId', select: 'name email role mobile isHod' },
      { path: 'users', select: 'name email role mobile isHod departmentIds' },
    ]);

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

    const deptCompany = department.company || department.companyId;

    // Company isolation check
    if (req.user?.role !== 'super_admin') {
      const userCompany = req.companyId || req.user?.company;
      if (userCompany && deptCompany && deptCompany.toString() !== userCompany.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: Department belongs to another company',
        });
      }
    }

    const {
      departmentName,
      name,
      departmentCode,
      description,
      isActive,
      hodId,
      hod,
      users,
      userIds,
    } = req.body;

    const rawName = departmentName || name;
    if (rawName && rawName.trim()) {
      const cleanName = rawName.trim();
      const duplicate = await Department.findOne({
        _id: { $ne: id },
        $or: [
          { departmentName: { $regex: new RegExp(`^${cleanName}$`, 'i') } },
          { name: { $regex: new RegExp(`^${cleanName}$`, 'i') } },
        ],
        $and: [
          deptCompany ? { $or: [{ company: deptCompany }, { companyId: deptCompany }] } : { company: null },
        ],
      });
      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: `Department with name '${cleanName}' already exists in this company`,
        });
      }
      department.departmentName = cleanName;
      department.name = cleanName;
    }

    if (departmentCode !== undefined) {
      const cleanCode = departmentCode ? departmentCode.trim().toUpperCase() : '';
      if (cleanCode) {
        const duplicateCode = await Department.findOne({
          _id: { $ne: id },
          departmentCode: cleanCode,
          $and: [
            deptCompany ? { $or: [{ company: deptCompany }, { companyId: deptCompany }] } : { company: null },
          ],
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
      department.description = description ? description.trim() : '';
    }

    if (isActive !== undefined) {
      department.isActive = Boolean(isActive);
    }

    // Update HOD - validate company isolation
    const targetHodId = hodId !== undefined ? hodId : hod;
    if (targetHodId !== undefined) {
      if (targetHodId && mongoose.Types.ObjectId.isValid(targetHodId)) {
        const hodUser = await User.findById(targetHodId);
        if (!hodUser) {
          return res.status(404).json({ success: false, message: 'Selected HOD user not found' });
        }
        const hodCompId = (hodUser.company?._id || hodUser.company?.id || hodUser.company || hodUser.companyId || '').toString();
        const deptCompStr = deptCompany ? deptCompany.toString() : '';
        if (req.user.role === 'super_admin' && deptCompStr && (!hodCompId || hodCompId !== deptCompStr)) {
          hodUser.company = deptCompany;
          hodUser.companyId = deptCompany;
          await hodUser.save();
        } else if (req.user.role !== 'super_admin' && deptCompStr && hodCompId && hodCompId !== deptCompStr) {
          return res.status(400).json({
            success: false,
            message: 'Cross-company assignment forbidden: HOD must belong to the same company',
          });
        }
        department.hodId = targetHodId;
        department.hod = targetHodId;
        if (!hodUser.isHod) {
          hodUser.isHod = true;
          await hodUser.save();
        }
      } else {
        department.hodId = null;
        department.hod = null;
      }
    }

    // Update Users - Many-to-Many Sync
    const rawUsers = users !== undefined ? users : userIds;
    if (rawUsers !== undefined && Array.isArray(rawUsers)) {
      const cleanUserIds = [];
      for (const u of rawUsers) {
        const uId = u?._id || u?.id || u;
        if (uId && mongoose.Types.ObjectId.isValid(uId)) {
          cleanUserIds.push(new mongoose.Types.ObjectId(uId));
        }
      }

      // Validate all users belong to the same company
      if (cleanUserIds.length > 0 && deptCompany) {
        const userDocs = await User.find({ _id: { $in: cleanUserIds } }).select('company name email');
        const deptCompStr = deptCompany ? deptCompany.toString() : '';
        for (const u of userDocs) {
          const uCompId = (u.company?._id || u.company?.id || u.company || u.companyId || '').toString();
          if (req.user.role === 'super_admin' && (!uCompId || uCompId !== deptCompStr)) {
            u.company = deptCompany;
            u.companyId = deptCompany;
            await u.save();
          } else if (req.user.role !== 'super_admin' && uCompId && uCompId !== deptCompStr) {
            return res.status(400).json({
              success: false,
              message: `Cross-company assignment forbidden: User "${u.name}" belongs to another company`,
            });
          }
        }
      }

      const oldUserIds = (department.users || []).map((u) => u.toString());
      const newUserIds = cleanUserIds.map((u) => u.toString());

      const addedUserIds = newUserIds.filter((uid) => !oldUserIds.includes(uid));
      const removedUserIds = oldUserIds.filter((uid) => !newUserIds.includes(uid));

      // Add department to newly assigned users
      if (addedUserIds.length > 0) {
        await User.updateMany(
          { _id: { $in: addedUserIds } },
          { $addToSet: { departmentIds: department._id } }
        );
        const usersToSync = await User.find({ _id: { $in: addedUserIds } });
        for (const u of usersToSync) {
          if (!u.department) {
            u.department = department._id;
            await u.save();
          }
        }
      }

      // Remove department from unassigned users
      if (removedUserIds.length > 0) {
        await User.updateMany(
          { _id: { $in: removedUserIds } },
          { $pull: { departmentIds: department._id } }
        );
        const usersToClean = await User.find({ _id: { $in: removedUserIds } });
        for (const u of usersToClean) {
          if (u.department && u.department.toString() === department._id.toString()) {
            u.department = Array.isArray(u.departmentIds) && u.departmentIds.length > 0 ? u.departmentIds[0] : null;
            await u.save();
          }
        }
      }

      department.users = cleanUserIds;
    }

    await department.save();

    // Tenant DB Sync
    try {
      const { syncDepartmentToTenantDb } = require('../config/tenantManager');
      await syncDepartmentToTenantDb(department, deptCompany);
    } catch (errSync) {
      console.warn('[Department] Tenant DB sync notice:', errSync.message);
    }

    await department.populate([
      { path: 'hodId', select: 'name email role mobile isHod' },
      { path: 'users', select: 'name email role mobile isHod departmentIds' },
    ]);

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
 * @desc    Delete a department (safe delete with user unlinking)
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

    const deptCompany = department.company || department.companyId;

    // Company isolation check
    if (req.user?.role !== 'super_admin') {
      const userCompany = req.companyId || req.user?.company;
      if (userCompany && deptCompany && deptCompany.toString() !== userCompany.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: Department belongs to another company',
        });
      }
    }

    // Check designations and roles linked
    const [designationCount, roleCount] = await Promise.all([
      Designation.countDocuments({ department: id }),
      Role.countDocuments({ department: id }),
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

    // Unlink department from all users' departmentIds & department field
    await User.updateMany({ departmentIds: id }, { $pull: { departmentIds: id } });
    const usersWithPrimary = await User.find({ department: id });
    for (const u of usersWithPrimary) {
      u.department = Array.isArray(u.departmentIds) && u.departmentIds.length > 0 ? u.departmentIds[0] : null;
      await u.save();
    }

    await Department.findByIdAndDelete(id);

    // Tenant DB Delete
    try {
      const { deleteDepartmentFromTenantDb } = require('../config/tenantManager');
      await deleteDepartmentFromTenantDb(id, deptCompany);
    } catch (errSync) {
      console.warn('[Department] Tenant DB delete notice:', errSync.message);
    }

    return res.status(200).json({
      success: true,
      message: `Department '${department.departmentName || department.name}' deleted successfully`,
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
    } const cleanName = designationName.trim();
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