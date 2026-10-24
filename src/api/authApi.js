import crmApiClient from './axios.js';

export const authApi = {
  login: async (credentials) => {
    try {
      const response = await crmApiClient.post('/auth/login', credentials);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getCurrentUser: async () => {
    try {
      const response = await crmApiClient.get('/auth/me');
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  forgotPassword: async (data) => {
    try {
      const response = await crmApiClient.post('/auth/forgot-password', data);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  verifyResetOtp: async (data) => {
    try {
      const response = await crmApiClient.post('/auth/verify-reset-otp', data);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  resetPassword: async (data) => {
    try {
      const response = await crmApiClient.post('/auth/reset-password', data);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  }
};

export default authApi;
