import api from './api';
import { clientStorage } from './clientStorage';

const isBackendUnavailable = (err) => {
  const status = err?.response?.status;
  return !err?.response || status === 404 || status === 502 || status === 503 || status === 504;
};

export const studentService = {
  getProfile: async () => {
    try {
      const res = await api.get('/student/profile');
      return res.data;
    } catch (err) {
      if (!isBackendUnavailable(err)) throw err;
      return clientStorage.getProfile();
    }
  },
  updateProfile: async (data) => {
    try {
      const res = await api.put('/student/profile', data);
      return res.data;
    } catch (err) {
      if (!isBackendUnavailable(err)) throw err;
      return { success: true, data };
    }
  },
  submitEligibility: async (data) => {
    try {
      const res = await api.post('/student/eligibility', data);
      return res.data;
    } catch (err) {
      if (!isBackendUnavailable(err)) throw err;
      // Standalone frontend fallback only when backend is unreachable
      const matches = clientStorage.saveEligibility(data);
      return { success: true, data: matches, message: 'Eligibility calculated and saved successfully' };
    }
  },
  getResults: async () => {
    try {
      const res = await api.get('/student/results');
      return res.data;
    } catch (err) {
      if (!isBackendUnavailable(err)) throw err;
      return clientStorage.getResults();
    }
  },
  getSaved: async () => {
    try {
      const res = await api.get('/student/saved');
      return res.data;
    } catch (err) {
      if (!isBackendUnavailable(err)) throw err;
      return clientStorage.getSaved();
    }
  },
  saveScholarship: async (id) => {
    try {
      const res = await api.post(`/student/scholarships/${id}/save`);
      return res.data;
    } catch (err) {
      if (!isBackendUnavailable(err)) throw err;
      return clientStorage.saveScholarship(id);
    }
  },
  removeSavedScholarship: async (id) => {
    try {
      const res = await api.delete(`/student/scholarships/${id}/save`);
      return res.data;
    } catch (err) {
      if (!isBackendUnavailable(err)) throw err;
      return clientStorage.unsaveScholarship(id);
    }
  }
};

export default studentService;
