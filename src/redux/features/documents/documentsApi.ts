import { apiSlice } from '../api/apiSlice';
import { 
  DocumentFoldersResponse, 
  CreateFolderRequest, 
  DocumentFolder, 
  UpdateFolderRequest,
  FolderPermissionsResponse,
  BulkUpdatePermissionsRequest,
  BulkUpdatePermissionsResponse,
  Document,
  DocumentsResponse,
  UploadDocumentRequest,
  RenameDocumentRequest,
  DownloadDocumentResponse
} from './documentsTypes';

export const documentsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getDocumentFolders: builder.query<DocumentFoldersResponse, void>({
      query: () => '/documents/documents/folders',
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Folder' as const, id })),
              { type: 'Folder' as const, id: 'LIST' },
            ]
          : [{ type: 'Folder' as const, id: 'LIST' }],
    }),
    createFolder: builder.mutation<DocumentFolder, CreateFolderRequest>({
      query: (body) => ({
        url: '/documents/documents/folders',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Folder' as const, id: 'LIST' }],
    }),
    updateFolder: builder.mutation<DocumentFolder, { id: string; body: UpdateFolderRequest }>({
      query: ({ id, body }) => ({
        url: `/documents/documents/folders/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Folder' as const, id },
        { type: 'Folder' as const, id: 'LIST' },
      ],
    }),
    deleteFolder: builder.mutation<void, string>({
      query: (id) => ({
        url: `/documents/documents/folders/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Folder' as const, id: 'LIST' }],
    }),
    getFolderPermissions: builder.query<FolderPermissionsResponse, string>({
      query: (id) => `/documents/documents/folders/${id}/permissions`,
      providesTags: (result, error, id) => [{ type: 'Folder' as const, id: `${id}-permissions` }],
    }),
    updateFolderPermissionsBulk: builder.mutation<BulkUpdatePermissionsResponse, BulkUpdatePermissionsRequest>({
      query: (body) => ({
        url: '/documents/folder/permissions/bulk',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (result, error, { folder_id }) => [
        ...folder_id.map(id => ({ type: 'Folder' as const, id: `${id}-permissions` })),
        { type: 'Folder' as const, id: 'LIST' }
      ],
    }),
    getDocuments: builder.query<DocumentsResponse, { folder_id: string }>({
      query: ({ folder_id }) => `/documents/documents?folder_id=${folder_id}`,
      providesTags: (result) =>
        result
          ? [
              ...result.documents.map(({ id }) => ({ type: 'Document' as const, id })),
              { type: 'Document' as const, id: 'LIST' },
            ]
          : [{ type: 'Document' as const, id: 'LIST' }],
    }),
    uploadDocument: builder.mutation<Document, UploadDocumentRequest>({
      query: ({ folder_id, file }) => {
        const formData = new FormData();
        formData.append('folder_id', folder_id);
        formData.append('file', file);
        return {
          url: '/documents/documents/upload',
          method: 'POST',
          body: formData,
        };
      },
      invalidatesTags: [{ type: 'Document' as const, id: 'LIST' }],
    }),
    renameDocument: builder.mutation<Document, { id: string; body: RenameDocumentRequest }>({
      query: ({ id, body }) => ({
        url: `/documents/documents/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Document' as const, id },
        { type: 'Document' as const, id: 'LIST' },
      ],
    }),
    deleteDocument: builder.mutation<void, string>({
      query: (id) => ({
        url: `/documents/documents/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Document' as const, id: 'LIST' }],
    }),
    downloadDocument: builder.query<DownloadDocumentResponse, string>({
      query: (id) => `/documents/documents/${id}/download`,
    }),
  }),
});

export const { 
  useGetDocumentFoldersQuery, 
  useCreateFolderMutation,
  useUpdateFolderMutation,
  useDeleteFolderMutation,
  useGetFolderPermissionsQuery,
  useUpdateFolderPermissionsBulkMutation,
  useGetDocumentsQuery,
  useUploadDocumentMutation,
  useRenameDocumentMutation,
  useDeleteDocumentMutation,
  useDownloadDocumentQuery,
  useLazyDownloadDocumentQuery,
} = documentsApi;
