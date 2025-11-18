import axios from 'axios';
import { AppConstants } from '../utils/constants';

class ApiService {
  constructor() {
    this.baseURL = AppConstants.BASE_URL;
    this.tokenKey = AppConstants.TOKEN_KEY;

    this.axios = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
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
      const message = error.response.data?.message || 'An error occurred';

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

  // Authentication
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

  async getProfile() {
    try {
      const response = await this.axios.get('/auth/me');
      return response.data;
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
  async getProducts() {
    try {
      const response = await this.axios.get('/products');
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

  async createProduct(productData) {
    try {
      const response = await this.axios.post('/products', productData);
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  async updateProduct(id, productData) {
    try {
      const response = await this.axios.put(`/products/${id}`, productData);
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
      return Array.isArray(response.data) ? response.data : [];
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

  async updateStock(id, quantity) {
    try {
      const response = await this.axios.put(`/products/${id}/stock`, {
        quantity,
      });
      return response.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  // Sales
  async getSales({ page = 1, limit = 10, startDate = null, endDate = null } = {}) {
    try {
      const params = { page, limit };
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await this.axios.get('/sales', { params });
      return response.data;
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

  async getProfitLossReport({ from = null, to = null } = {}) {
    try {
      const params = {};
      if (from) params.from = from;
      if (to) params.to = to;

      const response = await this.axios.get('/reports/profit-loss', { params });
      return response.data;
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

