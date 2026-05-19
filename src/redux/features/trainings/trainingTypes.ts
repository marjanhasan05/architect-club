export type TrainingFormat = 'online' | 'in_person' | 'hybrid' | string;
export type TrainingStatus = 'open' | 'full' | 'completed' | 'cancelled' | string;

export interface Training {
  id: string;
  title: string;
  description: string;
  format: TrainingFormat;
  training_date: string;
  duration_hours: number;
  max_attendees: number;
  attendee_count: number;
  spots_left: number;
  is_at_capacity: boolean;
  is_registered: boolean;
  status: TrainingStatus;
  created_at: string;
  created_by: {
    id: string;
    first_name: string;
    last_name: string;
  };
}

export interface TrainingRequest {
  title: string;
  description: string;
  format: TrainingFormat;
  training_date: string;
  duration_hours: number;
  max_attendees: number;
  status?: TrainingStatus;
  attachments?: File[];
  new_attachments?: File[];
  remove_attachment_urls?: string;
}

export interface PaginatedTrainings {
  total: number;
  page: number;
  results: Training[];
}
