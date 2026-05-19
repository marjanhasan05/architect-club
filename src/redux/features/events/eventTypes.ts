export interface EventCreator {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
}

export interface Event {
  id: string;
  title: string;
  event_type: 'general' | 'webinar' | 'workshop' | string;
  event_date: string;
  end_date: string;
  day: number;
  month: string;
  event_time: string;
  location: string;
  description: string;
  max_attendees: number;
  attendee_count: number;
  spots_left: number;
  is_at_capacity: boolean;
  is_registered: boolean;
  is_public: boolean;
  created_at: string;
  created_by: EventCreator;
}

export interface CalendarStats {
  events_this_year: number;
}

export interface CreateEventRequest {
  title: string;
  event_type: string;
  event_date: string;
  end_date: string;
  event_time: string;
  location: string;
  description: string;
  max_attendees: number;
  is_public: boolean;
}

export interface EventRegistrationResponse {
  id: string;
  event_id: string;
  registered_at: string;
  message: string;
}

export interface EventRegistration {
  id: string;
  registered_at: string;
  user: EventCreator;
}

export interface EventRegistrationsList {
  event_id: string;
  event_title: string;
  total: number;
  max_attendees: number;
  registrations: EventRegistration[];
}
