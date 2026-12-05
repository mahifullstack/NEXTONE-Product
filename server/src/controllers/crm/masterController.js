const Area = require('../../models/crm/Area');
const { CrmRolePermission, CRM_PERMISSIONS, DEFAULT_ROLE_PERMISSIONS } = require('../../models/crm/CrmRolePermission');
const User = require('../../models/User');

/**
 * @desc    Get CRM Roles and their configured permissions
 * @route   GET /api/crm/roles or /api/roles
 */
const getRoles = async (req, res, next) => {
  try {
    let roles = await CrmRolePermission.find();

    if (roles.length === 0) {
      // Return defaults if not yet persisted in DB
      roles = Object.keys(DEFAULT_ROLE_PERMISSIONS).map((role) => ({
        role,
        display_name: role.replace('_', ' ').toUpperCase(),
        permissions: DEFAULT_ROLE_PERMISSIONS[role],
      }));
    }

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
 * @desc    Get list of all supported CRM permissions
 * @route   GET /api/crm/permissions or /api/permissions
 */
const getPermissions = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      count: CRM_PERMISSIONS.length,
      data: CRM_PERMISSIONS,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all Areas
 * @route   GET /api/crm/areas or /api/areas
 */
const getAreas = async (req, res, next) => {
  try {
    const query = req.query.all === 'true' || req.query.include_inactive === 'true' ? {} : { is_active: true };
    const areas = await Area.find(query)
      .populate('assigned_sales_manager', 'name email role')
      .populate('assigned_executives', 'name email role')
      .sort({ area_name: 1 });

    return res.status(200).json({
      success: true,
      count: areas.length,
      data: areas,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new Area
 * @route   POST /api/crm/areas or /api/areas
 * @access  Private (Admin / manage_settings)
 */
const createArea = async (req, res, next) => {
  try {
    const {
      area_name,
      city,
      state,
      country,
      pincode,
      assigned_sales_manager,
      assigned_executives,
    } = req.body;

    if (!area_name || !city) {
      return res.status(400).json({
        success: false,
        message: 'area_name and city are required',
      });
    }

    const existing = await Area.findOne({ area_name: new RegExp(`^${area_name.trim()}$`, 'i') });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Area '${area_name}' already exists`,
      });
    }

    const area = new Area({
      area_name: area_name.trim(),
      city: city.trim(),
      state: state || '',
      country: country || 'India',
      pincode: pincode || '',
      assigned_sales_manager: assigned_sales_manager || null,
      assigned_executives: assigned_executives || [],
      is_active: true,
    });

    await area.save();

    const populatedArea = await Area.findById(area._id)
      .populate('assigned_sales_manager', 'name email role')
      .populate('assigned_executives', 'name email role');

    return res.status(201).json({
      success: true,
      message: 'Area created successfully',
      data: populatedArea,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Assign Sales Manager and/or Executives to an Area
 * @route   POST or PUT /api/crm/areas/:id/assign or /api/areas/:id/assign
 * @access  Private (Admin / Manager)
 */
const assignAreaTeam = async (req, res, next) => {
  try {
    const { assigned_sales_manager, assigned_executives } = req.body;
    const area = await Area.findById(req.params.id);

    if (!area) {
      return res.status(404).json({
        success: false,
        message: 'Area not found',
      });
    }

    if (assigned_sales_manager !== undefined) {
      area.assigned_sales_manager = assigned_sales_manager || null;
    }

    if (assigned_executives !== undefined && Array.isArray(assigned_executives)) {
      area.assigned_executives = assigned_executives;
    }

    await area.save();

    const populatedArea = await Area.findById(area._id)
      .populate('assigned_sales_manager', 'name email role')
      .populate('assigned_executives', 'name email role');

    return res.status(200).json({
      success: true,
      message: 'Area team assigned successfully',
      data: populatedArea,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update Area details
 * @route   PUT /api/crm/areas/:id or /api/areas/:id
 * @access  Private (Admin / manage_settings)
 */
const updateArea = async (req, res, next) => {
  try {
    const {
      area_name,
      city,
      state,
      country,
      pincode,
      assigned_sales_manager,
      assigned_executives,
      is_active,
    } = req.body;

    const area = await Area.findById(req.params.id);
    if (!area) {
      return res.status(404).json({
        success: false,
        message: 'Area not found',
      });
    }

    if (area_name && area_name.trim() !== area.area_name) {
      const existing = await Area.findOne({
        _id: { $ne: area._id },
        area_name: new RegExp(`^${area_name.trim()}$`, 'i'),
      });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: `Area '${area_name}' already exists`,
        });
      }
      area.area_name = area_name.trim();
      area.areaName = area_name.trim();
    }

    if (city !== undefined) area.city = city.trim();
    if (state !== undefined) area.state = state.trim();
    if (country !== undefined) area.country = country.trim();
    if (pincode !== undefined) area.pincode = pincode.trim();
    if (assigned_sales_manager !== undefined) {
      area.assigned_sales_manager = assigned_sales_manager || null;
    }
    if (assigned_executives !== undefined && Array.isArray(assigned_executives)) {
      area.assigned_executives = assigned_executives;
    }
    if (is_active !== undefined) {
      area.is_active = Boolean(is_active);
    }

    await area.save();

    const populatedArea = await Area.findById(area._id)
      .populate('assigned_sales_manager', 'name email role')
      .populate('assigned_executives', 'name email role');

    return res.status(200).json({
      success: true,
      message: 'Area updated successfully',
      data: populatedArea,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete Area
 * @route   DELETE /api/crm/areas/:id or /api/areas/:id
 * @access  Private (Admin / manage_settings)
 */
const deleteArea = async (req, res, next) => {
  try {
    const area = await Area.findById(req.params.id);
    if (!area) {
      return res.status(404).json({
        success: false,
        message: 'Area not found',
      });
    }

    await Area.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Area deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRoles,
  getPermissions,
  getAreas,
  createArea,
  assignAreaTeam,
  updateArea,
  deleteArea,
};
