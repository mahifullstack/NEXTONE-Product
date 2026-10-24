const WeeklyOff = require('../models/WeeklyOff');
const HolidayCalendar = require('../models/Holiday');

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const mongoose = require('mongoose');

/**
 * Loads organization weekly off days and holiday calendar records.
 */
const getCalendarRules = async () => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return { offDays: ['Sunday'], holidays: [] };
    }

    const weeklyOffDoc = await WeeklyOff.findOne({ scope: 'organization' }).lean();
    const offDays = weeklyOffDoc?.offDays && weeklyOffDoc.offDays.length > 0
      ? weeklyOffDoc.offDays
      : ['Sunday'];

    const holidays = await HolidayCalendar.find({ scope: 'organization' }).lean();

    return { offDays, holidays };
  } catch (err) {
    console.error('Error loading working days calendar rules:', err);
    return { offDays: ['Sunday'], holidays: [] };
  }
};


/**
 * Checks if a given Date is an eligible working day.
 */
const isEligibleWorkingDay = (date, offDays = ['Sunday'], holidays = []) => {
  const d = new Date(date);
  if (isNaN(d.getTime())) return false;

  const normalizedOffDays = (Array.isArray(offDays) ? offDays : ['Sunday'])
    .map((x) => (typeof x === 'string' ? x : x?.day || ''))
    .filter(Boolean);

  const dayOfWeek = DAY_NAMES[d.getDay()];
  if (normalizedOffDays.includes(dayOfWeek)) {
    return false;
  }

  const dYear = d.getFullYear();
  const dMonth = d.getMonth() + 1;
  const dDate = d.getDate();
  const dateStr = `${dYear}-${String(dMonth).padStart(2, '0')}-${String(dDate).padStart(2, '0')}`;


  for (const h of holidays) {
    if (h.holidayType === 'FIXED_YEARLY') {
      if (h.month === dMonth && h.day === dDate) {
        return false;
      }
    } else if (h.holidayDate) {
      const hd = new Date(h.holidayDate);
      const hStr = `${hd.getFullYear()}-${String(hd.getMonth() + 1).padStart(2, '0')}-${String(hd.getDate()).padStart(2, '0')}`;
      if (hStr === dateStr) {
        return false;
      }
    }
  }

  return true;
};

/**
 * Calculates start date by stepping backwards until the required number of working days is reached.
 * Returns { startDate, endDate, eligibleWorkingDays }
 */
const getLookbackWindow = async (targetWorkingDays = 60, endDate = new Date()) => {
  const { offDays, holidays } = await getCalendarRules();
  const targetDays = Math.max(1, parseInt(targetWorkingDays, 10) || 60);

  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  let current = new Date(end);
  let workingDaysFound = 0;
  const maxCalendarDays = Math.max(365, targetDays * 4); // Safeguard against runaway loops
  let calendarDaysIterated = 0;

  while (workingDaysFound < targetDays && calendarDaysIterated < maxCalendarDays) {
    if (isEligibleWorkingDay(current, offDays, holidays)) {
      workingDaysFound++;
      if (workingDaysFound === targetDays) {
        break;
      }
    }
    current.setDate(current.getDate() - 1);
    calendarDaysIterated++;
  }

  current.setHours(0, 0, 0, 0);

  return {
    startDate: current,
    endDate: end,
    eligibleWorkingDays: workingDaysFound,
  };
};

/**
 * Counts the exact number of working days between two dates.
 */
const countWorkingDaysBetween = async (startDate, endDate) => {
  const { offDays, holidays } = await getCalendarRules();
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  if (start > end) return 0;

  let count = 0;
  const cur = new Date(start);
  while (cur <= end) {
    if (isEligibleWorkingDay(cur, offDays, holidays)) {
      count++;
    }
    cur.setDate(cur.getDate() + 1);
  }

  return count;
};

module.exports = {
  getCalendarRules,
  isEligibleWorkingDay,
  getLookbackWindow,
  countWorkingDaysBetween,
};
