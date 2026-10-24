const TaskFrequency = require('../models/TaskFrequency');
const { generateRecurringTasks } = require('../utils/frequencyGenerator');

/**
 * @desc    Create a new Task Frequency configuration / rule (Admin only)
 * @route   POST /api/task-frequency or POST /api/task-frequency/config
 * @access  Private (Admin)
 */
const createFrequency = async (req, res, next) => {
  try {
    const {
      title,
      frequencyType,
      offConfig,
      applicableTo,
      taskTemplate,
      originalTaskId,
      taskRule,
      isActive,
    } = req.body;

    const frequency = await TaskFrequency.create({
      title,
      frequencyType: frequencyType || 'daily',
      offConfig: offConfig || [],
      applicableTo: applicableTo || { type: 'All' },
      taskTemplate,
      originalTaskId: originalTaskId || null,
      taskRule: taskRule || 'move_to_next_working_day',
      isActive: isActive !== undefined ? isActive : true,
    });

    res.status(201).json({
      success: true,
      message: 'Task frequency rule created successfully',
      data: frequency,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all Task Frequency configurations
 * @route   GET /api/task-frequency
 * @access  Private
 */
const getFrequencies = async (req, res, next) => {
  try {
    const { isActive, frequencyType } = req.query;
    const query = {};

    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (frequencyType) query.frequencyType = frequencyType;

    const frequencies = await TaskFrequency.find(query)
      .populate('applicableTo.userRef', 'name email')
      .populate('taskTemplate.assignedTo', 'name email')
      .populate('taskTemplate.assignedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: frequencies.length,
      data: frequencies,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single Task Frequency configuration
 * @route   GET /api/task-frequency/:id
 * @access  Private
 */
const getFrequencyById = async (req, res, next) => {
  try {
    const frequency = await TaskFrequency.findById(req.params.id)
      .populate('applicableTo.userRef', 'name email')
      .populate('taskTemplate.assignedTo', 'name email')
      .populate('taskTemplate.assignedBy', 'name email');

    if (!frequency) {
      return res.status(404).json({
        success: false,
        message: 'Task frequency configuration not found',
      });
    }

    res.json({
      success: true,
      data: frequency,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update Task Frequency configuration
 * @route   PUT /api/task-frequency/:id
 * @access  Private (Admin)
 */
const updateFrequency = async (req, res, next) => {
  try {
    const frequency = await TaskFrequency.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!frequency) {
      return res.status(404).json({
        success: false,
        message: 'Task frequency configuration not found',
      });
    }

    res.json({
      success: true,
      message: 'Task frequency configuration updated successfully',
      data: frequency,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete Task Frequency configuration
 * @route   DELETE /api/task-frequency/:id
 * @access  Private (Admin)
 */
const deleteFrequency = async (req, res, next) => {
  try {
    const frequency = await TaskFrequency.findById(req.params.id);

    if (!frequency) {
      return res.status(404).json({
        success: false,
        message: 'Task frequency configuration not found',
      });
    }

    await frequency.deleteOne();

    res.json({
      success: true,
      message: 'Task frequency configuration deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Trigger manual run of recurring task generator
 * @route   POST /api/task-frequency/trigger-run
 * @access  Private (Admin)
 */
const triggerRun = async (req, res, next) => {
  try {
    const result = await generateRecurringTasks();
    res.json({
      success: true,
      message: `Recurring task generator executed. Generated ${result.generatedCount} task(s)`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createFrequency,
  getFrequencies,
  getFrequencyById,
  updateFrequency,
  deleteFrequency,
  triggerRun,
};
