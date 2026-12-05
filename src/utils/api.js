

export const REMOTE_API_URL = '/api';
export const LOCAL_API_URL = '/api';

export const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL || '';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  (BACKEND_URL ? `${BACKEND_URL}/api` : '/api');

export const UPLOADS_URL =
  import.meta.env.VITE_UPLOADS_URL || (BACKEND_URL ? `${BACKEND_URL}/uploads` : '/uploads');

/**
 * JWT validity check (decodes payload and checks exp timestamp)
 */
export function isJwtValid(token) {
  if (!token || typeof token !== 'string') return false;
  try {
    const parts = token.trim().split('.');
    if (parts.length !== 3) return false;
    let base64Url = parts[1];
    let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4 !== 0) {
      base64 += '=';
    }
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(jsonPayload);
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      return false; // Token expired
    }
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Token management helpers
 */
export function getStoredToken() {
  const candidateKeys = ['niltone_token', 'nexton_token', 'token', 'crm_token'];
  for (const key of candidateKeys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw && typeof raw === 'string') {
        const clean = raw.trim();
        if (clean && clean !== 'null' && clean !== 'undefined' && clean.includes('.')) {
          if (isJwtValid(clean)) {
            // Keep all storage keys in sync so no part of the app is unauthenticated
            candidateKeys.forEach(k => {
              try {
                if (localStorage.getItem(k) !== clean) {
                  localStorage.setItem(k, clean);
                }
              } catch { }
            });
            return clean;
          }
        }
      }
    } catch { }
  }

  // Also check if currentUser object in storage contains a valid token
  try {
    const userKeys = ['niltone_task_user_v1', 'nexton_task_user_v1', 'nexton_user', 'niltone_user'];
    for (const uk of userKeys) {
      const rawUser = localStorage.getItem(uk);
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        const uToken = parsed?.token || parsed?._raw?.token;
        if (uToken && typeof uToken === 'string' && isJwtValid(uToken)) {
          setStoredToken(uToken);
          return uToken;
        }
      }
    }
  } catch { }

  return null;
}

export function setStoredToken(token) {
  if (token && typeof token === 'string' && token.trim()) {
    const cleanToken = token.trim();
    try {
      localStorage.setItem('niltone_token', cleanToken);
      localStorage.setItem('nexton_token', cleanToken);
      localStorage.setItem('token', cleanToken);
      localStorage.setItem('crm_token', cleanToken);
    } catch { }
  } else {
    removeStoredToken();
  }
}

export function removeStoredToken() {
  try {
    localStorage.removeItem('niltone_token');
    localStorage.removeItem('nexton_token');
    localStorage.removeItem('token');
    localStorage.removeItem('crm_token');
  } catch { }
}

/**
 * Returns the currently stored JWT token only.
 * Does NOT auto-login — user must explicitly sign in via the Login page.
 */
export async function ensureAuthToken() {
  return getStoredToken() || null;
}

/**
 * Generic helper to make authenticated requests to the live Render backend API
 * with automatic silent authentication and 401 retry handling
 * @param {string} endpoint - Relative path (e.g. '/tasks', '/auth/login')
 * @param {object} options - Fetch options (method, headers, body)
 * @param {boolean} isRetry - Internal flag to prevent infinite retry loops
 */
