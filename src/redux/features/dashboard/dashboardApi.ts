import { apiSlice } from '../api/apiSlice';

const DASHBOARD_BASE_PATH = '/admin%26modarator/dashboard';

export interface DashboardStatsResponse {
  total_active_members: number;
  active_topics: number;
  events_this_year: number;
  trainings_planned: number;
}

export interface DashboardActivityActor {
  id: string;
  first_name: string;
  last_name: string;
  avatar_url?: string | null;
}

export interface DashboardActivityItem {
  id: string;
  action_type: string;
  target_type: string;
  target_id: string;
  description: string | null;
  created_at: string;
  status_badge: string;
  actor: DashboardActivityActor;
}

export interface DashboardUpcomingEventItem {
  id: string;
  title: string;
  event_type: string;
  day: number;
  month: string;
  location: string;
  is_public: boolean;
}

export const dashboardApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getDashboardStats: builder.query<DashboardStatsResponse, void>({
      query: () => `${DASHBOARD_BASE_PATH}/stats`,
      providesTags: ['User', 'Topic', 'Event', 'Training'],
    }),
    getDashboardActivity: builder.query<DashboardActivityItem[], void>({
      query: () => `${DASHBOARD_BASE_PATH}/activity`,
      providesTags: ['User', 'Topic', 'Event', 'Training', 'Article'],
    }),
    getDashboardUpcomingEvents: builder.query<DashboardUpcomingEventItem[], void>({
      query: () => `${DASHBOARD_BASE_PATH}/upcoming-events`,
      providesTags: ['Event'],
    }),
  }),
});

export const {
  useGetDashboardStatsQuery,
  useGetDashboardActivityQuery,
  useGetDashboardUpcomingEventsQuery,
} = dashboardApi;
