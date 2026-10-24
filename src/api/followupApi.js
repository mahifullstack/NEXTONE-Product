import crmApiClient from './axios.js';

const isMongoObjectId = (val) => typeof val === 'string' && /^[0-9a-fA-F]{24}$/.test(val.trim());

export const followupApi = {
  // GET /api/crm/followups (or /api/followups) — with optional filters
  getAll: async (params) => {
    try {
      try {
        const response = await crmApiClient.get('/crm/followups', { params });
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.get('/followups', { params });
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // GET /api/crm/followups/today
  getToday: async () => {
    try {
      try {
        const response = await crmApiClient.get('/crm/followups/today');
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.get('/followups/today');
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // GET /api/crm/followups/upcoming
  getUpcoming: async (params) => {
    try {
      try {
        const response = await crmApiClient.get('/crm/followups/upcoming', { params });
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.get('/followups/upcoming', { params });
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // GET /api/crm/followups/overdue
  getOverdue: async () => {
    try {
      try {
        const response = await crmApiClient.get('/crm/followups/overdue');
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.get('/followups/overdue');
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // GET /api/crm/followups/by-date
  getByDate: async (params) => {
    try {
      try {
        const response = await crmApiClient.get('/crm/followups/by-date', { params });
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.get('/followups/by-date', { params });
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // GET /api/crm/followups/by-stage
  getByStage: async () => {
    try {
      try {
        const response = await crmApiClient.get('/crm/followups/by-stage');
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.get('/followups/by-stage');
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // GET /api/crm/followups/:id
  getById: async (id) => {
    try {
      try {
        const response = await crmApiClient.get(`/crm/followups/${id}`);
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.get(`/followups/${id}`);
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // POST /api/crm/followups — Log follow-up activity
  create: async (followupData) => {
    try {
      const rawCustomerId = followupData.leadId || followupData.customerId || followupData.customer_id;
      const validCustomerId = isMongoObjectId(rawCustomerId) ? rawCustomerId : undefined;

      const payload = {
        ...(validCustomerId ? { customer_id: validCustomerId } : {}),
        follow_up_type: followupData.follow_up_type || followupData.type || 'Call',
        remarks:        followupData.remarks || followupData.notes || 'Routine client follow-up',
        outcome:        followupData.outcome || '',
        status:         followupData.status || 'Scheduled',
        completion_notes: followupData.completion_notes || followupData.completionNotes || '',
        next_follow_up_date: followupData.next_follow_up_date || followupData.nextFollowupDate || followupData.scheduledDate || new Date().toISOString(),
        stage:        followupData.stage_change && followupData.stage_change !== 'no_change' && followupData.stage_change !== ''
                        ? followupData.stage_change
                        : followupData.stage,
        stage_change: followupData.stage_change || null,
        latitude:     Number(followupData.latitude  || followupData.gpsCoordinates?.lat || 23.0225),
        longitude:    Number(followupData.longitude || followupData.gpsCoordinates?.lng || 72.5714),
        offline_captured: Boolean(followupData.isOfflineQueue || followupData.offline_captured),
      };

      try {
        const response = await crmApiClient.post('/crm/followups', payload);
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.post('/followups', payload);
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // POST /api/crm/followups/:id/attachment — Upload file to an existing follow-up
  uploadAttachment: async (followupId, file) => {
    try {
      if (!followupId) {
        console.warn('[followupApi] uploadAttachment: missing followup id');
        return null;
      }
      // Guard: local FLP- IDs are not valid MongoDB ObjectIds — skip backend call
      if (String(followupId).startsWith('FLP-')) {
        console.warn('[followupApi] uploadAttachment: skipping local FLP- id');
        return null;
      }

      const formData = new FormData();
      formData.append('file', file);

      // ⚠️ DO NOT set Content-Type manually — Axios/browser must auto-set it
      // so the multipart boundary is included. Manual header causes Multer to crash.
      try {
        const response = await crmApiClient.post(`/crm/followups/${followupId}/attachment`, formData);
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.post(`/followups/${followupId}/attachment`, formData);
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // PUT /api/crm/followups/:id — Update follow-up details & outcome
  update: async (id, data) => {
    try {
      if (!id) return { success: true, data };

      try {
        const response = await crmApiClient.put(`/crm/followups/${id}`, data);
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.put(`/followups/${id}`, data);
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // DELETE /api/crm/followups/{id} — Delete a follow-up by ID (Matches Swagger exact route)
  delete: async (id) => {
    try {
      if (!id) return { success: true };

      try {
        // Primary path: DELETE /api/crm/followups/{id}
        const response = await crmApiClient.delete(`/crm/followups/${id}`);
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          // Fallback path: DELETE /api/followups/{id}
          const fallbackRes = await crmApiClient.delete(`/followups/${id}`);
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      console.error('[followupApi] delete error:', err);
      throw err.response?.data || err;
    }
  },

  // POST /api/crm/followups/trigger-reminders
  triggerReminders: async () => {
    try {
      try {
        const response = await crmApiClient.post('/crm/followups/trigger-reminders');
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.post('/followups/trigger-reminders');
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // Batch sync for offline queued items
  syncBatch: async (queuedFollowups) => {
    try {
      const results = await Promise.allSettled(
        queuedFollowups.map(f => followupApi.create(f))
      );
      return { success: true, count: results.filter(r => r.status === 'fulfilled').length };
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default followupApi;