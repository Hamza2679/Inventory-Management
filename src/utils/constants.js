// Get environment variables with fallbacks
const getApiUrl = () => {
  // Check for environment variable first
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl) {
    // Ensure HTTPS in production
    if (import.meta.env.PROD && !envUrl.startsWith('https://')) {
      return envUrl.replace('http://', 'https://');
    }
    return envUrl;
  }
  
  // Production fallback - always use HTTPS
  if (import.meta.env.PROD) {
    return 'https://inventory-management-backend-h29u.onrender.com/api';
  }
  
  // Development fallback
  return 'http://localhost:4000/api';
};

const finalApiUrl = getApiUrl();

export const AppConstants = {
  // API Configuration
  BASE_URL: finalApiUrl,
  ACCESS_TOKEN_KEY: 'accessToken',
  REFRESH_TOKEN_KEY: 'refreshToken',
  // Legacy support - will be removed after migration
  TOKEN_KEY: 'auth_token',
  IS_PRODUCTION: import.meta.env.PROD,
  IS_DEVELOPMENT: import.meta.env.DEV,

  // App Configuration
  APP_NAME: 'Inventory Management',
  APP_VERSION: '1.0.0',

  // Pagination
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 50,

  // Validation
  MIN_PASSWORD_LENGTH: 8,
  MAX_PASSWORD_LENGTH: 128,
  MAX_NAME_LENGTH: 100,
  MAX_DESCRIPTION_LENGTH: 500,

  // Categories
  PRODUCT_CATEGORIES: [
    'Electronics',
    'Clothing',
    'Books',
    'Home & Garden',
    'Sports',
    'Automotive',
    'Health & Beauty',
    'Toys & Games',
    'Food & Beverages',
    'Other',
  ],

  // Units
  PRODUCT_UNITS: [
    'Pieces',
    'Kilograms',
    'Liters',
    'Meters',
    'Boxes',
    'Packs',
    'Units',
    'Pairs',
    'Sets',
    'Bottles',
  ],

  // Error Messages
  NETWORK_ERROR: 'Network error. Please check your connection.',
  SERVER_ERROR: 'Server error. Please try again later.',
  UNAUTHORIZED_ERROR: 'Unauthorized. Please login again.',
  VALIDATION_ERROR: 'Please check your input and try again.',

  // Success Messages
  LOGIN_SUCCESS: 'Login successful!',
  LOGOUT_SUCCESS: 'Logout successful!',
  PRODUCT_CREATED: 'Product created successfully!',
  PRODUCT_UPDATED: 'Product updated successfully!',
  PRODUCT_DELETED: 'Product deleted successfully!',
  SALE_CREATED: 'Sale recorded successfully!',
  SALE_REFUNDED: 'Sale refunded successfully!',
  PROFILE_UPDATED: 'Profile updated successfully!',
};

