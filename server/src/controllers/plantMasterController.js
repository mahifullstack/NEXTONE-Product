const mongoose = require('mongoose');
const PlantMaster = require('../models/PlantMaster');
const activityLogService = require('../services/audit/activityLogService');

/**
 * Safe helper to record audit logs for Plant Master mutating operations
 */
const logPlantActivity = (req, actionType, plant, changeSummary) => {
  try {
    if (activityLogService && typeof activityLogService.record === 'function') {
      const plantId = plant?._id || plant?.id || null;
      const plantCode = plant?.plantCode || 'UNKNOWN';
      activityLogService.record({
        user: req.user,
        moduleKey: 'PLANT_MASTER',
        actionType,
        entityType: 'PlantMaster',
        entityId: plantId,
        entityLabel: plantCode,
        changeSummary,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get('user-agent'),
      });
    }
  } catch (err) {
    console.warn('[PlantMasterController] Activity log skipped:', err.message);
  }
};

/**
 * 1. POST /api/plant-master
 * Create new Plant Master entry (Unit 1, Unit 2, Unit 3, etc.)
 */
const createPlant = async (req, res, next) => {
  try {
    const { plantCode, plantNumber, plantLocation, plantName } = req.body;

    if (!plantCode || !plantCode.toString().trim()) {
      return res.status(400).json({
        success: false,
        message: 'plantCode is required',
      });
    }

    if (plantNumber === undefined || plantNumber === null || plantNumber === '' || isNaN(Number(plantNumber))) {
      return res.status(400).json({
        success: false,
        message: 'plantNumber is required and must be a valid number',
      });
    }

    if (!plantLocation || !plantLocation.toString().trim()) {
      return res.status(400).json({
        success: false,
        message: 'plantLocation is required',
      });
    }

    if (!plantName || !plantName.toString().trim()) {
      return res.status(400).json({
        success: false,
        message: 'plantName is required',
      });
    }

    const normalizedCode = plantCode.toString().trim().toUpperCase();
    const num = Number(plantNumber);

    // Enforce case-insensitive duplicate plantCode check
    const existingCode = await PlantMaster.findOne({ plantCode: normalizedCode });
    if (existingCode) {
      return res.status(400).json({
        success: false,
        message: `Plant with code '${normalizedCode}' already exists`,
      });
    }

    // Enforce unique plantNumber check
    const existingNum = await PlantMaster.findOne({ plantNumber: num });
    if (existingNum) {
      return res.status(400).json({
        success: false,
        message: `Plant with number ${num} already exists`,
      });
    }

    const newPlant = new PlantMaster({
      plantCode: normalizedCode,
      plantNumber: num,
      plantLocation: plantLocation.toString().trim(),
      plantName: plantName.toString().trim(),
      status: 'ACTIVE',
      createdBy: req.user?._id || null,
      updatedBy: req.user?._id || null,
    });

    await newPlant.save();

    logPlantActivity(req, 'CREATE', newPlant, {
      description: `Created Plant ${newPlant.plantCode} (${newPlant.plantName})`,
      plantCode: newPlant.plantCode,
      plantNumber: newPlant.plantNumber,
      plantLocation: newPlant.plantLocation,
    });

    return res.status(201).json({
      success: true,
      message: `Plant '${newPlant.plantCode}' created successfully`,
      data: newPlant,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 2. PUT /api/plant-master/:id
 * Edit plant name and location. plantCode and plantNumber are IMMUTABLE!
 */
const updatePlant = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { plantCode, plantNumber, plantLocation, plantName } = req.body;

    let plant;
    if (mongoose.isValidObjectId(id)) {
      plant = await PlantMaster.findById(id);
    } else {
      plant = await PlantMaster.findOne({ plantCode: id.toString().trim().toUpperCase() });
    }

    if (!plant) {
      return res.status(404).json({
        success: false,
        message: 'Plant not found',
      });
    }

    // plantCode is immutable once created — hard reject any attempt to mutate it
    if (plantCode !== undefined) {
      const normalizedReqCode = plantCode.toString().trim().toUpperCase();
      if (normalizedReqCode !== plant.plantCode) {
        return res.status(400).json({
          success: false,
          message: 'plantCode is immutable and cannot be changed after creation',
        });
      }
    }

    // plantNumber is immutable once created — hard reject any attempt to mutate it
    if (plantNumber !== undefined) {
      if (Number(plantNumber) !== plant.plantNumber) {
        return res.status(400).json({
          success: false,
          message: 'plantNumber is immutable and cannot be changed after creation',
        });
      }
    }

    if (plantName !== undefined) {
      if (!plantName.toString().trim()) {
        return res.status(400).json({
          success: false,
          message: 'plantName cannot be empty',
        });
      }
      plant.plantName = plantName.toString().trim();
    }

    if (plantLocation !== undefined) {
      if (!plantLocation.toString().trim()) {
        return res.status(400).json({
          success: false,
          message: 'plantLocation cannot be empty',
        });
      }
      plant.plantLocation = plantLocation.toString().trim();
    }

    plant.updatedBy = req.user?._id || null;
    await plant.save();

    logPlantActivity(req, 'UPDATE', plant, {
      description: `Updated Plant ${plant.plantCode}`,
      plantName: plant.plantName,
      plantLocation: plant.plantLocation,
    });

    return res.status(200).json({
      success: true,
      message: `Plant '${plant.plantCode}' updated successfully`,
      data: plant,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 3. POST or PATCH /api/plant-master/:id/activate
 * Set plant status to ACTIVE
 */
const activatePlant = async (req, res, next) => {
  try {
    const { id } = req.params;

    let plant;
    if (mongoose.isValidObjectId(id)) {
      plant = await PlantMaster.findById(id);
    } else {
      plant = await PlantMaster.findOne({ plantCode: id.toString().trim().toUpperCase() });
    }

    if (!plant) {
      return res.status(404).json({
        success
          : false,
        message: 'Plant not found',
      });
    }

    plant.status = 'ACTIVE';
    plant.updatedBy = req.user?._id || null;
    await plant.save();

    logPlantActivity(req, 'UPDATE', plant, {
      description: `Activated Plant ${plant.plantCode}`,
      action: 'ACTIVATE',
      newStatus: 'ACTIVE',
    });

    return res.status(200).json({
      success: true,
      message: `Plant '${plant.plantCode}' activated successfully`,
      data: plant,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 4. POST or PATCH /api/plant-master/:id/deactivate
 * Set plant status to INACTIVE (Soft-disable, no delete)
 */
const deactivatePlant = async (req, res, next) => {
  try {
    const { id } = req.params;

    let plant;
    if (mongoose.isValidObjectId(id)) {
      plant = await PlantMaster.findById(id);
    } else {
      plant = await PlantMaster.findOne({ plantCode: id.toString().trim().toUpperCase() });
    }

    if (!plant) {
      return res.status(404).json({
        success: false,
        message: 'Plant not found',
      });
    }

    plant.status = 'INACTIVE';
    plant.updatedBy = req.user?._id || null;
    await plant.save();

    logPlantActivity(req, 'UPDATE', plant, {
      description: `Deactivated Plant ${plant.plantCode}`,
      action: 'DEACTIVATE',
      newStatus: 'INACTIVE',
    });

    return res.status(200).json({
      success: true,
      message: `Plant '${plant.plantCode}' deactivated successfully`,
      data: plant,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 5. GET /api/plant-master/active
 * Active plants only — consumed by dropdowns across other modules
 */
const getActivePlants = async (req, res, next) => {
  try {
    const activePlants = await PlantMaster.find({ status: 'ACTIVE' })
      .select('plantCode plantNumber plantName plantLocation status createdAt')
      .sort({ plantNumber: 1, plantCode: 1 });

    return res.status(200).json({
      success: true,
      count: activePlants.length,
      data: activePlants,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 6. GET /api/plant-master/:id
 * Single plant detail by ObjectId or plantCode
 */
const getPlantById = async (req, res, next) => {
  try {
    const { id } = req.params;

    let plant;
    if (mongoose.isValidObjectId(id)) {
      plant = await PlantMaster.findById(id)
        .populate('createdBy', 'name email role')
        .populate('updatedBy', 'name email role');
    } else {
      plant = await PlantMaster.findOne({ plantCode: id.toString().trim().toUpperCase() })
        .populate('createdBy', 'name email role')
        .populate('updatedBy', 'name email role');
    }

    if (!plant) {
      return res.status(404).json({
        success: false,
        message: 'Plant not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: plant,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 7. GET /api/plant-master?status=
 * List all plants with status filter, search, and pagination
 */
const getPlants = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 50, sortBy = 'plantNumber', sortOrder = 'asc' } = req.query;

    const filter = {};

    if (status) {
      filter.status = status.toUpperCase();
    }

    if (search && search.toString().trim()) {
      const cleanSearch = search.toString().trim();
      filter.$or = [
        { plantCode: { $regex: cleanSearch, $options: 'i' } },
        { plantName: { $regex: cleanSearch, $options: 'i' } },
        { plantLocation: { $regex: cleanSearch, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const total = await PlantMaster.countDocuments(filter);
    const plants = await PlantMaster.find(filter)
      .populate('createdBy', 'name email role')
      .populate('updatedBy', 'name email role')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum);

    return res.status(200).json({
      success: true,
      count: plants.length,
      total,
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      data: plants,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPlant,
  updatePlant,
  activatePlant,
  deactivatePlant,
  getActivePlants,
  getPlantById,
  getPlants,
};
