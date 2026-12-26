import axios, { AxiosError } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://ai-mshm-backend-d47t.onrender.com/api/v1';

const isCancelError = (error: any): boolean => {
  return axios.isCancel(error) || 
         error?.message === 'canceled' || 
         error?.name === 'CanceledError' || 
         error?.code === 'ERR_CANCELED';
};

// Note: NO trailing slash on baseURL. All endpoint paths start after /api/v1 (e.g. /auth/me/, /centers/phc/profile/)
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
});

const isRegistrationRequest = (url?: string) =>
  ['/auth/register/', '/direct/register/'].includes(url?.split('?')[0] ?? '');

// Registration must not inherit an expired token from a previous session.
apiClient.interceptors.request.use((config) => {
  if (isRegistrationRequest(config.url)) {
    config.headers.delete('Authorization');
    return config;
  }
  const token = localStorage.getItem('access_token');
  
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{ resolve: Function; reject: Function }> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  failedQueue = [];
};

// Auto-refresh on 401
apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    // Ignore cancelled/aborted requests
    if (isCancelError(error)) {
      return Promise.reject(error);
    }

    // Handle network errors - don't redirect to login
    if (!error.response) {
      return Promise.reject(error);
    }

    const originalRequest = error.config;

    // Subscription enforcement: the backend middleware returns 402 with
    // data.code === 'subscription_inactive' for lapsed patient plans.
    // Notify the app so it can refresh subscription state and show the
    // upgrade prompt instead of surfacing a raw API error.
    if (error.response?.status === 402) {
      const body = error.response?.data;
      const code = body?.data?.code ?? body?.code;
      if (code === 'subscription_inactive') {
        window.dispatchEvent(
          new CustomEvent('subscription-inactive', { detail: body?.data ?? body })
        );
      }
      return Promise.reject(error);
    }

    // Skip 401 interceptor for login endpoints — let the caller handle auth errors
    if (originalRequest.url?.includes('/auth/login/') || isRegistrationRequest(originalRequest.url)) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient.request(originalRequest);
          })
          .catch((queueError) => Promise.reject(queueError));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = localStorage.getItem('refresh_token');

      if (!refreshToken) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.dispatchEvent(new CustomEvent('auth-expired'));
        window.location.href = '/login';
        isRefreshing = false;
        return Promise.reject(error);
      }

      try {
        const { data } = await axios.post(`${API_BASE_URL}/auth/token/refresh/`, {
          refresh: refreshToken,
        });

        const newAccess = data?.data?.access ?? data?.access;
        const newRefresh = data?.data?.refresh ?? data?.refresh;

        localStorage.setItem('access_token', newAccess);
        if (newRefresh) {
          localStorage.setItem('refresh_token', newRefresh);
        }

        apiClient.defaults.headers.common.Authorization = `Bearer ${newAccess}`;
        originalRequest.headers.Authorization = `Bearer ${newAccess}`;

        processQueue(null, newAccess);
        return apiClient.request(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        const refreshStatus = (refreshError as AxiosError)?.response?.status;
        const refreshWasRejected = refreshStatus === 400 || refreshStatus === 401 || refreshStatus === 403;

        if (refreshWasRejected) {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          window.dispatchEvent(new CustomEvent('auth-expired'));
          window.dispatchEvent(
            new CustomEvent('show-toast', {
              detail: {
                message: 'Your session has expired. Please sign in again.',
                type: 'warning',
              },
            })
          );

          const currentPath = window.location.pathname;
          if (currentPath.startsWith('/system-admin') || currentPath.startsWith('/admin')) {
            window.location.href = '/system-admin/login';
          } else if (currentPath.startsWith('/gov-admin')) {
            window.location.href = '/gov-admin/login';
          } else if (currentPath.startsWith('/clinician')) {
            window.location.href = '/clinician/login';
          } else if (currentPath.startsWith('/fmc')) {
            window.location.href = '/fmc/login';
          } else if (currentPath.startsWith('/phc')) {
            window.location.href = '/phc/login';
          } else {
            window.location.href = '/login';
          }
        } else {
          // Network and server errors do not prove that the user's refresh
          // token is invalid. Preserve it so the next request can recover.
          window.dispatchEvent(
            new CustomEvent('show-toast', {
              detail: {
                message: 'We could not reconnect right now. Your session is saved; please try again.',
                type: 'warning',
              },
            })
          );
        }

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
