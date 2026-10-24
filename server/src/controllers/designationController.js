const mongoose = require('mongoose');
const Designation = require('../models/Designation');
const Department = require('../models/Department');
const Role = require('../models/Role');
const User = require('../models/User');

/**
 * @desc    Get all designations
 * @route   GET /api/designations
 * @access  Private (Admin)
 */
const getDesignations = async (req, res, next) => {
  try {
    const { department, departmentId, isActive, search } = req.query;
    const filter = {};

    const targetDept = departmentId || department;
    if (targetDept) {
      if (!mongoose.Types.ObjectId.isValid(targetDept)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid department ID format',
        });
      }
      filter.department = targetDept;
    }

    if (isActive !== undefined) {
      filter.isActive = isActive === 'true';
    }

    if (search) {
      filter.$or = [
        { designationName: { $regex: search, $options: 'i' } },
        { designationCode: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const designations = await Designation.find(filter)
      .populate('department', 'departmentName departmentCode')
      .sort({ level: 1, designationName: 1 });

    const designationsWithCounts = await Promise.all(
      designations.map(async (desig) => {
        const [roleCount, userCount] = await Promise.all([
          Role.countDocuments({ designation: desig._id }),
          User.countDocuments({ designation: desig._id }),
        ]);

        return {
          ...desig.toObject(),
          roleCount,
          userCount,
        };
      })
    );

    return res.status(200).json({
      success: true,
      count: designationsWithCounts.length,
      data: designationsWithCounts,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single designation by ID
 * @route   GET /api/designations/:id
 * @access  Private (Admin)
 */
const getDesignationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid designation ID format',
      });
    }

    const designation = await Designation.findById(id).populate('department', 'departmentName departmentCode');
    if (!designation) {
      return res.status(404).json({
        success: false,
        message: 'Designation not found',
      });
    }

    const [roles, userCount] = await Promise.all([
      Role.find({ designation: designation._id }),
      User.countDocuments({ designation: designation._id }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        ...designation.toObject(),
        roles,
        userCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new designation
 * @route   POST /api/designations
 * @access  Private (Admin)
 */
const createDesignation = async (req, res, next) => {
  try {
    const {
      designationName,
      designationCode,
      department,
      departmentId,
      level,
      description,
      isActive,
    } = req.body;

    if (!designationName || !designationName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Designation name is required',
      });
    }

    const deptId = department || departmentId;
    if (!deptId) {
      return res.status(400).json({
        success: false,
        message: 'Department is required for creating a designation',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(deptId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid department ID format',
      });
    }

    const deptExists = await Department.findById(deptId);
    if (!deptExists) {
      return res.status(404).json({
        success: false,
        message: 'Specified department does not exist',
      });
    }

    const cleanName = designationName.trim();
    const existing = await Designation.findOne({
      department: deptId,
      designationName: { $regex: new RegExp(`^${cleanName}$`, 'i') },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Designation '${cleanName}' already exists in department '${deptExists.departmentName}'`,
      });
    }

    const designation = await Designation.create({
      designationName: cleanName,
      designationCode: designationCode ? designationCode.trim().toUpperCase() : undefined,
      department: deptId,
      level: level ? Number(level) : 1,
      description: description ? description.trim() : '',
      isActive: isActive !== undefined ? isActive : true,
    });

    await designation.populate('department', 'departmentName departmentCode');

    return res.status(201).json({
      success: true,
      message: 'Designation created successfully',
      data: designation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a designation
 * @route   PUT /api/designations/:id
 * @access  Private (Admin)
 */
const updateDesignation = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid designation ID format',
      });
    }

    const designation = await Designation.findById(id);
    if (!designation) {
      return res.status(404).json({
        success: false,
        message: 'Designation not found',
      });
    }

    const {
      designationName,
      designationCode,
      department,
      departmentId,
      level,
      description,
      isActive,
    } = req.body;

    const newDeptId = department || departmentId || designation.department;
    if (newDeptId && newDeptId.toString() !== designation.department.toString()) {
      if (!mongoose.Types.ObjectId.isValid(newDeptId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid department ID format',
        });
      }
      const deptExists = await Department.findById(newDeptId);
      if (!deptExists) {
        return res.status(404).json({
          success: false,
          message: 'Specified department does not exist',
        });
      }
      designation.department = newDeptId;
    }

    if (designationName && designationName.trim()) {
      const cleanName = designationName.trim();
      const duplicate = await Designation.findOne({
        _id: { $ne: id },
        department: designation.department,
        designationName: { $regex: new RegExp(`^${cleanName}$`, 'i') },
      });
      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: `Designation '${cleanName}' already exists in this department`,
        });
      }
      designation.designationName = cleanName;
    }

    if (designationCode !== undefined) {
      designation.designationCode = designationCode ? designationCode.trim().toUpperCase() : '';
    }

    if (level !== undefined) {
      designation.level = Number(level);
    }

    if (description !== undefined) {
      designation.description = description.trim();
    }

    if (isActive !== undefined) {
      designation.isActive = isActive;
    }

    await designation.save();
    await designation.populate('department', 'departmentName departmentCode');

    return res.status(200).json({
      success: true,
      message: 'Designation updated successfully',
      data: designation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a designation (safe delete)
 * @route   DELETE /api/designations/:id
 * @access  Private (Admin)
 */
const deleteDesignation = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid designation ID format',
      });
    }

    const designation = await Designation.findById(id);
    if (!designation) {
      return res.status(404).json({
        success: false,
        message: 'Designation not found',
      });
    }

    // Check associations
    const [roleCount, userCount] = await Promise.all([
      Role.countDocuments({ designation: id }),
      User.countDocuments({ designation: id }),
    ]);

    if (roleCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete designation: ${roleCount} role(s) are linked to it. Please reassign them first.`,
      });
    }

    if (userCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete designation: ${userCount} user(s) are assigned to it. Please reassign them first.`,
      });
    }

    await Designation.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: `Designation '${designation.designationName}' deleted successfully`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDesignations,
  getDesignationById,
  createDesignation,
  updateDesignation,
  deleteDesignation,
};
