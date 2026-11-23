const Task = require('../models/Task');
const TaskFrequency = require('../models/TaskFrequency');
const { adjustDateForWorkingRules } = require('./dateHelper');

/**
 * Computes the next run date based on frequency string from a given date
 */
const getNextOccurrenceDate = (frequencyType, fromDate = new Date()) => {
  const nextDate = new Date(fromDate);
  const normalized = (frequencyType || '').toLowerCase().replace(/-/g, '_');

  switch (normalized) {
    case 'daily':
      nextDate.setDate(nextDate.getDate() + 1);
      break;
    case 'weekly':
      nextDate.setDate(nextDate.getDate() + 7);
      break;
    case 'fortnight':
    case 'fortnightly':
      nextDate.setDate(nextDate.getDate() + 15);
      break;
    case 'monthly':
      nextDate.setMonth(nextDate.getMonth() + 1);
      break;
    case 'quarterly':
      nextDate.setMonth(nextDate.getMonth() + 3);
      break;
    case 'fourth_quarterly':
    case 'fourth-quarterly':
      nextDate.setMonth(nextDate.getMonth() + 4);
      break;
    case 'yearly':
      nextDate.setFullYear(nextDate.getFullYear() + 1);
      break;
    default:
      nextDate.setDate(nextDate.getDate() + 1);
  }

  return nextDate;
};

/**
 * Checks whether a frequency rule or recurring task is due for generation
 */
const isFrequencyDueToday = (frequencyDoc, today = new Date()) => {
  if (!frequencyDoc.isActive && frequencyDoc.isActive !== undefined) return false;

  if (!frequencyDoc.lastGeneratedDate) return true;

  if (frequencyDoc.nextRunDate) {
    const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const nextMidnight = new Date(
      frequencyDoc.nextRunDate.getFullYear(),
      frequencyDoc.nextRunDate.getMonth(),
      frequencyDoc.nextRunDate.getDate()
    ).getTime();

    return todayMidnight >= nextMidnight;
  }

  return true;
};

/**
 * Generates tasks for all active recurring tasks and frequency rules that are due in a given DB context
 */
