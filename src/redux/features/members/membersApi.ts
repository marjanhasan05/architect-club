import { apiSlice } from '../api/apiSlice';
import type { FetchBaseQueryMeta } from '@reduxjs/toolkit/query';
import {
  User,
  UsersResponse,
  GetUsersQueryParams,
  CreateUserRequest,
  UsersOnlineResponse,
  UpdateUserRequest,
  UploadUserPhotoRequest,
  ExportUsersCsvResponse,
} from './membersTypes';

const getCsvFilename = (contentDisposition?: string | null) => {
  if (!contentDisposition) return 'users_export.csv';

  const utf8Match = contentDisposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    return decodeURIComponent(utf8Match[1]);
  }

  const standardMatch = contentDisposition.match(/filename\s*=\s*"?([^";]+)"?/i);
  if (standardMatch?.[1]) {
    return standardMatch[1];
  }

  return 'users_export.csv';
};

export const membersApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query<UsersResponse, GetUsersQueryParams>({
      query: ({
        archived = false,
        page = 1,
        pageSize = 20,
        search,
        role,
        status,
      }) => {
        const params = new URLSearchParams({
          archived: String(archived),
          page: String(page),
          page_size: String(pageSize),
        });

        if (search?.trim()) {
          params.set('search', search.trim());
        }

        if (role?.trim()) {
          params.set('role', role.trim());
        }

        if (status?.trim()) {
          params.set('status', status.trim());
        }

        return `/user/users?${params.toString()}`;
      },
      providesTags: (result) =>
        result
          ? [
              ...result.results.map(({ id }) => ({ type: 'User' as const, id })),
              { type: 'User', id: 'LIST' },
            ]
          : [{ type: 'User', id: 'LIST' }],
    }),
    createUser: builder.mutation<User, CreateUserRequest>({
      query: (userData) => {
        const formData = new FormData();
        Object.entries(userData).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            formData.append(key, value instanceof File ? value : String(value));
          }
        });
        return {
          url: '/user/users',
          method: 'POST',
          body: formData,
        };
      },
      invalidatesTags: [{ type: 'User', id: 'LIST' }],
    }),
    getUsersOnline: builder.query<UsersOnlineResponse, void>({
      query: () => '/user/users/online',
      providesTags: [{ type: 'User', id: 'ONLINE' }],
    }),
    getUsersMe: builder.query<User, void>({
      query: () => '/user/users/me',
      providesTags: [{ type: 'User', id: 'ME' }],
    }),
    updateUsersMe: builder.mutation<User, UpdateUserRequest>({
      query: (userData) => {
        const formData = new FormData();
        Object.entries(userData).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            formData.append(key, value instanceof File ? value : String(value));
          }
        });
        return {
          url: '/user/users/me',
          method: 'PATCH',
          body: formData,
        };
      },
      invalidatesTags: [{ type: 'User', id: 'ME' }, { type: 'User', id: 'LIST' }],
    }),
    getUserById: builder.query<User, string>({
      query: (id) => `/user/users/${id}`,
      providesTags: (result, error, id) => [{ type: 'User', id }],
    }),
    updateUser: builder.mutation<User, { id: string; body: UpdateUserRequest }>({
      query: ({ id, body }) => {
        const formData = new FormData();
        Object.entries(body).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            formData.append(key, value instanceof File ? value : String(value));
          }
        });
        return {
          url: `/user/users/${id}`,
          method: 'PATCH',
          body: formData,
        };
      },
      invalidatesTags: (result, error, { id }) => [
        { type: 'User', id },
        { type: 'User', id: 'LIST' },
      ],
    }),
    deleteUser: builder.mutation<void, string>({
      query: (id) => ({
        url: `/user/users/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'User', id: 'LIST' }],
    }),
    validateUser: builder.mutation<User, string>({
      query: (id) => ({
        url: `/user/users/${id}/validate`,
        method: 'PATCH',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'User', id },
        { type: 'User', id: 'LIST' },
      ],
    }),
    uploadUserPhoto: builder.mutation<User, UploadUserPhotoRequest>({
      query: ({ userId, photo }) => {
        const formData = new FormData();
        formData.append('photo', photo);
        return {
          url: `/user/users/${userId}/photo_upload`,
          method: 'PATCH',
          body: formData,
        };
      },
      invalidatesTags: (result, error, { userId }) => [
        { type: 'User', id: userId },
        { type: 'User', id: 'LIST' },
      ],
    }),
    exportUsersCsv: builder.mutation<ExportUsersCsvResponse, void>({
      query: () => ({
        url: '/user/users/export/to_csv',
        method: 'GET',
        headers: {
          Accept: 'text/csv,application/json',
        },
        responseHandler: (response) => response.blob(),
      }),
      transformResponse: (response: Blob, meta?: FetchBaseQueryMeta) => ({
        file: response,
        filename: getCsvFilename(
          meta?.response?.headers.get('content-disposition'),
        ),
      }),
    }),
  }),
});

export const {
  useGetUsersQuery,
  useCreateUserMutation,
  useGetUsersOnlineQuery,
  useGetUsersMeQuery,
  useUpdateUsersMeMutation,
  useGetUserByIdQuery,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useValidateUserMutation,
  useUploadUserPhotoMutation,
  useExportUsersCsvMutation,
} = membersApi;
