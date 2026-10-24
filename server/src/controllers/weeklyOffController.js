const WeeklyOff = require('../models/WeeklyOff');

/**
 * @desc    Create a new Weekly Off configuration (Admin only)
 * @route   POST /api/weekly-off
 * @access  Private (Admin)
 */
const createWeeklyOff = async (req, res, next) => {
  try {
    const { scope, user, offDays } = req.body;

    if (scope === 'user' && user) {
      const existing = await WeeklyOff.findOne({ scope: 'user', user });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: 'A weekly off rule already exists for this user. Please update the existing rule.',
        });
      }
    }

    const weeklyOff = await WeeklyOff.create({
      scope: scope || 'organization',
      user: scope === 'user' ? user : null,
      offDays: offDays || ['Sunday'],
    });

    res.status(201).json({
      success: true,
      message: 'Weekly off rule created successfully',
      data: weeklyOff,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all Weekly Off configurations
 * @route   GET /api/weekly-off
 * @access  Private
 */
const getWeeklyOffs = async (req, res, next) => {
  try {
    const { scope, user } = req.query;
    const query = {};

    if (scope) query.scope = scope;
    if (user) query.user = user;

    const weeklyOffs = await WeeklyOff.find(query)
      .populate('user', 'name email role')
      .sort({ scope: 1, createdAt: -1 });

    res.json({
      success: true,
      count: weeklyOffs.length,
      data: weeklyOffs,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single Weekly Off configuration
 * @route   GET /api/weekly-off/:id
 * @access  Private
 */
const getWeeklyOffById = async (req, res, next) => {
  try {
    const weeklyOff = await WeeklyOff.findById(req.params.id).populate('user', 'name email role');

    if (!weeklyOff) {
      return res.status(404).json({
        success: false,
        message: 'Weekly off rule not found',
      });
    }

    res.json({
      success: true,
      data: weeklyOff,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update Weekly Off configuration (Admin only)
 * @route   PUT /api/weekly-off/:id
 * @access  Private (Admin)
 */
const updateWeeklyOff = async (req, res, next) => {
  try {
    const weeklyOff = await WeeklyOff.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!weeklyOff) {
      return res.status(404).json({
        success: false,
        message: 'Weekly off rule not found',
      });
    }

    res.json({
      success: true,
      message: 'Weekly off rule updated successfully',
      data: weeklyOff,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete Weekly Off configuration (Admin only)
 * @route   DELETE /api/weekly-off/:id
 * @access  Private (Admin)
 */
const deleteWeeklyOff = async (req, res, next) => {
  try {
    const weeklyOff = await WeeklyOff.findById(req.params.id);

    if (!weeklyOff) {
      return res.status(404).json({
        success: false,
        message: 'Weekly off rule not found',
      });
    }

    await weeklyOff.deleteOne();

    res.json({
      success: true,
      message: 'Weekly off rule deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createWeeklyOff,
  getWeeklyOffs,
  getWeeklyOffById,
  updateWeeklyOff,
  deleteWeeklyOff,
};
