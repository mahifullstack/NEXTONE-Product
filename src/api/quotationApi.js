import crmApiClient from './axios.js';

const isMongoObjectId = (val) => typeof val === 'string' && /^[0-9a-fA-F]{24}$/.test(val.trim());

export const quotationApi = {
  // 1. GET /api/quotations - List quotations with search, customer filter, status filter, and pagination
  getAll: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/quotations', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 2. GET /api/quotations/{id} - Get single quotation by ID or quotationNo (e.g. QT-00001)
  getById: async (id) => {
    try {
      if (!id) return null;
      const response = await crmApiClient.get(`/quotations/${id}`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 3. POST /api/quotations - Create a new quotation in DRAFT status with automatic calculations
  create: async (quotationData) => {
    try {
      const rawCustomerId = quotationData.customerId || quotationData.customer_id || quotationData.leadId;
      const validCustomerId = rawCustomerId && String(rawCustomerId).trim() ? String(rawCustomerId).trim() : undefined;

      // Map line items to ensure both lineItems and items conform to backend schema
      const formattedItems = (quotationData.lineItems || quotationData.items || []).map(item => {
        const pName = (item.name || item.productOrService || item.productName || item.product_name || item.product || item.item || item.description || 'Precision Item').toString().trim();
        const pDesc = (item.description || item.desc || '').toString().trim();
        return {
          productOrService: pName,
          name: pName,
          productName: pName,
          product_name: pName,
          product: pName,
          item: pName,
          description: pDesc,
          productCode: item.productCode || '',
          colourCode: item.colourCode || '',
          customerColourCode: item.customerColourCode || '',
          quantity: Number(item.quantity || item.qty || 1),
          rate: Number(item.rate || item.unitPrice || 0),
          discount: Number(item.discount || 0),
          taxPercent: Number(item.taxPercent || item.tax || 18),
          unit: item.unit || item.uom || 'PCS',
          uom: item.uom || item.unit || 'PCS',
          // Dimension inputs for UNIT-type items (Feet + Inches)
          ...(item.unit === 'UNIT' ? {
            lengthFt: item.lengthFt !== '' && item.lengthFt !== undefined ? Number(item.lengthFt) : undefined,
            lengthIn: item.lengthIn !== '' && item.lengthIn !== undefined ? Number(item.lengthIn) : undefined,
            widthFt: item.widthFt !== '' && item.widthFt !== undefined ? Number(item.widthFt) : undefined,
            widthIn: item.widthIn !== '' && item.widthIn !== undefined ? Number(item.widthIn) : undefined,
            heightFt: item.heightFt !== '' && item.heightFt !== undefined ? Number(item.heightFt) : undefined,
            heightIn: item.heightIn !== '' && item.heightIn !== undefined ? Number(item.heightIn) : undefined
          } : {})
        };
      });

      const payload = {
        customerId: validCustomerId,
        customer_id: validCustomerId,
        leadId: validCustomerId || quotationData.leadId || undefined,
        customerCode: quotationData.customerCode || undefined,
        customerName: quotationData.customerName || quotationData.companyName || quotationData.customer || '',
        companyName: quotationData.companyName || quotationData.customerName || quotationData.customer || '',
        contactPerson: quotationData.contactPerson || '',
        lineItems: formattedItems,
        items: formattedItems, // backward compatibility
        paymentTerms: quotationData.paymentTerms || '',
        deliveryTerms: quotationData.deliveryTerms || '',
        termsAndConditions: quotationData.termsAndConditions || quotationData.terms || '',
        notes: quotationData.notes || '',
        validUntil: quotationData.validUntil || undefined
      };

      const response = await crmApiClient.post('/quotations', payload);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 4. PUT /api/quotations/{id} - Update quotation (editable only while in DRAFT status)
  update: async (id, quotationData) => {
    try {
      const rawCustomerId = quotationData.customerId || quotationData.customer_id || quotationData.leadId;
      const validCustomerId = rawCustomerId && String(rawCustomerId).trim() ? String(rawCustomerId).trim() : undefined;

      const formattedItems = (quotationData.lineItems || quotationData.items || []).map(item => {
        const pName = (item.name || item.productOrService || item.productName || item.product_name || item.product || item.item || item.description || 'Precision Item').toString().trim();
        const pDesc = (item.description || item.desc || '').toString().trim();
        return {
          productOrService: pName,
          name: pName,
          productName: pName,
          product_name: pName,
          product: pName,
          item: pName,
          description: pDesc,
          productCode: item.productCode || '',
          colourCode: item.colourCode || '',
          customerColourCode: item.customerColourCode || '',
          quantity: Number(item.quantity || item.qty || 1),
          rate: Number(item.rate || item.unitPrice || 0),
          discount: Number(item.discount || 0),
          taxPercent: Number(item.taxPercent || item.tax || 18),
          unit: item.unit || item.uom || 'PCS',
          uom: item.uom || item.unit || 'PCS',
          ...(item.unit === 'UNIT' ? {
            lengthFt: item.lengthFt !== '' && item.lengthFt !== undefined ? Number(item.lengthFt) : undefined,
            lengthIn: item.lengthIn !== '' && item.lengthIn !== undefined ? Number(item.lengthIn) : undefined,
            widthFt: item.widthFt !== '' && item.widthFt !== undefined ? Number(item.widthFt) : undefined,
            widthIn: item.widthIn !== '' && item.widthIn !== undefined ? Number(item.widthIn) : undefined,
            heightFt: item.heightFt !== '' && item.heightFt !== undefined ? Number(item.heightFt) : undefined,
            heightIn: item.heightIn !== '' && item.heightIn !== undefined ? Number(item.heightIn) : undefined
          } : {})
        };
      });

      const payload = {
        customerId: validCustomerId,
        customer_id: validCustomerId,
        leadId: validCustomerId || quotationData.leadId || undefined,
        customerCode: quotationData.customerCode || undefined,
        customerName: quotationData.customerName || quotationData.companyName || quotationData.customer,
        companyName: quotationData.companyName || quotationData.customerName || quotationData.customer,
        contactPerson: quotationData.contactPerson,
        lineItems: formattedItems,
        items: formattedItems,
        paymentTerms: quotationData.paymentTerms,
        deliveryTerms: quotationData.deliveryTerms,
        termsAndConditions: quotationData.termsAndConditions || quotationData.terms,
        notes: quotationData.notes,
        validUntil: quotationData.validUntil,
        status: quotationData.status || undefined
      };

      const response = await crmApiClient.put(`/quotations/${id}`, payload);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 5. DELETE /api/quotations/{id} - Delete or cancel quotation
  delete: async (id) => {
    try {
      const response = await crmApiClient.delete(`/quotations/${id}`);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 6. POST /api/quotations/{id}/revise - Create a new revision (e.g. QT-00001 -> QT-00001-R1)
  revise: async (id, data = {}) => {
    try {
      const response = await crmApiClient.post(`/quotations/${id}/revise`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 7. POST /api/quotations/{id}/submit-approval - Submit DRAFT quotation for approval (DRAFT -> PENDING_APPROVAL)
  submitApproval: async (id) => {
    try {
      const response = await crmApiClient.post(`/quotations/${id}/submit-approval`, {});
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 8. POST /api/quotations/{id}/approve - Approve quotation (PENDING_APPROVAL -> APPROVED)
  approve: async (id) => {
    try {
      const response = await crmApiClient.post(`/quotations/${id}/approve`, {});
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 9. POST /api/quotations/{id}/reject - Reject quotation with required reason
  reject: async (id, reason) => {
    try {
      const payload = typeof reason === 'string' ? { reason } : reason;
      const response = await crmApiClient.post(`/quotations/${id}/reject`, payload);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 10. POST /api/quotations/{id}/send - Mark approved quotation as SENT to customer (APPROVED -> SENT)
  send: async (id) => {
    try {
      const response = await crmApiClient.post(`/quotations/${id}/send`, {});
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 11. POST /api/quotations/{id}/accept - Customer accepts quotation (SENT -> ACCEPTED)
  accept: async (id) => {
    try {
      const response = await crmApiClient.post(`/quotations/${id}/accept`, {});
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 12. POST /api/quotations/{id}/expire - Mark quotation as EXPIRED
  expire: async (id) => {
    try {
      const response = await crmApiClient.post(`/quotations/${id}/expire`, {});
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 13. GET /api/quotations/{id}/pdf - Generate and stream professional Nexton Quotation PDF
  getPdfBlob: async (id) => {
    let token = (localStorage.getItem('nexton_token') || localStorage.getItem('niltone_token')) || localStorage.getItem('token') || localStorage.getItem('crm_token');
    const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
    const cleanBase = API_BASE_URL.replace(/\/+$/, '');
    const url = `${cleanBase}/quotations/${id}/pdf`;

    const res = await fetch(url, {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => 'Failed to load PDF');
      throw new Error(errText || `Server responded with ${res.status}`);
    }

    return await res.blob();
  },

  // 14. POST /api/quotations/{id}/convert-to-order - Convert quotation to Sales Order (ACCEPTED -> creates Sales Order)
  convertToOrder: async (id) => {
    try {
      const response = await crmApiClient.post(`/quotations/${id}/convert-to-order`, {});
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 15. Flexible status updater (handles both lifecycle routes and direct status update)
  updateStatus: async (id, status, notes = '') => {
    const normalized = String(status).toUpperCase().trim();
    try {
      if (normalized === 'PENDING_APPROVAL') {
        const response = await crmApiClient.post(`/quotations/${id}/submit-approval`, {});
        return response.data?.data || response.data;
      } else if (normalized === 'APPROVED') {
        const response = await crmApiClient.post(`/quotations/${id}/approve`, {});
        return response.data?.data || response.data;
      } else if (normalized === 'REJECTED') {
        const reason = typeof notes === 'string' && notes.trim() ? notes.trim() : 'Rejected by reviewer';
        const response = await crmApiClient.post(`/quotations/${id}/reject`, { reason });
        return response.data?.data || response.data;
      } else if (normalized === 'SENT') {
        const response = await crmApiClient.post(`/quotations/${id}/send`, {});
        return response.data?.data || response.data;
      } else if (normalized === 'ACCEPTED') {
        const response = await crmApiClient.post(`/quotations/${id}/accept`, {});
        return response.data?.data || response.data;
      } else if (normalized === 'EXPIRED') {
        const response = await crmApiClient.post(`/quotations/${id}/expire`, {});
        return response.data?.data || response.data;
      }
    } catch (lifecycleErr) {
      console.warn('Lifecycle endpoint error, falling back to direct update:', lifecycleErr);
    }

    // Direct status update fallback (PATCH /status or PUT /:id)
    try {
      const patchRes = await crmApiClient.patch(`/quotations/${id}/status`, { status: normalized, notes, reason: notes });
      return patchRes.data?.data || patchRes.data;
    } catch {
      try {
        const putRes = await crmApiClient.put(`/quotations/${id}`, { status: normalized, notes, reason: notes });
        return putRes.data?.data || putRes.data;
      } catch (err) {
        throw err.response?.data || err;
      }
    }
  },

  // 16. GET /api/quotations/next-colour-code - Auto-fetch system-wide series shade/colour codes
  getNextColourCode: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/quotations/next-colour-code', { params });
      return response.data?.data || response.data;
    } catch (err) {
      console.warn('Failed to fetch next colour code from server:', err);
      return null;
    }
  }
};

export default quotationApi;
