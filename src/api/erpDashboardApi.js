import crmApiClient from './axios.js';

export const erpDashboardApi = {
  /**
   * 1. GET /api/dashboard
   * Fetches full personalized ERP dashboard with 17 widgets
   * @param {Object} params - { forceRefresh: boolean }
   */
  getDashboard: async (params = {}) => {
    try {
      const res = await crmApiClient.get('/dashboard', { params });
      return res.data?.data || res.data || res;
    } catch (err) {
      console.error('Failed to fetch ERP dashboard:', err);
      throw err?.response?.data || err;
    }
  },

  /**
   * 2. GET /api/dashboard/widgets/:widgetKey
   * Fetches single widget live data
   */
  getSingleWidget: async (widgetKey, params = {}) => {
    try {
      const res = await crmApiClient.get(`/dashboard/widgets/${widgetKey}`, { params });
      return res.data?.data || res.data || res;
    } catch (err) {
      console.error(`Failed to fetch widget ${widgetKey}:`, err);
      throw err?.response?.data || err;
    }
  },

  /**
   * 3. GET /api/dashboard/preferences
   * Fetches user widget arrangement preferences
   */
  getPreferences: async () => {
    try {
      const res = await crmApiClient.get('/dashboard/preferences');
      return res.data?.data || res.data || res;
    } catch (err) {
      console.error('Failed to fetch dashboard preferences:', err);
      throw err?.response?.data || err;
    }
  },

  /**
   * 4. PATCH /api/dashboard/preferences
   * Updates user widget arrangement preferences
   */
  updatePreferences: async (payload) => {
    try {
      const res = await crmApiClient.patch('/dashboard/preferences', payload);
      return res.data?.data || res.data || res;
    } catch (err) {
      console.error('Failed to update dashboard preferences:', err);
      throw err?.response?.data || err;
    }
  },

  /**
   * 5. GET /api/dashboard/export
   * Exports snapshot of dashboard data
   */
  exportDashboard: async () => {
    try {
      const res = await crmApiClient.get('/dashboard/export');
      return res.data?.data || res.data || res;
    } catch (err) {
      console.error('Failed to export dashboard:', err);
      throw err?.response?.data || err;
    }
  }
};

export default erpDashboardApi;
