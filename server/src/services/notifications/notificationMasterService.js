const SystemConfig = require('../../models/production/SystemConfig');

const CONFIG_KEY = 'NOTIFICATION_TYPE_MASTER';

const CATALOG_TYPES = [
  {
    typeKey: 'NEW_CUSTOMER_ORDER',
    name: 'New Customer Order Received',
    description: 'Triggered when a new order is received',
    sourceModule: 'Module 5 / Orders',
    defaultChannels: ['IN_APP', 'EMAIL'],
    recipientRoles: ['admin', 'sales_manager', 'production_manager'],
    titleTemplate: 'New Order Received: {{orderNumber}}',
    messageTemplate: 'New order {{orderNumber}} received from {{customerName}} for {{itemCount}} item(s) totalling ₹{{orderValue}}.',
    allowedTokens: ['orderNumber', 'customerName', 'itemCount', 'orderValue'],
    isActive: true,
  },
  {
    typeKey: 'MATERIAL_RECEIVED',
    name: 'Material Received at Factory',
    description: 'Inward challan recorded at security/store gate',
    sourceModule: 'Module 6 / Material Inward',
    defaultChannels: ['IN_APP'],
    recipientRoles: ['admin', 'store_keeper', 'production_manager'],
    titleTemplate: 'Material Received: {{challanNo}}',
    messageTemplate: 'Material received from {{customerName}} via challan {{challanNo}} ({{quantity}} pcs / {{weightKg}} kg).',
    allowedTokens: ['challanNo', 'customerName', 'quantity', 'weightKg'],
    isActive: true,
  },
  {
    typeKey: 'PRODUCTION_PLANNING_PENDING',
    name: 'Production Planning Pending',
    description: 'Pending unallocated coating/segregation lots',
    sourceModule: 'Module 13 / Planning',
    defaultChannels: ['IN_APP'],
    recipientRoles: ['production_manager', 'admin'],
    titleTemplate: 'Planning Required: {{lotNumber}}',
    messageTemplate: 'Lot {{lotNumber}} ({{customerName}}, {{item}}) requires production scheduling.',
    allowedTokens: ['lotNumber', 'customerName', 'item'],
    isActive: true,
  },
  {
    typeKey: 'QC_PENDING',
    name: 'QC Inspection Pending',
    description: 'Oven curing run complete, awaiting QC release',
    sourceModule: 'Module 15 / Quality Control',
    defaultChannels: ['IN_APP'],
    recipientRoles: ['qc_inspector', 'production_manager'],
    titleTemplate: 'QC Inspection Needed: {{ovenRunNo}}',
    messageTemplate: 'Oven run {{ovenRunNo}} has completed curing. {{totalPcs}} pieces are ready for QC inspection.',
    allowedTokens: ['ovenRunNo', 'totalPcs', 'shift'],
    isActive: true,
  },
  {
    typeKey: 'PRODUCTION_DELAY',
    name: 'Production Delay Alert',
    description: 'SLA exceeded on stage processing',
    sourceModule: 'Module 14 / Production',
    defaultChannels: ['IN_APP', 'WHATSAPP'],
    recipientRoles: ['production_manager', 'admin'],
    titleTemplate: 'Production Delay: {{orderNumber}}',
    messageTemplate: 'Stage {{stageName}} for order {{orderNumber}} is delayed by {{delayHours}} hour(s).',
    allowedTokens: ['orderNumber', 'stageName', 'delayHours', 'reason'],
    isActive: true,
  },
  {
    typeKey: 'LOW_STOCK_ALERT',
    name: 'Low Stock Alert',
    description: 'Chemical / powder coating inventory fell below safety minimum',
    sourceModule: 'Module 11 / Inventory',
    defaultChannels: ['IN_APP', 'EMAIL'],
    recipientRoles: ['store_keeper', 'purchase_manager', 'admin'],
    titleTemplate: 'Low Stock Alert: {{itemName}}',
    messageTemplate: 'Current stock of {{itemName}} is {{currentStock}} {{unit}}, which is below minimum threshold {{threshold}} {{unit}}.',
    allowedTokens: ['itemName', 'itemCode', 'currentStock', 'threshold', 'unit'],
    isActive: true,
  },
  {
    typeKey: 'MAX_STOCK_ALERT',
    name: 'Maximum Stock Exceeded',
    description: 'Inventory exceeded maximum storage threshold',
    sourceModule: 'Module 18 / Chemical Inventory',
    defaultChannels: ['IN_APP', 'EMAIL'],
    recipientRoles: ['store_keeper', 'stores_manager', 'admin'],
    titleTemplate: 'Excess Stock Alert: {{itemName}}',
    messageTemplate: 'Stock for {{itemName}} has reached {{currentStock}} {{unit}}, exceeding max limit {{maxThreshold}} {{unit}}.',
    allowedTokens: ['itemName', 'currentStock', 'maxThreshold', 'unit'],
    isActive: true,
  },
  {
    typeKey: 'MAXIMUM_STOCK_ALERT',
    name: 'Maximum Stock Exceeded',
    description: 'Inventory exceeded maximum storage threshold',
    sourceModule: 'Module 11 / Inventory',
    defaultChannels: ['IN_APP'],
    recipientRoles: ['store_keeper', 'admin'],
    titleTemplate: 'Excess Stock Alert: {{itemName}}',
    messageTemplate: 'Stock for {{itemName}} has reached {{currentStock}} {{unit}}, exceeding max limit {{maxThreshold}} {{unit}}.',
    allowedTokens: ['itemName', 'currentStock', 'maxThreshold', 'unit'],
    isActive: true,
  },
  {
    typeKey: 'CHEMICAL_CONSUMPTION_EXCEPTION',
    name: 'Chemical Consumption Shortfall Exception',
    description: 'Triggered when actual chemical consumption exceeds available on-hand stock',
    sourceModule: 'Module 18 / Chemical Inventory',
    defaultChannels: ['IN_APP', 'EMAIL'],
    recipientRoles: ['store_keeper', 'stores_manager', 'admin'],
    titleTemplate: 'Chemical Shortfall: {{chemicalCode}}',
    messageTemplate: 'Tank {{tankNumber}} consumed {{requestedQty}} {{uom}} of {{chemicalCode}}, but only {{postedQty}} {{uom}} could be posted. Unposted quantity: {{unpostedQty}} {{uom}}.',
    allowedTokens: ['chemicalCode', 'chemicalName', 'requestedQty', 'postedQty', 'unpostedQty', 'uom', 'tankNumber'],
    isActive: true,
  },
  {
    typeKey: 'COLOUR_CHEMICAL_EXPIRY_ALERT',
    name: 'Chemical / Powder Expiry Approaching',
    description: 'Chemical batch expiring within warning period',
    sourceModule: 'Module 12 / Chemical Master',
    defaultChannels: ['IN_APP', 'EMAIL'],
    recipientRoles: ['store_keeper', 'qc_inspector', 'admin'],
    titleTemplate: 'Expiry Warning: {{chemicalName}}',
    messageTemplate: 'Batch {{batchNo}} of {{chemicalName}} expires on {{expiryDate}} ({{daysLeft}} days remaining).',
    allowedTokens: ['chemicalName', 'batchNo', 'expiryDate', 'daysLeft'],
    isActive: true,
  },
  {
    typeKey: 'COLOUR_SHORTAGE_ALERT',
    name: 'Colour Powder Shortage on Plan Row',
    description: 'Triggered when free powder stock cannot fulfill plan row requirement',
    sourceModule: 'Module 17 / Colour Inventory',
    defaultChannels: ['IN_APP', 'EMAIL'],
    recipientRoles: ['production_manager', 'store_keeper', 'admin'],
    titleTemplate: 'Colour Shortage: {{colourCode}}',
    messageTemplate: 'Plan row {{planRowId}} requires {{requiredQty}} KG of {{colourCode}}, but only {{reservedQty}} KG could be reserved. Shortfall: {{shortfallQty}} KG.',
    allowedTokens: ['planRowId', 'colourCode', 'requiredQty', 'reservedQty', 'shortfallQty'],
    isActive: true,
  },
  {
    typeKey: 'COLOUR_CONSUMPTION_EXCEPTION',
    name: 'Colour Consumption Shortfall Exception',
    description: 'Triggered when actual consumption exceeds available on-hand stock',
    sourceModule: 'Module 17 / Colour Inventory',
    defaultChannels: ['IN_APP', 'EMAIL'],
    recipientRoles: ['store_keeper', 'admin'],
    titleTemplate: 'Consumption Shortfall: {{colourCode}}',
    messageTemplate: 'Coating run {{coatingRunId}} consumed powder exceeding available stock. Unposted quantity: {{unpostedQty}} KG.',
    allowedTokens: ['coatingRunId', 'colourCode', 'unpostedQty'],
    isActive: true,
  },
  {
    typeKey: 'COLOUR_EXPIRY_ALERT',
    name: 'Colour Powder Batch Expiry Warning',
    description: 'Batch crossing 30/15/7 day expiry warning threshold',
    sourceModule: 'Module 17 / Colour Inventory',
    defaultChannels: ['IN_APP', 'EMAIL'],
    recipientRoles: ['store_keeper', 'qc_inspector', 'admin'],
    titleTemplate: 'Batch Expiring: {{batchCode}}',
    messageTemplate: 'Batch {{batchCode}} of {{colourCode}} ({{onHandQty}} KG) expires on {{expiryDate}} ({{daysLeft}} days remaining).',
    allowedTokens: ['batchCode', 'colourCode', 'daysLeft', 'onHandQty', 'expiryDate'],
    isActive: true,
  },
  {
    typeKey: 'DISPATCH_READY',
    name: 'Order Ready for Dispatch',
    description: 'All bundles packaged and staged for dispatch',
    sourceModule: 'Module 23 / Dispatch Loading',
    defaultChannels: ['IN_APP', 'WHATSAPP'],
    recipientRoles: ['dispatch_manager', 'sales_manager', 'admin'],
    titleTemplate: 'Ready for Dispatch: {{orderNumber}}',
    messageTemplate: 'Dispatch load {{dispatchNo}} for customer {{customerName}} is packed and ready ({{bundleCount}} bundles).',
    allowedTokens: ['orderNumber', 'dispatchNo', 'customerName', 'bundleCount'],
    isActive: true,
  },
  {
    typeKey: 'PAYMENT_DUE',
    name: 'Payment Due Reminder',
    description: 'Invoice reached due date',
    sourceModule: 'Module 29 / Payment Follow-Up',
    defaultChannels: ['IN_APP', 'WHATSAPP', 'EMAIL'],
    recipientRoles: ['accounts_manager', 'admin'],
    titleTemplate: 'Payment Due: {{invoiceNumber}}',
    messageTemplate: 'Invoice {{invoiceNumber}} for {{customerName}} of ₹{{amountDue}} is due on {{dueDate}}.',
    allowedTokens: ['invoiceNumber', 'customerName', 'amountDue', 'dueDate'],
    isActive: true,
  },
  {
    typeKey: 'PAYMENT_RECEIVED',
    name: 'Payment Received',
    description: 'Customer paid invoice full/partial',
    sourceModule: 'Module 28 / Billing & Accounts',
    defaultChannels: ['IN_APP', 'EMAIL'],
    recipientRoles: ['accounts_manager', 'sales_manager', 'admin'],
    titleTemplate: 'Payment Received: {{invoiceNumber}}',
    messageTemplate: 'Received ₹{{amountPaid}} for invoice {{invoiceNumber}} from {{customerName}} (Payment Ref: {{paymentRef}}).',
    allowedTokens: ['invoiceNumber', 'customerName', 'amountPaid', 'paymentRef'],
    isActive: true,
  },
  {
    typeKey: 'FOLLOW_UP_REMINDER',
    name: 'CRM Payment Follow-Up Reminder',
    description: 'Scheduled follow-up date reached for pending payment',
    sourceModule: 'Module 29 / Payment Follow-Up',
    defaultChannels: ['IN_APP'],
    recipientRoles: ['accounts_manager', 'admin'],
    titleTemplate: 'Follow-Up Scheduled: {{customerName}}',
    messageTemplate: 'Scheduled follow-up today with {{customerName}} regarding pending dues of ₹{{outstandingAmount}}.',
    allowedTokens: ['customerName', 'outstandingAmount', 'contactPerson', 'phone'],
    isActive: true,
  },
  {
    typeKey: 'DAILY_PRODUCTION_SUMMARY',
    name: 'Daily Production Digest',
    description: 'End-of-day summary of plant output, QC pass rates, and dispatches',
    sourceModule: 'Module 30 / Engine',
    defaultChannels: ['IN_APP', 'EMAIL'],
    recipientRoles: ['admin', 'production_manager', 'plant_head'],
    titleTemplate: 'Daily Production Summary - {{summaryDate}}',
    messageTemplate: 'Plant Summary for {{summaryDate}}: {{totalInputPcs}} pcs received, {{coatingRuns}} coating runs, {{qcPassRate}}% QC pass, {{dispatchedPcs}} pcs dispatched.',
    allowedTokens: ['summaryDate', 'totalInputPcs', 'coatingRuns', 'qcPassRate', 'dispatchedPcs'],
    isActive: true,
  },
  {
    typeKey: 'APPROVAL_PENDING',
    name: 'Manager Approval Pending',
    description: 'Credit limit override or quotation concession pending approval',
    sourceModule: 'Module 28 / Operations',
    defaultChannels: ['IN_APP'],
    recipientRoles: ['admin', 'director'],
    titleTemplate: 'Approval Needed: {{requestType}}',
    messageTemplate: '{{requestType}} submitted by {{requestedBy}} for {{customerName}} requires your approval.',
    allowedTokens: ['requestType', 'requestedBy', 'customerName', 'details'],
    isActive: true,
  },
];

