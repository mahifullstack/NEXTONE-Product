const mongoose = require('mongoose');
const Task = require('../models/Task');
const User = require('../models/User');
const DoerScore = require('../models/DoerScore');

/**
 * Helper to build match filter combining role scope and query parameters
 */
const buildReportMatch = (req, dateField = 'dueDate', additionalMatch = {}) => {
  const { dateFrom, dateTo } = req.query;
  const match = { ...(req.taskScope || {}), ...additionalMatch };

  if (req.user?.role !== 'super_admin' && req.user?.company) {
    match.company = req.user.company;
  } else if ((req.companyId || req.query.companyId) && mongoose.Types.ObjectId.isValid(req.companyId || req.query.companyId)) {
    match.company = new mongoose.Types.ObjectId(req.companyId || req.query.companyId);
  }

  if (dateFrom || dateTo) {
    match[dateField] = {};
    if (dateFrom) match[dateField].$gte = new Date(dateFrom);
    if (dateTo) match[dateField].$lte = new Date(dateTo);
  }

  return match;
};

/**
 * @desc    Task List Report (auto-scoped by role)
 * @route   GET /api/reports/task-list
 * @access  Private
 */
const getTaskListReport = async (req, res, next) => {
  try {
    const match = buildReportMatch(req);

    const [summaryMetrics, tasks] = await Promise.all([
      Task.aggregate([
        { $match: match },
        {
          $facet: {
            byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
            byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
            byFrequency: [{ $group: { _id: '$frequency', count: { $sum: 1 } } }],
            totalCounts: [
              {
                $group: {
                  _id: null,
                  total: { $sum: 1 },
                  completed: {
                    $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
                  },
                  pending: {
                    $sum: { $cond: [{ $in: ['$status', ['pending', 'in_progress']] }, 1, 0] },
                  },
                  delayed: {
                    $sum: { $cond: [{ $eq: ['$status', 'delayed'] }, 1, 0] },
                  },
                  cancelled: {
                    $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
                  },
                  onTimeCompleted: {
                    $sum: {
                      $cond: [
                        { $and: [{ $eq: ['$status', 'completed'] }, { $eq: ['$isOnTime', true] }] },
                        1,
                        0,
                      ],
                    },
                  },
                },
              },
            ],
          },
        },
      ]),
      Task.find(match)
        .populate('assignedTo', 'name email role reportingManager')
        .populate('assignedBy', 'name email role')
        .sort({ dueDate: 1 })
        .limit(100),
    ]);

    res.json({
      success: true,
      summary: summaryMetrics[0] || {},
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Pending Tasks Report (auto-scoped by role)
 * @route   GET /api/reports/pending
 * @access  Private
 */
const getPendingReport = async (req, res, next) => {
  try {
    const now = new Date();
    const match = buildReportMatch(req, 'dueDate', {
      status: { $in: ['pending', 'in_progress'] },
    });

    const pendingAggregation = await Task.aggregate([
      { $match: match },
      {
        $addFields: {
          daysPending: {
            $divide: [{ $subtract: [now, '$createdDate'] }, 1000 * 60 * 60 * 24],
          },
          isOverdue: {
            $cond: [{ $lt: ['$dueDate', now] }, true, false],
          },
        },
      },
      {
        $facet: {
          overallStats: [
            {
              $group: {
                _id: null,
                totalPending: { $sum: 1 },
                overdueCount: { $sum: { $cond: ['$isOverdue', 1, 0] } },
                avgDaysPending: { $avg: '$daysPending' },
              },
            },
          ],
          byUser: [
            {
              $group: {
                _id: '$assignedTo',
                count: { $sum: 1 },
                overdueCount: { $sum: { $cond: ['$isOverdue', 1, 0] } },
              },
            },
            {
              $lookup: {
                from: 'users',
                localField: '_id',
                foreignField: '_id',
                as: 'user',
              },
            },
            { $unwind: '$user' },
            {
              $project: {
                _id: 1,
                count: 1,
                overdueCount: 1,
                userName: '$user.name',
                email: '$user.email',
                role: '$user.role',
              },
            },
            { $sort: { count: -1 } },
          ],
          taskList: [
            { $sort: { dueDate: 1 } },
            { $limit: 100 },
            {
              $lookup: {
                from: 'users',
                localField: 'assignedTo',
                foreignField: '_id',
                as: 'assignedTo',
              },
            },
            { $unwind: { path: '$assignedTo', preserveNullAndEmptyArrays: true } },
          ],
        },
      },
    ]);

    res.json({
      success: true,
      data: pendingAggregation[0] || {},
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Completed Tasks Report (auto-scoped by role)
 * @route   GET /api/reports/completed
 * @access  Private
 */
const getCompletedReport = async (req, res, next) => {
  try {
    const match = buildReportMatch(req, 'completionDate', {
      status: 'completed',
    });

    const completedAggregation = await Task.aggregate([
      { $match: match },
      {
        $facet: {
          metrics: [
            {
              $group: {
                _id: null,
                totalCompleted: { $sum: 1 },
                onTimeCount: { $sum: { $cond: [{ $eq: ['$isOnTime', true] }, 1, 0] } },
                delayedCount: { $sum: { $cond: [{ $eq: ['$isOnTime', false] }, 1, 0] } },
              },
            },
            {
              $project: {
                _id: 0,
                totalCompleted: 1,
                onTimeCount: 1,
                delayedCount: 1,
                onTimePercentage: {
                  $cond: [
                    { $gt: ['$totalCompleted', 0] },
                    { $multiply: [{ $divide: ['$onTimeCount', '$totalCompleted'] }, 100] },
                    0,
                  ],
                },
              },
            },
          ],
          byUser: [
            {
              $group: {
                _id: '$assignedTo',
                totalCompleted: { $sum: 1 },
                onTimeCount: { $sum: { $cond: [{ $eq: ['$isOnTime', true] }, 1, 0] } },
                delayedCount: { $sum: { $cond: [{ $eq: ['$isOnTime', false] }, 1, 0] } },
              },
            },
            {
              $lookup: {
                from: 'users',
                localField: '_id',
                foreignField: '_id',
                as: 'user',
              },
            },
            { $unwind: '$user' },
            {
              $project: {
                _id: 1,
                userName: '$user.name',
                email: '$user.email',
                role: '$user.role',
                totalCompleted: 1,
                onTimeCount: 1,
                delayedCount: 1,
                onTimePercentage: {
                  $multiply: [{ $divide: ['$onTimeCount', '$totalCompleted'] }, 100],
                },
              },
            },
            { $sort: { totalCompleted: -1 } },
          ],
          taskList: [
            { $sort: { completionDate: -1 } },
            { $limit: 100 },
            {
              $lookup: {
                from: 'users',
                localField: 'assignedTo',
                foreignField: '_id',
                as: 'assignedTo',
              },
            },
            { $unwind: { path: '$assignedTo', preserveNullAndEmptyArrays: true } },
          ],
        },
      },
    ]);

    res.json({
      success: true,
      data: completedAggregation[0] || {},
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delayed Tasks Report (auto-scoped by role)
 * @route   GET /api/reports/delayed
 * @access  Private
 */
const getDelayedReport = async (req, res, next) => {
  try {
    const now = new Date();
    const match = buildReportMatch(req, 'dueDate', {
      $or: [
        { status: 'delayed' },
        { status: { $in: ['pending', 'in_progress'] }, dueDate: { $lt: now } },
      ],
    });

    const delayedAggregation = await Task.aggregate([
      { $match: match },
      {
        $addFields: {
          daysOverdue: {
            $divide: [{ $subtract: [now, '$dueDate'] }, 1000 * 60 * 60 * 24],
          },
        },
      },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                totalDelayed: { $sum: 1 },
                avgDaysOverdue: { $avg: '$daysOverdue' },
                maxDaysOverdue: { $max: '$daysOverdue' },
              },
            },
          ],
          byUser: [
            {
              $group: {
                _id: '$assignedTo',
                delayedCount: { $sum: 1 },
                avgDaysOverdue: { $avg: '$daysOverdue' },
              },
            },
            {
              $lookup: {
                from: 'users',
                localField: '_id',
                foreignField: '_id',
                as: 'user',
              },
            },
            { $unwind: '$user' },
            {
              $project: {
                _id: 1,
                userName: '$user.name',
                email: '$user.email',
                role: '$user.role',
                delayedCount: 1,
                avgDaysOverdue: { $round: ['$avgDaysOverdue', 1] },
              },
            },
            { $sort: { delayedCount: -1 } },
          ],
          taskList: [
            { $sort: { dueDate: 1 } },
            { $limit: 100 },
            {
              $lookup: {
                from: 'users',
                localField: 'assignedTo',
                foreignField: '_id',
                as: 'assignedTo',
              },
            },
            { $unwind: { path: '$assignedTo', preserveNullAndEmptyArrays: true } },
          ],
        },
      },
    ]);

    res.json({
      success: true,
      data: delayedAggregation[0] || {},
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    User Performance Report using single aggregation query (auto-scoped by role)
 * @route   GET /api/reports/user-performance
 * @access  Private
 */
const getUserPerformanceReport = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
      });
    }

    const match = buildReportMatch(req);

    const pipeline = [
      { $match: match },
      {
        $group: {
          _id: '$assignedTo',
          totalAssigned: { $sum: 1 },
          totalDone: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          onTime: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$status', 'completed'] },
                    { $eq: ['$isOnTime', true] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          delayed: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $eq: ['$status', 'delayed'] },
                    {
                      $and: [
                        { $eq: ['$status', 'completed'] },
                        { $eq: ['$isOnTime', false] },
                      ],
                    },
                  ],
                },
                1,
                0,
              ],
            },
          },
          pending: {
            $sum: {
              $cond: [{ $in: ['$status', ['pending', 'in_progress']] }, 1, 0],
            },
          },
          cancelled: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 1,
          userId: '$_id',
          name: '$user.name',
          email: '$user.email',
          role: '$user.role',
          totalAssigned: 1,
          totalDone: 1,
          onTime: 1,
          delayed: 1,
          pending: 1,
          cancelled: 1,
          completionRate: {
            $cond: [
              { $gt: ['$totalAssigned', 0] },
              {
                $round: [
                  { $multiply: [{ $divide: ['$totalDone', '$totalAssigned'] }, 100] },
                  2,
                ],
              },
              0,
            ],
          },
          onTimeRate: {
            $cond: [
              { $gt: ['$totalDone', 0] },
              {
                $round: [
                  { $multiply: [{ $divide: ['$onTime', '$totalDone'] }, 100] },
                  2,
                ],
              },
              0,
            ],
          },
        },
      },
      { $sort: { totalDone: -1, onTime: -1 } },
    ];

    const performanceData = await Task.aggregate(pipeline);

    res.json({
      success: true,
      count: performanceData.length,
      data: performanceData,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Doer Score Report (auto-scoped by role)
 * @route   GET /api/reports/doer-score
 * @access  Private
 */
const getDoerScoreReport = async (req, res, next) => {
  try {
    const { period = 'all_time' } = req.query;
    const user = req.user;

    let userFilter = { isActive: true };

    if (user.role === 'sales_executive') {
      userFilter = { _id: user._id };
    } else if (user.role === 'sales_manager') {
      const team = await User.find({ reportingManager: user._id, isActive: true }).select('_id');
      const teamIds = team.map((t) => t._id);
      teamIds.push(user._id);
      userFilter = { _id: { $in: teamIds } };
    }

    const targetUsers = await User.find(userFilter).select('_id name email role reportingManager');
    const userIds = targetUsers.map((u) => u._id);

    const scores = await DoerScore.find({
      user: { $in: userIds },
    })
      .populate('user', 'name email role reportingManager')
      .sort({ scoreValue: -1 });

    res.json({
      success: true,
      count: scores.length,
      data: scores,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTaskListReport,
  getPendingReport,
  getCompletedReport,
  getDelayedReport,
  getUserPerformanceReport,
  getDoerScoreReport,
};
