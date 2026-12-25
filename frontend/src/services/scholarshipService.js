import api from './api';
import { clientStorage, VERIFIED_SCHOLARSHIPS } from './clientStorage';

const isBackendUnavailable = (err) => {
  const status = err?.response?.status;
  return !err?.response || status === 404 || status === 502 || status === 503 || status === 504;
};

export const scholarshipService = {
  getScholarships: async (params) => {
    try {
      const res = await api.get('/scholarships', { params });
      return res.data;
    } catch (err) {
      if (!isBackendUnavailable(err)) throw err;
      // Standalone frontend fallback only when backend is unreachable
      let list = [...VERIFIED_SCHOLARSHIPS];
      if (params?.category && params.category !== 'all') {
        list = list.filter(s => s.category === params.category);
      }
      if (params?.search) {
        const q = params.search.toLowerCase();
        list = list.filter(s => s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q) || s.provider.toLowerCase().includes(q));
      }
      return list;
    }
  },
  getScholarship: async (id) => {
    try {
      const res = await api.get(`/scholarships/${id}`);
      return res.data;
    } catch (err) {
      if (!isBackendUnavailable(err)) throw err;
      // Standalone frontend fallback only when backend is unreachable
      const found = VERIFIED_SCHOLARSHIPS.find(s => s.id === Number(id));
      return found || VERIFIED_SCHOLARSHIPS[0];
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
  unsaveScholarship: async (id) => {
    try {
      const res = await api.delete(`/student/scholarships/${id}/save`);
      return res.data;
    } catch (err) {
      if (!isBackendUnavailable(err)) throw err;
      return clientStorage.unsaveScholarship(id);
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
};

export default scholarshipService;