/**
 * Ensure the 14 catalog notification types are seeded into SystemConfig under NOTIFICATION_TYPE_MASTER
 */
const ensureCatalogTypesSeeded = async () => {
  try {
    let config = await SystemConfig.findOne({ key: CONFIG_KEY });
    if (!config) {
      config = await SystemConfig.create({
        key: CONFIG_KEY,
        extraSettings: { types: CATALOG_TYPES },
      });
      return config.extraSettings.types;
    }

    const existingTypes = config.extraSettings?.types || [];
    const existingKeys = new Set(existingTypes.map((t) => t.typeKey));

    let updated = false;
    for (const catalogType of CATALOG_TYPES) {
      if (!existingKeys.has(catalogType.typeKey)) {
        existingTypes.push(catalogType);
        updated = true;
      }
    }

    if (updated) {
      config.extraSettings = { ...config.extraSettings, types: existingTypes };
      config.markModified('extraSettings');
      await config.save();
    }

    return config.extraSettings.types;
  } catch (err) {
    console.error('[NotificationMasterService] Error ensuring types seeded:', err.message);
    return CATALOG_TYPES;
  }
};

/**
 * Get all notification type definitions
 */
const getAllTypes = async () => {
  let types = await ensureCatalogTypesSeeded();
  return types || CATALOG_TYPES;
};

