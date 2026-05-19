export interface MembershipCategory {
  id: string;
  name: string;
  code: string;
}

export interface User {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  initials: string | null;
  avatar_url: string | null;
  phone: string | null;
  mobile: string | null;
  address: string | null;
  city: string | null;
  society: string | null;
  department: string | null;
  role: string;
  status: string;
  is_payment_validated: boolean;
  membership_category: MembershipCategory | null;
  membership_year: number | null;
  is_email_verified: boolean;
  is_online: boolean;
  last_seen_at: string | null;
  member_since: string | null;
  last_login_at: string | null;
  created_at: string;
  is_deleted: boolean;
  // Legacy/Optional fields
  street_address?: string | null;
  postal_code?: string | null;
  country?: string | null;
  company_name?: string | null;
  company_role?: string | null;
  company_website?: string | null;
  company_siret?: string | null;
  years_as_member?: number | null;
}

export interface UsersResponse {
  total: number;
  page: number;
  page_size?: number;
  total_pages?: number;
  counts: {
    all: number;
    active: number;
    pending: number;
    suspended: number;
    archived: number;
  };
  results: User[];
}

export interface GetUsersQueryParams {
  archived?: boolean;
  page?: number;
  pageSize?: number;
  search?: string;
  role?: string;
  status?: string;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  mobile?: string;
  role?: string;
  society?: string;
  city?: string;
  department?: string;
  address?: string;
  status?: string;
  payment_validated?: string;
  avatar?: File | null;
}

export interface OnlineUser {
  id: string;
  first_name: string | null;
  last_name: string | null;
  initials: string | null;
  avatar_url: string | null;
  last_seen_at: string | null;
}

export interface UsersOnlineResponse {
  count: number;
  users: OnlineUser[];
}

export interface UpdateUserRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  mobile?: string;
  address?: string;
  city?: string;
  society?: string;
  department?: string;
  role?: string;
  status?: string;
  is_payment_validated?: boolean;
  avatar_url?: string;
  avatar?: File | null;
  // Legacy/Optional fields
  street_address?: string;
  postal_code?: string;
  country?: string;
  company_name?: string;
  company_role?: string;
  company_website?: string;
  company_siret?: string;
}

export interface UploadUserPhotoRequest {
  userId: string;
  photo: File;
}

export interface ExportUsersCsvResponse {
  file: Blob;
  filename: string;
}
