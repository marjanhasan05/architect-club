export interface ActivityLogActor {
  id: string;
  first_name: string;
  last_name: string;
}

export interface ActivityLog {
  id: string;
  action_type: string;
  target_type: string;
  target_id: string;
  description: string | null;
  created_at: string;
  actor: ActivityLogActor;
}

export interface ActivityLogsResponse {
  total: number;
  page: number;
  results: ActivityLog[];
}

export interface ActivityLogsParams {
  page?: number;
  page_size?: number;
}
