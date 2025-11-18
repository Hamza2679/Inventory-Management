import { apiSlice } from './apiSlice';

export const reportsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getLowStockReport: builder.query({
      query: ({ threshold = 5 } = {}) => `/reports/low-stock?threshold=${threshold}`,
    }),
    getStockReport: builder.query({
      query: () => '/reports/stock',
    }),
    getSalesReport: builder.query({
      query: ({ from = null, to = null } = {}) => {
        const params = new URLSearchParams();
        if (from) params.append('from', from);
        if (to) params.append('to', to);
        return `/reports/sales?${params.toString()}`;
      },
    }),
    getProfitLossReport: builder.query({
      query: ({ from = null, to = null } = {}) => {
        const params = new URLSearchParams();
        if (from) params.append('from', from);
        if (to) params.append('to', to);
        return `/reports/profit-loss?${params.toString()}`;
      },
    }),
  }),
});

export const {
  useGetLowStockReportQuery,
  useGetStockReportQuery,
  useGetSalesReportQuery,
  useGetProfitLossReportQuery,
} = reportsApi;

