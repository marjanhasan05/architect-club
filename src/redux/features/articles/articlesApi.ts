import { apiSlice } from '../api/apiSlice';
import { Article, ArticleCategory, PaginatedArticles, CreateArticleRequest, PublishArticleResponse, FileUploadResponse, FileDeleteResponse, GetArticlesQueryParams } from './articleTypes';

export const articlesApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getArticles: builder.query<PaginatedArticles, GetArticlesQueryParams>({
      query: ({ page = 1, pageSize = 20, status }) => {
        const params = new URLSearchParams({
          page: String(page),
          page_size: String(pageSize),
        });

        if (status) {
          params.set('status', status);
        }

        return `/articles/articles?${params.toString()}`;
      },
      providesTags: (result) =>
        result
          ? [
              ...result.results.map(({ id }) => ({ type: 'Article' as const, id })),
              { type: 'Article', id: 'LIST' },
            ]
          : [{ type: 'Article', id: 'LIST' }],
    }),
    getArticleCategories: builder.query<ArticleCategory[], void>({
      query: () => '/articles/article-categories',
      providesTags: ['Article'],
    }),
    createArticle: builder.mutation<Article, FormData>({
      query: (formData) => ({
        url: '/articles/articles',
        method: 'POST',
        body: formData,
      }),
      invalidatesTags: [{ type: 'Article', id: 'LIST' }, { type: 'Article', id: 'MY_LIST' }],
    }),
    getMyArticles: builder.query<PaginatedArticles, { page?: number; pageSize?: number }>({
      query: ({ page = 1, pageSize = 20 }) => `/articles/my-articles?page=${page}&page_size=${pageSize}`,
      providesTags: (result) =>
        result
          ? [
              ...result.results.map(({ id }) => ({ type: 'Article' as const, id })),
              { type: 'Article', id: 'MY_LIST' },
            ]
          : [{ type: 'Article', id: 'MY_LIST' }],
    }),
    getArticleById: builder.query<Article, string>({
      query: (id) => `/articles/articles/${id}`,
      providesTags: (result, error, id) => [{ type: 'Article', id }],
    }),
    deleteArticle: builder.mutation<void, string>({
      query: (id) => ({
        url: `/articles/articles/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Article', id: 'LIST' }, { type: 'Article', id: 'MY_LIST' }],
    }),
    publishArticle: builder.mutation<PublishArticleResponse, string>({
      query: (id) => ({
        url: `/articles/articles/${id}/publish`,
        method: 'POST',
        body: {},
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'Article', id },
        { type: 'Article', id: 'LIST' },
        { type: 'Article', id: 'MY_LIST' },
      ],
    }),
    updateArticle: builder.mutation<Article, { id: string; formData: FormData }>({
      query: ({ id, formData }) => ({
        url: `/articles/articles/${id}`,
        method: 'PATCH',
        body: formData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Article', id },
        { type: 'Article', id: 'LIST' },
        { type: 'Article', id: 'MY_LIST' },
      ],
    }),
    createArticleCategory: builder.mutation<ArticleCategory, { name: string; color_code: string }>({
      query: ({ name, color_code }) => ({
        url: `/articles/article-categories?name=${encodeURIComponent(name)}&color_code=${encodeURIComponent(color_code)}`,
        method: 'POST',
        body: {},
      }),
      invalidatesTags: ['Article'],
    }),
    uploadFile: builder.mutation<FileUploadResponse, FormData>({
      query: (formData) => ({
        url: '/articles/file-upload',
        method: 'POST',
        body: formData,
      }),
    }),
    deleteFile: builder.mutation<FileDeleteResponse, string>({
      query: (file_url) => ({
        url: '/articles/file-delete',
        method: 'POST',
        body: new URLSearchParams({ file_url }).toString(),
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }),
    }),
  }),
});

export const {
  useGetArticlesQuery,
  useGetArticleCategoriesQuery,
  useCreateArticleMutation,
  useGetMyArticlesQuery,
  useGetArticleByIdQuery,
  useDeleteArticleMutation,
  usePublishArticleMutation,
  useUpdateArticleMutation,
  useCreateArticleCategoryMutation,
  useUploadFileMutation,
  useDeleteFileMutation,
} = articlesApi;
