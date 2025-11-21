import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { AppConstants } from '../../utils/constants';

const baseQuery = fetchBaseQuery({
  baseUrl: AppConstants.BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = localStorage.getItem(AppConstants.TOKEN_KEY);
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

const baseQueryWithReauth = async (args, api, extraOptions) => {
  // Handle FormData - don't set Content-Type, let browser set it
  if (args.body instanceof FormData) {
    const token = localStorage.getItem(AppConstants.TOKEN_KEY);
    const headers = new Headers();
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    // Don't set Content-Type for FormData
    
    const result = await fetch(`${AppConstants.BASE_URL}${args.url}`, {
      method: args.method || 'GET',
      headers: headers,
      body: args.body,
    });
    
    const data = await result.json().catch(() => ({}));
    
    if (result.status === 401) {
      localStorage.removeItem(AppConstants.TOKEN_KEY);
      window.location.href = '/login';
      return { error: { status: 401, data } };
    }
    
    if (!result.ok) {
      return { error: { status: result.status, data } };
    }
    
    return { data };
  }
  
  let result = await baseQuery(args, api, extraOptions);
  if (result?.error?.status === 401) {
    localStorage.removeItem(AppConstants.TOKEN_KEY);
    window.location.href = '/login';
  }
  return result;
};

export const apiSlice = createApi({
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Product', 'Sale', 'User', 'Dashboard', 'Supplier'],
  endpoints: (builder) => ({}),
});

