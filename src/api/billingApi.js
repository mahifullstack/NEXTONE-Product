import crmApiClient from './axios.js';

/**
 * Module 28: Billing & Accounts API Client
 * Connects frontend to all backend endpoints under /api/billing
 */
export const billingApi = {
  /**
   * 1. GET /api/billing/pending-dispatch-items
   * Get pending dispatched items ready for invoicing
   * @param {Object} params - { search, customerId, challanId }
   */
  getPendingDispatchItems: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/billing/pending-dispatch-items', { params });
      return response.data?.data || response.data || [];
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2. POST /api/billing/invoices
   * Create draft invoice from claimed dispatch item lines
   * @param {Object} data - { dispatchLoadItemIds, gstRate, discount, paymentTerms, lineRates, customerId }
   */
  createDraftInvoice: async (data) => {
    try {
      const response = await crmApiClient.post('/billing/invoices', data);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3. GET /api/billing/invoices
   * List invoices with filters & pagination
   * @param {Object} params - { page, limit, invoiceStatus, customerId, from, to, search }
   */
  listInvoices: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/billing/invoices', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4. GET /api/billing/invoices/:id
   * Get invoice details by ID with line snapshot & payment allocations
   * @param {string} id - Invoice ID
   */
  getInvoiceById: async (id) => {
    try {
      if (!id) return null;
      const response = await crmApiClient.get(`/billing/invoices/${id}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5. PATCH /api/billing/invoices/:id/issue
   * Issue invoice (freeze snapshot, debit customer ledger, mark lines INVOICED)
   * @param {string} id
   */
  issueInvoice: async (id) => {
    try {
      const response = await crmApiClient.patch(`/billing/invoices/${id}/issue`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6. PATCH /api/billing/invoices/:id/cancel
   * Cancel draft invoice & release claimed dispatch lines back to billing pool
   * @param {string} id
   * @param {string} reason
   */
  cancelDraftInvoice: async (id, reason = '') => {
    try {
      const response = await crmApiClient.patch(`/billing/invoices/${id}/cancel`, { reason });
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6b. DELETE /api/billing/invoices/:id
   * Delete draft or cancelled invoice
   * @param {string} id
   */
  deleteInvoice: async (id) => {
    try {
      const response = await crmApiClient.delete(`/billing/invoices/${id}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 7. POST /api/billing/payments
   * Record customer payment
   * @param {Object} data - { customerId, amount, paymentMode, paymentReference, paymentDate, remarks }
   */
  recordPayment: async (data) => {
    try {
      const response = await crmApiClient.post('/billing/payments', data);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 8. GET /api/billing/payments
   * List recorded payments with filters
   * @param {Object} params - { page, limit, customerId, paymentMode, from, to, search }
   */
  listPayments: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/billing/payments', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 9. PATCH /api/billing/payments/:id/allocate
   * Allocate payment to invoices (partial / advance settlement)
   * @param {string} paymentId
   * @param {Object} data - { allocations: [{ invoiceId, amount }] }
   */
  allocatePayment: async (paymentId, data) => {
    try {
      const response = await crmApiClient.patch(`/billing/payments/${paymentId}/allocate`, data);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 9b. DELETE /api/billing/payments/:id
   * Delete payment & reverse ledger credits / allocations
   * @param {string} id
   */
  deletePayment: async (id) => {
    try {
      const response = await crmApiClient.delete(`/billing/payments/${id}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 10. GET /api/billing/customer-ledger/:customerId
   * Get customer ledger (immutable chronological audit trail)
   * @param {string} customerId
   * @param {Object} params - { from, to }
   */
  getCustomerLedger: async (customerId, params = {}) => {
    try {
      if (!customerId) return { entries: [], summary: {} };
      const response = await crmApiClient.get(`/billing/customer-ledger/${customerId}`, { params });
      return response.data?.data || response.data || { entries: [], summary: {} };
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 11. GET /api/billing/outstanding-report
   * Get aging analysis report per customer
   * @param {Object} params - { search, minOutstanding }
   */
  getOutstandingReport: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/billing/outstanding-report', { params });
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 12. GET /api/billing/financial-reports
   * Get KPI summary & financial analytics
   * @param {Object} params - { from, to }
   */
  getFinancialReports: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/billing/financial-reports', { params });
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 13. GET /api/billing/export
   * Export Invoices, Payments, or Customer Ledger to CSV
   * @param {Object} params - { type: 'invoices'|'payments'|'ledger', customerId, from, to }
   */
  exportBillingData: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/billing/export', {
        params,
        responseType: 'blob'
      });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 14. GET /api/billing/invoices/:id/pdf
   * Download or preview Tax Invoice PDF
   * @param {string} invoiceId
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

export default billingApi;
