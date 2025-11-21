import { apiSlice } from './apiSlice';
import { Product } from '../../models/Product';

export const productsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query({
      query: (params = {}) => {
        const queryParams = new URLSearchParams();
        if (params.category_id) queryParams.append('category_id', params.category_id);
        if (params.brand_id) queryParams.append('brand_id', params.brand_id);
        if (params.brand_ids) queryParams.append('brand_ids', params.brand_ids);
        if (params.include_descendants === false) queryParams.append('include_descendants', 'false');
        const queryString = queryParams.toString();
        return queryString ? `/products?${queryString}` : '/products';
      },
      providesTags: ['Product'],
      transformResponse: (response) => {
        if (Array.isArray(response)) {
          return response.map((item) => Product.fromJson(item));
        }
        return [];
      },
    }),
    getProduct: builder.query({
      query: (id) => `/products/${id}`,
      providesTags: (result, error, id) => [{ type: 'Product', id }],
      transformResponse: (response) => Product.fromJson(response),
    }),
    createProduct: builder.mutation({
      query: (formData) => {
        // formData should be a FormData object for multipart/form-data
        return {
          url: '/products',
          method: 'POST',
          body: formData,
        };
      },
      invalidatesTags: ['Product'],
    }),
    updateProduct: builder.mutation({
      query: ({ id, formData }) => {
        // formData should be a FormData object for multipart/form-data
        return {
          url: `/products/${id}`,
          method: 'PUT',
          body: formData,
        };
      },
      invalidatesTags: (result, error, { id }) => [{ type: 'Product', id }, 'Product'],
    }),
    deleteProduct: builder.mutation({
      query: (id) => ({
        url: `/products/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Product'],
    }),
    updateStock: builder.mutation({
      query: ({ id, quantity }) => ({
        url: `/products/${id}/stock`,
        method: 'PUT',
        body: { quantity },
      }),
      invalidatesTags: ['Product'],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetProductQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useUpdateStockMutation,
} = productsApi;

