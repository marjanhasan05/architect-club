import { apiSlice } from '../api/apiSlice';
import { 
  LoginRequest, 
  SignupRequest, 
  SendOtpRequest, 
  VerifyOtpRequest,
  VerifyOtpResponse,
  ForgotPasswordRequest,
  AuthResponse, 
  UserProfile,
  ResetPasswordRequest 
} from './authTypes';

export const authApi = apiSlice.injectEndpoints({

  endpoints: (builder) => ({
    login: builder.mutation<AuthResponse, LoginRequest>({
      query: (credentials) => {
        const body = new URLSearchParams();
        body.append('email', credentials.email);
        body.append('password', credentials.password);
        if (credentials.otp_value) {
          body.append('otp_value', credentials.otp_value);
        }
        
        return {
          url: '/auth/login',
          method: 'POST',
          body: body.toString(),
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        };
      },
    }),
    signup: builder.mutation<AuthResponse, SignupRequest>({
      query: (userData) => {
        const body = new URLSearchParams();
        Object.entries(userData).forEach(([key, value]) => {
          body.append(key, value as string);
        });
        
        return {
          url: '/auth/signup',
          method: 'POST',
          body: body.toString(),
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        };
      },
    }),
    sendOtp: builder.mutation<{ status: string; message: string; purpose: string }, SendOtpRequest>({
      query: (data) => {
        const body = new URLSearchParams();
        body.append('email', data.email);
        body.append('purpose', data.purpose);
        
        return {
          url: '/auth/send_otp',
          method: 'POST',
          body: body.toString(),
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        };
      },
    }),
    refresh: builder.mutation<{ access_token: string; refresh_token: string; token_type: string }, string>({
      query: (refreshToken) => ({
        url: '/auth/refresh',
        method: 'POST',
        body: JSON.stringify(refreshToken),
        headers: {
          'Content-Type': 'application/json',
        },
      }),
    }),
    getMe: builder.query<UserProfile, void>({
      query: () => '/user/users/me',
    }),
    verifyOtp: builder.mutation<VerifyOtpResponse, VerifyOtpRequest>({
      query: (data) => {
        const body = new URLSearchParams();
        body.append('email', data.email);
        body.append('otp_value', data.otp_value);
        body.append('purpose', data.purpose);
        
        return {
          url: '/auth/verify_otp',
          method: 'POST',
          body: body.toString(),
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        };
      },
    }),
    forgotPassword: builder.mutation<{ message: string }, ForgotPasswordRequest>({
      query: (data) => {
        const body = new URLSearchParams();
        body.append('email', data.email);
        body.append('password', data.password);
        body.append('session_key', data.session_key);
        
        return {
          url: '/auth/forgot_password',
          method: 'POST',
          body: body.toString(),
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        };
      },
    }),
    resetPassword: builder.mutation<{ message: string }, ResetPasswordRequest>({
      query: (data) => {
        const body = new URLSearchParams();
        body.append('old_password', data.old_password);
        body.append('new_password', data.new_password);
        
        return {
          url: '/auth/reset_password',
          method: 'POST',
          body: body.toString(),
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        };
      },
    }),
  }),
});

export const {
  useLoginMutation,
  useSignupMutation,
  useSendOtpMutation,
  useVerifyOtpMutation,
  useForgotPasswordMutation,
  useRefreshMutation,
  useGetMeQuery,
  useResetPasswordMutation,
} = authApi;
