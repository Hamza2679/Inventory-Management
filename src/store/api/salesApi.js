import { apiSlice } from './apiSlice';
import { Sale } from '../../models/Sale';

export const salesApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getSales: builder.query({
      query: ({ page = 1, limit = 10, startDate = null, endDate = null } = {}) => {
        const params = new URLSearchParams({ page, limit });
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        return `/sales?${params.toString()}`;
      },
      providesTags: ['Sale'],
      transformResponse: (response) => {
        if (response.data && Array.isArray(response.data)) {
          return {
            ...response,
            data: response.data.map((item) => Sale.fromJson(item)),
          };
        }
        if (Array.isArray(response)) {
          return {
            data: response.map((item) => Sale.fromJson(item)),
            total: response.length,
          };
        }
        return response;
      },
    }),
    createSale: builder.mutation({
      query: (saleData) => ({
        url: '/sales',
        method: 'POST',
        body: saleData,
      }),
      invalidatesTags: ['Sale', 'Product', 'Dashboard'],
    }),
  }),
});

export const { useGetSalesQuery, useCreateSaleMutation } = salesApi;

