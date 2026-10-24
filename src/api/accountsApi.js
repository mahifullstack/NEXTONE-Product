import crmApiClient from './axios.js';

/**
 * Module 28-B: Dedicated Accounts & Finance API Client
 * Connects frontend to all backend endpoints under /api/accounts
 */
export const accountsApi = {
  /**
   * 1. POST /api/accounts/payments - Record customer payment & receipts
   * @param {Object} data - { customerId, amount, paymentMode, paymentDate, referenceNumber, invoiceAllocations, notes }
   */
  recordPayment: async (data) => {
    try {
      const response = await crmApiClient.post('/accounts/payments', data);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2. GET /api/accounts/payments - List all payment receipts
   * @param {Object} params - { customerId, paymentMode, from, to, page, limit }
   */
  listPayments: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/accounts/payments', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3. PATCH /api/accounts/payments/:id/allocate - Allocate payment to invoices
   */
  allocatePayment: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/accounts/payments/${id}/allocate`, data);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4. GET /api/accounts/customer-ledger/:customerId - Get customer ledger statement
   */
  getCustomerLedger: async (customerId, params = {}) => {
    try {
      if (!customerId) return null;
      const response = await crmApiClient.get(`/accounts/customer-ledger/${customerId}`, { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5. GET /api/accounts/outstanding-report - Customer outstanding & aging balances
   */
  getOutstandingReport: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/accounts/outstanding-report', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6. GET /api/accounts/financial-reports - Comprehensive accounts financial summary
   */
  getFinancialReports: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/accounts/financial-reports', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 7. GET /api/accounts/export - Export accounts ledger CSV
   */
  exportAccounts: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/accounts/export', {
        params,
        responseType: 'blob'
      });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 8. GET /api/billing/invoices/:id/pdf - Get invoice PDF blob
   */
  getInvoicePdf: async (invoiceId) => {
    try {
      const response = await crmApiClient.get(`/billing/invoices/${invoiceId}/pdf`, {
        responseType: 'blob',
      });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  }
};
