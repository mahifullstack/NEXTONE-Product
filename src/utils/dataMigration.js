/**
 * Browser LocalStorage to MongoDB Migration Utility
 * 
 * Safely extracts business data stored in browser localStorage,
 * validates it, sends it to the backend migration endpoint (/api/crm/migrate),
 * and only removes the localStorage business keys once the backend verifies success.
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const LEGACY_STORAGE_KEYS = [
  'crm_leads',
  'crm_quotations',
  'crm_orders',
  'crm_followups',
  'crm_payments',
  'crm_samples',
  'crm_tickets',
  'crm_customer_histories',
  'crm_areas',
  'crm_users',
  'crm_permissions',
  'niltone_crm_communications_v2',
  'niltone_departments_v1',
  'niltone_designations_v1',
  'niltone_holidays_v1',
  'niltone_notifications_v2',
  'niltone_system_settings',
  'niltone_deleted_notification_ids',
  'niltone_deleted_notification_signatures',
  'niltone_dismissed_task_alerts',
];

/**
 * Parses a JSON string safely without crashing
 */
const safeParse = (str, fallback = null) => {
  if (!str) return fallback;
  try {
    return JSON.parse(str);
  } catch (e) {
    console.warn('[Migration] Failed to parse JSON for item:', e);
    return fallback;
  }
};

/**
 * Checks if there is any legacy business data in localStorage
 */
export const hasLegacyLocalStorageData = () => {
  return LEGACY_STORAGE_KEYS.some((key) => {
    const val = localStorage.getItem(key);
    if (!val) return false;
    const parsed = safeParse(val);
    if (Array.isArray(parsed) && parsed.length > 0) return true;
    if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) return true;
    return false;
  });
};

/**
 * Collects all legacy localStorage business records into a payload object
 */
export const collectLocalStorageData = () => {
  const payload = {
    leads: safeParse(localStorage.getItem('crm_leads'), []),
    quotations: safeParse(localStorage.getItem('crm_quotations'), []),
    orders: safeParse(localStorage.getItem('crm_orders'), []),
    followups: safeParse(localStorage.getItem('crm_followups'), []),
    payments: safeParse(localStorage.getItem('crm_payments'), []),
    samples: safeParse(localStorage.getItem('crm_samples'), []),
    tickets: safeParse(localStorage.getItem('crm_tickets'), []),
    customer_histories: safeParse(localStorage.getItem('crm_customer_histories'), []),
    areas: safeParse(localStorage.getItem('crm_areas'), []),
    users: safeParse(localStorage.getItem('crm_users'), []),
    permissions: safeParse(localStorage.getItem('crm_permissions'), []),
    communications: safeParse(localStorage.getItem('niltone_crm_communications_v2'), []),
    departments: safeParse(localStorage.getItem('niltone_departments_v1'), []),
    designations: safeParse(localStorage.getItem('niltone_designations_v1'), []),
    holidays: safeParse(localStorage.getItem('niltone_holidays_v1'), []),
    notifications: safeParse(localStorage.getItem('niltone_notifications_v2'), []),
    settings: safeParse(localStorage.getItem('niltone_system_settings'), {}),
  };

  return payload;
};

/**
 * Clears business data keys from localStorage safely
 */
export const clearLegacyLocalStorageData = () => {
  LEGACY_STORAGE_KEYS.forEach((key) => {
    localStorage.removeItem(key);
  });
  // Mark migration as completed in localStorage so we don't repeat unnecessarily
  localStorage.setItem('niltone_storage_migrated_v1', 'true');
  console.log('[Migration] Legacy business data cleared from localStorage.');
};

/**
 * Runs the migration process:
 * 1. Checks if migration is needed
 * 2. Collects localStorage items
 * 3. Sends them to backend API
 * 4. Only cleans localStorage if the backend responds with success: true
 * 
 * @returns {Promise<{success: boolean, message: string, stats?: object}>}
 */
export const runLocalStorageMigration = async () => {
  try {
    // If already marked as migrated and no keys exist, skip
    const isAlreadyMigrated = localStorage.getItem('niltone_storage_migrated_v1') === 'true';
    const hasData = hasLegacyLocalStorageData();

    if (!hasData) {
      if (!isAlreadyMigrated) {
        localStorage.setItem('niltone_storage_migrated_v1', 'true');
      }
      return { success: true, message: 'No legacy localStorage data to migrate', skipped: true };
    }

    console.log('[Migration] Legacy data detected in localStorage. Starting migration to MongoDB...');
    const payload = collectLocalStorageData();

    // Call backend migration endpoint
    const response = await fetch(`${API_BASE_URL}/crm/migrate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: localStorage.getItem('token') ? `Bearer ${localStorage.getItem('token')}` : '',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (response.ok && result.success) {
      console.log('[Migration] Successfully migrated localStorage data to MongoDB:', result.stats);
      // Safely remove legacy keys now that they are in the database
      clearLegacyLocalStorageData();
      return {
        success: true,
        message: result.message || 'Migration completed successfully',
        stats: result.stats,
      };
    } else {
      console.error('[Migration] Migration API returned failure. Preserving localStorage data intact.', result);
      return {
        success: false,
        message: result.message || 'Migration failed on server',
        error: result.error,
      };
    }
  } catch (err) {
    console.error('[Migration] Network or server error during migration. Preserving localStorage data intact.', err);
    return {
      success: false,
      message: err.message || 'Network error during migration',
    };
  }
};
