const TaskSettings = require('../models/TaskSettings');

/**
 * @desc    Get Task Settings (Admin only)
 * @route   GET /api/task-settings
 * @access  Private (Admin)
 */
const getSettings = async (req, res, next) => {
  try {
    let settings = await TaskSettings.findOne();

    if (!settings) {
      settings = await TaskSettings.create({
        taskTypes: ['Sales Call', 'Client Visit', 'Follow-up', 'Product Demo', 'Contract Discussion', 'General'],
        priorities: ['low', 'medium', 'high', 'urgent'],
        statuses: ['pending', 'in_progress', 'completed', 'delayed', 'cancelled'],
        attachmentRules: ['compulsory', 'optional', 'not_required'],
        scoreFormula: {
          onTimeWeight: 100,
          delayedWeight: 50,
          pendingPenalty: 10,
        },
      });
    }

    res.json({
      success: true,
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update Task Settings (Admin only)
 * @route   PUT /api/task-settings
 * @access  Private (Admin)
 */
const updateSettings = async (req, res, next) => {
  try {
    let settings = await TaskSettings.findOne();

    if (!settings) {
      settings = new TaskSettings(req.body);
    } else {
      if (req.body.taskTypes) settings.taskTypes = req.body.taskTypes;
      if (req.body.priorities) settings.priorities = req.body.priorities;
      if (req.body.statuses) settings.statuses = req.body.statuses;
      if (req.body.attachmentRules) settings.attachmentRules = req.body.attachmentRules;
      if (req.body.scoreFormula) {
        settings.scoreFormula = {
          ...settings.scoreFormula,
          ...req.body.scoreFormula,
        };
      }
    }

    await settings.save();

    res.json({
      success: true,
      message: 'Task settings updated successfully',
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSettings,
  updateSettings,
};
