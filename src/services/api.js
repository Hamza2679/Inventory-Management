import axios from 'axios';
import { AppConstants } from '../utils/constants';

class ApiService {
  constructor() {
    this.baseURL = AppConstants.BASE_URL;
    this.tokenKey = AppConstants.TOKEN_KEY;

    this.axios = axios.create({
      baseURL: this.baseURL,
      timeout: 10000, // Reduced from 30s to 10s for faster failure
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add JWT token
    this.axios.interceptors.request.use(
      async (config) => {
        const token = localStorage.getItem(this.tokenKey);
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle errors
    this.axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem(this.tokenKey);
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  _handleError(error) {
    if (error.response) {
      const statusCode = error.response.status;
      const data = error.response.data;
      
      // Try to get detailed error message
      let message = data?.message || data?.error || 'An error occurred';
      
      // If there are validation errors, include them
      if (data?.errors && Array.isArray(data.errors)) {
        const validationErrors = data.errors.map(err => err.msg || err.message || err).join(', ');
        message = `${message}. ${validationErrors}`;
      } else if (data?.errors && typeof data.errors === 'object') {
        const validationErrors = Object.entries(data.errors)
          .map(([field, msg]) => `${field}: ${msg}`)
          .join(', ');
        message = `${message}. ${validationErrors}`;
      }

      switch (statusCode) {
        case 400:
          throw new Error(`Bad request: ${message}`);
        case 401:
          throw new Error(`Unauthorized: ${message}`);
        case 403:
          throw new Error(`Forbidden: ${message}`);
        case 404:
          throw new Error(`Not found: ${message}`);
        case 409:
          throw new Error(`Conflict: ${message}`);
        case 422:
          throw new Error(`Validation error: ${message}`);
        case 500:
          throw new Error(`Server error: ${message}`);
        default:
          throw new Error(`Error ${statusCode}: ${message}`);
      }
    } else {
      throw new Error(`Network error: ${error.message}`);
    }
  }

  // Authentication & Business Registration
  async registerBusiness(businessData) {
    try {
      const response = await this.axios.post('/businesses/register', businessData);
      if (response.data.token) {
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

      if (response.data.token) {
        localStorage.setItem(this.tokenKey, response.data.token);
      }

      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async logout() {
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
      if (from) params.from = from;
      if (to) params.to = to;

      const response = await this.axios.get('/reports/sales', { params });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async getSalesReport({ from = null, to = null } = {}) {
    try {
      const params = {};
      if (from) params.from = from;
      if (to) params.to = to;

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
      if (filters.from) params.from = filters.from;
      if (filters.to) params.to = filters.to;
      if (filters.date) params.date = filters.date;
      if (filters.include_descendants === false) params.include_descendants = 'false';
      if (filters.allow_empty === true) params.allow_empty = 'true';
      
      const response = await this.axios.get('/reports/sales/excel', {
        params,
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
      if (filters.from) params.from = filters.from;
      if (filters.to) params.to = filters.to;
      if (filters.date) params.date = filters.date;
      if (filters.allow_empty === true) params.allow_empty = 'true';
      
      const response = await this.axios.get('/reports/expenses/excel', {
        params,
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
      if (filters.from) params.from = filters.from;
      if (filters.to) params.to = filters.to;
      if (filters.date) params.date = filters.date;
      if (filters.include_descendants === false) params.include_descendants = 'false';
      if (filters.allow_empty === true) params.allow_empty = 'true';
      
      const response = await this.axios.get('/reports/profit/excel', {
        params,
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
      console.log('[API] exportProductsReportExcel - filters:', filters);
      console.log('[API] exportProductsReportExcel - params:', params);
      
      const response = await this.axios.get('/reports/products/excel', {
        params,
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      console.error('[API] exportProductsReportExcel - error:', error);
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
    window.URL.revokeObjectURL(url);
  }

  // Dashboard
  async getDashboardSummary() {
    try {
      const response = await this.axios.get('/dashboard/summary');
      console.log('[API] getDashboardSummary - response:', response);
      console.log('[API] getDashboardSummary - response.data:', response.data);
      // Handle both direct data and wrapped responses
      if (response.data && typeof response.data === 'object') {
        return response.data;
      }
      return response.data;
    } catch (error) {
      console.error('[API] getDashboardSummary - error:', error);
      console.error('[API] getDashboardSummary - error.response:', error.response);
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
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (type) params.type = type;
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
    return !!localStorage.getItem(this.tokenKey);
  }

  // Get stored token
  getToken() {
    return localStorage.getItem(this.tokenKey);
  }
}

export default new ApiService();