export async function apiRequest(endpoint, options = {}, isRetry = false) {
  // Determine if this is a public (no-auth) endpoint
  const cleanPath = endpoint.split('?')[0]; // strip query params for matching
  const isAuthEndpoint =
    cleanPath.includes('/auth/login') ||
    cleanPath.includes('/auth/forgot-password') ||
    cleanPath.includes('/auth/verify-reset-otp') ||
    cleanPath.includes('/auth/reset-password') ||
    cleanPath.includes('/auth/register') ||
    cleanPath.includes('/health');

  let token = getStoredToken();
  if (!token && !isAuthEndpoint) {
    token = await ensureAuthToken();
  }

  if (!token && !isAuthEndpoint) {
    const error = new Error('Your session has expired. Please log in again to continue.');
    error.status = 401;
    throw error;
  }

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  let activeCompanyId = null;
  try {
    const rawComp = localStorage.getItem('nexton_superadmin_active_company');
    if (rawComp) {
      const parsedComp = JSON.parse(rawComp);
      activeCompanyId = parsedComp._id || parsedComp.id || null;
    }
  } catch (e) { }

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(activeCompanyId ? { 'x-company-id': activeCompanyId } : {}),
    ...(options.headers || {})
  };

  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const primaryUrl = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${cleanEndpoint}`;

  const controller = new AbortController();
  const timeoutMs = options.timeout || 25000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(primaryUrl, {
      ...options,
      headers,
      signal: options.signal || controller.signal
    });
    clearTimeout(timeoutId);

    const data = await response.json().catch(() => null);

    // On 401 Unauthorized — token expired or invalid
    if (response.status === 401 && !isAuthEndpoint) {
      const isBearerError = (data?.message || '').toLowerCase().includes('bearer') || (data?.message || '').toLowerCase().includes('token');
      const friendlyMessage = isBearerError
        ? 'Your session has expired or authentication failed. Please log in again.'
        : (data?.message || 'Unauthorized. Please log in again.');
      const error = new Error(friendlyMessage);
      error.status = 401;
      error.data = data;
      throw error;
    }

    if (!response.ok) {
      const error = new Error(data?.message || `HTTP error! status: ${response.status}`);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (err) {
    // If network glitch occurred and not an HTTP status error, retry once after short backoff
    if (!err.status && !isRetry && !endpoint.startsWith('http')) {
      try {
        await new Promise((r) => setTimeout(r, 1000));
        return await apiRequest(endpoint, options, true);
      } catch (retryErr) {
        throw retryErr;
      }
    }
    throw err;
  }
}

// -------------------------------------------------------------
// 1. Authentication APIs (/api/auth)
// -------------------------------------------------------------
export const authApi = {
  login: (credentials) =>
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    }),

  getMe: () =>
    apiRequest('/auth/me', {
      method: 'GET'
    }),

  register: (userData) =>
    apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    }),

  logout: () =>
    apiRequest('/auth/logout', {
      method: 'POST'
    }).catch(() => ({})),

  // Step 1: Forgot Password - Generate & Send Real Reset Link to Email
  forgotPassword: (payload) =>
    apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  // Verify Reset Password Token
  verifyResetToken: (token) =>
    apiRequest(`/auth/verify-reset-token/${encodeURIComponent(token)}`, {
      method: 'GET'
    }),

  // Step 2: Verify Password Reset OTP (optional fallback)
  verifyResetOtp: (payload) =>
    apiRequest('/auth/verify-reset-otp', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  // Step 3: Set New Password & Confirm Password
  resetPassword: (payload, token = '') =>
    apiRequest(token ? `/auth/reset-password/${encodeURIComponent(token)}` : '/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
};

// -------------------------------------------------------------
// 2. User Management APIs (/api/users)
// -------------------------------------------------------------
export const userApi = {
  getUsers: (params = {}) => {
    const cleanParams = {};
    const allowed = ['role', 'isActive', 'search', 'companyId', 'department', 'designation'];
    Object.keys(params).forEach((key) => {
      if (allowed.includes(key) && params[key] !== undefined && params[key] !== null && params[key] !== '') {
        cleanParams[key] = params[key];
      }
    });

    if (!cleanParams.companyId) {
      try {
        const rawComp = localStorage.getItem('nexton_superadmin_active_company');
        if (rawComp) {
          const parsed = JSON.parse(rawComp);
          if (parsed._id || parsed.id) cleanParams.companyId = parsed._id || parsed.id;
        }
      } catch (e) { }
    }

    const query = new URLSearchParams(cleanParams).toString();
    return apiRequest(`/users${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  createUser: (userData) => {
    let backendRole = 'employee';
    const r = (userData.role || userData.backendRole || '').toLowerCase();
    if (r === 'super_admin' || r === 'super admin' || r === 'superadmin') backendRole = 'super_admin';
    else if (r === 'admin' || r === 'company_admin' || r === 'company admin') backendRole = 'admin';
    else if (r === 'owner' || r === 'company_owner' || r === 'company owner') backendRole = 'owner';
    else if (r === 'manager' || r === 'sales_manager') backendRole = 'manager';
    else backendRole = 'employee';

    const payload = {
      name: (userData.name || '').trim(),
      email: (userData.email || '').trim().toLowerCase(),
      password: (userData.password || '').trim() || 'password123',
      role: backendRole,
      isActive: userData.isActive !== false,
      permissions: Array.isArray(userData.permissions) ? userData.permissions : []
    };

    if (userData.isCompanyOwner !== undefined) payload.isCompanyOwner = Boolean(userData.isCompanyOwner);
    if (userData.isCompanyAccount !== undefined) payload.isCompanyAccount = Boolean(userData.isCompanyAccount);
    if (userData.companyRole !== undefined) payload.companyRole = userData.companyRole;
    if (userData.companyId) payload.companyId = userData.companyId;
    if (userData.company) payload.company = userData.company;

    if (Array.isArray(userData.departmentIds) && userData.departmentIds.length > 0) {
      payload.departmentIds = userData.departmentIds.map((d) => (d?._id || d?.id || d)).filter(Boolean);
      payload.department = payload.departmentIds[0];
    } else {
      const deptId = userData.department?._id || userData.department?.id || userData.department;
      if (deptId && /^[0-9a-fA-F]{24}$/.test(String(deptId))) {
        payload.department = String(deptId);
        payload.departmentIds = [String(deptId)];
      }
    }

    if (userData.isHod !== undefined) {
      payload.isHod = Boolean(userData.isHod);
    }
    if (userData.designation && /^[0-9a-fA-F]{24}$/.test(String(userData.designation))) {
      payload.designation = String(userData.designation);
    }

    if (userData.reportingManager && /^[0-9a-fA-F]{24}$/.test(String(userData.reportingManager))) {
      payload.reportingManager = String(userData.reportingManager);
    }
    if (userData.mobile) {
      payload.mobile = String(userData.mobile).trim();
    }
    if (userData.validUntil !== undefined) {
      payload.validUntil = userData.validUntil ? userData.validUntil : null;
    }
    if (userData.validFrom !== undefined) {
      payload.validFrom = userData.validFrom ? userData.validFrom : null;
    }

    if (!payload.company && !payload.companyId) {
      try {
        const rawComp = localStorage.getItem('nexton_superadmin_active_company');
        if (rawComp) {
          const parsed = JSON.parse(rawComp);
          if (parsed._id || parsed.id) payload.company = parsed._id || parsed.id;
        }
      } catch (e) { }
    }

    return apiRequest('/users', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  updateUser: (id, userData) => {
    const payload = {};
    if (userData.name) payload.name = userData.name.trim();
    if (userData.email) payload.email = userData.email.trim().toLowerCase();
    if (userData.password && userData.password.trim()) payload.password = userData.password.trim();
    if (userData.role || userData.backendRole) {
      const r = (userData.role || userData.backendRole).toLowerCase();
      if (r === 'super_admin' || r === 'super admin' || r === 'superadmin') payload.role = 'super_admin';
      else if (r === 'admin' || r === 'company_admin' || r === 'company admin') payload.role = 'admin';
      else if (r === 'owner' || r === 'company_owner' || r === 'company owner') payload.role = 'owner';
      else if (r === 'manager' || r === 'sales_manager') payload.role = 'manager';
      else payload.role = 'employee';
    }
    if (userData.isCompanyOwner !== undefined) payload.isCompanyOwner = Boolean(userData.isCompanyOwner);
    if (userData.isCompanyAccount !== undefined) payload.isCompanyAccount = Boolean(userData.isCompanyAccount);
    if (userData.companyRole !== undefined) payload.companyRole = userData.companyRole;
    if (userData.companyId) payload.companyId = userData.companyId;
    if (userData.company) payload.company = userData.company;

    if (typeof userData.isActive === 'boolean') payload.isActive = userData.isActive;
    if (Array.isArray(userData.departmentIds)) {
      payload.departmentIds = userData.departmentIds.map((d) => (d?._id || d?.id || d)).filter(Boolean);
      payload.department = payload.departmentIds.length > 0 ? payload.departmentIds[0] : null;
    } else if (userData.department !== undefined) {
      const deptId = userData.department?._id || userData.department?.id || userData.department;
      payload.department = deptId && /^[0-9a-fA-F]{24}$/.test(String(deptId)) ? String(deptId) : null;
      payload.departmentIds = payload.department ? [payload.department] : [];
    }
    if (userData.isHod !== undefined) {
      payload.isHod = Boolean(userData.isHod);
    }
    if (userData.mobile !== undefined) {
      payload.mobile = userData.mobile ? String(userData.mobile).trim() : null;
    }
    if (userData.designation !== undefined) {
      payload.designation = userData.designation && /^[0-9a-fA-F]{24}$/.test(String(userData.designation)) ? String(userData.designation) : null;
    }
    if (userData.reportingManager && /^[0-9a-fA-F]{24}$/.test(String(userData.reportingManager))) {
      payload.reportingManager = String(userData.reportingManager);
    } else if (userData.reportingManager === null || userData.reportingManager === 'none' || userData.reportingManager === '') {
      payload.reportingManager = null;
    }
    if (Array.isArray(userData.permissions)) {
      payload.permissions = userData.permissions;
    }
    if (userData.validUntil !== undefined) {
      payload.validUntil = userData.validUntil ? userData.validUntil : null;
    }
    if (userData.validFrom !== undefined) {
      payload.validFrom = userData.validFrom ? userData.validFrom : null;
    }
    return apiRequest(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  deleteUser: (id) =>
    apiRequest(`/users/${id}`, {
      method: 'DELETE'
    }),

  assignRole: (id, role) => {
    let backendRole = 'employee';
    const r = (role || '').toLowerCase();
    if (r === 'super_admin' || r === 'super admin' || r === 'superadmin') backendRole = 'super_admin';
    else if (r === 'admin' || r === 'company_admin' || r === 'company admin') backendRole = 'admin';
    else if (r === 'owner' || r === 'company_owner' || r === 'company owner') backendRole = 'owner';
    else if (r === 'manager' || r === 'sales_manager') backendRole = 'manager';
    else backendRole = 'employee';

    return apiRequest(`/users/${id}/assign-role`, {
      method: 'PUT',
      body: JSON.stringify({ role: backendRole })
    });
  },

  approveUser: (id) =>
    apiRequest(`/users/${id}/approve`, {
      method: 'PATCH'
    }),

  rejectUser: (id, reason = '') =>
    apiRequest(`/users/${id}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ reason })
    })
};

// -------------------------------------------------------------
// 3. Task Management APIs (/api/tasks)
// -------------------------------------------------------------
export const taskApi = {
  getTasks: (params = {}) => {
    const cleanParams = {};
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
        cleanParams[key] = params[key];
      }
    });

    if (!cleanParams.companyId) {
      try {
        const rawComp = localStorage.getItem('nexton_superadmin_active_company');
        if (rawComp) {
          const parsed = JSON.parse(rawComp);
          if (parsed._id || parsed.id) cleanParams.companyId = parsed._id || parsed.id;
        }
      } catch (e) { }
    }

    const query = new URLSearchParams(cleanParams).toString();
    return apiRequest(`/tasks${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  getMyTasks: (params = {}) => {
    const cleanParams = {};
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
        cleanParams[key] = params[key];
      }
    });

    if (!cleanParams.companyId) {
      try {
        const rawComp = localStorage.getItem('nexton_superadmin_active_company');
        if (rawComp) {
          const parsed = JSON.parse(rawComp);
          if (parsed._id || parsed.id) cleanParams.companyId = parsed._id || parsed.id;
        }
      } catch (e) { }
    }

    const query = new URLSearchParams(cleanParams).toString();
    return apiRequest(`/tasks/my-tasks${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  getDashboard: (params = {}) => {
    let companyQuery = '';
    try {
      const rawComp = localStorage.getItem('nexton_superadmin_active_company');
      if (rawComp) {
        const parsed = JSON.parse(rawComp);
        const cId = parsed._id || parsed.id;
        if (cId) companyQuery = `?companyId=${cId}`;
      }
    } catch (e) { }
    return apiRequest(`/tasks/dashboard${companyQuery}`, { method: 'GET' });
  },

  getTaskById: (id) =>
    apiRequest(`/tasks/${id}`, { method: 'GET' }),

  createTask: (taskData) => {
    const payload = { ...taskData };
    if (!payload.company && !payload.companyId) {
      try {
        const rawComp = localStorage.getItem('nexton_superadmin_active_company');
        if (rawComp) {
          const parsed = JSON.parse(rawComp);
          if (parsed._id || parsed.id) payload.company = parsed._id || parsed.id;
        }
      } catch (e) { }
    }
    return apiRequest('/tasks', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  importTasks: (tasks, companyId = null) => {
    const payload = { tasks };
    if (companyId) {
      payload.companyId = companyId;
    } else {
      try {
        const rawComp = localStorage.getItem('nexton_superadmin_active_company');
        if (rawComp) {
          const parsed = JSON.parse(rawComp);
          if (parsed._id || parsed.id) payload.companyId = parsed._id || parsed.id;
        }
      } catch (e) { }
    }
    return apiRequest('/tasks/import', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  updateTask: (id, taskData) =>
    apiRequest(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(taskData)
    }),

  updateStatus: (id, status, remarks) =>
    apiRequest(`/tasks/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, remarks })
    }),

  completeTask: (id, data = {}) => {
    const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
    return apiRequest(`/tasks/${id}/complete`, {
      method: 'PUT',
      body: isFormData ? data : JSON.stringify(data)
    });
  },

  cancelTask: (id, remarks) =>
    apiRequest(`/tasks/${id}/cancel`, {
      method: 'PUT',
      body: JSON.stringify(typeof remarks === 'string' ? { remarks } : (remarks || {}))
    }),

  deleteTask: (id) =>
    apiRequest(`/tasks/${id}`, {
      method: 'DELETE'
    }),

  addRemark: (id, text) =>
    apiRequest(`/tasks/${id}/remarks`, {
      method: 'POST',
      body: JSON.stringify({ text })
    }),

  uploadAttachment: (id, file) => {
    const formData = new FormData();
    if (file instanceof File || file instanceof Blob) {
      formData.append('file', file);
      formData.append('proofFile', file);
      formData.append('attachment', file);
    }
    return apiRequest(`/tasks/${id}/attachments`, {
      method: 'POST',
      body: formData
    });
  },

  uploadTaskFile: (file) => {
    const formData = new FormData();
    if (file instanceof File || file instanceof Blob) {
      const fileName = file.name || 'proof_document.jpg';
      formData.append('file', file, fileName);
      formData.append('attachment', file, fileName);
      formData.append('proofFile', file, fileName);
    }
    return apiRequest('/tasks/upload', {
      method: 'POST',
      body: formData
    });
  }
};

// -------------------------------------------------------------
// 4. Holiday & Weekly Off APIs (/api/holidays & /api/weekly-off)
// -------------------------------------------------------------
export const holidayApi = {
  getHolidays: (params = {}) => {
    const cleanParams = {};
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
        cleanParams[key] = params[key];
      }
    });
    const query = new URLSearchParams(cleanParams).toString();
    return apiRequest(`/holidays${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  getHolidayById: (id) =>
    apiRequest(`/holidays/${id}`, { method: 'GET' }),

  createHoliday: (holidayData) =>
    apiRequest('/holidays', {
      method: 'POST',
      body: JSON.stringify(holidayData)
    }),

  updateHoliday: (id, holidayData) =>
    apiRequest(`/holidays/${id}`, {
      method: 'PUT',
      body: JSON.stringify(holidayData)
    }),

  deleteHoliday: (id) =>
    apiRequest(`/holidays/${id}`, {
      method: 'DELETE'
    }),

  // Annual Holiday Planning Reminder Status (GET /api/holidays/reminder/status)
  getReminderStatus: (params = {}) => {
    const cleanParams = {};
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
        cleanParams[key] = params[key];
      }
    });
    const query = new URLSearchParams(cleanParams).toString();
    return apiRequest(`/holidays/reminder/status${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  // Annual Holiday Reminder Action (POST /api/holidays/reminder/action)
  handleReminderAction: (actionData) =>
    apiRequest('/holidays/reminder/action', {
      method: 'POST',
      body: JSON.stringify(actionData)
    }),

  getWeeklyOff: () =>
    apiRequest('/weekly-off', { method: 'GET' }),

  createWeeklyOff: (weeklyOffData) =>
    apiRequest('/weekly-off', {
      method: 'POST',
      body: JSON.stringify(weeklyOffData)
    }),

  updateWeeklyOff: (id, weeklyOffData) =>
    apiRequest(`/weekly-off/${id}`, {
      method: 'PUT',
      body: JSON.stringify(weeklyOffData)
    }),

  deleteWeeklyOff: (id) =>
    apiRequest(`/weekly-off/${id}`, {
      method: 'DELETE'
    })
};

// -------------------------------------------------------------
// 5. Doer Score APIs (/api/doer-score)
// -------------------------------------------------------------
export const scoreApi = {
  getUserScore: (userId) =>
    apiRequest(`/doer-score/${userId}`, { method: 'GET' }),

  getTeamScores: () =>
    apiRequest('/doer-score/team', { method: 'GET' }),

  getAllScores: () =>
    apiRequest('/doer-score', { method: 'GET' }),

  getDepartmentScores: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/doer-score/departments${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  recalculate: () =>
    apiRequest('/doer-score/recalculate', { method: 'POST' })
};

// -------------------------------------------------------------
// 6. Reports APIs (/api/reports)
// -------------------------------------------------------------
export const reportApi = {
  getTaskList: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/reports/task-list${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  getPending: () =>
    apiRequest('/reports/pending', { method: 'GET' }),

  getCompleted: () =>
    apiRequest('/reports/completed', { method: 'GET' }),

  getDelayed: () =>
    apiRequest('/reports/delayed', { method: 'GET' }),

  getUserPerformance: () =>
    apiRequest('/reports/user-performance', { method: 'GET' }),

  getDoerScore: () =>
    apiRequest('/reports/doer-score', { method: 'GET' })
};

// -------------------------------------------------------------
// 7. Task Settings APIs (/api/task-settings)
// -------------------------------------------------------------
export const settingsApi = {
  getSettings: () =>
    apiRequest('/task-settings', { method: 'GET' }),

  updateSettings: (settingsData) =>
    apiRequest('/task-settings', {
      method: 'PUT',
      body: JSON.stringify(settingsData)
    })
};

// -------------------------------------------------------------
// 8. Recurring Frequency APIs (/api/task-frequency)
// -------------------------------------------------------------
export const frequencyApi = {
  getConfig: () =>
    apiRequest('/task-frequency', { method: 'GET' }),

  saveConfig: (configData) =>
    apiRequest('/task-frequency/config', {
      method: 'POST',
      body: JSON.stringify(configData)
    }),

  triggerRun: () =>
    apiRequest('/task-frequency/trigger-run', { method: 'POST' })
};

// -------------------------------------------------------------
// 9. Notifications APIs (/api/notifications)
// -------------------------------------------------------------
export const notificationApi = {
  getNotifications: (params = {}) => {
    const cleanParams = {};
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
        cleanParams[key] = params[key];
      }
    });
    const query = new URLSearchParams(cleanParams).toString();
    return apiRequest(`/notifications${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  clearAll: () =>
    apiRequest('/notifications', { method: 'DELETE' }),

  getUnreadCount: () =>
    apiRequest('/notifications/unread-count', { method: 'GET' }),

  markAllRead: () =>
    apiRequest('/notifications/mark-all-read', { method: 'PUT' }),

  markRead: (id) =>
    apiRequest(`/notifications/${id}/read`, { method: 'PUT' }),

  deleteNotification: (id) =>
    apiRequest(`/notifications/${id}`, { method: 'DELETE' })
};

// -------------------------------------------------------------
// 10. System Health Check API (/api/health)
// -------------------------------------------------------------
export const healthApi = {
  checkHealth: () =>
    apiRequest('/health', { method: 'GET' })
};

// -------------------------------------------------------------
// 11. Role Master APIs (Client-Managed, maps to Backend Roles)
// -------------------------------------------------------------
export const roleApi = {
  getRoles: async () => ({ success: true, data: [] }),
  getRoleTree: async () => ({ success: true, data: [] }),
  getPermissionsMeta: async () => ({ success: true, data: {} }),
  getRoleById: async (id) => ({ success: true, data: { id, roleName: 'Role' } }),
  createRole: async (roleData) => ({ success: true, data: roleData }),
  updateRole: async (id, roleData) => ({ success: true, data: roleData }),
  deleteRole: async (_id) => ({ success: true }),
  getRolesByDeptAndDesig: async () => ({ success: true, data: [] }),
  createRoleUnderDeptAndDesig: async (_deptId, _desigId, roleData) => ({ success: true, data: roleData })
};

// -------------------------------------------------------------
// 12. Department Master APIs (/api/departments)
// -------------------------------------------------------------
export const departmentApi = {
  getDepartments: (params = {}) => {
    const cleanParams = {};
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
        cleanParams[key] = params[key];
      }
    });
    const query = new URLSearchParams(cleanParams).toString();
    return apiRequest(`/departments${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  createDepartment: (deptData) =>
    apiRequest('/departments', {
      method: 'POST',
      body: JSON.stringify(deptData)
    }),

  getDepartmentById: (id) =>
    apiRequest(`/departments/${id}`, { method: 'GET' }),

  updateDepartment: (id, deptData) =>
    apiRequest(`/departments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(deptData)
    }),

  deleteDepartment: (id) =>
    apiRequest(`/departments/${id}`, { method: 'DELETE' }),

  getDesignationsByDepartment: (deptId) =>
    apiRequest(`/departments/${deptId}/designations`, { method: 'GET' }),

  createDesignationUnderDepartment: (deptId, desigData) =>
    apiRequest(`/departments/${deptId}/designations`, {
      method: 'POST',
      body: JSON.stringify(desigData)
    })
};

// -------------------------------------------------------------
// 13. Designation Master APIs (/api/designations)
// -------------------------------------------------------------
export const designationApi = {
  getDesignations: (params = {}) => {
    const cleanParams = {};
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
        cleanParams[key] = params[key];
      }
    });
    const query = new URLSearchParams(cleanParams).toString();
    return apiRequest(`/designations${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  createDesignation: (desigData) =>
    apiRequest('/designations', {
      method: 'POST',
      body: JSON.stringify(desigData)
    }),

  getDesignationById: (id) =>
    apiRequest(`/designations/${id}`, { method: 'GET' }),

  updateDesignation: (id, desigData) =>
    apiRequest(`/designations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(desigData)
    }),

  deleteDesignation: (id) =>
    apiRequest(`/designations/${id}`, { method: 'DELETE' })
};

// -------------------------------------------------------------
// 14. Registration Request APIs (Pending Queue & Approval via Backend)
// -------------------------------------------------------------
export const registrationRequestApi = {
  /** Public: submit a new registration request */
  submit: async (userData) => {
    return apiRequest('/registration-requests', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  },

  /** Admin: get all pending registration requests */
  getAll: async (status = 'Pending Approval') => {
    return apiRequest(`/registration-requests?status=${encodeURIComponent(status)}`);
  },

  /** Admin: get single request */
  getById: async (id) => {
    return apiRequest(`/registration-requests/${id}`);
  },

  /** Admin: approve a registration request -> creates live user on backend */
  approve: async (id, overrides = {}) => {
    return apiRequest(`/registration-requests/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify(overrides)
    });
  },

  /** Admin: reject a registration request */
  reject: async (id, reason = '') => {
    return apiRequest(`/registration-requests/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    });
  },

  /** Admin: delete a registration request */
  delete: async (id) => {
    return apiRequest(`/registration-requests/${id}`, {
      method: 'DELETE'
    });
  }
};


// -------------------------------------------------------------
// CRM - Leads & Customers APIs (/api/leads)
// -------------------------------------------------------------
export const crmLeadApi = {
  /**
   * 1. GET /api/leads - Get all Leads / Customers (with stage & area filtering)
   */
  getLeads: (params = {}) => {
    const cleanParams = {};
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '' && v !== 'all' && v !== 'All') {
          cleanParams[k] = v;
        }
      });
    }
    const query = new URLSearchParams(cleanParams).toString();
    return apiRequest(`/leads${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  /**
   * 7. GET /api/leads/:id - Get single Lead with 9-section details
   */
  getLeadById: (id) => {
    return apiRequest(`/leads/${id}`, { method: 'GET' });
  },

  /**
   * 2. POST /api/leads - Create a new Lead (auto-triggers area-based assignment)
   */
  createLead: (leadData) => {
    return apiRequest('/leads', {
      method: 'POST',
      body: JSON.stringify(leadData)
    });
  },

  /**
   * 4. PUT /api/leads/:id - Update Lead / Customer details
   */
  updateLead: (id, leadData) => {
    return apiRequest(`/leads/${id}`, {
      method: 'PUT',
      body: JSON.stringify(leadData)
    });
  },

  /**
   * 5. PATCH /api/leads/:id - Partially Update Lead / Customer details
   */
  patchLead: (id, partialData) => {
    return apiRequest(`/leads/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(partialData)
    });
  },

  /**
   * 3. DELETE /api/leads/:id - Delete Lead / Customer (?force=true for cascade cleanup)
   */
  deleteLead: (id, force = true) => {
    return apiRequest(`/leads/${id}${force ? '?force=true' : ''}`, {
      method: 'DELETE'
    });
  },

  /**
   * 4. GET /api/leads/:leadId/conversion-status - Get Lead Conversion Status & Lifecycle Linkages
   */
  getConversionStatus: (leadId) => {
    return apiRequest(`/leads/${leadId}/conversion-status`, {
      method: 'GET'
    });
  },

  /**
   * 5. POST /api/leads/:id/convert - Convert Lead directly into Customer Master
   */
  convertLead: (id, convertData = {}) => {
    return apiRequest(`/leads/${id}/convert`, {
      method: 'POST',
      body: JSON.stringify(convertData)
    });
  },

  /**
   * 6. PATCH /api/leads/:id/status - Update Lead Pipeline Stage (Mandatory remark & creates follow-up atomically)
   */
  updateLeadStatus: (id, payload) => {
    return apiRequest(`/leads/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },

  /**
   * PUT /api/leads/:id/assign - Reassign lead to executive/area
   */
  assignLead: (id, payload) => {
    return apiRequest(`/leads/${id}/assign`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  /**
   * GET /api/leads/:id/history - Get timeline history
   */
  getLeadHistory: (id) => {
    return apiRequest(`/leads/${id}/history`, {
      method: 'GET'
    });
  }
};

export const leadApi = crmLeadApi;

export const cityApi = {
  getCities: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) query.append(k, v);
    });
    const qs = query.toString();
    return apiRequest(`/cities${qs ? `?${qs}` : ''}`);
  },
  getCityById: (id) => apiRequest(`/cities/${id}`),
  createCity: (data) => apiRequest('/cities', { method: 'POST', body: data }),
  updateCity: (id, data) => apiRequest(`/cities/${id}`, { method: 'PUT', body: data }),
  toggleCityStatus: (id) => apiRequest(`/cities/${id}/toggle`, { method: 'PATCH' }),
  deleteCity: (id) => apiRequest(`/cities/${id}`, { method: 'DELETE' }),
  seedCities: () => apiRequest('/cities/seed', { method: 'POST' }),
};

// -------------------------------------------------------------
// Company Management APIs (/api/companies)
// -------------------------------------------------------------
export const companyApi = {
  getCompanies: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.append(k, v);
    });
    const qs = query.toString();
    return apiRequest(`/companies${qs ? `?${qs}` : ''}`);
  },
  getCompanyById: (id) => apiRequest(`/companies/${id}`),
  createCompany: (data) =>
    apiRequest('/companies', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateCompany: (id, data) =>
    apiRequest(`/companies/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  renewCompany: (id, data) =>
    apiRequest(`/companies/${id}/renew`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  toggleCompanyStatus: (id) =>
    apiRequest(`/companies/${id}/status`, {
      method: 'PATCH',
    }),
  deleteCompany: (id) =>
    apiRequest(`/companies/${id}`, {
      method: 'DELETE',
    }),
  getCompanyUsers: (id, params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.append(k, v);
    });
    const qs = query.toString();
    return apiRequest(`/companies/${id}/users${qs ? `?${qs}` : ''}`);
  },
  createCompanyUser: (id, userData) =>
    apiRequest(`/companies/${id}/users`, {
      method: 'POST',
      body: JSON.stringify(userData),
    }),
  approveCompanyUser: (companyId, userId) =>
    apiRequest(`/companies/${companyId}/users/${userId}/approve`, {
      method: 'PATCH',
    }),
  rejectCompanyUser: (companyId, userId, reason = '') =>
    apiRequest(`/companies/${companyId}/users/${userId}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    }),
  getCompanyTasks: (id, params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.append(k, v);
    });
    const qs = query.toString();
    return apiRequest(`/companies/${id}/tasks${qs ? `?${qs}` : ''}`);
  },
  getCompanyReports: (id) => apiRequest(`/companies/${id}/reports`),
  getCompanyDepartments: (id) => apiRequest(`/companies/${id}/departments`),
  createCompanyDepartment: (id, deptData) =>
    apiRequest(`/companies/${id}/departments`, {
      method: 'POST',
      body: JSON.stringify(deptData),
    }),
  getCompanyHods: (id) => apiRequest(`/companies/${id}/hods`),
  testMongoConnection: (mongoDbUri) =>
    apiRequest('/companies/test-db', {
      method: 'POST',
      body: JSON.stringify({ mongoDbUri }),
    }),
  getPublicInfo: (identifier) => apiRequest(`/companies/public/${encodeURIComponent(identifier)}`),
  getRenewalHistory: (companyId) => apiRequest(`/renewal-requests/company/${companyId}`),
  createRenewalRequest: (data) =>
    apiRequest('/renewal-requests', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getRenewalRequests: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.append(k, v);
    });
    const qs = query.toString();
    return apiRequest(`/renewal-requests${qs ? `?${qs}` : ''}`);
  },
  approveRenewalRequest: (id, data = {}) =>
    apiRequest(`/renewal-requests/${id}/approve`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  rejectRenewalRequest: (id, data = {}) =>
    apiRequest(`/renewal-requests/${id}/reject`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
};

export const renewalApi = {
  createRequest: (data) =>
    apiRequest('/renewal-requests', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getRequests: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.append(k, v);
    });
    const qs = query.toString();
    return apiRequest(`/renewal-requests${qs ? `?${qs}` : ''}`);
  },
  getCompanyRenewalHistory: (companyId) =>
    apiRequest(`/renewal-requests/company/${companyId}`),
  approveRequest: (id, data = {}) =>
    apiRequest(`/renewal-requests/${id}/approve`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  rejectRequest: (id, data = {}) =>
    apiRequest(`/renewal-requests/${id}/reject`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
};

export default {
  BACKEND_URL,
  API_BASE_URL,
  UPLOADS_URL,
  apiRequest,
  authApi,
  userApi,
  taskApi,
  holidayApi,
  scoreApi,
  reportApi,
  settingsApi,
  frequencyApi,
  notificationApi,
  healthApi,
  roleApi,
  departmentApi,
  designationApi,
  registrationRequestApi,
  crmLeadApi,
  leadApi,
  cityApi,
  companyApi,
  renewalApi,
  getStoredToken,
  setStoredToken,
  removeStoredToken,
  ensureAuthToken
};