/**
 * Get notification type definition by typeKey
 */
const getTypeByKey = async (typeKey) => {
  const types = await getAllTypes();
  return types.find((t) => t.typeKey === typeKey) || null;
};

/**
 * Update an existing notification type master record
 */
const updateType = async (typeKey, updates) => {
  let config = await SystemConfig.findOne({ key: CONFIG_KEY });
  if (!config) {
    await ensureCatalogTypesSeeded();
    config = await SystemConfig.findOne({ key: CONFIG_KEY });
  }

  const types = config.extraSettings?.types || [];
  const idx = types.findIndex((t) => t.typeKey === typeKey);

  if (idx === -1) {
    throw new Error(`Notification type '${typeKey}' not found in master configuration`);
  }

  const current = types[idx];
  types[idx] = {
    ...current,
    name: updates.name !== undefined ? updates.name : current.name,
    description: updates.description !== undefined ? updates.description : current.description,
    defaultChannels: updates.defaultChannels !== undefined ? updates.defaultChannels : current.defaultChannels,
    recipientRoles: updates.recipientRoles !== undefined ? updates.recipientRoles : current.recipientRoles,
    titleTemplate: updates.titleTemplate !== undefined ? updates.titleTemplate : current.titleTemplate,
    messageTemplate: updates.messageTemplate !== undefined ? updates.messageTemplate : current.messageTemplate,
    isActive: updates.isActive !== undefined ? updates.isActive : current.isActive,
    updatedAt: new Date(),
  };

  config.extraSettings = { ...config.extraSettings, types };
  config.markModified('extraSettings');
  await config.save();

  return types[idx];
};

/**
 * Render template string replacing {{token}} with values from dynamicData
 */
const renderTemplate = (template = '', dynamicData = {}) => {
  if (!template) return '';
  return template.replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, (match, token) => {
    return dynamicData[token] !== undefined && dynamicData[token] !== null ? String(dynamicData[token]) : '';
  });
};

module.exports = {
  CATALOG_TYPES,
  ensureCatalogTypesSeeded,
  getAllTypes,
  getTypeByKey,
  updateType,
  renderTemplate,
};