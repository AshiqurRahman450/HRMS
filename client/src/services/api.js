import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5050/api';
export const SERVER_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ae_hrms_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('ae_hrms_token');
      localStorage.removeItem('ae_hrms_user');
      if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/onboarding')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export function resolveFileUrl(relativeOrAbs) {
  if (!relativeOrAbs) return '';
  if (/^https?:\/\//i.test(relativeOrAbs)) return relativeOrAbs;
  return `${SERVER_ORIGIN}${relativeOrAbs.startsWith('/') ? '' : '/'}${relativeOrAbs}`;
}

export function getOfferPdfUrl(offerId, download = false) {
  const token = localStorage.getItem('ae_hrms_token') || '';
  return `${API_BASE_URL}/offers/${offerId}/pdf?token=${encodeURIComponent(token)}${download ? '&download=true' : ''}`;
}

export default api;