const generateRecurringTasksForCurrentContext = async (runDate = new Date(), companyId = null) => {
  const generatedTasks = [];

  // 1. Process TaskFrequency rule documents
  const activeFrequencies = await TaskFrequency.find({ isActive: true });

  for (const freq of activeFrequencies) {
    if (!isFrequencyDueToday(freq, runDate)) {
      continue;
    }

    const template = freq.taskTemplate;
    if (!template || !template.assignedTo || !template.assignedBy) {
      continue;
    }

    const userId = template.assignedTo;
    const taskRule = (freq.taskRule || 'move_to_next_working_day').toLowerCase().replace(/ /g, '_');

    let scheduledDate = new Date(runDate);
    scheduledDate = await adjustDateForWorkingRules(scheduledDate, userId, taskRule);

    const dueDate = new Date(scheduledDate);
    dueDate.setHours(23, 59, 59, 999);

    const priorityVal = (template.priority || 'medium').toLowerCase();
    const attachmentRuleVal = (template.attachmentRule || 'optional').toLowerCase();
    const freqVal = (freq.frequencyType || 'daily').toLowerCase().replace(/-/g, '_');

    // Avoid duplicate task if already generated today for this frequency rule
    const startOfToday = new Date(runDate.getFullYear(), runDate.getMonth(), runDate.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(runDate.getFullYear(), runDate.getMonth(), runDate.getDate(), 23, 59, 59, 999);

    const existingFromFreq = await Task.findOne({
      title: template.title,
      assignedTo: template.assignedTo,
      createdAt: { $gte: startOfToday, $lte: endOfToday },
    });

    if (existingFromFreq) {
      continue;
    }

    const newTask = await Task.create({
      title: template.title,
      description: template.description || '',
      company: freq.company || companyId || null,
      assignedTo: template.assignedTo,
      assignedBy: template.assignedBy,
      dueDate,
      priority: ['low', 'medium', 'high', 'urgent'].includes(priorityVal) ? priorityVal : 'medium',
      frequency: freqVal,
      attachmentRule: ['compulsory', 'optional', 'not_required'].includes(attachmentRuleVal) ? attachmentRuleVal : 'optional',
      status: 'pending',
      parentTaskId: freq.originalTaskId || null,
      remarks: [
        {
          text: `Generated automatically via recurring frequency rule: ${freq.title}`,
          addedBy: template.assignedBy,
          addedAt: new Date(),
        },
      ],
    });

    const nextDate = getNextOccurrenceDate(freq.frequencyType, runDate);
    freq.lastGeneratedDate = new Date(runDate);
    freq.nextRunDate = nextDate;
    await freq.save();

    generatedTasks.push(newTask);
  }

  // 2. Process active Tasks with frequency != 'one_time' (recurring master tasks)
  const recurringTasks = await Task.find({
    frequency: { $nin: ['one_time', null] },
    parentTaskId: null,
  });

  for (const parentTask of recurringTasks) {
    // Check if child already generated for this cycle
    const startOfToday = new Date(runDate.getFullYear(), runDate.getMonth(), runDate.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(runDate.getFullYear(), runDate.getMonth(), runDate.getDate(), 23, 59, 59, 999);

    // If parent task itself was created today, skip generating an extra duplicate today
    if (parentTask.createdAt && parentTask.createdAt >= startOfToday && parentTask.createdAt <= endOfToday) {
      continue;
    }

    const existingChild = await Task.findOne({
      $or: [
        { parentTaskId: parentTask._id, createdAt: { $gte: startOfToday, $lte: endOfToday } },
        { parentTaskId: parentTask._id, dueDate: { $gte: startOfToday, $lte: endOfToday } },
      ],
    });

    if (existingChild) {
      continue;
    }

    let scheduledDate = new Date(runDate);
    scheduledDate = await adjustDateForWorkingRules(scheduledDate, parentTask.assignedTo, 'move_to_next_working_day');

    const dueDate = new Date(scheduledDate);
    dueDate.setHours(23, 59, 59, 999);

    const childTask = await Task.create({
      title: parentTask.title,
      description: parentTask.description || '',
      company: parentTask.company || companyId || null,
      assignedTo: parentTask.assignedTo,
      assignedBy: parentTask.assignedBy,
      dueDate,
      priority: parentTask.priority || 'medium',
      frequency: parentTask.frequency,
      frequencyConfig: parentTask.frequencyConfig,
      attachmentRule: parentTask.attachmentRule || 'optional',
      status: 'pending',
      parentTaskId: parentTask._id,
      remarks: [
        {
          text: `Generated automatically from parent recurring task: ${parentTask.title}`,
          addedBy: parentTask.assignedBy,
          addedAt: new Date(),
        },
      ],
    });

    generatedTasks.push(childTask);
  }

  return {
    generatedCount: generatedTasks.length,
    tasks: generatedTasks,
  };
};

/**
 * Generates tasks for all active recurring tasks across Master DB and all active Tenant DBs
 * Applies holiday and weekly-off checks and shifts due dates accordingly
 * @param {Date} runDate - Target date for the run (defaults to current date)
 * @returns {Promise<{ generatedCount: number, tasks: Array }>}
 */
const generateRecurringTasks = async (runDate = new Date()) => {
  const allGenerated = [];

  // 1. Process Master Database
  try {
    const masterRes = await generateRecurringTasksForCurrentContext(runDate, null);
    if (masterRes?.tasks) {
      allGenerated.push(...masterRes.tasks);
    }
  } catch (err) {
    console.error('[RecurringTasks] Master DB generation error:', err.message);
  }

  // 2. Process Dedicated Tenant Databases for Multi-Tenant Companies
  try {
    const Company = require('../models/Company');
    const { withTenantContext } = require('../config/tenantManager');

    const tenantCompanies = await Company.find({
      mongoDbUri: { $exists: true, $ne: '' },
      isActive: { $ne: false },
    }).select('_id name mongoDbUri');

    for (const comp of tenantCompanies) {
      if (!comp.mongoDbUri) continue;
      try {
        const tenantRes = await withTenantContext(comp.mongoDbUri, async () => {
          return await generateRecurringTasksForCurrentContext(runDate, comp._id);
        });
        if (tenantRes?.tasks && tenantRes.tasks.length > 0) {
          console.log(`[RecurringTasks] Generated ${tenantRes.tasks.length} task(s) for tenant "${comp.name}"`);
          allGenerated.push(...tenantRes.tasks);
        }
      } catch (tenantErr) {
        console.error(`[RecurringTasks] Error generating for tenant company ${comp.name}:`, tenantErr.message);
      }
    }
  } catch (tenantLoopErr) {
    console.error('[RecurringTasks] Tenant companies loop error:', tenantLoopErr.message);
  }

  return {
    generatedCount: allGenerated.length,
    tasks: allGenerated,
  };
};

module.exports = {
  generateRecurringTasks,
  getNextOccurrenceDate,
  isFrequencyDueToday,
};
