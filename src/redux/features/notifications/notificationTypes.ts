export interface NotificationPreference {
  id: string;
  email_enabled: boolean;
  user_id: string;
  notification_type: string;
  forum_id: string | null;
  updated_at: string;
}

export interface UpdateNotificationPreferenceRequest {
  notification_type: string;
  email_enabled: boolean;
}
