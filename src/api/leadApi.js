import crmApiClient from './axios.js';

const isValidLeadId = (val) => {
  if (!val || typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (trimmed.startsWith('mock-')) return false;
  return /^[0-9a-fA-F]{24}$/.test(trimmed) || trimmed.startsWith('CUST-') || trimmed.length > 3;
};

/**
 * CRM Leads & Customers API Client
 * Exact mirror of all Swagger endpoints under "CRM - Leads & Customers":
 * 1. GET    /api/leads                         - Get all Leads / Customers (with stage & area filtering)
 * 2. POST   /api/leads                         - Create a new Lead (auto-triggers area-based assignment)
 * 3. GET    /api/leads/{id}                    - Get single Lead / Customer by ID (complete 9-section details)
 * 4. PUT    /api/leads/{id}                    - Update Lead / Customer details
 * 5. PATCH  /api/leads/{id}                    - Partially Update Lead / Customer details
 * 6. DELETE /api/leads/{id}                    - Delete Lead / Customer (cascades cleanup of follow-ups, quotes, history; ?force=true for orders)
 * 7. GET    /api/leads/{leadId}/conversion-status - Get Lead Conversion Status & Lifecycle Linkages
 * 8. POST   /api/leads/{id}/convert            - Convert Lead directly into Customer Master
 * 9. PATCH  /api/leads/{id}/status             - Update Lead Pipeline Stage (Requires MANDATORY remark & creates follow-up atomically)
 * Extra:
 * 10. PUT   /api/leads/{id}/assign             - Reassign lead to owner / area
 * 11. GET   /api/leads/{id}/history            - Get timeline customer history
 */
export const leadApi = {
  /**
   * 1. GET /api/leads
   * Query params: { stage, area, isTerminal, search, owner, status }
   */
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
      const response = await crmApiClient.get('/leads', { params: cleanParams });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getLeads: function (params) {
    return this.getAll(params);
  },

  /**
   * 2. POST /api/leads
   * Create a new Lead (auto-triggers area-based assignment)
   */
  create: async (leadData) => {
    try {
      const VALID_SOURCES = ['Manual Entry', 'Manual', 'Manually', 'Website', 'Referral', 'Cold Call', 'Exhibition', 'Trade Expo', 'Trade Expo / Exhibition', 'IndiaMART', 'LinkedIn', 'WhatsApp', 'Direct Visit', 'Other'];
      let normalizedSource = 'Manual Entry';
      const rawSource = leadData.source || 'Manual Entry';
      if (VALID_SOURCES.includes(rawSource)) {
        normalizedSource = rawSource;
      } else {
        const s = String(rawSource).toLowerCase();
        if (s.includes('manual')) normalizedSource = 'Manual Entry';
        else if (s.includes('indiamart')) normalizedSource = 'IndiaMART';
        else if (s.includes('expo')) normalizedSource = 'Trade Expo';
        else if (s.includes('direct') || s.includes('enquiry') || s.includes('visit') || s.includes('inquiry')) normalizedSource = 'Direct Visit';
        else if (s.includes('referral') || s.includes('refer')) normalizedSource = 'Referral';
        else if (s.includes('cold') || s.includes('call') || s.includes('outreach')) normalizedSource = 'Cold Call';
        else if (s.includes('exhibit')) normalizedSource = 'Exhibition';
        else if (s.includes('whats') || s.includes('app')) normalizedSource = 'WhatsApp';
        else if (s.includes('linked')) normalizedSource = 'LinkedIn';
        else if (s.includes('web') || s.includes('site') || s.includes('online')) normalizedSource = 'Website';
        else normalizedSource = 'Other';
      }

      const payload = {
        companyName: leadData.companyName || leadData.company,
        mobile: leadData.mobile || leadData.phone,
        email: leadData.email || '',
        country: leadData.country || 'India',
        city: leadData.city || 'Ahmedabad',
        productRequirement: leadData.productRequirement || leadData.requirement || 'Standard Precision Component',
        source: normalizedSource,
        sourceDetails: leadData.sourceDetails || '',
        priority: leadData.priority || 'Medium',
        latitude: Number(leadData.latitude || leadData.coordinates?.lat || 23.0225),
        longitude: Number(leadData.longitude || leadData.coordinates?.lng || 72.5714),
      };

      if (Array.isArray(leadData.contactPersons) && leadData.contactPersons.length > 0) {
        payload.contactPersons = leadData.contactPersons;
      } else if (leadData.contactPerson || leadData.contactPerson1) {
        payload.contactPersons = [
          {
            name: leadData.contactPerson || leadData.contactPerson1,
            mobile: leadData.mobile || leadData.phone || '',
            email: leadData.email || '',
            designation: leadData.designation || 'Primary Contact',
            isPrimary: true,
          }
        ];
      }

      // Pass area to backend for auto-assignment resolution
      if (leadData.areaId) {
        payload.area = leadData.areaId;
      } else if (leadData.area) {
        payload.area = leadData.area;
      }

      if (leadData.owner) payload.owner = leadData.owner;
      if (leadData.jointOwner) payload.jointOwner = leadData.jointOwner;
      if (leadData.jointRemarks) payload.jointRemarks = leadData.jointRemarks;

      const response = await crmApiClient.post('/leads', payload);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  createLead: function (leadData) {
    return this.create(leadData);
  },

  /**
   * 3. GET /api/leads/{id}
   * Get single Lead / Customer by ID (complete 9-section details)
   */
  getById: async (id) => {
    try {
      if (!id) return null;
      const response = await crmApiClient.get(`/leads/${id}`);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getLeadById: function (id) {
    return this.getById(id);
  },

  /**
   * 4. PUT /api/leads/{id}
   * Update Lead / Customer details
   */
  update: async (id, leadData) => {
    try {
      if (!id || !isValidLeadId(id)) {
        return { success: true, data: leadData };
      }
      const cleanData = { ...leadData };
      if (cleanData.source) {
        const VALID_SOURCES = ['Manual Entry', 'Manual', 'Manually', 'Website', 'Referral', 'Cold Call', 'Exhibition', 'Trade Expo', 'Trade Expo / Exhibition', 'IndiaMART', 'LinkedIn', 'WhatsApp', 'Direct Visit', 'Other'];
        if (!VALID_SOURCES.includes(cleanData.source)) {
          const s = String(cleanData.source).toLowerCase();
          if (s.includes('manual')) cleanData.source = 'Manual Entry';
          else if (s.includes('indiamart')) cleanData.source = 'IndiaMART';
          else if (s.includes('expo')) cleanData.source = 'Trade Expo';
          else if (s.includes('direct') || s.includes('enquiry') || s.includes('visit') || s.includes('inquiry')) cleanData.source = 'Direct Visit';
          else if (s.includes('referral') || s.includes('refer')) cleanData.source = 'Referral';
          else if (s.includes('cold') || s.includes('call') || s.includes('outreach')) cleanData.source = 'Cold Call';
          else if (s.includes('exhibit')) cleanData.source = 'Exhibition';
          else if (s.includes('whats') || s.includes('app')) cleanData.source = 'WhatsApp';
          else if (s.includes('linked')) cleanData.source = 'LinkedIn';
          else if (s.includes('web') || s.includes('site') || s.includes('online')) cleanData.source = 'Website';
          else cleanData.source = 'Other';
        }
      }
      const response = await crmApiClient.put(`/leads/${id}`, cleanData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  updateLead: function (id, leadData) {
    return this.update(id, leadData);
  },

  /**
   * 5. PATCH /api/leads/{id}
   * Partially Update Lead / Customer details
   */
  patch: async (id, partialData) => {
    try {
      if (!id || !isValidLeadId(id)) {
        return { success: true, data: partialData };
      }
      const response = await crmApiClient.patch(`/leads/${id}`, partialData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  patchLead: function (id, partialData) {
    return this.patch(id, partialData);
  },

  /**
   * 6. DELETE /api/leads/{id}
   * Delete Lead / Customer (cascades cleanup of follow-ups, quotes, history; ?force=true for orders)
   */
  delete: async (id, force = true) => {
    try {
      if (!id) return { success: true };
      const response = await crmApiClient.delete(`/leads/${id}`, {
        params: force ? { force: true } : {}
      });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  deleteLead: function (id, force = true) {
    return this.delete(id, force);
  },

  /**
   * 7. GET /api/leads/{leadId}/conversion-status
   * Get Lead Conversion Status & Lifecycle Linkages
   */
  getConversionStatus: async (leadId) => {
    try {
      if (!leadId) return null;
      const response = await crmApiClient.get(`/leads/${leadId}/conversion-status`);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 8. POST /api/leads/{id}/convert
   * Convert Lead directly into Customer Master
   */
  convert: async (id, convertData = {}) => {
    try {
      if (!id) throw new Error('Lead ID is required for conversion');
      const response = await crmApiClient.post(`/leads/${id}/convert`, convertData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  convertLead: function (id, convertData = {}) {
    return this.convert(id, convertData);
  },

  /**
   * 9. PATCH /api/leads/{id}/status
   * Update Lead Pipeline Stage (Requires MANDATORY remark & creates follow-up atomically)
   */
  updateStatus: async (id, payload) => {
    try {
      if (!id || !isValidLeadId(id)) {
        return {
          success: true,
          message: 'Local stage updated successfully',
          data: { id, stage: payload.stage || payload.newStage }
        };
      }

      const body = {
        stage: payload.stage || payload.newStage,
        remark: payload.remark || payload.notes || 'Stage updated via CRM',
        follow_up_type: payload.follow_up_type || payload.followup?.type || 'Call',
        outcome: payload.outcome || `Stage transitioned to ${payload.stage || payload.newStage}`,
        next_follow_up_date: payload.next_follow_up_date || payload.followup?.nextFollowupDate || null,
        latitude: Number(payload.latitude || payload.followup?.latitude || 23.0225),
        longitude: Number(payload.longitude || payload.followup?.longitude || 72.5714),
        offline_captured: Boolean(payload.offline_captured),
        attachment: payload.attachment || null,
      };

      if (payload.jointOwner !== undefined) body.jointOwner = payload.jointOwner;
      if (payload.jointRemarks !== undefined) body.jointRemarks = payload.jointRemarks;

      const response = await crmApiClient.patch(`/leads/${id}/status`, body);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  updateLeadStatus: function (id, payload) {
    return this.updateStatus(id, payload);
  },
  changeStage: function (id, payload) {
    return this.updateStatus(id, payload);
  },

  /**
   * 10. PUT /api/leads/{id}/assign
   */
  assign: async (id, payload) => {
    try {
      if (!id || !isValidLeadId(id)) {
        return { success: true, data: payload };
      }
      const response = await crmApiClient.put(`/leads/${id}/assign`, payload);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  assignLead: function (id, payload) {
    return this.assign(id, payload);
  },

  /**
   * 11. GET /api/leads/{id}/history
   */
  getHistory: async (id) => {
    try {
      if (!id) return { success: true, data: [] };
      const response = await crmApiClient.get(`/leads/${id}/history`);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getLeadHistory: function (id) {
    return this.getHistory(id);
  },

  /**
   * 12. POST /api/leads/{id}/attachments
   */
  uploadAttachment: async (id, fileOrFormData) => {
    try {
      if (!id) throw new Error('Lead ID is required');
      let data = fileOrFormData;
      let headers = {};
      if (fileOrFormData instanceof File || fileOrFormData instanceof Blob) {
        data = new FormData();
        data.append('file', fileOrFormData);
        data.append('name', fileOrFormData.name);
        headers['Content-Type'] = 'multipart/form-data';
      }
      const response = await crmApiClient.post(`/leads/${id}/attachments`, data, { headers });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 13. DELETE /api/leads/{id}/attachments/{attachmentId}
   */
  deleteAttachment: async (id, attachmentId) => {
    try {
      if (!id || !attachmentId) return { success: true };
      const response = await crmApiClient.delete(`/leads/${id}/attachments/${attachmentId}`);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  }
};

export default leadApi;
