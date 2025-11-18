export const AppConstants = {
  // API Configuration
  BASE_URL: 'https://inventory-management-backend-h29u.onrender.com/api',
  TOKEN_KEY: 'auth_token',

  // App Configuration
  APP_NAME: 'Inventory Management',
  APP_VERSION: '1.0.0',

  // Pagination
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 50,

  // Validation
  MIN_PASSWORD_LENGTH: 6,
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
  PROFILE_UPDATED: 'Profile updated successfully!',
};

