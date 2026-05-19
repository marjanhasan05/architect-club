export interface LoginRequest {
  email: string;
  password: string;
  otp_value?: string;
}

export interface SignupRequest {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  otp_value: string;
  role: string;
}

export interface SendOtpRequest {
  email: string;
  purpose: 'signup' | 'forgot_password' | 'login';
}

export interface VerifyOtpRequest {
  email: string;
  otp_value: string;
  purpose: string;
}

export interface VerifyOtpResponse {
  status: string;
  sessionKey: string;
}

export interface ForgotPasswordRequest {
  email: string;
  password: string;
  session_key: string;
}

export interface ResetPasswordRequest {
  old_password: string;
  new_password: string;
}


export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  role: string;
  status: string;
  message: string;
}


export interface UserProfile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  initials: string;
  avatar_url: string | null;
  phone: string;
  mobile: string;
  role: string;
  status: string;
  is_payment_validated: boolean;
  membership_category: string | null;
  membership_year: number | null;
  is_email_verified: boolean;
  is_online: boolean;
  last_seen_at: string;
  member_since: string | null;
  last_login_at: string | null;
  created_at: string;
  is_deleted: boolean;
  street_address: string;
  city: string;
  postal_code: string;
  country: string;
  company_name: string;
  company_role: string;
  company_website: string;
  company_siret: string;
  years_as_member: number | null;
  
  // Mapping for compatibility with existing UI components
  firstName?: string;
  lastName?: string;
  avatarInitials?: string;
  memberSince?: string;
  isPaymentValidated?: boolean;
}


export interface AuthState {
  user: UserProfile | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
}
