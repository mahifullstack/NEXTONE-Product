import crmApiClient from './axios.js';

export const ticketApi = {
  getAll: async (params) => {
    try {
      const response = await crmApiClient.get('/tickets', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getById: async (id) => {
    try {
      const response = await crmApiClient.get(`/tickets/${id}`);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  create: async (ticketData) => {
    try {
      const response = await crmApiClient.post('/tickets', ticketData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  addActivityLog: async (id, logData) => {
    try {
      const payload = {
        note: typeof logData === 'string' ? logData : (logData.note || logData.message || 'Ticket progress noted')
      };
      const response = await crmApiClient.post(`/tickets/${id}/log`, payload);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  addSubTask: async (id, subTaskData) => {
    // Note: CRM ticket sub-tasks ONLY - isolated from Task Management
    try {
      const payload = {
        title: typeof subTaskData === 'string' ? subTaskData : (subTaskData.title || subTaskData.name || 'Check replacement item')
      };
      const response = await crmApiClient.post(`/tickets/${id}/subtasks`, payload);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  closeTicket: async (id, closeData = {}) => {
    try {
      const payload = {
        customer_satisfied: Boolean(closeData.satisfied ?? true),
        feedback_remarks: closeData.feedback || closeData.feedback_remarks || 'Ticket resolved successfully'
      };
      const response = await crmApiClient.patch(`/tickets/${id}/close`, payload);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  updateStatus: async (id, status, closeData) => {
    try {
      if (status === 'Closed' || status === 'Resolved') {
        return await ticketApi.closeTicket(id, closeData);
      }
      const response = await crmApiClient.patch(`/tickets/${id}/status`, { status, ...(closeData || {}) });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  delete: async (id) => {
    try {
      const response = await crmApiClient.delete(`/tickets/${id}`);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getMetrics: async () => {
    try {
      const response = await crmApiClient.get('/service/metrics');
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  }
};

export default ticketApi;
