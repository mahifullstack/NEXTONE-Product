import crmApiClient from './axios.js';

export const complaintApi = {
  getAll: async (params) => {
    try {
      const response = await crmApiClient.get('/material-rejections', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getQualityCalls: async (params) => {
    try {
      const response = await crmApiClient.get('/quality-calls', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getMaterialRejections: async (params) => {
    try {
      const response = await crmApiClient.get('/material-rejections', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  recordQualityCall: async (qualityCallData) => {
    // Quality OK & Quantity OK -> Happy Call -> Auto-close
    // Else -> Issue -> Auto generates service ticket
    try {
      const payload = {
        order_id: qualityCallData.orderId || qualityCallData.order_id,
        quality_ok: Boolean(qualityCallData.qualityOk ?? qualityCallData.quality_ok ?? true),
        quantity_ok: Boolean(qualityCallData.quantityOk ?? qualityCallData.quantity_ok ?? true),
        feedback_remarks: qualityCallData.feedback || qualityCallData.feedback_remarks || '',
        remarks: qualityCallData.feedback || qualityCallData.feedback_remarks || '',
        customer: qualityCallData.customer || qualityCallData.customerName,
        customerName: qualityCallData.customerName || qualityCallData.customer,
        issueTitle: qualityCallData.issueTitle || qualityCallData.issueSummary || '',
        issueDescription: qualityCallData.issueDescription || qualityCallData.description || ''
      };
      const response = await crmApiClient.post('/quality-calls', payload);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  recordMaterialRejection: async (rejectionData) => {
    try {
      const payload = {
        order_id: rejectionData.orderId || rejectionData.order_id,
        stage: rejectionData.stage || rejectionData.rejection_stage || 'Post-Dispatch Customer Site Rejection',
        rejected_by_type: rejectionData.rejected_by_type || rejectionData.rejectedByType || 'Customer',
        rejected_by_name: rejectionData.customer || rejectionData.customerName || rejectionData.rejected_by_name,
        reason: rejectionData.reason || rejectionData.rejection_reason,
        action_required: rejectionData.actionRequired || rejectionData.action_required || 'Rework and Replacement'
      };
      const response = await crmApiClient.post('/material-rejections', payload);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default complaintApi;