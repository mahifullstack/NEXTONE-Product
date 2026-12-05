import { ensureAuthToken, getStoredToken } from '../utils/api.js';

// Centralized Axios-compatible API client for CRM API communication
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const PUBLIC_QR_LOOKUP_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZhOWU1ZDdhZjhiYzNiODRmNDJiMDViMCIsImlhdCI6MTc5MTg5NDM0MiwiZXhwIjoyMTA3NDcwMzQyfQ.HrBS9NmQoxXWcgWlRNrCoRntxmluPBvTu6I6UD0V3Co';

class CrmApiClient {
  constructor(baseURL = API_BASE_URL) {
    this.baseURL = baseURL;
    this.interceptors = {
      request: { use: () => { } },
      response: { use: () => { } }
    };
  }

  async request(endpoint, options = {}) {
    let token = getStoredToken();
    if (!token && !endpoint.includes('/auth/login')) {
      try {
        token = await ensureAuthToken();
      } catch (e) { }
    }
    if (!token) {
      token = localStorage.getItem('nexton_token') || localStorage.getItem('niltone_token') || localStorage.getItem('token') || localStorage.getItem('crm_token');
    }
    // Allow public QR scanning without login token
    if (!token && (endpoint.includes('/sticker-qr/lookup') || endpoint.includes('/qr/'))) {
      token = PUBLIC_QR_LOOKUP_TOKEN;
    }

    const isFormData = options.body instanceof FormData;

    let activeCompanyId = null;
    try {
      const rawComp = localStorage.getItem('nexton_superadmin_active_company');
      if (rawComp) {
        const parsedComp = JSON.parse(rawComp);
        activeCompanyId = parsedComp._id || parsedComp.id || null;
      }
    } catch (e) { }

    const headers = {
      // Don't set Content-Type for FormData — browser must auto-set it WITH boundary
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(activeCompanyId ? { 'x-company-id': activeCompanyId } : {}),
      ...(options.headers || {})
    };

    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    let url = endpoint.startsWith('http') ? endpoint : `${this.baseURL}${cleanEndpoint}`;

    if (options.params) {
      const searchParams = new URLSearchParams();
      for (const [key, value] of Object.entries(options.params)) {
        if (value !== undefined && value !== null) {
          searchParams.append(key, value);
        }
      }
      const qs = searchParams.toString();
      if (qs) url += (url.includes('?') ? '&' : '?') + qs;
    }

    const fetchOptions = {
      method: options.method || 'GET',
      headers,
      // FormData must be passed as-is — never JSON.stringify it
      ...(options.body
        ? { body: isFormData ? options.body : typeof options.body === 'string' ? options.body : JSON.stringify(options.body) }
        : {})
    };

    try {
      const res = await fetch(url, fetchOptions);

      if (!res.ok) {
        let errData = null;
        try {
          errData = await res.json();
        } catch {
          try {
            errData = { message: await res.text() };
          } catch { }
        }
        const error = new Error(errData?.message || `HTTP ${res.status}`);
        error.response = { status: res.status, data: errData };
        throw error;
      }

      let data;
      const contentType = res.headers.get('content-type') || '';
      if (options.responseType === 'blob' || contentType.includes('application/pdf') || contentType.includes('application/octet-stream') || contentType.includes('text/csv')) {
        data = await res.blob();
      } else if (options.responseType === 'arraybuffer') {
        data = await res.arrayBuffer();
      } else if (options.responseType === 'text') {
        data = await res.text();
      } else {
        data = await res.json().catch(() => null);
      }

      return { data, status: res.status, ok: res.ok, headers: res.headers };
    } catch (err) {
      if (!err.response) {
        err.response = { status: 500, data: { message: err.message } };
      }
      throw err;
    }
  }

  get(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'GET' });
  }

  post(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'POST', body });
  }

  put(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'PUT', body });
  }

  patch(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'PATCH', body });
  }

  delete(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'DELETE' });
  }

  create(config = {}) {
    return new CrmApiClient(config.baseURL || this.baseURL);
  }
}

export const crmApiClient = new CrmApiClient();
export default crmApiClient;
