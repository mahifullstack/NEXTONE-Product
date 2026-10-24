// Date and Weekly Off Validation Engine
// Strict JavaScript only

import { HOLIDAY_LIST, OVERALL_WEEKLY_OFF, MEMBER_WEEKLY_OFFS } from '../data/holidays.js';

export const DAYS_OF_WEEK = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
];

/**
 * Checks if a date string matches a corporate holiday
 */
export function isHoliday(dateString, holidays = HOLIDAY_LIST) {
  if (!dateString) return null;
  const list = holidays || HOLIDAY_LIST;
  return list.find((h) => h.date === dateString) || null;
}

/**
 * Checks if a date falls on the overall weekly off (supports single or multiple days, e.g. Sat & Sun)
 */
export function isOverallWeeklyOff(dateString, overallOff = OVERALL_WEEKLY_OFF) {
  if (!dateString) return false;
  try {
    const d = new Date(dateString + 'T00:00:00');
    const day = DAYS_OF_WEEK[d.getDay()];
    const offs = Array.isArray(overallOff) ? overallOff : [overallOff || 'Sunday'];
    return offs.some((o) => o && String(o).toLowerCase() === day.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * Checks if a date falls on a member's designated weekly off
 */
export function isMemberWeeklyOff(dateString, memberOffs = []) {
  if (!dateString) return false;
  try {
    const d = new Date(dateString + 'T00:00:00');
    const day = DAYS_OF_WEEK[d.getDay()];
    const offs = Array.isArray(memberOffs) ? memberOffs : [memberOffs];
    return offs.some(o => o && o.toLowerCase() === day.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * Validates a given task date against:
 * 1. Holiday List
 * 2. Overall Weekly Off (e.g., Sunday or Saturday & Sunday)
 * 3. Member-Specific Weekly Off (e.g., Saturday for Rahul)
 */
export function validateTaskDate(
  dateString,
  holidaysOrAssigneeId,
  overallOffOrAssigneeName,
  memberOffs,
  assigneeName
) {
  if (!dateString) {
    return { isValid: false, reason: 'Date is required', type: 'empty' };
  }

  // Parse YYYY-MM-DD
  const dateObj = new Date(dateString + 'T00:00:00');
  if (isNaN(dateObj.getTime())) {
    return { isValid: false, reason: 'Invalid date format', type: 'invalid' };
  }

  const dayOfWeek = DAYS_OF_WEEK[dateObj.getDay()];

  // Resolve holidays list
  let holidayList = HOLIDAY_LIST;
  if (Array.isArray(holidaysOrAssigneeId)) {
    holidayList = holidaysOrAssigneeId;
  }

  // 1. Check Holiday List
  const matchedHoliday = holidayList.find((h) => h.date === dateString);
  if (matchedHoliday) {
    return {
      isValid: false,
      type: 'holiday',
      holiday: matchedHoliday,
      reason: `${dateString} is a corporate holiday — ${matchedHoliday.name}.`,
      message: `${matchedHoliday.name} (${matchedHoliday.type || 'Corporate Off'})`
    };
  }

  // Helper to safely extract day string
  const toDayString = (val) => {
    if (!val) return '';
    if (typeof val === 'string') return val.trim();
    if (Array.isArray(val)) {
      const flat = val.flat(Infinity);
      return flat.length > 0 ? toDayString(flat[0]) : '';
    }
    if (typeof val === 'number') return DAYS_OF_WEEK[val] || '';
    if (typeof val === 'object' && val !== null) return toDayString(val.day || val.name || val.dayName || '');
    return String(val).trim();
  };

  // 2. Check Overall Weekly Off (supports up to 2 days, e.g. Saturday & Sunday)
  let rawOverallList = [];
  if (Array.isArray(overallOffOrAssigneeName)) {
    rawOverallList = overallOffOrAssigneeName.map(toDayString).filter(Boolean);
  } else if (overallOffOrAssigneeName) {
    rawOverallList = [toDayString(overallOffOrAssigneeName) || OVERALL_WEEKLY_OFF];
  } else {
    rawOverallList = [OVERALL_WEEKLY_OFF];
  }

  const isOverallOff = rawOverallList.some(
    (off) => off && off.toLowerCase() === dayOfWeek.toLowerCase()
  );

  if (isOverallOff) {
    return {
      isValid: false,
      type: 'overall_weekly_off',
      dayOfWeek,
      reason: `${dayOfWeek} is configured as a corporate weekly off. Tasks cannot be scheduled on this date.`,
      message: `${dayOfWeek} is an organization-wide non-working day.`
    };
  }

  // 3. Check Member-Specific Weekly Off
  if (memberOffs) {
    const rawOffs = Array.isArray(memberOffs) ? memberOffs.flat(Infinity) : [memberOffs];
    const cleanOffs = rawOffs.map(toDayString).filter(Boolean);
    const isMemberOff = cleanOffs.some(
      (off) => off.toLowerCase() === dayOfWeek.toLowerCase()
    );
    if (isMemberOff) {
      const name = typeof assigneeName === 'string' && assigneeName
        ? assigneeName
        : (typeof overallOffOrAssigneeName === 'string' ? overallOffOrAssigneeName : 'Assigned Member');
      return {
        isValid: false,
        type: 'member_weekly_off',
        dayOfWeek,
        assigneeName: name,
        reason: `${dayOfWeek} is a rostered weekly off for ${name}.`,
        message: `${name} is scheduled off on ${dayOfWeek}s.`
      };
    }
  }

  // Valid date
  return {
    isValid: true,
    dayOfWeek,
    reason: 'Selected date is valid and available for scheduling.',
    type: 'valid'
  };
}

/**
 * Finds the earliest next working day (skipping holidays and weekly offs)
 */
export function getNextWorkingDay(
  dateString,
  holidays = [],
  overallOff = 'Sunday',
  memberOffs = [],
  assigneeName = 'Member'
) {
  if (!dateString) return '';
  const cur = new Date(dateString + 'T00:00:00');
  if (isNaN(cur.getTime())) return '';
  
  for (let i = 1; i <= 14; i++) {
    cur.setDate(cur.getDate() + 1);
    const yyyy = cur.getFullYear();
    const mm = String(cur.getMonth() + 1).padStart(2, '0');
    const dd = String(cur.getDate()).padStart(2, '0');
    const candidate = `${yyyy}-${mm}-${dd}`;
    const validation = validateTaskDate(candidate, holidays, overallOff, memberOffs, assigneeName);
    if (validation.isValid) {
      return candidate;
    }
  }
  return '';
}

/**
 * Evaluates whether a date falls on an off-day based on 1st to 6th occurrence in the calendar month:
 * - First-Off -> 1st occurrence of weekday in that month (e.g. 1st Saturday)
 * - Second-Off -> 2nd occurrence of weekday in that month (e.g. 2nd Saturday)
 * - Third-Off -> 3rd occurrence of weekday in that month
 * - Fourth-Off -> 4th occurrence of weekday in that month
 * - Fifth-Off -> 5th occurrence of weekday in that month
 * - Sixth-Off -> 6th occurrence of weekday in that month
 * If all 6 slots are set to Sunday, every Sunday of the month is an off day.
 */
export function isNthWeekdayOff(dateInput, offSlots = {}) {
  if (!dateInput || !offSlots) return false;
  const d = typeof dateInput === 'string'
    ? new Date(dateInput.includes('T') ? dateInput : dateInput + 'T00:00:00')
    : dateInput;
  if (isNaN(d.getTime())) return false;

  const dayName = DAYS_OF_WEEK[d.getDay()]; // 'Sunday'...'Saturday'
  const dayOfMonth = d.getDate(); // 1...31
  const nth = Math.ceil(dayOfMonth / 7); // 1, 2, 3, 4, 5 (or 6)

  const slotMap = {
    1: offSlots.first_off,
    2: offSlots.second_off,
    3: offSlots.third_off,
    4: offSlots.fourth_off,
    5: offSlots.fifth_off,
    6: offSlots.sixth_off,
  };

  const configuredDayForThisOccurrence = slotMap[nth];
  if (!configuredDayForThisOccurrence) return false;

  return configuredDayForThisOccurrence.trim().toLowerCase() === dayName.toLowerCase();
}

