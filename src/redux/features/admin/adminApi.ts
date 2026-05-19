import { apiSlice } from '../api/apiSlice';
import { ActivityLogsResponse, ActivityLogsParams } from './adminTypes';

export const adminApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getActivityLogs: builder.query<ActivityLogsResponse, ActivityLogsParams>({
      query: ({ page = 1, page_size = 20 }) => ({
        url: 'admin&modarator/admin/activity-log',
        params: { page, page_size },
      }),
      // Tagging for automated re-fetching if needed
      providesTags: (result) =>
        result
          ? [
              ...result.results.map(({ id }) => ({ type: 'Admin' as const, id })),
              { type: 'Admin', id: 'LOGS_LIST' },
            ]
          : [{ type: 'Admin', id: 'LOGS_LIST' }],
    }),
  }),
});

export const { useGetActivityLogsQuery } = adminApi;
