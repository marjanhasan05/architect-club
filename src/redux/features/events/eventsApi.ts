import { apiSlice as baseApi } from '../api/apiSlice';
import {
  Event,
  CalendarStats,
  CreateEventRequest,
  EventRegistrationResponse,
  EventRegistrationsList
} from './eventTypes';

export const eventsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUpcomingEvents: builder.query<Event[], { limit?: number }>({
      query: ({ limit = 6 }) => `/events/events/upcoming?limit=${limit}`,
      providesTags: ['Event'],
    }),

    getCalendarStats: builder.query<CalendarStats, void>({
      query: () => '/events/events/calendar-stats',
      providesTags: ['Event'],
    }),

    getEvents: builder.query<Event[], void>({
      query: () => '/events/events',
      providesTags: ['Event'],
    }),

    getEventById: builder.query<Event, string>({
      query: (id) => `/events/events/${id}`,
      providesTags: (result, error, id) => [{ type: 'Event', id }],
    }),

    createEvent: builder.mutation<Event, CreateEventRequest>({
      query: (data) => ({
        url: '/events/events',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Event'],
    }),

    updateEvent: builder.mutation<Event, { id: string; data: Partial<CreateEventRequest> }>({
      query: ({ id, data }) => ({
        url: `/events/events/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => ['Event', { type: 'Event', id }],
    }),

    deleteEvent: builder.mutation<void, string>({
      query: (id) => ({
        url: `/events/events/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Event'],
    }),

    registerForEvent: builder.mutation<EventRegistrationResponse, string>({
      query: (id) => ({
        url: `/events/events/${id}/register`,
        method: 'POST',
        body: {},
      }),
      invalidatesTags: (result, error, id) => ['Event', { type: 'Event', id }],
    }),

    unregisterFromEvent: builder.mutation<void, string>({
      query: (id) => ({
        url: `/events/events/${id}/register`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => ['Event', { type: 'Event', id }],
    }),

    getEventRegistrations: builder.query<EventRegistrationsList, string>({
      query: (registrationId) => `/events/events/${registrationId}/registrations`,
      providesTags: (result, error, registrationId) => [{ type: 'Event', id: registrationId }],
    }),
  }),
});

export const {
  useGetUpcomingEventsQuery,
  useGetCalendarStatsQuery,
  useGetEventsQuery,
  useGetEventByIdQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
  useDeleteEventMutation,
  useRegisterForEventMutation,
  useUnregisterFromEventMutation,
  useGetEventRegistrationsQuery,
} = eventsApi;
