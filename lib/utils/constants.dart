class AppConstants {
  // API Configuration
  static const String baseUrl = 'https://inventory-management-backend-h29u.onrender.com';
  static const String tokenKey = 'auth_token';
  
  // App Configuration
  static const String appName = 'Inventory Management';
  static const String appVersion = '1.0.0';
  
  // Pagination
  static const int defaultPageSize = 10;
  static const int maxPageSize = 50;
  
  // Validation
  static const int minPasswordLength = 6;
  static const int maxNameLength = 100;
  static const int maxDescriptionLength = 500;
  
  // Categories
  static const List<String> productCategories = [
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
  ];
  
  // Units
  static const List<String> productUnits = [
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
  ];
  
  // Error Messages
  static const String networkError = 'Network error. Please check your connection.';
  static const String serverError = 'Server error. Please try again later.';
  static const String unauthorizedError = 'Unauthorized. Please login again.';
  static const String validationError = 'Please check your input and try again.';
  
  // Success Messages
  static const String loginSuccess = 'Login successful!';
  static const String logoutSuccess = 'Logout successful!';
  static const String productCreated = 'Product created successfully!';
  static const String productUpdated = 'Product updated successfully!';
  static const String productDeleted = 'Product deleted successfully!';
  static const String saleCreated = 'Sale recorded successfully!';
  static const String profileUpdated = 'Profile updated successfully!';
}
