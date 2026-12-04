import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  timeout: 15000,
});

api.interceptors.request.use(config => {
  const token = sessionStorage.getItem('staffhub_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401 &&
        !/\/user\/(login|signup)/.test(error.config?.url || '')) {
      sessionStorage.removeItem('staffhub_token');
      sessionStorage.removeItem('staffhub_user');
      window.location.replace('/login');
    }
    return Promise.reject(error);
  }
);

export function errorMessage(error) {
  const body = error.response?.data;
  if (error.response?.status === 429)
    return 'Too many requests. Please wait a minute and try again.';
  if (!error.response) return 'Cannot reach the server. Check your connection and try again.';
  return body?.errors?.map(e => e.message || e.msg).join(' · ')
    || body?.message || 'Something went wrong.';
}

export const photoUrl = value => {
  if (!value) return '';
  if (value.startsWith('/')) return value;
  return value; // legacy data URLs from Assignment I
};

export const employeesApi = {
  list: () => api.get('/emp/employees'),
  search: ({ department = '', position = '' }) =>
    api.get('/emp/employees/search', { params: { department, position } }),
  get: id => api.get(`/emp/employees/${id}`),
  add: formData => api.post('/emp/employees', formData),
  update: (id, formData) => api.put(`/emp/employees/${id}`, formData),
  remove: id => api.delete('/emp/employees', { params: { eid: id } }),
};
