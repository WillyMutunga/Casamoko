import axios from 'axios';

// Determine dynamic base API URL matching current browser origin to prevent CORS www/non-www mismatch
const getBaseUrl = () => {
  if (typeof window !== 'undefined' && window.location.hostname.includes('casamoko.co.ke')) {
    return window.location.origin + '/api';
  }
  return import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
};

// Create standardized Axios instance
const apiClient = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Auto-attach token to all requests if it exists in sessionStorage
apiClient.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('casamoko_session_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Auto-clear expired/revoked sessions on 401 Unauthorized
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const reqUrl: string = error?.config?.url || '';
    const hadToken = Boolean(sessionStorage.getItem('casamoko_session_token'));
    if (status === 401 && hadToken && !reqUrl.includes('/accounts/login')) {
      sessionStorage.removeItem('casamoko_session_token');
      sessionStorage.removeItem('casamoko_session_expires_at');
      sessionStorage.removeItem('casamoko_session_last_activity');
      window.dispatchEvent(new Event('casamoko:session-expired'));
    }
    return Promise.reject(error);
  }
);

export default apiClient;
