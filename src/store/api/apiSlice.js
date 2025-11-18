import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { AppConstants } from '../../utils/constants';

const baseQuery = fetchBaseQuery({
  baseUrl: AppConstants.BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = localStorage.getItem(AppConstants.TOKEN_KEY);
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryWithReauth = async (args, api, extraOptions) => {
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

