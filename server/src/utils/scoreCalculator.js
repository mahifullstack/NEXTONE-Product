const TaskSettings = require('../models/TaskSettings');

/**
 * Default weights configuration for Doer Score
 * Easily customizable or overrideable
 */
const DEFAULT_WEIGHTS = {
  onTimeWeight: 100,      // Points for on-time tasks (100)
  delayedWeight: 50,      // Points for delayed tasks (50)
  pendingPenalty: 0,      // Incomplete tasks get 0 points
};

/**
 * Calculates Doer Score based on task metrics
 *
 * Formula:
 * - When totalAssigned > 0:
 *   Base Score = ((doneOnTime * onTimeWeight) + (doneDelayed * delayedWeight) - (pending * pendingPenalty)) / (totalAssigned * onTimeWeight) * 100
 *   Clamped between 0 and 100
 * - When totalAssigned === 0:
 *   Score is 0 (or N/A)
 *
 * @param {Object} metrics
 * @param {number} metrics.totalAssigned
 * @param {number} metrics.totalDone
 * @param {number} metrics.doneOnTime
 * @param {number} metrics.doneDelayed
 * @param {number} metrics.pending
 * @param {Object} [customWeights] - Optional custom weights
 * @returns {Object} { finalScore: number, completionRate: number, onTimeRate: number, breakdown: object }
 */
const calculateDoerScore = (metrics, customWeights = {}) => {
  const {
    totalAssigned = 0,
    totalDone = 0,
    doneOnTime = 0,
    doneDelayed = 0,
    pending = 0,
  } = metrics;

  const weights = {
    ...DEFAULT_WEIGHTS,
    ...customWeights,
  };

  if (totalAssigned <= 0) {
    return {
      finalScore: 0,
      completionRate: 0,
      onTimeRate: 0,
      breakdown: {
        totalAssigned,
        totalDone,
        doneOnTime,
        doneDelayed,
        pending,
        weights,
      },
    };
  }

  // Calculate points: On-Time = 100, Delayed = 50, Incomplete = 0
  const onTimePoints = doneOnTime * weights.onTimeWeight;
  const delayedPoints = doneDelayed * weights.delayedWeight;
  const earnedPoints = onTimePoints + delayedPoints;
  const maxPossiblePoints = totalAssigned * weights.onTimeWeight;

  // Strict 3-value Doer Score: 100, 50, or 0
  let finalScore = 0;
  if (totalDone > 0) {
    if (doneDelayed === 0) {
      // Sabhi completed tasks time par ya time se pehle kiye -> 100
      finalScore = 100;
    } else {
      // Agar delay me tasks complete kiye -> 50
      finalScore = 50;
    }
  } else {
    // Task complete hi nahi kiya -> 0
    finalScore = 0;
  }

  const completionRate = Math.round((totalDone / totalAssigned) * 100 * 100) / 100;
  const onTimeRate = totalDone > 0 ? Math.round((doneOnTime / totalDone) * 100 * 100) / 100 : 0;

  return {
    finalScore,
    completionRate,
    onTimeRate,
    breakdown: {
      totalAssigned,
      totalDone,
      doneOnTime,
      doneDelayed,
      pending,
      earnedPoints,
      maxPossiblePoints,
      weights,
    },
  };
};

/**
 * Loads weights from TaskSettings database document or falls back to default
 */
const getActiveScoreWeights = async () => {
  try {
    const settings = await TaskSettings.findOne();
    const formula = settings?.scoreFormula || settings?.doerScoreWeights;
    if (formula) {
      return {
        onTimeWeight: formula.onTimeWeight !== undefined ? formula.onTimeWeight : DEFAULT_WEIGHTS.onTimeWeight,
        delayedWeight: formula.delayedWeight !== undefined ? formula.delayedWeight : DEFAULT_WEIGHTS.delayedWeight,
        pendingPenalty: formula.pendingPenalty !== undefined ? formula.pendingPenalty : DEFAULT_WEIGHTS.pendingPenalty,
      };
    }
  } catch (error) {
    console.error('Error fetching task settings for weights:', error.message);
  }
  return DEFAULT_WEIGHTS;
};

module.exports = {
  calculateDoerScore,
  getActiveScoreWeights,
  DEFAULT_WEIGHTS,
};
