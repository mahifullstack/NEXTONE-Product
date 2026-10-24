import crmApiClient from './axios.js';

export const customerApi = {
  /**
   * 1. GET /api/customers - List customers with search, status, and filters
   * @param {Object} params - { search, status, convertedOnly, city, page, limit, sortBy, sortOrder }
   */
  getAll: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/customers', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  getCustomers: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/customers', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2. GET /api/customers/{id} - Get single customer by ID or customerCode with orderSummary
   */
  getById: async (id) => {
    try {
      if (!id) return null;
      const response = await crmApiClient.get(`/customers/${id}`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3. POST /api/customers - Create new customer master
   */
  create: async (customerData) => {
    try {
      const response = await crmApiClient.post('/customers', customerData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4. PUT /api/customers/{id} - Update customer master record
   */
  update: async (id, updateData) => {
    try {
      const response = await crmApiClient.put(`/customers/${id}`, updateData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5. PATCH /api/customers/{id}/status - Toggle active/inactive
   */
  updateStatus: async (id, status) => {
    try {
      const response = await crmApiClient.patch(`/customers/${id}/status`, { status });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6. DELETE /api/customers/{id} - Soft delete / deactivate customer
   */
  delete: async (id) => {
    try {
      const response = await crmApiClient.delete(`/customers/${id}`);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 7. POST /api/customers/from-lead/{leadId} - Convert lead into customer
   */
  convertFromLead: async (leadId, data = {}) => {
    try {
      const response = await crmApiClient.post(`/customers/from-lead/${leadId}`, data);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 8. POST /api/customers/{id}/documents - Upload customer documents
   */
  uploadDocument: async (id, formData) => {
    try {
      const response = await crmApiClient.post(`/customers/${id}/documents`, formData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  }
};

export default customerApi;
