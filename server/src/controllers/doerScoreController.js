const mongoose = require('mongoose');
const DoerScore = require('../models/DoerScore');
const Task = require('../models/Task');
const User = require('../models/User');
const rbacService = require('../services/rbacService');
const { calculateDoerScore, getActiveScoreWeights } = require('../utils/scoreCalculator');

/**
 * Helper to get date boundaries for a period string (YYYY-MM or all_time)
 */
const getPeriodDateRange = (periodStr) => {
  if (periodStr === 'all_time') {
    return {
      startDate: new Date(0),
      endDate: new Date(2100, 0, 1),
      period: 'all_time',
    };
  }

  let year, month;
  if (periodStr && /^\d{4}-\d{2}$/.test(periodStr)) {
    const parts = periodStr.split('-');
    year = parseInt(parts[0], 10);
    month = parseInt(parts[1], 10) - 1; // 0-indexed
  } else {
    const now = new Date();
    year = now.getFullYear();
    month = now.getMonth();
  }

  const startDate = new Date(year, month, 1, 0, 0, 0, 0);
  const endDate = new Date(year, month + 1, 0, 23, 59, 59, 999);
  const formattedPeriod = `${year}-${String(month + 1).padStart(2, '0')}`;

  return { startDate, endDate, period: formattedPeriod };
};

/**
 * Computes metrics and updates DoerScore document for a specific user & period
 */
