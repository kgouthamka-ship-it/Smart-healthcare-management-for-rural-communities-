import axios from 'axios';

const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for JWT
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for handling 401s
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (data: any) => api.post('/auth/login', data),
  register: (data: any) => api.post('/auth/register', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data: any) => api.put('/auth/profile', data),
};

export const patientsApi = {
  getAll: (params?: any) => api.get('/patients', { params }),
  getById: (id: string) => api.get(`/patients/${id}`),
  create: (data: any) => api.post('/patients', data),
  update: (id: string, data: any) => api.put(`/patients/${id}`, data),
  delete: (id: string) => api.delete(`/patients/${id}`),
  getHighRisk: () => api.get('/patients/high-risk'),
};

export const vitalsApi = {
  create: (data: any) => api.post('/vitals', data),
  getByPatient: (patientId: string, params?: any) => api.get(`/vitals/patient/${patientId}`, { params }),
  getLatest: (patientId: string) => api.get(`/vitals/patient/${patientId}/latest`),
};

export const alertsApi = {
  getAll: (params?: any) => api.get('/alerts', { params }),
  getStats: () => api.get('/alerts/stats'),
  acknowledge: (id: string) => api.put(`/alerts/${id}/acknowledge`),
  resolve: (id: string) => api.put(`/alerts/${id}/resolve`),
  escalate: (id: string) => api.put(`/alerts/${id}/escalate`),
};

export const appointmentsApi = {
  getAll: (params?: any) => api.get('/appointments', { params }),
  create: (data: any) => api.post('/appointments', data),
  updateStatus: (id: string, data: any) => api.put(`/appointments/${id}/status`, data),
};

export const teleconsultationApi = {
  getAll: (params?: any) => api.get('/teleconsultations', { params }),
  getById: (id: string) => api.get(`/teleconsultations/${id}`),
  create: (data: any) => api.post('/teleconsultations', data),
  update: (id: string, data: any) => api.put(`/teleconsultations/${id}`, data),
  complete: (id: string, data: any) => api.put(`/teleconsultations/${id}/complete`, data),
};

export const inventoryApi = {
  getAll: (params?: any) => api.get('/inventory', { params }),
  create: (data: any) => api.post('/inventory', data),
  updateStock: (id: string, data: any) => api.put(`/inventory/${id}/stock`, data),
  getLowStock: () => api.get('/inventory/low-stock'),
};

export const offlineSyncApi = {
  syncBatch: (data: any) => api.post('/offline-sync/batch', data),
};

export const iotApi = {
  getDevices: (params?: any) => api.get('/iot-devices', { params }),
  registerDevice: (data: any) => api.post('/iot-devices', data),
  updateDevice: (id: string, data: any) => api.put(`/iot-devices/${id}`, data),
  deleteDevice: (id: string) => api.delete(`/iot-devices/${id}`),
};

export default api;

