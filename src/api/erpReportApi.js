/**
 * NEXTON — Enterprise Reporting Engine (Module 32) API Client
 * Aligned 100% with Swagger / OpenAPI and backend endpoints (/api/reports):
 * 1. GET    /api/reports                                  - List Available Report Types
 * 2. GET    /api/reports/{reportKey}/columns              - Get Column Master for Report
 * 3. GET    /api/reports/{reportKey}                      - Query Live Report Data
 * 4. POST   /api/reports/{reportKey}/export               - Export Report (CSV or Landscape PDF)
 * 5. GET    /api/reports/export-jobs/{id}                 - Get Export Job Status or Download Result
 * 6. GET    /api/reports/{reportKey}/templates            - List Saved Report Templates
 * 7. POST   /api/reports/{reportKey}/templates            - Save Report Template
 * 8. DELETE /api/reports/{reportKey}/templates/{id}        - Delete Saved Template
 * 9. PATCH  /api/reports/admin/definitions/{reportKey}    - Admin Update Report Definition
 * 10. PATCH /api/reports/admin/columns/{reportKey}/{col}  - Admin Update Report Column
 */

import { crmApiClient } from './axios.js';

const BASE = '/reports';

export const erpReportApi = {
  /**
   * 1. GET /api/reports - List Available Report Types
   */
  getAvailableReports: async () => {
    try {
      const res = await crmApiClient.get(BASE);
      return {
        success: true,
        count: res.data?.count || (Array.isArray(res.data?.data) ? res.data.data.length : 0),
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[erpReportApi] getAvailableReports error:', err);
      throw err;
    }
  },

  /**
   * 2. GET /api/reports/{reportKey}/columns - Get Column Master for Report
   */
  getReportColumns: async (reportKey) => {
    try {
      const res = await crmApiClient.get(`${BASE}/${encodeURIComponent(reportKey)}/columns`);
      return {
        success: true,
        reportKey: res.data?.reportKey || reportKey,
        count: res.data?.count || 0,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error(`[erpReportApi] getReportColumns for ${reportKey} error:`, err);
      throw err;
    }
  },

  /**
   * 3. GET /api/reports/{reportKey} - Query Live Report Data
   * @param {string} reportKey
   * @param {object} params { startDate, endDate, columns, sortField, sortDirection, page, limit, ...filters }
   */
  getReportData: async (reportKey, params = {}) => {
    try {
      const res = await crmApiClient.get(`${BASE}/${encodeURIComponent(reportKey)}`, {
        params,
      });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination || {
          total: res.data?.total || 0,
          page: res.data?.page || 1,
          limit: res.data?.limit || 50,
          totalPages: res.data?.totalPages || 1,
        },
        meta: res.data?.meta || {},
        reportKey: res.data?.reportKey || reportKey,
      };
    } catch (err) {
      console.error(`[erpReportApi] getReportData for ${reportKey} error:`, err);
      throw err;
    }
  },

  /**
   * 4. POST /api/reports/{reportKey}/export - Export Report (CSV or Landscape PDF)
   * @param {string} reportKey
   * @param {object} payload { startDate, endDate, format: 'EXCEL'|'PDF', columns, filters, sort, isAsync }
   */
  exportReport: async (reportKey, payload = {}) => {
    try {
      const isAsync = Boolean(payload.isAsync);
      const format = (payload.format || 'EXCEL').toUpperCase();

      if (isAsync) {
        const res = await crmApiClient.post(
          `${BASE}/${encodeURIComponent(reportKey)}/export`,
          payload
        );
        return {
          success: true,
          isAsync: true,
          jobId: res.data?.jobId,
          message: res.data?.message || 'Export job queued',
          statusUrl: res.data?.statusUrl,
        };
      }

      // Synchronous binary download (CSV or PDF)
      const token =
        (localStorage.getItem('nexton_token') || localStorage.getItem('niltone_token')) ||
        localStorage.getItem('token') ||
        localStorage.getItem('crm_token') ||
        '';

      const url = `/api${BASE}/${encodeURIComponent(reportKey)}/export`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let errJson = null;
        try {
          errJson = await response.json();
        } catch {
          errJson = { message: `Export failed with HTTP ${response.status}` };
        }
        throw new Error(errJson.message || `Export failed: ${response.statusText}`);
      }

      const blob = await response.blob();
      const contentDisposition = response.headers.get('content-disposition');
      let fileName = `${reportKey}_${new Date().toISOString().split('T')[0]}.${format === 'PDF' ? 'pdf' : 'csv'}`;
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^";]+)"?/);
        if (match && match[1]) fileName = match[1];
      }

      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);

      return {
        success: true,
        isAsync: false,
        fileName,
      };
    } catch (err) {
      console.error(`[erpReportApi] exportReport for ${reportKey} error:`, err);
      throw err;
    }
  },

  /**
   * 5. GET /api/reports/export-jobs/{id} - Get Export Job Status or Download Result
   */
  getExportJobStatus: async (jobId) => {
    try {
      const res = await crmApiClient.get(`${BASE}/export-jobs/${encodeURIComponent(jobId)}`);
      return {
        success: true,
        data: res.data?.data || res.data,
      };
    } catch (err) {
      console.error(`[erpReportApi] getExportJobStatus for ${jobId} error:`, err);
      throw err;
    }
  },

  /**
   * 6. GET /api/reports/{reportKey}/templates - List Saved Report Templates
   */
  getTemplates: async (reportKey) => {
    try {
      const res = await crmApiClient.get(`${BASE}/${encodeURIComponent(reportKey)}/templates`);
      return {
        success: true,
        reportKey: res.data?.reportKey || reportKey,
        count: res.data?.count || 0,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error(`[erpReportApi] getTemplates for ${reportKey} error:`, err);
      throw err;
    }
  },

  /**
   * 7. POST /api/reports/{reportKey}/templates - Save Report Template
   * @param {string} reportKey
   * @param {object} payload { name, scope: 'PERSONAL'|'SHARED'|'GLOBAL', columns, defaultFilters, defaultSort }
   */
  createTemplate: async (reportKey, payload) => {
    try {
      const res = await crmApiClient.post(
        `${BASE}/${encodeURIComponent(reportKey)}/templates`,
        payload
      );
      return {
        success: true,
        message: res.data?.message || 'Report template saved successfully',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error(`[erpReportApi] createTemplate for ${reportKey} error:`, err);
      throw err;
    }
  },

  /**
   * 8. DELETE /api/reports/{reportKey}/templates/{id} - Delete Saved Template
   */
  deleteTemplate: async (reportKey, templateId) => {
    try {
      const res = await crmApiClient.delete(
        `${BASE}/${encodeURIComponent(reportKey)}/templates/${encodeURIComponent(templateId)}`
      );
      return {
        success: true,
        message: res.data?.message || 'Report template deleted successfully',
      };
    } catch (err) {
      console.error(`[erpReportApi] deleteTemplate error:`, err);
      throw err;
    }
  },

  /**
   * 9. PATCH /api/reports/admin/definitions/{reportKey} - Admin Update Report Definition
   */
  updateReportDefinition: async (reportKey, payload) => {
    try {
      const res = await crmApiClient.patch(
        `${BASE}/admin/definitions/${encodeURIComponent(reportKey)}`,
        payload
      );
      return {
        success: true,
        message: res.data?.message || 'Report definition updated',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error(`[erpReportApi] updateReportDefinition error:`, err);
      throw err;
    }
  },

  /**
   * 10. PATCH /api/reports/admin/columns/{reportKey}/{columnKey} - Admin Update Report Column
   */
  updateReportColumn: async (reportKey, columnKey, payload) => {
    try {
      const res = await crmApiClient.patch(
        `${BASE}/admin/columns/${encodeURIComponent(reportKey)}/${encodeURIComponent(columnKey)}`,
        payload
      );
      return {
        success: true,
        message: res.data?.message || 'Report column updated',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error(`[erpReportApi] updateReportColumn error:`, err);
      throw err;
    }
  },
};

export default erpReportApi;
