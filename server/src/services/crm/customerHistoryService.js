const CustomerHistory = require('../../models/crm/CustomerHistory');
const User = require('../../models/User');

/**
 * Log an event to the Customer History timeline
 * @param {Object} params
 * @param {string|ObjectId} params.customer_id
 * @param {string|ObjectId} [params.order_id]
 * @param {string} params.action_type
 * @param {string} params.title
 * @param {string} [params.description]
 * @param {string} params.entity_type
 * @param {string|ObjectId} [params.entity_id]
 * @param {number} [params.latitude]
 * @param {number} [params.longitude]
 * @param {string|ObjectId} params.performed_by
 */
const logCustomerHistory = async ({
  customer_id,
  order_id = null,
  action_type,
  title,
  description = '',
  entity_type,
  entity_id = null,
  latitude = null,
  longitude = null,
  performed_by,
}) => {
  try {
    let performed_by_name = 'System';
    if (performed_by) {
      const user = await User.findById(performed_by).select('name');
      if (user) {
        performed_by_name = user.name;
      }
    }

    const historyEntry = await CustomerHistory.create({
      customer_id,
      order_id,
      action_type,
      title,
      description,
      entity_type,
      entity_id,
      latitude,
      longitude,
      performed_by,
      performed_by_name,
      timestamp: new Date(),
    });

    return historyEntry;
  } catch (error) {
    console.error('[CustomerHistoryService] Error logging history entry:', error.message);
    return null;
  }
};

module.exports = {
  logCustomerHistory,
};
