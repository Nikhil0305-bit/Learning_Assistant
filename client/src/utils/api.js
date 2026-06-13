import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' }
});

// Attach token
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/password', data)
};

export const chatAPI = {
  sendMessage: (data) => api.post('/chat/message', data),
  explain: (data) => api.post('/chat/explain', data),
  getConversations: (params) => api.get('/chat/conversations', { params }),
  getConversation: (id) => api.get(`/chat/conversations/${id}`),
  deleteConversation: (id) => api.delete(`/chat/conversations/${id}`)
};

export const quizAPI = {
  generate: (data) => api.post('/quiz/generate', data),
  getAll: (params) => api.get('/quiz', { params }),
  getOne: (id) => api.get(`/quiz/${id}`),
  submit: (id, data) => api.post(`/quiz/${id}/submit`, data),
  delete: (id) => api.delete(`/quiz/${id}`)
};

export const progressAPI = {
  get: () => api.get('/progress'),
  getDashboard: () => api.get('/progress/dashboard'),
  updateTime: (data) => api.post('/progress/time', data)
};

export const topicsAPI = {
  getAll: () => api.get('/topics'),
  getSuggestions: (data) => api.post('/topics/suggest', data)
};

export default api;