import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

export const authApi = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
};

export const gameApi = {
  list: () => api.get('/games'),
  get: (id: number) => api.get(`/games/${id}`),
  create: (data: any) => api.post('/games', data),
  update: (id: number, data: any) => api.put(`/games/${id}`, data),
  delete: (id: number) => api.delete(`/games/${id}`),
};

export const networkApi = {
  list: () => api.get('/networks'),
  get: (id: number) => api.get(`/networks/${id}`),
  create: (data: any) => api.post('/networks', data),
  update: (id: number, data: any) => api.put(`/networks/${id}`, data),
  delete: (id: number) => api.delete(`/networks/${id}`),
};

export const channelApi = {
  list: (params?: any) => api.get('/channels', { params }),
  get: (id: number) => api.get(`/channels/${id}`),
  create: (data: any) => api.post('/channels', data),
  update: (id: number, data: any) => api.put(`/channels/${id}`, data),
  delete: (id: number) => api.delete(`/channels/${id}`),
};

export const ruleApi = {
  listByGame: (gameId: number) => api.get(`/games/${gameId}/rules`),
  get: (id: number) => api.get(`/rules/${id}`),
  create: (gameId: number, data: any) => api.post(`/games/${gameId}/rules`, data),
  update: (id: number, data: any) => api.put(`/rules/${id}`, data),
  delete: (id: number) => api.delete(`/rules/${id}`),
};

export const algorithmApi = {
  list: () => api.get('/algorithms'),
};

export const resultApi = {
  query: (params?: any) => api.get('/attribution-results', { params }),
};

export const statsApi = {
  attribution: (params?: any) => api.get('/stats/attribution', { params }),
  events: (params?: any) => api.get('/stats/events', { params }),
};
