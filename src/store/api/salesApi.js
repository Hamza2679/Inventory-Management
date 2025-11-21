import { apiSlice } from './apiSlice';
import { Sale } from '../../models/Sale';

export const salesApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getSales: builder.query({
      query: () => '/sales',
      providesTags: ['Sale'],
      transformResponse: (response) => {
        if (Array.isArray(response)) {
          return {
            data: response.map((item) => {
              // Transform API response to match Sale model
              const salePrice = typeof item.sale_price === 'string' 
                ? parseFloat(item.sale_price) 
                : item.sale_price || 0;
              const quantity = item.quantity || 0;
              
              return Sale.fromJson({
                ...item,
                unit_price: salePrice,
                total_price: salePrice * quantity,
                product_name: item.product?.name || item.product_name,
              });
            }),
            total: response.length,
          };
        }
        return { data: [], total: 0 };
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

