import { apiSlice } from './apiSlice';

export const reportsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getLowStockReport: builder.query({
      query: ({ threshold = 5 } = {}) => `/reports/low-stock?threshold=${threshold}`,
    }),
    getStockReport: builder.query({
      query: ({ low_stock_threshold = null } = {}) => {
        const params = new URLSearchParams();
        if (low_stock_threshold !== null && low_stock_threshold !== undefined) {
          params.append('low_stock_threshold', low_stock_threshold);
        }
        const queryString = params.toString();
        return `/reports/stock${queryString ? `?${queryString}` : ''}`;
      },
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
      query: ({ period = 'all', from = null, to = null } = {}) => {
        const params = new URLSearchParams();
        if (period !== 'all') params.append('period', period);
        if (from) params.append('from', from);
        if (to) params.append('to', to);
        return `/reports/profit-loss?${params.toString()}`;
      },
      providesTags: ['Dashboard'],
    }),
  }),
});

export const {
  useGetLowStockReportQuery,
  useGetStockReportQuery,
  useGetSalesReportQuery,
  useGetProfitLossReportQuery,
} = reportsApi;

