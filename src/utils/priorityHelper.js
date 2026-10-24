/**
 * Inward Challan Priority & Delivery Date Utility
 *
 * Rules per Client Documentation:
 * - Expected Delivery Date & Priority are both required in Material Receiving.
 * - Dynamic priority calculation from current/reference date to Expected Delivery Date:
 *   >= 3 days remaining  -> 🟢 LOW
 *   2 days remaining     -> 🟡 MEDIUM
 *   1 day remaining      -> 🔴 HIGH
 *   0 days (Due today)   -> 🔴 HIGH
 *   < 0 days (Overdue)   -> 🔴 HIGH / OVERDUE
 *
 * Manual Override:
 * - Users can manually change priority via dropdown (Low / Medium / High / Urgent).
 * - System automatically suggests priority when Expected Delivery Date changes.
 */

/**
 * Calculates suggested priority and days remaining based on target delivery date.
 * Uses local midnight comparisons to ensure exact calendar day differences.
 *
 * @param {string|Date} deliveryDate - Expected delivery date (YYYY-MM-DD or Date)
 * @param {string|Date} [refDate=new Date()] - Reference date, defaults to current date
 * @returns {Object} Priority metadata including priority code, days remaining, colors & labels
 */
export const calculateDeliveryPriority = (deliveryDate, refDate = new Date()) => {
  if (!deliveryDate) {
    return {
      priority: 'LOW',
      daysRemaining: null,
      label: 'Low',
      tag: '🟢 Low',
      helperText: 'Select delivery date to auto-calculate priority',
      color: '#16a34a',
      bg: '#dcfce7',
      border: '#86efac',
      isOverdue: false,
      isDueToday: false,
    };
  }

  // Parse delivery date safely
  let targetDate;
  if (typeof deliveryDate === 'string') {
    const parts = deliveryDate.split('T')[0].split('-');
    if (parts.length === 3) {
      targetDate = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    } else {
      targetDate = new Date(deliveryDate);
    }
  } else {
    targetDate = new Date(deliveryDate);
  }

  if (isNaN(targetDate.getTime())) {
    return {
      priority: 'LOW',
      daysRemaining: null,
      label: 'Low',
      tag: '🟢 Low',
      helperText: 'Invalid delivery date',
      color: '#16a34a',
      bg: '#dcfce7',
      border: '#86efac',
      isOverdue: false,
      isDueToday: false,
    };
  }

  const now = refDate ? new Date(refDate) : new Date();
  const refMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetMidnight = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());

  const diffMs = targetMidnight.getTime() - refMidnight.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays >= 3) {
    return {
      priority: 'LOW',
      daysRemaining: diffDays,
      label: 'Low',
      tag: '🟢 Low',
      helperText: `${diffDays} days remaining → 🟢 Low Priority`,
      ruleDesc: '3+ days remaining',
      color: '#16a34a',
      bg: '#dcfce7',
      border: '#86efac',
      isOverdue: false,
      isDueToday: false,
    };
  } else if (diffDays === 2) {
    return {
      priority: 'MEDIUM',
      daysRemaining: 2,
      label: 'Medium',
      tag: '🟡 Medium',
      helperText: '2 days remaining → 🟡 Medium Priority',
      ruleDesc: '2 days remaining',
      color: '#d97706',
      bg: '#fef3c7',
      border: '#fde68a',
      isOverdue: false,
      isDueToday: false,
    };
  } else if (diffDays === 1) {
    return {
      priority: 'HIGH',
      daysRemaining: 1,
      label: 'High',
      tag: '🔴 High',
      helperText: '1 day remaining → 🔴 High Priority',
      ruleDesc: '1 day remaining',
      color: '#dc2626',
      bg: '#fee2e2',
      border: '#fca5a5',
      isOverdue: false,
      isDueToday: false,
    };
  } else if (diffDays === 0) {
    return {
      priority: 'HIGH',
      daysRemaining: 0,
      label: 'High',
      tag: '🔴 High (Today)',
      helperText: 'Due today → 🔴 High Priority',
      ruleDesc: 'Delivery due today',
      color: '#b91c1c',
      bg: '#fee2e2',
      border: '#ef4444',
      isOverdue: false,
      isDueToday: true,
    };
  } else {
    const overdueDays = Math.abs(diffDays);
    return {
      priority: 'HIGH',
      daysRemaining: diffDays,
      label: 'High',
      tag: '🚨 Overdue',
      helperText: `${overdueDays} day${overdueDays > 1 ? 's' : ''} overdue → 🔴 High Priority`,
      ruleDesc: 'Overdue delivery',
      color: '#991b1b',
      bg: '#fee2e2',
      border: '#dc2626',
      isOverdue: true,
      isDueToday: false,
    };
  }
};

