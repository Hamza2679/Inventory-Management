import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { AppConstants } from '../../utils/constants';
import { getAccessToken, refreshAccessToken } from '../../utils/tokenRefresh';

const baseQuery = fetchBaseQuery({
  baseUrl: AppConstants.BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    // Try accessToken first, fallback to legacy token
    const token = getAccessToken() || localStorage.getItem(AppConstants.TOKEN_KEY);
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    // Don't set Content-Type for FormData - browser will set it with boundary
    if (!(headers.get('Content-Type') === 'multipart/form-data')) {
      headers.set('Content-Type', 'application/json');
    }
    return headers;
  },
});

const sendFormData = async (args, token) => {
  try {
    // No Content-Type here: the browser sets it for FormData
    const response = await fetch(`${AppConstants.BASE_URL}${args.url}`, {
      method: args.method || 'GET',
      headers: token ? { authorization: `Bearer ${token}` } : {},
      body: args.body,
    });
    const data = await response.json().catch(() => ({}));
    return response.ok ? { data } : { error: { status: response.status, data } };
  } catch (error) {
    return { error: { status: 'FETCH_ERROR', error: String(error) } };
  }
};

const baseQueryWithReauth = async (args, api, extraOptions) => {
  const send = () => (args.body instanceof FormData
    ? sendFormData(args, getAccessToken())
    : baseQuery(args, api, extraOptions));

  const token = getAccessToken();
  const result = await send();
  if (result.error?.status !== 401) return result;

  try {
    await refreshAccessToken(token);
  } catch (error) {
    // Session over: the login page is opening. Otherwise it was only the connection.
    return error.sessionExpired ? result : { error: { status: 'FETCH_ERROR', error: error.message } };
  }
  return send();
};

export const apiSlice = createApi({
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Product', 'Sale', 'User', 'Dashboard', 'Supplier', 'Credit'],
  endpoints: (builder) => ({}),
});

