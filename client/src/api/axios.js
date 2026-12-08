import axios from 'axios';

export const SERVER_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({ baseURL: `${SERVER_URL}/api` });

// Attach the login token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turn any axios error into a readable message
export const errorMessage = (err, fallback = 'Something went wrong') =>
  err?.response?.data?.message || (err?.request ? 'Cannot reach the server' : fallback);

export default api;
