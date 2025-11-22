import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiService from '../../services/api';
import { User } from '../../models/User';

// Request deduplication for auth checks
let authCheckPromise = null;
let isCheckingAuth = false;

// Async thunks
export const loginUser = createAsyncThunk(
  'auth/login',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const response = await apiService.login(email, password);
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
      // Add a timeout wrapper to fail faster if API is unreachable
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Auth check timeout')), 3000)
      );
      const profilePromise = apiService.getProfile();
      
      const userData = await Promise.race([profilePromise, timeoutPromise]);
      const user = User.fromJson(userData.user || userData);
      return user;
    } catch (error) {
      // Clear invalid token if auth check fails
      if (apiService.isAuthenticated()) {
        apiService.logout();
      }
      // Always resolve (don't reject) so app doesn't hang
        throw null;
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

export const logoutUser = createAsyncThunk('auth/logout', async () => {
  await apiService.logout();
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false, // Start with false to skip loading screen
    error: null,
  },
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
        state.user = action.payload.user;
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
          state.user = action.payload;
          state.isAuthenticated = true;
        } else {
          state.user = null;
          state.isAuthenticated = false;
        }
      })
      .addCase(checkAuthStatus.rejected, (state) => {
        state.isLoading = false;
        state.user = null;
        state.isAuthenticated = false;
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

