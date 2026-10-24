const Holiday = require('../models/Holiday');
const WeeklyOff = require('../models/WeeklyOff');

const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Normalizes a date to start of day (midnight UTC / local)
 */
const normalizeDate = (date) => {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

/**
 * Check if a specific date is a working day for a user
 * Checks both HolidayCalendar and WeeklyOff collections
 * @param {Date|string} date
 * @param {string|ObjectId} userId
 * @returns {Promise<{ isWorking: boolean, reason?: string, details?: any, taskRule?: string }>}
 */
const isWorkingDay = async (date, userId = null) => {
  const checkDate = new Date(date);
  const startOfDay = new Date(checkDate.getFullYear(), checkDate.getMonth(), checkDate.getDate(), 0, 0, 0, 0);
  const endOfDay = new Date(checkDate.getFullYear(), checkDate.getMonth(), checkDate.getDate(), 23, 59, 59, 999);

  // 1. Check Holidays (both ONE_TIME exact dates and FIXED_YEARLY recurring month/day)
  const targetMonth = checkDate.getMonth() + 1;
  const targetDay = checkDate.getDate();

  const scopeCondition = [
    { scope: 'organization' },
    ...(userId ? [{ scope: 'specific_users', applicableUsers: userId }] : []),
  ];

  const holidayQuery = {
    $and: [
      { $or: scopeCondition },
      {
        $or: [
          // Match ONE_TIME holiday or legacy holiday on exact date
          {
            holidayDate: { $gte: startOfDay, $lte: endOfDay },
            holidayType: { $ne: 'FIXED_YEARLY' },
          },
          // Match FIXED_YEARLY holiday on recurring month and day
          {
            holidayType: 'FIXED_YEARLY',
            month: targetMonth,
            day: targetDay,
          },
        ],
      },
    ],
  };

  const holiday = await Holiday.findOne(holidayQuery);
  if (holiday) {
    return {
      isWorking: false,
      reason: 'Holiday',
      details: holiday,
      taskRule: holiday.taskRule,
    };
  }

  // 2. Check Weekly Off
  const dayName = DAYS_OF_WEEK[checkDate.getDay()];

  // Check user-specific weekly off first
  if (userId) {
    const userWeeklyOff = await WeeklyOff.findOne({
      scope: 'user',
      user: userId,
    });
    if (userWeeklyOff && Array.isArray(userWeeklyOff.offDays) && userWeeklyOff.offDays.includes(dayName)) {
      return {
        isWorking: false,
        reason: 'WeeklyOff',
        details: userWeeklyOff,
      };
    }
  }

  // Check organization weekly off
  const orgWeeklyOff = await WeeklyOff.findOne({ scope: 'organization' });
  if (orgWeeklyOff && Array.isArray(orgWeeklyOff.offDays) && orgWeeklyOff.offDays.includes(dayName)) {
    return {
      isWorking: false,
      reason: 'WeeklyOff',
      details: orgWeeklyOff,
    };
  }

  // Default: if no record exists, Sunday is considered off
  if (!orgWeeklyOff && dayName === 'Sunday') {
    return {
      isWorking: false,
      reason: 'WeeklyOff (Default Sunday)',
      details: null,
    };
  }

  return { isWorking: true };
};

/**
 * Finds the next working day starting from a given date
 * @param {Date|string} fromDate
 * @param {string|ObjectId} userId
 * @param {number} maxLookaheadDays
 * @returns {Promise<Date>}
 */
const getNextWorkingDay = async (fromDate, userId = null, maxLookaheadDays = 30) => {
  let currentDate = new Date(fromDate);

  for (let i = 0; i < maxLookaheadDays; i++) {
    const check = await isWorkingDay(currentDate, userId);
    if (check.isWorking) {
      return currentDate;
    }
    // Increment by 1 day
    currentDate.setDate(currentDate.getDate() + 1);
  }

  // Fallback if no working day found within lookahead
  return currentDate;
};

/**
 * Adjusts a target date according to holiday/weekly off rules
 * @param {Date|string} date
 * @param {string|ObjectId} userId
 * @param {string} taskRule - "move_to_next_working_day", "remain", or "revise_as_configured"
 * @returns {Promise<Date>}
 */
const adjustDateForWorkingRules = async (date, userId = null, taskRule = 'move_to_next_working_day') => {
  const targetDate = new Date(date);
  const check = await isWorkingDay(targetDate, userId);

  if (check.isWorking) {
    return targetDate;
  }

  const effectiveRule = check.taskRule || taskRule;

  if (effectiveRule === 'move_to_next_working_day' || effectiveRule === 'Move to Next Working Day') {
    return await getNextWorkingDay(targetDate, userId);
  }

  // remain or custom rule default
  return targetDate;
};

/**
 * Normalizes a dueDate:
 * - If only Date is provided (e.g. "2026-09-10" or "10-09-2026"): defaults to 11:59:59.999 PM (23:59:59.999)
 * - If user explicitly provides custom time (e.g. "2026-09-10T17:00:00" or "10-09-2026 05:00 PM"): preserves custom time!
 */
const parseDueDateToEndOfDay = (input) => {
  if (!input) return null;
  let d;
  if (typeof input === 'string') {
    const trimmed = input.trim();
    const hasTime = /[T\s]\d{1,2}:\d{2}/.test(trimmed);

    // Check if DD-MM-YYYY format
    const ddmmyyyy = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(.*)$/);
    if (ddmmyyyy) {
      const day = parseInt(ddmmyyyy[1], 10);
      const month = parseInt(ddmmyyyy[2], 10) - 1;
      const year = parseInt(ddmmyyyy[3], 10);
      const timePart = (ddmmyyyy[4] || '').trim();

      if (timePart) {
        // User provided custom time
        d = new Date(`${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')} ${timePart}`);
        if (isNaN(d.getTime())) {
          d = new Date(year, month, day, 23, 59, 59, 999);
        }
      } else {
        // Default to end of day 11:59:59 PM
        d = new Date(year, month, day, 23, 59, 59, 999);
      }
    } else {
      d = new Date(trimmed);
      if (!hasTime && !isNaN(d.getTime())) {
        // Date only string -> default to 11:59:59 PM
        d.setHours(23, 59, 59, 999);
      }
    }
  } else if (input instanceof Date) {
    d = new Date(input);
  } else {
    d = new Date(input);
  }
  return isNaN(d.getTime()) ? null : d;
};

module.exports = {
  isWorkingDay,
  getNextWorkingDay,
  adjustDateForWorkingRules,
  normalizeDate,
  parseDueDateToEndOfDay,
  DAYS_OF_WEEK,
};
