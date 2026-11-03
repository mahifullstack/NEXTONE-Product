const HolidayCalendar = require('../models/Holiday');
const HolidayReminder = require('../models/HolidayReminder');

/**
 * @desc    Create a new Holiday (supports ONE_TIME and FIXED_YEARLY)
 * @route   POST /api/holidays
 * @access  Private (Admin)
 */
const createHoliday = async (req, res, next) => {
  try {
    const {
      holidayDate,
      date,
      holidayName,
      holidayType,
      scope,
      applicableUsers,
      taskRule,
      description,
      occasion,
    } = req.body;

    const rawDate = holidayDate || date;
    if (!rawDate) {
      return res.status(400).json({
        success: false,
        message: 'Holiday date is required',
      });
    }

    if (!holidayName || !holidayName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Holiday name is required',
      });
    }

    const hDate = new Date(rawDate);
    if (isNaN(hDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid holiday date format',
      });
    }

    const normalizedType = holidayType
      ? String(holidayType).trim().toUpperCase()
      : 'ONE_TIME';

    if (!['ONE_TIME', 'FIXED_YEARLY'].includes(normalizedType)) {
      return res.status(400).json({
        success: false,
        message: 'Holiday type must be either ONE_TIME or FIXED_YEARLY',
      });
    }

    const month = hDate.getMonth() + 1;
    const day = hDate.getDate();
    const effectiveScope = scope || 'organization';

    // Duplicate prevention for FIXED_YEARLY holidays (by month & day OR by name)
    if (normalizedType === 'FIXED_YEARLY') {
      const duplicateQuery = {
        holidayType: 'FIXED_YEARLY',
        scope: effectiveScope,
        $or: [
          { month, day },
          { holidayName: { $regex: new RegExp(`^${holidayName.trim()}$`, 'i') } },
        ],
      };

      const existingFixed = await HolidayCalendar.findOne(duplicateQuery);
      if (existingFixed) {
        return res.status(400).json({
          success: false,
          message: `A fixed yearly holiday on this date (${day}/${month}) or with this name ("${existingFixed.holidayName}") already exists. Duplicate fixed yearly holidays are not permitted.`,
        });
      }
    }

    const holiday = await HolidayCalendar.create({
      holidayDate: hDate,
      holidayName: holidayName.trim(),
      holidayType: normalizedType,
      month,
      day,
      description: (description || occasion || '').trim(),
      scope: effectiveScope,
      applicableUsers: effectiveScope === 'specific_users' ? applicableUsers : [],
      taskRule: taskRule || 'move_to_next_working_day',
      company: req.companyId || req.user?.company || req.body.companyId || null,
    });

    res.status(201).json({
      success: true,
      message: 'Holiday created successfully',
      data: holiday,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all holidays (auto-includes recurring FIXED_YEARLY holidays for requested year)
 * @route   GET /api/holidays
 * @access  Private
 */
const getHolidays = async (req, res, next) => {
  try {
    const { year, month, scope, holidayType } = req.query;
    const effectiveScope = scope || null;
    const filterType = holidayType ? String(holidayType).trim().toUpperCase() : null;
    const targetComp = req.companyId || req.user?.company || req.query.companyId || null;

    // Case 1: Querying for a specific year (e.g. ?year=2027)
    if (year) {
      const yearNum = parseInt(year, 10);
      const monthNum = month ? parseInt(month, 10) : null;

      const results = [];

      // 1. Fetch ONE_TIME holidays within that year/month
      if (!filterType || filterType === 'ONE_TIME') {
        const start = new Date(yearNum, monthNum ? monthNum - 1 : 0, 1, 0, 0, 0, 0);
        const end = new Date(yearNum, monthNum ? monthNum : 12, 0, 23, 59, 59, 999);

        const oneTimeQuery = {
          holidayDate: { $gte: start, $lte: end },
          holidayType: { $ne: 'FIXED_YEARLY' },
        };
        if (effectiveScope) oneTimeQuery.scope = effectiveScope;
        if (targetComp) {
          oneTimeQuery.$or = [{ company: targetComp }, { company: null }];
        }

        const oneTimeHolidays = await HolidayCalendar.find(oneTimeQuery)
          .populate('applicableUsers', 'name email role')
          .lean();

        results.push(...oneTimeHolidays);
      }

      // 2. Fetch all FIXED_YEARLY holidays and project them into the requested year
      if (!filterType || filterType === 'FIXED_YEARLY') {
        const fixedQuery = {
          holidayType: 'FIXED_YEARLY',
        };
        if (effectiveScope) fixedQuery.scope = effectiveScope;
        if (monthNum) fixedQuery.month = monthNum;
        if (targetComp) {
          fixedQuery.$or = [{ company: targetComp }, { company: null }];
        }

        const fixedHolidays = await HolidayCalendar.find(fixedQuery)
          .populate('applicableUsers', 'name email role')
          .lean();

        // Project FIXED_YEARLY holidays into the requested year
        for (const h of fixedHolidays) {
          const hMonth = h.month || new Date(h.holidayDate).getMonth() + 1;
          const hDay = h.day || new Date(h.holidayDate).getDate();
          const projectedDate = new Date(yearNum, hMonth - 1, hDay, 0, 0, 0, 0);

          results.push({
            ...h,
            holidayDate: projectedDate,
            isRecurringInstance: true,
            recurringYear: yearNum,
          });
        }
      }

      // Sort combined holidays by holidayDate ascending
      results.sort((a, b) => new Date(a.holidayDate).getTime() - new Date(b.holidayDate).getTime());

      return res.json({
        success: true,
        count: results.length,
        year: yearNum,
        data: results,
      });
    }

    // Case 2: General query without year (returns raw holiday records)
    const query = {};
    if (effectiveScope) query.scope = effectiveScope;
    if (filterType) query.holidayType = filterType;
    if (targetComp) {
      query.$or = [{ company: targetComp }, { company: null }];
    }

    const holidays = await HolidayCalendar.find(query)
      .populate('applicableUsers', 'name email role')
      .sort({ holidayDate: 1 });

    res.json({
      success: true,
      count: holidays.length,
      data: holidays,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get holiday by ID
 * @route   GET /api/holidays/:id
 * @access  Private
 */
const getHolidayById = async (req, res, next) => {
  try {
    const holiday = await HolidayCalendar.findById(req.params.id).populate(
      'applicableUsers',
      'name email role'
    );

    if (!holiday) {
      return res.status(404).json({
        success: false,
        message: 'Holiday not found',
      });
    }

    res.json({
      success: true,
      data: holiday,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update holiday (Admin only)
 * @route   PUT /api/holidays/:id
 * @access  Private (Admin)
 */
const updateHoliday = async (req, res, next) => {
  try {
    const holiday = await HolidayCalendar.findById(req.params.id);
    if (!holiday) {
      return res.status(404).json({
        success: false,
        message: 'Holiday not found',
      });
    }

    const {
      holidayDate,
      date,
      holidayName,
      holidayType,
      scope,
      applicableUsers,
      taskRule,
      description,
      occasion,
    } = req.body;

    const updatedType = holidayType
      ? String(holidayType).trim().toUpperCase()
      : holiday.holidayType;

    let updatedDate = holiday.holidayDate;
    if (holidayDate || date) {
      updatedDate = new Date(holidayDate || date);
    }

    const updatedMonth = updatedDate.getMonth() + 1;
    const updatedDay = updatedDate.getDate();
    const updatedName = holidayName ? holidayName.trim() : holiday.holidayName;
    const updatedScope = scope || holiday.scope;

    // Check duplicate if updating/keeping as FIXED_YEARLY
    if (updatedType === 'FIXED_YEARLY') {
      const duplicateQuery = {
        _id: { $ne: holiday._id },
        holidayType: 'FIXED_YEARLY',
        scope: updatedScope,
        $or: [
          { month: updatedMonth, day: updatedDay },
          { holidayName: { $regex: new RegExp(`^${updatedName}$`, 'i') } },
        ],
      };

      const existingFixed = await HolidayCalendar.findOne(duplicateQuery);
      if (existingFixed) {
        return res.status(400).json({
          success: false,
          message: `A fixed yearly holiday on this date (${updatedDay}/${updatedMonth}) or with this name ("${existingFixed.holidayName}") already exists. Duplicate fixed yearly holidays are not permitted.`,
        });
      }
    }

    holiday.holidayName = updatedName;
    holiday.holidayType = updatedType;
    holiday.holidayDate = updatedDate;
    holiday.month = updatedMonth;
    holiday.day = updatedDay;
    if (description !== undefined || occasion !== undefined) {
      holiday.description = (description || occasion || '').trim();
    }
    if (scope) holiday.scope = updatedScope;
    if (applicableUsers !== undefined) {
      holiday.applicableUsers = updatedScope === 'specific_users' ? applicableUsers : [];
    }
    if (taskRule) holiday.taskRule = taskRule;

    await holiday.save();

    res.json({
      success: true,
      message: 'Holiday updated successfully',
      data: holiday,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete holiday (Admin only)
 * @route   DELETE /api/holidays/:id
 * @access  Private (Admin)
 */
const deleteHoliday = async (req, res, next) => {
  try {
    const holiday = await HolidayCalendar.findById(req.params.id);

    if (!holiday) {
      return res.status(404).json({
        success: false,
        message: 'Holiday not found',
      });
    }

    await holiday.deleteOne();

    res.json({
      success: true,
      message: 'Holiday deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Check Annual Holiday Planning Reminder Status (December last-week popup)
 * @route   GET /api/holidays/reminder/status
 * @access  Private
 */
const getHolidayReminderStatus = async (req, res, next) => {
  try {
    // Allow simulateDate parameter for testing / simulation (e.g. ?simulateDate=2026-12-28)
    const checkDate = req.query.simulateDate
      ? new Date(req.query.simulateDate)
      : new Date();

    const currentMonth = checkDate.getMonth(); // 0-indexed: 11 is December
    const currentDay = checkDate.getDate(); // 1 - 31
    const currentYear = checkDate.getFullYear();
    const upcomingYear = currentYear + 1;

    // Requirement: During the last week of December every year (Dec 25 to Dec 31)
    const isLastWeekOfDecember = currentMonth === 11 && currentDay >= 25 && currentDay <= 31;

    let shouldShow = false;
    let reason = '';

    if (!isLastWeekOfDecember) {
      shouldShow = false;
      reason = 'Reminder only triggers during the last week of December (Dec 25 - Dec 31).';
    } else {
      // Check if user has already dismissed the popup for today
      const userId = req.user?._id;
      if (userId) {
        const activeDismissal = await HolidayReminder.findOne({
          userId,
          year: upcomingYear,
          dismissedUntil: { $gt: checkDate },
        });

        if (activeDismissal) {
          shouldShow = false;
          reason = 'Reminder was already dismissed for today.';
        } else {
          shouldShow = true;
          reason = 'Annual holiday planning period is active.';
        }
      } else {
        shouldShow = true;
        reason = 'Annual holiday planning period is active.';
      }
    }

    const popupContent = {
      title: 'Set Your Holidays',
      message: "It's time to set holidays for the upcoming year.",
      currentYear,
      upcomingYear,
      buttons: [
        {
          action: 'CREATE_TODAY',
          label: 'Create Today',
          targetYear: upcomingYear,
          targetUrl: `/api/holidays?year=${upcomingYear}`,
        },
        {
          action: 'LATER',
          label: 'Later',
        },
      ],
    };

    res.json({
      success: true,
      shouldShow,
      reason,
      currentYear,
      upcomingYear,
      popup: shouldShow ? popupContent : null,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Handle Annual Holiday Reminder Action ("Create Today" or "Later")
 * @route   POST /api/holidays/reminder/action
 * @access  Private
 */
const handleHolidayReminderAction = async (req, res, next) => {
  try {
    const { action, targetYear, simulateDate } = req.body;
    const checkDate = simulateDate ? new Date(simulateDate) : new Date();
    const normalizedAction = action ? String(action).trim().toUpperCase() : 'LATER';

    const currentYear = checkDate.getFullYear();
    const upcomingYear = targetYear ? parseInt(targetYear, 10) : currentYear + 1;

    if (normalizedAction === 'LATER') {
      // End of today (23:59:59.999) dismissal so it doesn't repeatedly appear today
      const endOfToday = new Date(
        checkDate.getFullYear(),
        checkDate.getMonth(),
        checkDate.getDate(),
        23,
        59,
        59,
        999
      );

      await HolidayReminder.findOneAndUpdate(
        { userId: req.user._id, year: upcomingYear },
        {
          action: 'LATER',
          dismissedAt: checkDate,
          dismissedUntil: endOfToday,
        },
        { upsert: true, new: true }
      );

      return res.json({
        success: true,
        message: 'Holiday reminder dismissed for today. Popup will not appear again today.',
        action: 'LATER',
        shouldShow: false,
        dismissedUntil: endOfToday,
      });
    }

    if (normalizedAction === 'CREATE_TODAY') {
      return res.json({
        success: true,
        message: `Opening holiday management for upcoming year ${upcomingYear}.`,
        action: 'CREATE_TODAY',
        targetYear: upcomingYear,
        targetUrl: `/api/holidays?year=${upcomingYear}`,
        shouldShow: false,
      });
    }

    return res.status(400).json({
      success: false,
      message: 'Invalid action. Supported actions are CREATE_TODAY or LATER.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createHoliday,
  getHolidays,
  getHolidayById,
  updateHoliday,
  deleteHoliday,
  getHolidayReminderStatus,
  handleHolidayReminderAction,
};
