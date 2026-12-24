import { AppConstants } from './constants';

const REFRESH_TIMEOUT = 60000;

export function getAccessToken() {
  return localStorage.getItem(AppConstants.ACCESS_TOKEN_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(AppConstants.REFRESH_TOKEN_KEY);
}

export function storeTokens(accessToken, refreshToken) {
  localStorage.setItem(AppConstants.ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(AppConstants.REFRESH_TOKEN_KEY, refreshToken);
  localStorage.removeItem(AppConstants.TOKEN_KEY);
}

export function clearTokens() {
  localStorage.removeItem(AppConstants.ACCESS_TOKEN_KEY);
  localStorage.removeItem(AppConstants.REFRESH_TOKEN_KEY);
  localStorage.removeItem(AppConstants.TOKEN_KEY);
}

// The session is really over: go to login and remember the page.
function endSession() {
  clearTokens();
  const { pathname, search } = window.location;
  if (pathname !== '/login') {
    window.location.assign(`/login?from=${encodeURIComponent(pathname + search)}`);
  }
  const error = new Error('Your session has ended. Please sign in again.');
  error.sessionExpired = true;
  return error;
}

async function requestAccessToken() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) throw endSession();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REFRESH_TIMEOUT);
  try {
    const response = await fetch(`${AppConstants.BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      signal: controller.signal,
    });
    // Only a clear "no" from the server ends the session. A slow server or a lost
    // connection must not sign anybody out.
    if (response.status === 400 || response.status === 401) throw endSession();
    if (!response.ok) throw new Error('The session could not be renewed');

    const { accessToken } = await response.json();
    localStorage.setItem(AppConstants.ACCESS_TOKEN_KEY, accessToken);
    return accessToken;
  } finally {
    clearTimeout(timer);
  }
}

let refreshPromise = null;

/**
 * Get a new access token. Requests that fail at the same moment share one refresh.
 * @param {string} rejectedToken - the token the server just refused
 */
export function refreshAccessToken(rejectedToken) {
  const current = getAccessToken();
  if (!refreshPromise && current && rejectedToken && current !== rejectedToken) {
    return Promise.resolve(current); // another request already renewed it
  }
  refreshPromise ??= requestAccessToken().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}
