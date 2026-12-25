import api from './api';
import { clientStorage } from './clientStorage';

const isBackendUnavailable = (err) => {
  const status = err?.response?.status;
  return !err?.response || status === 404 || status === 502 || status === 503 || status === 504;
};

export const authService = {
  register: async (data) => {
    const payload = {
      name: String(data.full_name || data.name || '').trim(),
      full_name: String(data.full_name || data.name || '').trim(),
      email: String(data.email || '').trim().toLowerCase(),
      mobile: String(data.mobile || '').trim(),
      password: data.password,
    };
    try {
      const res = await api.post('/auth/register', payload);
      return res.data;
    } catch (err) {
      if (!isBackendUnavailable(err)) throw err;
      // Standalone frontend fallback only when backend is unreachable
      const fallback = clientStorage.registerUser(payload);
      return { success: true, data: fallback, ...fallback };
    }
  },
  login: async (data) => {
    const payload = {
      email: String(data.email || '').trim().toLowerCase(),
      password: data.password,
    };
    try {
      const res = await api.post('/auth/login', payload);
      return res.data;
    } catch (err) {
      if (!isBackendUnavailable(err)) throw err;
      // Standalone frontend fallback only when backend is unreachable
      const fallback = clientStorage.loginUser(payload);
      return { success: true, data: fallback, ...fallback };
    }
  },
  adminLogin: async (data) => {
    const payload = {
      email: String(data.email || '').trim().toLowerCase(),
      password: data.password,
    };
    // Never fall back to a mock admin session — always require real backend auth
    const res = await api.post('/auth/admin-login', payload);
    return res.data;
  },
  refreshToken: async () => {
    // Never fabricate a fake token on refresh failure
    const res = await api.post('/auth/refresh-token');
    return res.data;
  },
};

export default authService;
