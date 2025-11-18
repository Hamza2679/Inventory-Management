import { apiSlice } from './apiSlice';
import { DashboardData } from '../../models/DashboardData';

export const dashboardApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getDashboardData: builder.query({
      query: () => '/dashboard',
      providesTags: ['Dashboard'],
      transformResponse: (response) => DashboardData.fromJson(response),
    }),
  }),
});

export const { useGetDashboardDataQuery } = dashboardApi;

