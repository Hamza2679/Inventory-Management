import axios from 'axios';
import { AppConstants } from '../utils/constants';
import logger from '../utils/logger';
import { ethiopianToGregorianString } from '../utils/ethiopianDate';
import {
  clearTokens,
  getAccessToken,
  getIsRefreshing,
  getRefreshToken,
  processRefreshQueue,
  queueFailedRequest,
  refreshAccessToken,
  setIsRefreshing,
  setTokens,
} from '../utils/tokenRefresh';

// Reports read many sales, and the server may be waking up
const REPORT_TIMEOUT = 120000;

class ApiService {
  constructor() {
    this.baseURL = AppConstants.BASE_URL;
    this.accessTokenKey = AppConstants.ACCESS_TOKEN_KEY;
    this.refreshTokenKey = AppConstants.REFRESH_TOKEN_KEY;
    // Legacy support
    this.tokenKey = AppConstants.TOKEN_KEY;

    this.axios = axios.create({
      baseURL: this.baseURL,
      timeout: 30000, // 30 seconds - allows for slow connections and server cold starts
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add JWT token
    this.axios.interceptors.request.use(
      async (config) => {
        // Try accessToken first, fallback to legacy token for migration
        const token = getAccessToken() || localStorage.getItem(this.tokenKey);
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle errors and token refresh
    this.axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        const debugRequest = {
          method: originalRequest?.method?.toUpperCase(),
          endpoint: originalRequest?.url,
          retry: Boolean(originalRequest?._retry),
          timestamp: new Date().toISOString(),
        };

        // Handle rate limiting (429) - don't retry automatically
        if (error.response?.status === 429) {
          const retryAfter = error.response.headers['retry-after'] || error.response.headers['Retry-After'];
          const retryAfterSeconds = retryAfter ? parseInt(retryAfter, 10) : null;
          let message = error.response.data?.message || 'Too many requests. Please try again later.';
          
          // Enhance message with retry-after information if available
          if (retryAfterSeconds) {
            const minutes = Math.ceil(retryAfterSeconds / 60);
            if (minutes > 1) {
              message = `Too many requests. Please try again in ${minutes} minutes.`;
            } else {
              message = `Too many requests. Please try again in ${retryAfterSeconds} seconds.`;
            }
          }
          
          const rateLimitError = new Error(message);
          rateLimitError.retryAfter = retryAfter;
          rateLimitError.retryAfterSeconds = retryAfterSeconds;
          rateLimitError.status = 429;
          rateLimitError.isRateLimit = true;
          return Promise.reject(rateLimitError);
        }

        // Handle 401 - token refresh
        if (error.response?.status === 401 && !originalRequest._retry) {
          logger.debug('[PURCHASE-DEBUG]', 'AUTH REPLAY DETECTED', { ...debugRequest, status: 401 });
          if (getIsRefreshing()) {
            logger.debug('[PURCHASE-DEBUG]', 'AUTH REPLAY QUEUED', debugRequest);
            // Queue this request to retry after refresh
            return new Promise((resolve, reject) => {
              queueFailedRequest(
                (token) => {
                  originalRequest.headers.Authorization = `Bearer ${token}`;
                  logger.debug('[PURCHASE-DEBUG]', 'AUTH REPLAY SENT', { ...debugRequest, timestamp: new Date().toISOString() });
                  resolve(this.axios(originalRequest));
                },
                (err) => reject(err)
              );
            });
          }

          originalRequest._retry = true;
          setIsRefreshing(true);

          try {
            logger.debug('[PURCHASE-DEBUG]', 'AUTH REFRESH START', debugRequest);
            const newToken = await refreshAccessToken();
            processRefreshQueue(null, newToken);
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            logger.debug('[PURCHASE-DEBUG]', 'AUTH REPLAY SENT', { ...debugRequest, retry: true, timestamp: new Date().toISOString() });
            return this.axios(originalRequest);
          } catch (refreshError) {
            logger.error('[PURCHASE-DEBUG]', 'AUTH REFRESH ERROR', {
              ...debugRequest,
              error: { name: refreshError.name, message: refreshError.message, status: refreshError.response?.status },
              timestamp: new Date().toISOString(),
            });
            processRefreshQueue(refreshError, null);
            clearTokens();
            window.location.href = '/login';
            return Promise.reject(refreshError);
          } finally {
            setIsRefreshing(false);
          }
        }

        return Promise.reject(error);
      }
    );
  }

  _handleError(error) {
    const isProduction = import.meta.env.PROD;
    
    // Handle rate limit errors - preserve all rate limit information
    if (error.status === 429 || error.response?.status === 429 || error.isRateLimit) {
      const retryAfter = error.retryAfter || error.response?.headers['retry-after'] || error.response?.headers['Retry-After'];
      const retryAfterSeconds = error.retryAfterSeconds || (retryAfter ? parseInt(retryAfter, 10) : null);
      let message = error.message || error.response?.data?.message || 'Too many requests. Please try again later.';
      
      // Enhance message with retry-after information if available
      if (retryAfterSeconds && !message.includes('try again in')) {
        const minutes = Math.ceil(retryAfterSeconds / 60);
        if (minutes > 1) {
          message = `Too many requests. Please try again in ${minutes} minutes.`;
        } else {
          message = `Too many requests. Please try again in ${retryAfterSeconds} seconds.`;
        }
      }
      
      const rateLimitError = new Error(message);
      rateLimitError.retryAfter = retryAfter;
      rateLimitError.retryAfterSeconds = retryAfterSeconds;
      rateLimitError.status = 429;
      rateLimitError.isRateLimit = true;
      throw rateLimitError;
    }
    
    if (error.response) {
      const statusCode = error.response.status;
      const data = error.response.data;
      
      // Always prioritize server-provided error messages (even in production)
      // This ensures users see helpful messages like "Invalid email or password" instead of generic ones
      let message = data?.message || data?.error;
      
      // Extract validation errors if available
      let validationErrors = null;
      if (data?.errors) {
        if (Array.isArray(data.errors)) {
          validationErrors = data.errors.map(err => {
            if (typeof err === 'string') return err;
            return err.msg || err.message || JSON.stringify(err);
          }).join(', ');
        } else if (typeof data.errors === 'object') {
          validationErrors = Object.entries(data.errors)
            .map(([field, msg]) => {
              const fieldName = field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
              return `${fieldName}: ${msg}`;
            })
            .join(', ');
        }
      }
      
      // If we have a server message, use it (even in production)
      if (message) {
        // Append validation errors if they exist and aren't already in the message
        if (validationErrors && !message.includes(validationErrors)) {
          message = `${message}. ${validationErrors}`;
        }
      } else if (validationErrors) {
        // If no main message but we have validation errors, use them
        message = validationErrors;
      } else {
        // Fallback to generic messages only when server provides no message
        switch (statusCode) {
          case 400:
            message = 'Invalid request. Please check your input.';
            break;
          case 401:
            // For login/auth errors, use a user-friendly default
            message = 'Invalid email or password. Please try again.';
            break;
          case 403:
            message = 'Access denied. You do not have permission to perform this action.';
            break;
          case 404:
            message = 'Resource not found.';
            break;
          case 409:
            message = 'This resource already exists. Please use a different value.';
            break;
          case 422:
            message = 'Validation error. Please check your input and try again.';
            break;
          case 429:
            message = 'Too many requests. Please try again later.';
            break;
          case 500:
            message = 'Server error. Please try again later.';
            break;
          default:
            message = 'An error occurred. Please try again.';
        }
      }

      const createHandledError = (errorMessage) => {
        const handledError = new Error(errorMessage);
        handledError.status = statusCode;
        handledError.response = {
          status: statusCode,
          data,
        };
        return handledError;
      };

      switch (statusCode) {
        case 400:
          throw createHandledError(isProduction ? message : `Bad request: ${message}`);
        case 401:
          throw createHandledError(isProduction ? message : `Unauthorized: ${message}`);
        case 403:
          throw createHandledError(isProduction ? message : `Forbidden: ${message}`);
        case 404:
          throw createHandledError(isProduction ? message : `Not found: ${message}`);
        case 409:
          throw createHandledError(isProduction ? message : `Conflict: ${message}`);
        case 422:
          throw createHandledError(isProduction ? message : `Validation error: ${message}`);
        case 429:
          throw createHandledError(isProduction ? message : `Rate limit: ${message}`);
        case 500:
          throw createHandledError(isProduction ? message : `Server error: ${message}`);
        default:
          throw createHandledError(isProduction ? message : `Error ${statusCode}: ${message}`);
      }
    } else {
      // True network error (no response from server)
      // This happens when: connection failed, timeout, CORS error, etc.
      
      // Check for actual timeout errors - axios uses ECONNABORTED code for timeouts
      const isTimeout = error.code === 'ECONNABORTED' || 
                       (error.message?.toLowerCase().includes('timeout') && !error.response);
      
      const networkMessage = isTimeout
        ? 'Request timed out. Please check your connection and try again.'
        : error.message?.includes('Network Error') || error.code === 'ERR_NETWORK'
        ? 'Network error. Please check your internet connection and try again.'
        : isProduction 
        ? 'Network error. Please check your connection and try again.'
        : `Network error: ${error.message}`;
      
      const networkError = new Error(networkMessage);
      networkError.isNetworkError = true;
      networkError.isTimeout = isTimeout;
      throw networkError;
    }
  }

  // Authentication & Business Registration
  async registerBusiness(businessData) {
    try {
      const response = await this.axios.post('/businesses/register', businessData);
      
      // Handle new token format (accessToken + refreshToken)
      if (response.data.accessToken && response.data.refreshToken) {
        setTokens(response.data.accessToken, response.data.refreshToken);
      } else if (response.data.token) {
        // Legacy support - migrate old token format
        localStorage.setItem(this.tokenKey, response.data.token);
      }
      
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async login(email, password) {
    try {
      const response = await this.axios.post('/auth/login', {
        email,
        password,
      });

      // Handle new token format (accessToken + refreshToken)
      if (response.data.accessToken && response.data.refreshToken) {
        setTokens(response.data.accessToken, response.data.refreshToken);
      } else if (response.data.token) {
        // Legacy support - migrate old token format
        localStorage.setItem(this.tokenKey, response.data.token);
      }

      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async refreshToken() {
    try {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await this.axios.post('/auth/refresh', {
        refreshToken,
      });

      if (response.data.accessToken) {
        localStorage.setItem(this.accessTokenKey, response.data.accessToken);
        return response.data.accessToken;
      }

      throw new Error('Invalid refresh response');
    } catch (error) {
      clearTokens();
      throw this._handleError(error);
    }
  }

  async logout() {
    clearTokens();
    // Clear legacy token
    localStorage.removeItem(this.tokenKey);
  }

  async forgotPassword(email) {
    try {
      const response = await this.axios.post('/auth/forgot-password', {
        email,
      });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async resetPassword(token, password) {
    try {
      const response = await this.axios.post('/auth/reset-password', {
        token,
        password,
      });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async getProfile() {
    try {
      const response = await this.axios.get('/auth/me');
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Business Management
  async getBusiness() {
    try {
      const response = await this.axios.get('/businesses');
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async updateBusiness(businessData) {
    try {
      const response = await this.axios.put('/businesses', businessData);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Categories (Hierarchical - Unlimited Depth)
  async getCategories(parentId = null, flat = false) {
    try {
      const params = {};
      if (parentId !== null) params.parent_id = parentId;
      if (flat) params.flat = 'true';
      const response = await this.axios.get('/categories', { params });
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async getCategory(id) {
    try {
      const response = await this.axios.get(`/categories/${id}`);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async createCategory(categoryData, imageFile = null) {
    try {
      const formData = new FormData();
      
      // Append all category data fields
      Object.keys(categoryData).forEach((key) => {
        const value = categoryData[key];
        // Handle parent_id: send null as string 'null' or omit if not needed
        if (key === 'parent_id') {
          if (value !== null && value !== undefined) {
            formData.append(key, value);
          }
          // If null, don't append (backend will treat as root category)
        } else if (value !== null && value !== undefined && value !== '') {
          formData.append(key, value);
        }
      });
      
      // Append image if provided
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const response = await this.axios.post('/categories', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async updateCategory(id, categoryData, imageFile = null) {
    try {
      const formData = new FormData();
      
      // Append all category data fields
      Object.keys(categoryData).forEach((key) => {
        const value = categoryData[key];
        // Handle parent_id: send null as string 'null' or omit if not needed
        if (key === 'parent_id') {
          if (value !== null && value !== undefined) {
            formData.append(key, value);
          }
          // If null, don't append (backend will treat as root category)
        } else if (value !== null && value !== undefined && value !== '') {
          formData.append(key, value);
        }
      });
      
      // Append image if provided
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const response = await this.axios.put(`/categories/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async deleteCategory(id, cascade = false) {
    try {
      const params = cascade ? { cascade: 'true' } : {};
      await this.axios.delete(`/categories/${id}`, { params });
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Brands
  async getBrands(categoryId = null) {
    try {
      const params = categoryId ? { category_id: categoryId } : {};
      const response = await this.axios.get('/brands', { params });
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async getBrand(id) {
    try {
      const response = await this.axios.get(`/brands/${id}`);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async createBrand(brandData, imageFile = null) {
    try {
      const formData = new FormData();
      
      // Append all brand data fields
      Object.keys(brandData).forEach((key) => {
        if (brandData[key] !== null && brandData[key] !== undefined) {
          formData.append(key, brandData[key]);
        }
      });
      
      // Append image if provided
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const response = await this.axios.post('/brands', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async updateBrand(id, brandData, imageFile = null) {
    try {
      const formData = new FormData();
      
      // Append all brand data fields
      Object.keys(brandData).forEach((key) => {
        if (brandData[key] !== null && brandData[key] !== undefined) {
          formData.append(key, brandData[key]);
        }
      });
      
      // Append image if provided
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const response = await this.axios.put(`/brands/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async deleteBrand(id) {
    try {
      await this.axios.delete(`/brands/${id}`);
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Dashboard
  async getDashboardData() {
    try {
      const response = await this.axios.get('/dashboard');
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Products
  async getProducts({ category_id, brand_id, brand_ids, include_descendants } = {}) {
    try {
      const params = {};
      if (category_id) params.category_id = category_id;
      if (brand_id) params.brand_id = brand_id;
      if (brand_ids) params.brand_ids = brand_ids;
      if (include_descendants === false) params.include_descendants = 'false';
      const response = await this.axios.get('/products', { params });
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async getProduct(id) {
    try {
      const response = await this.axios.get(`/products/${id}`);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async createProduct(productData, imageFile = null) {
    try {
      const formData = new FormData();
      
      // Append all product data fields
      Object.keys(productData).forEach((key) => {
        if (productData[key] !== null && productData[key] !== undefined) {
          formData.append(key, productData[key]);
        }
      });
      
      // Append image if provided
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const response = await this.axios.post('/products', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async updateProduct(id, productData, imageFile = null) {
    try {
      const formData = new FormData();
      
      // Append all product data fields
      Object.keys(productData).forEach((key) => {
        if (productData[key] !== null && productData[key] !== undefined) {
          formData.append(key, productData[key]);
        }
      });
      
      // Append image if provided
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const response = await this.axios.put(`/products/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async deleteProduct(id) {
    try {
      await this.axios.delete(`/products/${id}`);
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Stock
  async getStock() {
    try {
      const response = await this.axios.get('/stock');
      // API returns array directly or wrapped in data
      return Array.isArray(response.data) ? response.data : (Array.isArray(response) ? response : []);
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async addStock(stockData) {
    try {
      const response = await this.axios.post('/stock/add', stockData);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async reduceStock(stockData) {
    try {
      const response = await this.axios.post('/stock/reduce', stockData);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Sales
  async getSales() {
    try {
      const response = await this.axios.get('/sales');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async createSale(saleData) {
    try {
      const response = await this.axios.post('/sales', saleData);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async refundSale(saleId, refundData) {
    try {
      const response = await this.axios.post(`/sales/${saleId}/refund`, refundData);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Suppliers
  async getSuppliers() {
    try {
      const response = await this.axios.get('/suppliers');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async createSupplier(supplierData) {
    try {
      const response = await this.axios.post('/suppliers', supplierData);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async updateSupplier(id, supplierData) {
    try {
      const response = await this.axios.put(`/suppliers/${id}`, supplierData);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async deleteSupplier(id) {
    try {
      await this.axios.delete(`/suppliers/${id}`);
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Users (Admin only)
  async getUsers() {
    try {
      const response = await this.axios.get('/users');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async getMyProfile() {
    try {
      const response = await this.axios.get('/users/me');
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async getMyActivities() {
    try {
      const response = await this.axios.get('/users/me/activities');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Activity Logs
  async getActivityLogs(params = {}) {
    try {
      const response = await this.axios.get('/activity-logs', { params });
      // Handle wrapped response structure: { data: [...], pagination: {...} }
      if (response.data && response.data.data && Array.isArray(response.data.data)) {
        return response.data.data;
      }
      // Fallback: if response.data is directly an array
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async getActivityLogsStats() {
    try {
      const response = await this.axios.get('/activity-logs/stat');
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async createUser(userData) {
    try {
      const response = await this.axios.post('/users', userData);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async updateUser(id, userData) {
    try {
      const response = await this.axios.put(`/users/${id}`, userData);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async deleteUser(id) {
    try {
      await this.axios.delete(`/users/${id}`);
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Reports
  async getLowStockReport({ threshold = 5 } = {}) {
    try {
      const response = await this.axios.get('/reports/low-stock', {
        params: { threshold },
      });
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async getStockReport() {
    try {
      const response = await this.axios.get('/reports/stock');
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async getSalesReport({ from = null, to = null } = {}) {
    try {
      const params = {};
      // Convert Ethiopian dates to Gregorian if needed (safety check)
      if (from) {
        const gregDate = ethiopianToGregorianString(from);
        params.from = gregDate || from;
      }
      if (to) {
        const gregDate = ethiopianToGregorianString(to);
        params.to = gregDate || to;
      }

      const response = await this.axios.get('/reports/sales', { params });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Excel Export Reports
  async exportSalesReportExcel(filters = {}) {
    try {
      const params = {};
      if (filters.period) params.period = filters.period;
      if (filters.category_id) params.category_id = filters.category_id;
      if (filters.brand_id) params.brand_id = filters.brand_id;
      if (filters.brand_ids) params.brand_ids = filters.brand_ids;
      if (filters.product_ids) params.product_ids = filters.product_ids;
      if (filters.employee_id) params.employee_id = filters.employee_id;
      // Dates are already converted to Gregorian in buildFilterObject, so use them directly
      if (filters.from) params.from = filters.from;
      if (filters.to) params.to = filters.to;
      if (filters.date) params.date = filters.date;
      if (filters.include_descendants === false) params.include_descendants = 'false';
      if (filters.allow_empty === true) params.allow_empty = 'true';
      
      const response = await this.axios.get('/reports/sales/excel', {
        params,
        timeout: REPORT_TIMEOUT,
        responseType: 'blob', // Important for file downloads
      });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async exportExpensesReportExcel(filters = {}) {
    try {
      const params = {};
      if (filters.period) params.period = filters.period;
      if (filters.expense_type) params.expense_type = filters.expense_type;
      if (filters.created_by) params.created_by = filters.created_by;
      // Dates are already converted to Gregorian in buildFilterObject, so use them directly
      if (filters.from) params.from = filters.from;
      if (filters.to) params.to = filters.to;
      if (filters.date) params.date = filters.date;
      if (filters.allow_empty === true) params.allow_empty = 'true';
      
      const response = await this.axios.get('/reports/expenses/excel', {
        params,
        timeout: REPORT_TIMEOUT,
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async exportProfitReportExcel(filters = {}) {
    try {
      const params = {};
      if (filters.period) params.period = filters.period;
      if (filters.category_id) params.category_id = filters.category_id;
      if (filters.brand_id) params.brand_id = filters.brand_id;
      if (filters.brand_ids) params.brand_ids = filters.brand_ids;
      if (filters.product_ids) params.product_ids = filters.product_ids;
      if (filters.employee_id) params.employee_id = filters.employee_id;
      // Dates are already converted to Gregorian in buildFilterObject, so use them directly
      if (filters.from) params.from = filters.from;
      if (filters.to) params.to = filters.to;
      if (filters.date) params.date = filters.date;
      if (filters.include_descendants === false) params.include_descendants = 'false';
      if (filters.allow_empty === true) params.allow_empty = 'true';
      
      const response = await this.axios.get('/reports/profit/excel', {
        params,
        timeout: REPORT_TIMEOUT,
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async exportProductsReportExcel(filters = {}) {
    try {
      const params = {};
      if (filters.category_id) params.category_id = filters.category_id;
      if (filters.brand_id) params.brand_id = filters.brand_id;
      if (filters.brand_ids) params.brand_ids = filters.brand_ids;
      if (filters.product_ids) params.product_ids = filters.product_ids;
      if (filters.sku) params.sku = filters.sku;
      if (filters.from) params.from = filters.from;
      if (filters.to) params.to = filters.to;
      if (filters.include_descendants === false) params.include_descendants = 'false';
      if (filters.allow_empty === true) params.allow_empty = 'true';
      
      // Debug logging
      logger.log('[API] exportProductsReportExcel - filters:', filters);
      logger.log('[API] exportProductsReportExcel - params:', params);
      
      const response = await this.axios.get('/reports/products/excel', {
        params,
        timeout: REPORT_TIMEOUT,
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      logger.error('[API] exportProductsReportExcel - error:', error);
      throw this._handleError(error);
    }
  }

  async exportStockReportExcel(filters = {}) {
    try {
      const params = {};
      if (filters.category_id) params.category_id = filters.category_id;
      if (filters.brand_id) params.brand_id = filters.brand_id;
      if (filters.brand_ids) params.brand_ids = filters.brand_ids;
      if (filters.product_ids) params.product_ids = filters.product_ids;
      if (filters.location) params.location = filters.location;
      if (filters.low_stock_only === true) params.low_stock_only = 'true';
      if (filters.threshold) params.threshold = filters.threshold;
      if (filters.include_descendants === false) params.include_descendants = 'false';
      if (filters.allow_empty === true) params.allow_empty = 'true';
      
      const response = await this.axios.get('/reports/stock/excel', {
        params,
        timeout: REPORT_TIMEOUT,
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Helper method to download blob as file
  downloadBlob(blob, filename) {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Phones start the download a moment later, so keep the link alive for a while
    setTimeout(() => window.URL.revokeObjectURL(url), 60000);
  }

  // Dashboard
  async getDashboardSummary() {
    try {
      const response = await this.axios.get('/dashboard/summary');
      logger.log('[API] getDashboardSummary - response:', response);
      logger.log('[API] getDashboardSummary - response.data:', response.data);
      // Handle both direct data and wrapped responses
      if (response.data && typeof response.data === 'object') {
        return response.data;
      }
      return response.data;
    } catch (error) {
      logger.error('[API] getDashboardSummary - error:', error);
      logger.error('[API] getDashboardSummary - error.response:', error.response);
      throw this._handleError(error);
    }
  }

  async getSalesGraphData(period = 'daily', months = 12) {
    try {
      const params = { period, months };
      const response = await this.axios.get('/dashboard/sales-graph', { params });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async getStockValueGraphData(months = 12) {
    try {
      const params = { months };
      const response = await this.axios.get('/dashboard/stock-value-graph', { params });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Notifications
  async getNotifications() {
    try {
      const response = await this.axios.get('/notifications');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Expenses
  async getExpenses({ startDate = null, endDate = null, type = null, frequency = null } = {}) {
    try {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (type) params.expense_type = type;
      if (frequency) params.frequency = frequency;

      const response = await this.axios.get('/expenses', { params });
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async getExpense(id) {
    try {
      const response = await this.axios.get(`/expenses/${id}`);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async createExpense(expenseData) {
    try {
      const response = await this.axios.post('/expenses', expenseData);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async updateExpense(id, expenseData) {
    try {
      const response = await this.axios.put(`/expenses/${id}`, expenseData);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async deleteExpense(id) {
    try {
      await this.axios.delete(`/expenses/${id}`);
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Check if user is authenticated
  isAuthenticated() {
    return !!getAccessToken() || !!localStorage.getItem(this.tokenKey); // Legacy support
  }

  // Get stored access token
  getToken() {
    return getAccessToken() || localStorage.getItem(this.tokenKey); // Legacy support
  }
}

export default new ApiService();

