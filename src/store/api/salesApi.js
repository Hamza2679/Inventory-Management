import { Sale } from '../../models/Sale';
import { apiSlice } from './apiSlice';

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
              
              // Handle sold_by field - could be a string, user object, or in different fields
              let soldBy = item.sold_by || item.soldBy;
              if (!soldBy) {
                // Try alternative field names
                soldBy = item.employee_name || item.employeeName || item.user_name || item.userName;
              }
              if (!soldBy && item.user) {
                // If sold_by is a user object, extract the name
                soldBy = item.user.name || item.user.email || item.user.username;
              }
              if (!soldBy && item.employee) {
                // If employee is a nested object
                soldBy = item.employee.name || item.employee.email || item.employee.username;
              }
              
              return Sale.fromJson({
                ...item,
                unit_price: salePrice,
                total_price: salePrice * quantity,
                product_name: item.product?.name || item.product_name,
                sold_by: soldBy, // Explicitly set sold_by
                // Include Ethiopian date fields from API
                sale_date_ethiopian: item.sale_date_ethiopian,
                sale_date_ethiopian_formatted: item.sale_date_ethiopian_formatted,
                refund_date_ethiopian: item.refund_date_ethiopian,
                refund_date_ethiopian_formatted: item.refund_date_ethiopian_formatted,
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
    refundSale: builder.mutation({
      query: ({ saleId, refundData }) => ({
        url: `/sales/${saleId}/refund`,
        method: 'POST',
        body: refundData,
      }),
      invalidatesTags: ['Sale', 'Product', 'Dashboard'],
    }),
  }),
});

export const { useGetSalesQuery, useCreateSaleMutation, useRefundSaleMutation } = salesApi;

