// Score computation and SLA delta calculation
// Strict JavaScript only

import { SCORE_CONFIG } from '../data/scoreConfig.js';

export function calculateScoreChange(actionType) {
  switch (actionType) {
    case 'onTime':
    case 'Completed On Time':
      return SCORE_CONFIG.onTime; // +10
    case 'late':
    case 'Completed Late':
      return SCORE_CONFIG.late; // -5
    case 'delayed':
    case 'Delayed':
      return SCORE_CONFIG.delayed; // -10
    case 'missed':
    case 'Missed':
      return SCORE_CONFIG.missed; // -15
    default:
      return 0;
  }
}

export const calculateScoreDelta = calculateScoreChange;

export function formatScore(score) {
  const num = Number(score) || 0;
  return num > 0 ? `+${num}` : `${num}`;
}

export const formatScoreBadge = formatScore;

export function getScoreConfig(status) {
  switch (status) {
    case 'onTime':
      return { label: 'On Time (+10)', points: SCORE_CONFIG.onTime, color: 'emerald' };
    case 'late':
      return { label: 'Late 1-2 Days (-5)', points: SCORE_CONFIG.late, color: 'amber' };
    case 'delayed':
      return { label: 'Delayed >2 Days (-10)', points: SCORE_CONFIG.delayed, color: 'orange' };
    case 'missed':
      return { label: 'Missed Deadline (-15)', points: SCORE_CONFIG.missed, color: 'rose' };
    default:
      return { label: 'Pending SLA', points: 0, color: 'slate' };
  }
}

export function getPerformanceTier(score) {
  const num = Number(score) || 0;
  if (num >= 80 || num === 0) return 'Elite Performer';
  if (num >= 50 || (num < 0 && num >= -15)) return 'Proficient';
  if (num >= 0  || (num < -15 && num >= -30)) return 'Needs Improvement';
  return 'Critical Deficit';
}

/**
 * Determines if a completed task was completed delayed.
 * Checks explicit flags and completion date vs due date.
 */
export function isTaskCompletedDelayed(task) {
  if (!task) return false;
  const status = (task.status || '').toLowerCase();
  if (status !== 'completed') return false;

  // 1. Explicit boolean or status flags
  if (task.isOnTime === false || task.isDelayed === true || task.isLate === true) return true;
  if (task.scoreStatus === 'delayed' || task.scoreStatus === 'late') return true;

  // 2. Check completion date vs due date
  const compDateStr = task.completionDate || task.completedAt || task.updatedAt;
  const dueDateStr = task.dueDate;
  if (compDateStr && dueDateStr) {
    try {
      const comp = new Date(compDateStr);
      const due = new Date(dueDateStr);
      if (!isNaN(comp.getTime()) && !isNaN(due.getTime())) {
        return comp.toISOString().slice(0, 10) > due.toISOString().slice(0, 10);
      }
    } catch {
      // ignore parse error
    }
  }

  return false;
}

/**
 * Determines if a task was completed on time
 */
export function isTaskCompletedOnTime(task) {
  if (!task) return false;
  const status = (task.status || '').toLowerCase();
  if (status !== 'completed') return false;
  return !isTaskCompletedDelayed(task);
}

/**
 * Calculates Doer Score & Deficit Score with exact formula:
 * - On-time completed = 100% (1.0 weight)
 * - Delayed completed = 50% (0.5 weight)
 * - Incomplete / Pending = 0% (0.0 weight)
 * Example: 10 tasks, 3 on-time, 3 delayed, 4 pending
 * Earned = (3 * 1.0) + (3 * 0.5) = 4.5 pts
 * Performance Rate = (4.5 / 10) * 100 = 45%
 * Deficit Score = 45% - 100% = -55%
 */
export function calculateDoerScore(totalAssigned, onTime = 0, delayed = 0) {
  const total = Number(totalAssigned) || 0;
  const ot = Number(onTime) || 0;
  const del = Number(delayed) || 0;

  if (total <= 0) {
    return {
      totalAssigned: 0,
      totalDone: 0,
      onTime: 0,
      delayed: 0,
      pending: 0,
      earnedPoints: 0,
      performanceRate: 100,
      deficitScore: 0,
      scoreString: '0.00%',
      performanceString: '100.0%'
    };
  }

  const totalDone = ot + del;
  const pending = Math.max(0, total - totalDone);
  const earnedPoints = (ot * 1.0) + (del * 0.5);
  const performanceRate = (earnedPoints / total) * 100;
  const deficitScore = Math.min(0, Math.round((performanceRate - 100) * 100) / 100);
  const scoreString = deficitScore === 0 ? '0.00%' : (deficitScore % 1 === 0 ? `${deficitScore.toFixed(0)}%` : `${deficitScore.toFixed(2)}%`);
  const performanceString = `${performanceRate.toFixed(1)}%`;

  return {
    totalAssigned: total,
    totalDone,
    onTime: ot,
    delayed: del,
    pending,
    earnedPoints,
    performanceRate,
    deficitScore,
    scoreString,
    performanceString
  };
}

/**
 * Calculates Deficit Score string (Minus System)
 * Supports both signatures:
 *   calculateMinusScore(totalAssigned, onTime, delayed)  <-- Exact Doer Formula (e.g. 10, 3, 3 -> -55%)
 *   calculateMinusScore(totalAssigned, totalDone)        <-- Legacy fallback
 */
export function calculateMinusScore(totalAssigned, onTimeOrTotalDone = 0, delayed = undefined) {
  const total = Number(totalAssigned) || 0;
  if (total <= 0) return '0.00%';

  let earned;
  if (typeof delayed === 'undefined') {
    earned = Number(onTimeOrTotalDone) || 0;
  } else {
    earned = ((Number(onTimeOrTotalDone) || 0) * 1.0) + ((Number(delayed) || 0) * 0.5);
  }

  const rate = (earned / total) * 100;
  const deficit = Math.min(0, Math.round((rate - 100) * 100) / 100);
  return deficit === 0 ? '0.00%' : (deficit % 1 === 0 ? `${deficit.toFixed(0)}%` : `${deficit.toFixed(2)}%`);
}

/**
 * Counts and computes metrics for any array of tasks
 */
export function countTaskMetrics(tasks = []) {
  const activeTasks = tasks.filter(t => {
    const s = (t.status || '').toLowerCase();
    return s !== 'cancelled';
  });

  const totalAssigned = activeTasks.length;
  let onTime = 0;
  let delayed = 0;
  let pending = 0;

  activeTasks.forEach(t => {
    const s = (t.status || '').toLowerCase();
    if (s === 'completed') {
      if (isTaskCompletedDelayed(t)) {
        delayed++;
      } else {
        onTime++;
      }
    } else {
      pending++;
    }
  });

  return calculateDoerScore(totalAssigned, onTime, delayed);
}

export function formatMinusScore(score) {
  const num = Number(score) || 0;
  if (num === 0) return '0.00%';
  if (num > 0) {
    if (num <= 100) {
      const deficit = num - 100;
      return deficit % 1 === 0 ? `${deficit.toFixed(0)}%` : `${deficit.toFixed(2)}%`;
    }
    return `-${num.toFixed(2)}%`;
  }
  return num % 1 === 0 ? `${num.toFixed(0)}%` : `${num.toFixed(2)}%`;
}
