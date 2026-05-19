
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { UserProfile, AuthState } from './authTypes';

const initialState: AuthState = {
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  token: localStorage.getItem('token'),
  refreshToken: localStorage.getItem('refreshToken'),
  isAuthenticated: !!localStorage.getItem('token'),
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ access_token: string; refresh_token?: string; role?: string; user?: any }>
    ) => {
      const { access_token, refresh_token, user, role } = action.payload;
      state.token = access_token;
      if (refresh_token) {
        state.refreshToken = refresh_token;
        localStorage.setItem('refreshToken', refresh_token);
      }
      state.isAuthenticated = true;
      localStorage.setItem('token', access_token);
      
      if (user) {
        const avatarInitials = user.avatarInitials || `${user.firstName?.[0] || user.first_name?.[0] || ''}${user.lastName?.[0] || user.last_name?.[0] || ''}`.toUpperCase();
        const mappedUser = {
          ...user,
          firstName: user.firstName || user.first_name,
          lastName: user.lastName || user.last_name,
          first_name: user.first_name || user.firstName,
          last_name: user.last_name || user.lastName,
          avatarInitials
        };
        state.user = mappedUser;
        localStorage.setItem('user', JSON.stringify(mappedUser));
      } else if (role) {
        // Initialize minimal user with role if full user object is not provided yet
        const minimalUser = { role } as UserProfile;
        state.user = minimalUser;
        localStorage.setItem('user', JSON.stringify(minimalUser));
      }
    },
    setUser: (state, action: PayloadAction<UserProfile>) => {
      const user = action.payload;
      const avatarInitials = user.initials || user.avatarInitials || `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase();
      const mappedUser = {
        ...user,
        firstName: user.firstName || user.first_name,
        lastName: user.lastName || user.last_name,
        first_name: user.first_name || user.firstName,
        last_name: user.last_name || user.lastName,
        avatarInitials,
        isPaymentValidated: user.is_payment_validated || user.isPaymentValidated,
        memberSince: user.member_since || user.memberSince
      };
      state.user = mappedUser;
      localStorage.setItem('user', JSON.stringify(mappedUser));
    },

    updateRole: (state, action: PayloadAction<string>) => {
      if (state.user) {
        state.user.role = action.payload;
        localStorage.setItem('user', JSON.stringify(state.user));
      }
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    },
  },
});

export const { setCredentials, setUser, logout, updateRole } = authSlice.actions;
export default authSlice.reducer;

