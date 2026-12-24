import { apiSlice } from './apiSlice';

// A credit moves stock, and becomes a sale when it is fully paid
const CHANGES = ['Credit', 'Sale', 'Product', 'Dashboard'];
const action = (path) => ({
  query: ({ creditId, ...body }) => ({ url: `/credits/${creditId}/${path}`, method: 'POST', body }),
  invalidatesTags: (result, error) => (error ? ['Credit'] : CHANGES),
});

export const creditsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getCredits: builder.query({
      query: (status) => `/credits?status=${status}`,
      providesTags: ['Credit'],
    }),
    getCreditSummary: builder.query({
      query: () => '/credits/summary',
      providesTags: ['Credit'],
    }),
    getCredit: builder.query({
      query: (creditId) => `/credits/${creditId}`,
      providesTags: ['Credit'],
    }),
    createCredit: builder.mutation({
      query: (body) => ({ url: '/credits', method: 'POST', body }),
      invalidatesTags: (result, error) => (error ? [] : CHANGES),
    }),
    payCredit: builder.mutation(action('payments')),
    changeCreditPrice: builder.mutation(action('price')),
    returnCreditItems: builder.mutation(action('returns')),
    cancelCredit: builder.mutation(action('cancel')),
  }),
});

export const {
  useGetCreditsQuery,
  useGetCreditSummaryQuery,
  useGetCreditQuery,
  useCreateCreditMutation,
  usePayCreditMutation,
  useChangeCreditPriceMutation,
  useReturnCreditItemsMutation,
  useCancelCreditMutation,
} = creditsApi;
