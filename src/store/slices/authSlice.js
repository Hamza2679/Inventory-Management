import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiService from '../../services/api';
import { User } from '../../models/User';
import { getAccessToken } from '../../utils/tokenRefresh';
import { AppConstants } from '../../utils/constants';
import { wakeServer, withAwakeServer } from '../../utils/serverStatus';
import { apiSlice } from '../api/apiSlice';

// Request deduplication for auth checks
let authCheckPromise = null;
let isCheckingAuth = false;

// Initialize auth state from localStorage tokens
const getInitialAuthState = () => {
  const hasToken = !!getAccessToken() || !!localStorage.getItem(AppConstants.TOKEN_KEY);
  return {
    user: null,
    token: null,
    isAuthenticated: hasToken, // Optimistically set to true if token exists
    isLoading: hasToken, // Set to true if token exists to wait for auth check
    error: null,
  };
};

// Async thunks
export const loginUser = createAsyncThunk(
  'auth/login',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      if (!(await wakeServer())) {
        throw new Error('The server is not answering. Please check your internet connection and try again.');
      }
      const response = await withAwakeServer(() => apiService.login(email, password));
      const user = User.fromJson(response.user || response);
      return { user, token: response.token };
    } catch (error) {
      // Preserve rate limit information if present
      const errorMessage = error.message || 'Login failed';
      const errorPayload = {
        message: errorMessage,
        isRateLimit: error.isRateLimit || error.status === 429,
        status: error.status,
        retryAfter: error.retryAfter,
        retryAfterSeconds: error.retryAfterSeconds,
      };
      return rejectWithValue(errorPayload);
    }
  }
);

export const checkAuthStatus = createAsyncThunk(
  'auth/checkStatus',
  async (_, { rejectWithValue }) => {
    // If a check is already in progress, return the existing promise
    if (isCheckingAuth && authCheckPromise) {
      try {
        return await authCheckPromise;
      } catch (error) {
        return rejectWithValue(null);
      }
    }

    // Mark as checking and create new promise
    isCheckingAuth = true;
    authCheckPromise = (async () => {
    try {
      if (!apiService.isAuthenticated()) {
        return null;
      }
      wakeServer(); // shows the "server is starting" message when it is slow
      const userData = await withAwakeServer(() => apiService.getProfile());
      const user = User.fromJson(userData.user || userData);
      // Convert User instance to plain object for Redux serialization
      return user && typeof user.toJson === 'function' ? user.toJson() : user;
    } catch (error) {
      // Only clear tokens if we get a 401 (unauthorized) response
      // Don't clear on network errors or timeouts - user might still be valid
      if (error?.response?.status === 401 || error?.status === 401) {
        // Token is invalid - clear it
        if (apiService.isAuthenticated()) {
          apiService.logout();
        }
      }
      // For network errors/timeouts, don't clear tokens - just return null
      // This allows the user to stay logged in if it's just a temporary network issue
      return null;
    } finally {
      // Clear the promise after completion
      isCheckingAuth = false;
      authCheckPromise = null;
    }
    })();

    try {
      return await authCheckPromise;
    } catch (error) {
      return rejectWithValue(null);
    }
  }
);

export const logoutUser = createAsyncThunk('auth/logout', async (_, { dispatch }) => {
  await apiService.logout();
  // The next person on this device must not see this person's data
  dispatch(apiSlice.util.resetApiState());
});

const authSlice = createSlice({
  name: 'auth',
  initialState: getInitialAuthState(),
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        // Convert User instance to plain object for Redux serialization
        const user = action.payload.user;
        state.user = user && typeof user.toJson === 'function' 
          ? user.toJson() 
          : (user ? {
              id: user.id,
              email: user.email,
              name: user.name,
              role: user.role,
              business_id: user.business_id,
              employee_id: user.employee_id,
              department: user.department,
              position: user.position,
              phone: user.phone,
              avatar: user.avatar,
              created_at: user.createdAt?.toISOString?.() || user.created_at,
              updated_at: user.updatedAt?.toISOString?.() || user.updated_at,
            } : null);
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
      })
      // Check auth status
      .addCase(checkAuthStatus.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(checkAuthStatus.fulfilled, (state, action) => {
        state.isLoading = false;
        if (action.payload) {
          // Convert User instance to plain object for Redux serialization
          const user = action.payload;
          state.user = user && typeof user.toJson === 'function' 
            ? user.toJson() 
            : (user ? {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                business_id: user.business_id,
                employee_id: user.employee_id,
                department: user.department,
                position: user.position,
                phone: user.phone,
                avatar: user.avatar,
                created_at: user.createdAt?.toISOString?.() || user.created_at,
                updated_at: user.updatedAt?.toISOString?.() || user.updated_at,
              } : null);
          state.isAuthenticated = true;
        } else {
          // If payload is null, check if token exists
          // If token exists, keep user logged in (might be network issue)
          // Only clear auth if no token exists
          const hasToken = getAccessToken() || localStorage.getItem('auth_token');
          if (!hasToken) {
            state.user = null;
            state.isAuthenticated = false;
          } else {
            // Token exists but API call failed - keep user logged in
            // This handles network errors/timeouts without logging out
            state.isAuthenticated = true;
          }
        }
      })
      .addCase(checkAuthStatus.rejected, (state) => {
        state.isLoading = false;
        // Only clear auth if no token exists
        // Don't log out on network errors - keep user logged in if token exists
        const hasToken = getAccessToken() || localStorage.getItem('auth_token');
        if (!hasToken) {
          state.user = null;
          state.isAuthenticated = false;
        } else {
          // Token exists but check failed - keep user logged in
          // This handles network errors/timeouts without logging out
          state.isAuthenticated = true;
        }
      })
      // Logout
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
        state.error = null;
      });
  },
});

export const { clearError } = authSlice.actions;
export default authSlice.reducer;

