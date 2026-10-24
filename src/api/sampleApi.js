import crmApiClient from './axios.js';

export const sampleApi = {
  // 1. GET /api/samples - Get all Sample Requests (filter by customer_id or status)
  getAll: async (params = {}) => {
    try {
      const cleanParams = {};
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== '' && v !== 'all' && v !== 'All') {
            cleanParams[k] = v;
          }
        });
      }
      const response = await crmApiClient.get('/samples', { params: cleanParams });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 2. POST /api/samples - Create a new Sample Request (items & dispatch details)
  create: async (sampleData) => {
    try {
      const rawCustomerId = sampleData.customerId || sampleData.customer_id || sampleData.leadId;
      const validCustomerId = rawCustomerId && String(rawCustomerId).trim() ? String(rawCustomerId).trim() : undefined;

      // Format items list with product as primary field
      const formattedItems = Array.isArray(sampleData.items) && sampleData.items.length > 0
        ? sampleData.items.map(it => ({
            product: it.product || it.item || it.name || 'Sample Product',
            quantity: Number(it.quantity || it.qty || 1),
            specification: it.specification || '',
            notes: it.notes || it.remarks || ''
          }))
        : [{
            product: sampleData.product || sampleData.item || 'Sample Product',
            quantity: Number(sampleData.quantity || sampleData.qty || 1),
            specification: sampleData.specification || '',
            notes: sampleData.notes || sampleData.remarks || ''
          }];

      const totalQuantity = formattedItems.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
      const primaryProduct = formattedItems[0]?.product || 'Sample Product';

      const payload = {
        customerId: validCustomerId,
        customer_id: validCustomerId,
        leadId: validCustomerId,
        customerName: sampleData.customerName || sampleData.customer || sampleData.companyName || '',
        customer: sampleData.customer || sampleData.customerName || sampleData.companyName || '',
        companyName: sampleData.companyName || sampleData.customerName || sampleData.customer || '',
        items: formattedItems,
        product: formattedItems.length > 1 ? `${primaryProduct} (+${formattedItems.length - 1} more)` : primaryProduct,
        quantity: totalQuantity,
        specification: sampleData.specification || formattedItems.map(it => it.specification).filter(Boolean).join(' | '),
        notes: sampleData.notes || sampleData.remarks || '',
        remarks: sampleData.remarks || sampleData.notes || '',
        status: sampleData.status || 'Requested',
        courierDetails: sampleData.courierDetails || sampleData.trackingNumber || undefined,
        trackingNumber: sampleData.trackingNumber || sampleData.courierDetails || undefined
      };

      const response = await crmApiClient.post('/samples', payload);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 3. GET /api/samples/{id} - Get Sample Request by ID or sample_no
  getById: async (id) => {
    try {
      if (!id) return null;
      const response = await crmApiClient.get(`/samples/${id}`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 4. PUT /api/samples/{id} - Direct update Sample Request (items, notes, courier details)
  update: async (id, sampleData) => {
    try {
      if (!id) throw new Error('Sample ID is required');
      try {
        const response = await crmApiClient.put(`/samples/${id}`, sampleData);
        return response.data?.data || response.data;
      } catch (putErr) {
        if (putErr.response?.status === 404 || putErr.response?.status === 405) {
          const patchRes = await crmApiClient.patch(`/samples/${id}`, sampleData);
          return patchRes.data?.data || patchRes.data;
        }
        throw putErr;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 5. DELETE /api/samples/{id} - Delete Sample Request
  delete: async (id) => {
    try {
      if (!id) return { success: true };
      const response = await crmApiClient.delete(`/samples/${id}`);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 6. Status transition helper
  updateStatus: async (id, status, remarks = '', dispatch_details = null) => {
    try {
      const payload = {
        status,
        remarks,
        notes: remarks,
        feedback: remarks
      };
      if (dispatch_details) {
        payload.dispatch_details = dispatch_details;
        payload.courier_name = dispatch_details.courier_name || dispatch_details.courierPartner || '';
        payload.tracking_no = dispatch_details.tracking_no || dispatch_details.trackingNumber || '';
      }
      try {
        const patchRes = await crmApiClient.patch(`/samples/${id}/status`, payload);
        return patchRes.data?.data || patchRes.data;
      } catch (patchErr) {
        if (patchErr.response?.status === 404 || patchErr.response?.status === 405) {
          try {
            const fallbackPatch = await crmApiClient.patch(`/crm/samples/${id}/status`, payload);
            return fallbackPatch.data?.data || fallbackPatch.data;
          } catch {}
        }
        const putRes = await crmApiClient.put(`/samples/${id}`, payload);
        return putRes.data?.data || putRes.data;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  }
};

export default sampleApi;
