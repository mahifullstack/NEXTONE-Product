const SystemConfig = require('../../models/production/SystemConfig');

const CONFIG_KEY = 'SAVED_REPORT_TEMPLATES';

// Roles allowed to create and manage SHARED templates
const MANAGE_TEMPLATE_ROLES = [
  'admin',
  'management',
  'sales_manager',
  'production_manager',
  'accounts_manager',
  'plant_head',
];

const hasManageTemplatesPermission = (user) => {
  if (!user || !user.role) return false;
  return MANAGE_TEMPLATE_ROLES.includes(user.role.toLowerCase());
};

/**
 * Get saved templates for a report accessible to the user
 */
const getTemplates = async (reportKey, user) => {
  try {
    const config = await SystemConfig.findOne({ key: CONFIG_KEY }).lean();
    const allTemplates = config?.extraSettings?.templates || [];
    const userIdStr = user?._id ? String(user._id) : (user?.id ? String(user.id) : '');

    return allTemplates.filter((t) => {
      if (t.reportKey !== reportKey.toUpperCase()) return false;
      if (t.scope === 'SHARED') return true;
      if (t.scope === 'PERSONAL' && String(t.ownerUserId) === userIdStr) return true;
      return false;
    });
  } catch (err) {
    console.error('[SavedTemplateService] Error fetching templates:', err.message);
    return [];
  }
};

/**
 * Create a new saved report template
 */
const createTemplate = async (params, userArg) => {
  const user = userArg || params.user;
  const {
    reportKey,
    name,
    scope = 'PERSONAL',
    columns = [],
    defaultFilters = {},
    defaultSort = null,
  } = params;

  if (!name || !name.trim()) {
    throw new Error('Template name is required');
  }
  if (!reportKey) {
    throw new Error('reportKey is required');
  }

  const targetScope = scope.toUpperCase() === 'SHARED' ? 'SHARED' : 'PERSONAL';

  // Permission check for SHARED scope
  if (targetScope === 'SHARED' && !hasManageTemplatesPermission(user)) {
    const err = new Error('Permission denied: Only managers and administrators can create SHARED report templates');
    err.statusCode = 403;
    throw err;
  }

  let config = await SystemConfig.findOne({ key: CONFIG_KEY });
  if (!config) {
    config = await SystemConfig.create({
      key: CONFIG_KEY,
      extraSettings: { templates: [] },
    });
  }

  const templates = config.extraSettings?.templates || [];
  const templateId = `tpl_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

  const newTemplate = {
    id: templateId,
    reportKey: reportKey.toUpperCase(),
    name: name.trim(),
    scope: targetScope,
    ownerUserId: user?._id || null,
    ownerUserName: user?.name || 'User',
    columns: Array.isArray(columns) ? columns : [],
    defaultFilters: defaultFilters || {},
    defaultSort: defaultSort || null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  templates.push(newTemplate);
  config.extraSettings = { ...config.extraSettings, templates };
  config.markModified('extraSettings');
  await config.save();

  return newTemplate;
};

/**
 * Delete a saved report template
 */
const deleteTemplate = async (templateId, user) => {
  let config = await SystemConfig.findOne({ key: CONFIG_KEY });
  if (!config) {
    throw new Error('Template not found');
  }

  const templates = config.extraSettings?.templates || [];
  const idx = templates.findIndex((t) => t.id === templateId);

  if (idx === -1) {
    throw new Error('Template not found');
  }

  const template = templates[idx];
  const userIdStr = user?._id ? String(user._id) : '';

  // Permission check
  if (template.scope === 'PERSONAL') {
    if (String(template.ownerUserId) !== userIdStr && user?.role !== 'admin') {
      const err = new Error('Permission denied: You can only delete your own personal templates');
      err.statusCode = 403;
      throw err;
    }
  } else if (template.scope === 'SHARED') {
    if (!hasManageTemplatesPermission(user)) {
      const err = new Error('Permission denied: Only managers and administrators can delete SHARED report templates');
      err.statusCode = 403;
      throw err;
    }
  }

  templates.splice(idx, 1);
  config.extraSettings = { ...config.extraSettings, templates };
  config.markModified('extraSettings');
  await config.save();

  return { success: true, message: 'Template deleted successfully' };
};

module.exports = {
  getTemplates,
  createTemplate,
  deleteTemplate,
  hasManageTemplatesPermission,
};
