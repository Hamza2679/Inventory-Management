import { AppConstants } from './constants';

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Export functions needed by api.js
export function getIsRefreshing() {
  return isRefreshing;
}

export function setIsRefreshing(value) {
  isRefreshing = value;
}

export function queueFailedRequest(resolve, reject) {
  failedQueue.push({ resolve, reject });
}

export function processRefreshQueue(error, token) {
  processQueue(error, token);
}

export function setTokens(accessToken, refreshToken) {
  storeTokens(accessToken, refreshToken);
}

/**
 * Refresh the access token using the refresh token
 * @returns {Promise<string>} New access token
 */
export async function refreshAccessToken() {
  const refreshToken = localStorage.getItem(AppConstants.REFRESH_TOKEN_KEY);
  
  if (!refreshToken) {
    throw new Error('No refresh token available');
  }

  try {
    const response = await fetch(`${AppConstants.BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken })
    });

    if (!response.ok) {
      throw new Error('Token refresh failed');
    }

    const { accessToken } = await response.json();
    localStorage.setItem(AppConstants.ACCESS_TOKEN_KEY, accessToken);
    return accessToken;
  } catch (error) {
    // Refresh failed - logout user
    localStorage.removeItem(AppConstants.ACCESS_TOKEN_KEY);
    localStorage.removeItem(AppConstants.REFRESH_TOKEN_KEY);
    // Clear legacy token if exists
    localStorage.removeItem(AppConstants.TOKEN_KEY);
    window.location.href = '/login';
    throw error;
  }
}

/**
 * Get the current access token
 * @returns {string|null} Access token or null
 */
export function getAccessToken() {
  return localStorage.getItem(AppConstants.ACCESS_TOKEN_KEY);
}

/**
 * Get the current refresh token
 * @returns {string|null} Refresh token or null
 */
export function getRefreshToken() {
  return localStorage.getItem(AppConstants.REFRESH_TOKEN_KEY);
}

/**
 * Store both tokens
 * @param {string} accessToken 
 * @param {string} refreshToken 
 */
export function storeTokens(accessToken, refreshToken) {
  localStorage.setItem(AppConstants.ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(AppConstants.REFRESH_TOKEN_KEY, refreshToken);
  // Clear legacy token if exists
  localStorage.removeItem(AppConstants.TOKEN_KEY);
}

/**
 * Clear all tokens
 */
export function clearTokens() {
  localStorage.removeItem(AppConstants.ACCESS_TOKEN_KEY);
  localStorage.removeItem(AppConstants.REFRESH_TOKEN_KEY);
  localStorage.removeItem(AppConstants.TOKEN_KEY);
}

/**
 * Check if user is authenticated
 * @returns {boolean}
 */
export function isAuthenticated() {
  return !!getAccessToken();
}

/**
 * Create axios interceptor for automatic token refresh
 * @param {Object} axiosInstance - Axios instance
 */
export function setupTokenRefreshInterceptor(axiosInstance) {
  axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;

      // If 401 and not already retrying
      if (error.response?.status === 401 && !originalRequest._retry) {
        if (isRefreshing) {
          // Queue this request
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then(token => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              return axiosInstance(originalRequest);
            })
            .catch(err => Promise.reject(err));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          const newToken = await refreshAccessToken();
          processQueue(null, newToken);
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return axiosInstance(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError, null);
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }

      return Promise.reject(error);
    }
  );
}

export default {
  refreshAccessToken,
  getAccessToken,
  getRefreshToken,
  storeTokens,
  clearTokens,
  isAuthenticated,
  setupTokenRefreshInterceptor,
};
