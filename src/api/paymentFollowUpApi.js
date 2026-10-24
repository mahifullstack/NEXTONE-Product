import crmApiClient from './axios.js';

/**
 * Module 29: Payment Follow-Up API Client
 * Connects frontend to all backend endpoints under /api/payment-followup
 */
export const paymentFollowUpApi = {
  /**
   * 1. GET /api/payment-followup/report
   * Get KPI summary, active schedules count, overdue metrics & tier distribution
   */
  getReport: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/payment-followup/report', { params });
      return {
        summary: response.data?.summary || {},
        data: response.data?.data || []
      };
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2. GET /api/payment-followup/due-today
   * Get all reminder cadences and scheduled outreach tasks due today or overdue
   */
  getDueToday: async () => {
    try {
      const response = await crmApiClient.get('/payment-followup/due-today');
      return response.data?.data || response.data || [];
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3. GET /api/payment-followup/schedules
   * List follow-up schedules with filters (status, escalationTier, customerId, search)
   */
  listSchedules: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/payment-followup/schedules', { params });
      return response.data?.data || response.data || [];
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4. GET /api/payment-followup/schedules/:id
   * Get schedule details, timeline, and associated activities
   */
  getScheduleById: async (id) => {
    try {
      if (!id) return null;
      const response = await crmApiClient.get(`/payment-followup/schedules/${id}`);
      return response.data?.data || response.data || null;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5. POST /api/payment-followup/schedules
   * Create a new follow-up schedule for an unpaid/issued invoice
   */
  createSchedule: async (data) => {
    try {
      const response = await crmApiClient.post('/payment-followup/schedules', data);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6. PATCH /api/payment-followup/schedules/:id/escalate
   * Supervisor manual escalation override
   */
  escalateSchedule: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/payment-followup/schedules/${id}/escalate`, data);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 7. POST /api/payment-followup/activities
   * Log CRM outreach activity (Phone, WhatsApp, Email, Site Visit, Legal Notice)
   */
  logActivity: async (data) => {
    try {
      const response = await crmApiClient.post('/payment-followup/activities', data);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 8. GET /api/payment-followup/activities
   * List logged follow-up activities
   */
  listActivities: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/payment-followup/activities', { params });
      return response.data?.data || response.data || [];
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 9. POST /api/payment-followup/process-reminders
   * Trigger automated reminders & escalation rules processing
   */
  processReminders: async () => {
    try {
      const response = await crmApiClient.post('/payment-followup/process-reminders');
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 10. GET /api/payment-followup/export
   * Export follow-up report to CSV
   */
  exportReport: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/payment-followup/export', {
        params,
        headers: { Accept: 'text/csv' }
      });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  }
};

export default paymentFollowUpApi;
