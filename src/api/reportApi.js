import crmApiClient from './axios.js';

export const reportApi = {
  getSummary: async (params) => {
    try {
      const response = await crmApiClient.get('/crm-reports/sales', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getLeadReport: async (params) => {
    try {
      const response = await crmApiClient.get('/crm-reports/leads', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getSalesReport: async (params) => {
    try {
      const response = await crmApiClient.get('/crm-reports/sales', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getQuotationsReport: async (params) => {
    try {
      const response = await crmApiClient.get('/crm-reports/quotations', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getOrdersReport: async (params) => {
    try {
      const response = await crmApiClient.get('/crm-reports/orders', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getPaymentReport: async (params) => {
    try {
      const response = await crmApiClient.get('/crm-reports/payments', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getPaymentsReport: async (params) => {
    try {
      const response = await crmApiClient.get('/crm-reports/payments', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getServiceReport: async (params) => {
    try {
      const response = await crmApiClient.get('/crm-reports/service', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getDailyActivityReport: async (params) => {
    try {
      const response = await crmApiClient.get('/crm-reports/daily-activity', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getDsrReport: async (params) => {
    try {
      const response = await crmApiClient.get('/crm-reports/daily-activity', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default reportApi;