/**
 * Returns display properties (label, colors, tag) for a priority code.
 *
 * @param {string} priority - 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' | 'NORMAL'
 * @param {string|Date} [deliveryDate] - Optional delivery date to enrich with relative day calculation
 * @returns {Object}
 */
export const getPriorityBadgeInfo = (priority = 'LOW', deliveryDate = null) => {
  const norm = String(priority || '').toUpperCase().trim();

  // If priority is URGENT, preserve it as highest level
  if (norm === 'URGENT') {
    return {
      priority: 'URGENT',
      label: 'Urgent',
      tag: '🚨 Urgent',
      color: '#7c3aed',
      bg: '#f3e8ff',
      border: '#d8b4fe',
      daysRemaining: deliveryDate ? calculateDeliveryPriority(deliveryDate).daysRemaining : null,
    };
  }

  // If deliveryDate is supplied, get dynamic days remaining info
  const calc = deliveryDate ? calculateDeliveryPriority(deliveryDate) : null;

  switch (norm) {
    case 'LOW':
      return {
        priority: 'LOW',
        label: 'Low',
        tag: '🟢 Low',
        color: '#16a34a',
        bg: '#dcfce7',
        border: '#86efac',
        daysRemaining: calc?.daysRemaining ?? null,
        daysText: calc?.daysRemaining !== null && calc?.daysRemaining !== undefined
          ? `${calc.daysRemaining}d left`
          : null,
      };
    case 'MEDIUM':
    case 'NORMAL':
      return {
        priority: 'MEDIUM',
        label: 'Medium',
        tag: '🟡 Medium',
        color: '#d97706',
        bg: '#fef3c7',
        border: '#fde68a',
        daysRemaining: calc?.daysRemaining ?? null,
        daysText: calc?.daysRemaining !== null && calc?.daysRemaining !== undefined
          ? `${calc.daysRemaining}d left`
          : null,
      };
    case 'HIGH':
      return {
        priority: 'HIGH',
        label: 'High',
        tag: '🔴 High',
        color: '#dc2626',
        bg: '#fee2e2',
        border: '#fca5a5',
        daysRemaining: calc?.daysRemaining ?? null,
        daysText: calc ? (calc.isDueToday ? 'Today' : (calc.isOverdue ? `${Math.abs(calc.daysRemaining)}d late` : `${calc.daysRemaining}d left`)) : null,
      };
    default:
      return {
        priority: norm || 'LOW',
        label: norm || 'Low',
        tag: norm || 'Low',
        color: '#475569',
        bg: '#f1f5f9',
        border: '#cbd5e1',
        daysRemaining: calc?.daysRemaining ?? null,
      };
  }
};

/**
 * Resolves the effective priority for an Inward Challan entry:
 * - If user explicitly flagged as URGENT, returns URGENT
 * - If delivery date exists, dynamically calculates current priority based on today's date
 * - Fallbacks to saved entry.priority or 'LOW'
 */
export const resolveChallanPriority = (entry) => {
  if (!entry) return getPriorityBadgeInfo('LOW');

  const rawPriority = String(entry.priority || entry.items?.[0]?.priority || '').toUpperCase();

  // Urgent always takes precedence
  if (rawPriority === 'URGENT') {
    return getPriorityBadgeInfo('URGENT', entry.expectedDeliveryDate);
  }

  // If entry has an expected delivery date, calculate dynamic priority
  if (entry.expectedDeliveryDate) {
    const calc = calculateDeliveryPriority(entry.expectedDeliveryDate);
    // If the saved priority is High and calculated is Low/Medium, check if user manually escalated
    if (rawPriority === 'HIGH' && (calc.priority === 'LOW' || calc.priority === 'MEDIUM')) {
      return {
        ...getPriorityBadgeInfo('HIGH'),
        daysRemaining: calc.daysRemaining,
        daysText: `${calc.daysRemaining}d left`,
        isManualEscalation: true,
      };
    }
    return calc;
  }

  return getPriorityBadgeInfo(rawPriority || 'LOW');
};
