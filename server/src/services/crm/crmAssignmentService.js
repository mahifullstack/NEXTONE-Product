const Area = require('../../models/crm/Area');
const User = require('../../models/User');
const LeadAssignment = require('../../models/crm/LeadAssignment');

/**
 * Determine the assigned manager and executive based on the area
 * @param {string|ObjectId} areaId - Area ObjectId or area name
 * @returns {Promise<{ assignedTo: ObjectId, assignedManager: ObjectId|null, areaDoc: Object|null }>}
 */
const resolveAreaAssignment = async (areaId, options = {}) => {
  const { directToExecutive = false, preferredExecutive = null } = options;

  if (!areaId) {
    return { assignedTo: preferredExecutive || null, assignedManager: null, areaDoc: null, directToExecutive: Boolean(directToExecutive) };
  }

  let areaDoc;
  if (typeof areaId === 'string' && areaId.length !== 24) {
    // If area name was passed
    areaDoc = await Area.findOne({ area_name: new RegExp(`^${areaId}$`, 'i'), is_active: true });
  } else {
    areaDoc = await Area.findOne({ _id: areaId, is_active: true });
  }

  if (!areaDoc) {
    return { assignedTo: preferredExecutive || null, assignedManager: null, areaDoc: null, directToExecutive: Boolean(directToExecutive) };
  }

  const assignedManager = areaDoc.assigned_sales_manager || null;
  let executive = preferredExecutive || (areaDoc.assigned_executives && areaDoc.assigned_executives[0]) || null;

  // Rule: If directToExecutive checkbox is checked OR no Sales Manager exists for this area,
  // lead is assigned directly to the Sales Executive
  if (directToExecutive || !assignedManager) {
    return {
      assignedTo: executive || assignedManager,
      assignedManager: assignedManager,
      directToExecutive: true,
      areaDoc,
    };
  }

  // Otherwise: Lead is assigned initially to the Area Sales Manager,
  // who then reassigns to their Sales Executive
  return {
    assignedTo: assignedManager,
    assignedManager,
    directToExecutive: false,
    areaDoc,
  };
};

/**
 * Record an assignment or reassignment in LeadAssignment history
 */
const recordAssignment = async ({
  customer_id,
  assigned_to,
  assigned_by,
  area,
  reason = 'Initial assignment',
}) => {
  let assignmentDoc = await LeadAssignment.findOne({ customer_id });

  if (!assignmentDoc) {
    assignmentDoc = await LeadAssignment.create({
      customer_id,
      assigned_to,
      assigned_by,
      area,
      timestamp: new Date(),
      reassignment_history: [
        {
          from_user: null,
          to_user: assigned_to,
          changed_by: assigned_by,
          reason,
          timestamp: new Date(),
        },
      ],
    });
  } else {
    const from_user = assignmentDoc.assigned_to;
    assignmentDoc.reassignment_history.push({
      from_user,
      to_user: assigned_to,
      changed_by: assigned_by,
      reason,
      timestamp: new Date(),
    });
    assignmentDoc.assigned_to = assigned_to;
    assignmentDoc.assigned_by = assigned_by;
    if (area) assignmentDoc.area = area;
    assignmentDoc.timestamp = new Date();
    await assignmentDoc.save();
  }

  return assignmentDoc;
};

module.exports = {
  resolveAreaAssignment,
  recordAssignment,
};