const computeUserScore = async (userId, periodStr) => {
  const { startDate, endDate, period } = getPeriodDateRange(periodStr);
  const weights = await getActiveScoreWeights();

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const taskFilter = {
    assignedTo: userObjectId,
  };

  if (period !== 'all_time') {
    taskFilter.dueDate = { $gte: startDate, $lte: endDate };
  }

  const tasks = await Task.find(taskFilter);

  const totalAssigned = tasks.length;
  let totalDone = 0;
  let doneOnTime = 0;
  let doneDelayed = 0;
  let pending = 0;

  tasks.forEach((t) => {
    if (t.status === 'completed') {
      totalDone++;
      if (t.isOnTime) {
        doneOnTime++;
      } else {
        doneDelayed++;
      }
    } else if (['pending', 'in_progress', 'delayed'].includes(t.status)) {
      pending++;
    }
  });

  const { finalScore } = calculateDoerScore(
    {
      totalAssigned,
      totalDone,             
      doneOnTime,
      doneDelayed,
      pending,
    },
    weights
  );

  const scoreDoc = await DoerScore.findOneAndUpdate(
    { user: userObjectId, period },
    {
      user: userObjectId,
      period,
      totalAssigned,
      totalDone,
      doneOnTime,
      doneDelayed,
      pending,
      scoreValue: finalScore,
      calculatedAt: new Date(),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).populate('user', 'name email role reportingManager');

  return scoreDoc;
};

/**
 * @desc    Get Doer Score for a specific user (role-restricted)
 * @route   GET /api/doer-score/:userId
 * @access  Private
 */
const getUserScore = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { period, recalculate } = req.query;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Role & Data Visibility access check
    const canView = await rbacService.canAccessUser(req.user, userId);
    if (!canView) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to view this doer score',
      });
    }

    const { period: formattedPeriod } = getPeriodDateRange(period);

    let score = await DoerScore.findOne({
      user: userId,
      period: formattedPeriod,
    }).populate('user', 'name email role reportingManager');

    if (!score || recalculate === 'true') {
      score = await computeUserScore(userId, formattedPeriod);
    }

    res.json({
      success: true,
      data: score,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get team doer scores (Sales Manager only)
 * @route   GET /api/doer-score/team
 * @access  Private (Sales Manager, Admin)
 */
const getTeamScores = async (req, res, next) => {
  try {
    const { period, recalculate } = req.query;
    const { period: formattedPeriod } = getPeriodDateRange(period);

    // Find all team members reporting to this manager
    const teamMembers = await User.find({
      reportingManager: req.user._id,
      isActive: true,
    }).select('_id name email role');

    const memberIds = teamMembers.map((m) => m._id);

    if (recalculate === 'true') {
      for (const id of memberIds) {
        await computeUserScore(id, formattedPeriod);
      }
    }

    const scores = await DoerScore.find({
      user: { $in: memberIds },
      period: formattedPeriod,
    })
      .populate('user', 'name email role reportingManager')
      .sort({ scoreValue: -1 });

    res.json({
      success: true,
      period: formattedPeriod,
      count: scores.length,
      data: scores,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get Doer Scores (Role scoped: Exec sees self, Manager sees self + subordinates, Admin sees all)
 * @route   GET /api/doer-score
 * @access  Private
 */
const getAllScores = async (req, res, next) => {
  try {
    const { period, recalculate } = req.query;
    const { period: formattedPeriod } = getPeriodDateRange(period);

    const targetComp = req.user?.role === 'super_admin' ? (req.companyId || req.query.companyId) : null;
    const rbacFilter = await rbacService.getAuthorizedUserFilter(req.user, targetComp);
    const userQuery = { ...rbacFilter, isActive: true };

    const users = await User.find(userQuery).select('_id name email role reportingManager');

    if (recalculate === 'true' && ['admin', 'sales_manager'].includes(req.user.role)) {
      for (const u of users) {
        await computeUserScore(u._id, formattedPeriod);
      }
    }

    const userIds = users.map((u) => u._id);
    const scores = await DoerScore.find({
      user: { $in: userIds },
      period: formattedPeriod,
    })
      .populate('user', 'name email role reportingManager')
      .sort({ scoreValue: -1 });

    res.json({
      success: true,
      period: formattedPeriod,
      count: scores.length,
      data: scores,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get aggregated Doer Scores for all departments (Visible to all users)
 * @route   GET /api/doer-score/departments
 * @access  Private (All authenticated users: Admin, Sales Manager, Sales Executive, User)
 */
const getDepartmentScores = async (req, res, next) => {
  try {
    const { period, fromDate, toDate } = req.query;
    const { startDate, endDate, period: formattedPeriod } = getPeriodDateRange(period);

    const Department = require('../models/Department');

    // Strict Company Scoping: Use company from super_admin header/query, or user company
    const rawTargetComp = req.user?.role === 'super_admin'
      ? (req.companyId || req.query.companyId)
      : (req.companyId || req.user?.company);

    const deptFilter = { isActive: true };
    const userFilter = { isActive: true };
    const taskQuery = { status: { $ne: 'cancelled' } };

    if (rawTargetComp && mongoose.Types.ObjectId.isValid(rawTargetComp)) {
      const compObjId = new mongoose.Types.ObjectId(rawTargetComp);
      deptFilter.$or = [{ company: compObjId }, { companyId: compObjId }];
      userFilter.$or = [{ company: compObjId }, { companyId: compObjId }];
      taskQuery.$or = [{ company: compObjId }, { companyId: compObjId }];
    }

    // 1. Fetch only official active departments belonging to the scoped company
    const departments = await Department.find(deptFilter).select('_id departmentName name departmentCode users isActive');

    // 2. Fetch active users belonging to the company
    const users = await User.find(userFilter)
      .select('_id name email role isHod department departmentIds reportingManager')
      .populate('department', 'departmentName departmentCode')
      .populate('departmentIds', 'departmentName departmentCode');

    // Build department lookup maps
    const deptMetricsMap = {};
    const deptLookupMap = {}; // key (id or lowercased name) -> official department name

    departments.forEach((d) => {
      const dName = (d.departmentName || d.name || '').trim();
      if (!dName) return;

      deptMetricsMap[dName] = {
        id: d._id,
        name: dName,
        code: d.departmentCode || '',
        memberCount: 0,
        totalTask: 0,
        totalDone: 0,
        onTime: 0,
        delayed: 0,
        pending: 0,
        revised: 0,
        earnedPoints: 0,
      };

      deptLookupMap[d._id.toString()] = dName;
      deptLookupMap[dName.toLowerCase()] = dName;
    });

    const userDeptMap = {};

    // Map company users strictly to company departments
    users.forEach((u) => {
      let matchedDeptName = null;

      // Check populated department
      if (u.department && typeof u.department === 'object') {
        const did = u.department._id ? u.department._id.toString() : '';
        const dName = (u.department.departmentName || u.department.name || '').trim().toLowerCase();
        matchedDeptName = deptLookupMap[did] || deptLookupMap[dName] || null;
      } else if (u.department) {
        const dStr = u.department.toString().trim();
        matchedDeptName = deptLookupMap[dStr] || deptLookupMap[dStr.toLowerCase()] || null;
      }

      // Check departmentIds array
      if (!matchedDeptName && Array.isArray(u.departmentIds) && u.departmentIds.length > 0) {
        for (const did of u.departmentIds) {
          const idStr = (did?._id || did)?.toString();
          const nameStr = (did?.departmentName || did?.name || '').trim().toLowerCase();
          const match = deptLookupMap[idStr] || deptLookupMap[nameStr];
          if (match) {
            matchedDeptName = match;
            break;
          }
        }
      }

      // Check if user is present in any department's users list
      if (!matchedDeptName) {
        const uStrId = u._id.toString();
        const foundInDept = departments.find((d) =>
          Array.isArray(d.users) && d.users.some((uid) => uid.toString() === uStrId)
        );
        if (foundInDept) {
          matchedDeptName = (foundInDept.departmentName || foundInDept.name || '').trim();
        }
      }

      if (matchedDeptName && deptMetricsMap[matchedDeptName]) {
        userDeptMap[u._id.toString()] = matchedDeptName;
        deptMetricsMap[matchedDeptName].memberCount++;
      }
    });

    // Date range filter for tasks
    if (fromDate || toDate) {
      taskQuery.dueDate = {};
      if (fromDate) taskQuery.dueDate.$gte = new Date(fromDate);
      if (toDate) taskQuery.dueDate.$lte = new Date(toDate);
    } else if (period && period !== 'all_time') {
      taskQuery.dueDate = { $gte: startDate, $lte: endDate };
    }

    const tasks = await Task.find(taskQuery).select('assignedTo status isOnTime department isRevised revisions');

    // Aggregate tasks strictly into company departments (never inject fake static departments)
    tasks.forEach((t) => {
      let matchedDept = null;
      if (t.department) {
        const tDept = t.department.toString().trim();
        matchedDept = deptLookupMap[tDept] || deptLookupMap[tDept.toLowerCase()] || null;
      }
      if (!matchedDept && t.assignedTo) {
        matchedDept = userDeptMap[t.assignedTo.toString()] || null;
      }

      // If the task does not belong to any official company department, skip it
      if (!matchedDept || !deptMetricsMap[matchedDept]) {
        return;
      }

      const m = deptMetricsMap[matchedDept];
      m.totalTask++;
      if (t.status === 'completed') {
        m.totalDone++;
        if (t.isOnTime) {
          m.onTime++;
          m.earnedPoints += 1.0;
        } else {
          m.delayed++;
          m.earnedPoints += 0.5;
        }
      } else {
        m.pending++;
      }
      if (t.isRevised || (Array.isArray(t.revisions) && t.revisions.length > 0)) {
        m.revised++;
      }
    });

    const result = Object.values(deptMetricsMap).map((dept) => {
      const performanceRate = dept.totalTask > 0 ? (dept.earnedPoints / dept.totalTask) * 100 : 100;
      const deficitScore = dept.totalTask > 0 ? Math.min(0, performanceRate - 100) : 0;
      const onTimeRate = dept.totalDone > 0 ? (dept.onTime / dept.totalDone) * 100 : (dept.totalTask === 0 ? 100 : 0);
      const delayedRate = dept.totalDone > 0 ? (dept.delayed / dept.totalDone) * 100 : 0;

      return {
        ...dept,
        performanceRate: Math.round(performanceRate * 10) / 10,
        score: Math.round(deficitScore * 100) / 100,
        scoreString: deficitScore === 0 ? '0.00%' : `${deficitScore.toFixed(2)}%`,
        performanceString: `${performanceRate.toFixed(1)}%`,
        onTimeRate: Math.round(onTimeRate * 10) / 10,
        delayedRate: Math.round(delayedRate * 10) / 10,
      };
    });

    res.json({
      success: true,
      period: formattedPeriod,
      count: result.length,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Recalculate Doer Scores for all users (Admin only)
 * @route   POST /api/doer-score/recalculate
 * @access  Private (Admin)
 */
const recalculateAllScores = async (req, res, next) => {
  try {
    const { period } = req.body;
    const { period: formattedPeriod } = getPeriodDateRange(period);

    const users = await User.find({ isActive: true }).select('_id');
    const results = [];

    for (const u of users) {
      const computed = await computeUserScore(u._id, formattedPeriod);
      results.push(computed);
    }

    res.json({
      success: true,
      message: `Recalculated doer scores for ${results.length} active users for period ${formattedPeriod}`,
      period: formattedPeriod,
      data: results,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUserScore,
  getTeamScores,
  getAllScores,
  getDepartmentScores,
  recalculateAllScores,
  computeUserScore,
};
