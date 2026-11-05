const mongoose = require('mongoose');
const Task = require('../models/Task');
const User = require('../models/User');
const DoerScore = require('../models/DoerScore');
const rbacService = require('../services/rbacService');

/**
 * Helper to build match filter combining role scope and query parameters
 */
const buildReportMatch = (req, dateField = 'dueDate', additionalMatch = {}) => {
  const { dateFrom, dateTo } = req.query;
  const match = { ...(req.taskScope || {}), ...additionalMatch };

  const compId = req.user?.company?._id || req.user?.company || req.companyId || req.query?.companyId;
  if (req.user?.role !== 'super_admin' && compId) {
    const compStr = compId.toString();
    if (mongoose.Types.ObjectId.isValid(compStr)) {
      const compObj = new mongoose.Types.ObjectId(compStr);
      const compConditions = [
        { company: compObj },
        { company: compStr },
        { companyId: compObj },
        { companyId: compStr }
      ];
      if (match.company) delete match.company;
      if (match.companyId) delete match.companyId;
      if (match.$or) {
        match.$and = [{ $or: match.$or }, { $or: compConditions }];
        delete match.$or;
      } else {
        match.$or = compConditions;
      }
    }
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
    const roleType = await rbacService.getUserRoleTypeAsync(req.user);

    // If employee, strictly only tasks assigned to self
    if (roleType === 'employee') {
      match.assignedTo = req.user._id;
    }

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
          let: { assigneeId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $or: [
                    { $eq: ['$_id', '$assigneeId'] },
                    { $eq: [{ $toString: '$_id' }, { $toString: '$assigneeId' }] },
                  ],
                },
              },
            },
          ],
          as: 'user',
        },
      },
      { $unwind: '$user' },
    ];

    // Filter which users the requester is authorized to see in the performance register:
    // 1. Super Admin: sees all users
    // 2. Company Owner: sees all users in their company (Admins, HODs, Managers, Employees, self)
    // 3. Company Admin: sees HODs, Managers, Employees - but NOT Company Owner
    // 4. HOD: sees department employees + self - but NOT Company Owner and NOT Company Admin
    // 5. Employee: sees ONLY self
    if (roleType === 'employee') {
      pipeline.push({
        $match: {
          'user._id': req.user._id,
        },
      });
    } else if (roleType === 'hod') {
      const managedDeptIds = await rbacService.getManagedDepartmentIds(req.user);
      const Department = require('../models/Department');
      const managedDepts = await Department.find({
        $or: [
          { _id: { $in: managedDeptIds } },
          { hodId: req.user._id },
          { hod: req.user._id },
        ],
      }).select('users');
      const deptMemberIds = [];
      managedDepts.forEach((d) => {
        if (Array.isArray(d.users)) {
          d.users.forEach((uid) => deptMemberIds.push(uid));
        }
      });

      pipeline.push({
        $match: {
          $or: [
            { 'user._id': req.user._id },
            {
              'user.role': { $nin: ['super_admin', 'admin'] },
              'user.isCompanyAccount': { $ne: true },
              'user.isCompanyOwner': { $ne: true },
              $or: [
                ...(managedDeptIds.length > 0
                  ? [
                      { 'user.department': { $in: managedDeptIds } },
                      { 'user.departmentIds': { $in: managedDeptIds } },
                    ]
                  : []),
                ...(deptMemberIds.length > 0 ? [{ 'user._id': { $in: deptMemberIds } }] : []),
              ],
            },
          ],
        },
      });
    } else if (roleType === 'company_admin') {
      const Company = require('../models/Company');
      const compId = req.user.company?._id || req.user.company;
      const compDoc = compId ? await Company.findById(compId).select('adminUser email') : null;

      const adminFilters = [
        { 'user.isCompanyAccount': { $ne: true } },
        { 'user.isCompanyOwner': { $ne: true } },
        { 'user.role': { $ne: 'super_admin' } },
      ];
      if (compDoc?.adminUser) {
        adminFilters.push({ 'user._id': { $ne: compDoc.adminUser } });
      }
      if (compDoc?.email) {
        adminFilters.push({ 'user.email': { $ne: compDoc.email.toLowerCase() } });
      }

      pipeline.push({
        $match: {
          $and: adminFilters,
        },
      });
    }

    pipeline.push(
      {
        $project: {
          _id: 1,
          userId: '$_id',
          name: '$user.name',
          email: '$user.email',
          role: '$user.role',
          department: '$user.department',
          departmentIds: '$user.departmentIds',
          isCompanyAccount: '$user.isCompanyAccount',
          isCompanyOwner: '$user.isCompanyOwner',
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
      { $sort: { totalDone: -1, onTime: -1 } }
    );

    const performanceData = await Task.aggregate(pipeline);

    // Ensure the requester (especially HOD or Employee) is ALWAYS in performanceData even if they have 0 assigned tasks
    if (!performanceData.some((p) => p.userId?.toString() === req.user._id.toString())) {
      performanceData.unshift({
        _id: req.user._id,
        userId: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        isHod: Boolean(req.user.isHod),
        totalAssigned: 0,
        totalDone: 0,
        onTime: 0,
        delayed: 0,
        pending: 0,
        cancelled: 0,
        completionRate: 0,
        onTimeRate: 0,
      });
    }

    // For HOD: Also ensure all department members (including those with 0 tasks) are included in the report
    if (roleType === 'hod') {
      try {
        const companyObjectId = req.user.company?._id || req.user.company;
        const allDeptMemberIds = await rbacService.getDepartmentMemberUserIds(req.user, companyObjectId);
        const existingIds = new Set(performanceData.map((p) => (p.userId || p._id)?.toString()));

        const missingMembers = await User.find({
          _id: { $in: allDeptMemberIds, $nin: Array.from(existingIds) },
          isActive: true,
        }).select('_id name email role isHod department departmentIds isCompanyAccount isCompanyOwner');

        missingMembers.forEach((u) => {
          performanceData.push({
            _id: u._id,
            userId: u._id,
            name: u.name,
            email: u.email,
            role: u.role,
            isHod: Boolean(u.isHod),
            department: u.department,
            departmentIds: u.departmentIds,
            isCompanyAccount: Boolean(u.isCompanyAccount),
            isCompanyOwner: Boolean(u.isCompanyOwner),
            totalAssigned: 0,
            totalDone: 0,
            onTime: 0,
            delayed: 0,
            pending: 0,
            cancelled: 0,
            completionRate: 0,
            onTimeRate: 0,
          });
        });
      } catch (e) {
        console.warn('Error appending missing department members to performance report:', e.message);
      }
    }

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

    const targetComp = user?.role === 'super_admin' ? (req.companyId || req.query.companyId) : null;
    const rbacFilter = await rbacService.getAuthorizedUserFilter(user, targetComp);
    const userFilter = { ...rbacFilter, isActive: true };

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
