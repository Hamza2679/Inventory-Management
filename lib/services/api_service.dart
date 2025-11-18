import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class ApiService {
  static const String baseUrl = 'https://inventory-management-backend-h29u.onrender.com/api';
  static const String tokenKey = 'auth_token';
  
  late Dio _dio;
  final FlutterSecureStorage _storage = const FlutterSecureStorage();

  ApiService() {
    _dio = Dio(BaseOptions(
      baseUrl: baseUrl,
      connectTimeout: const Duration(seconds: 30),
      receiveTimeout: const Duration(seconds: 30),
      headers: {
        'Content-Type': 'application/json',
      },
    ));

    _dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) async {
        // Add JWT token to all requests
        final token = await _storage.read(key: tokenKey);
        if (token != null) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        handler.next(options);
      },
      onError: (error, handler) async {
        // Handle token expiration
        if (error.response?.statusCode == 401) {
          await _storage.delete(key: tokenKey);
        }
        handler.next(error);
      },
    ));
  }

  // Authentication
  Future<Map<String, dynamic>> login(String email, String password) async {
    try {
      final response = await _dio.post('/auth/login', data: {
        'email': email,
        'password': password,
      });
      
      if (response.data['token'] != null) {
        await _storage.write(key: tokenKey, value: response.data['token']);
      }
      
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<void> logout() async {
    // Just clear the token since there's no logout endpoint
    await _storage.delete(key: tokenKey);
  }

  Future<Map<String, dynamic>> getProfile() async {
    try {
      final response = await _dio.get('/auth/me');
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  // Dashboard
  Future<Map<String, dynamic>> getDashboardData() async {
    try {
      final response = await _dio.get('/dashboard');
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  // Products
  Future<List<Map<String, dynamic>>> getProducts() async {
    try {
      final response = await _dio.get('/products');
      return List<Map<String, dynamic>>.from(response.data);
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> getProduct(int id) async {
    try {
      final response = await _dio.get('/products/$id');
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> createProduct(Map<String, dynamic> productData) async {
    try {
      final response = await _dio.post('/products', data: productData);
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> updateProduct(int id, Map<String, dynamic> productData) async {
    try {
      final response = await _dio.put('/products/$id', data: productData);
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<void> deleteProduct(int id) async {
    try {
      await _dio.delete('/products/$id');
    } catch (e) {
      throw _handleError(e);
    }
  }

  // Stock
  Future<List<Map<String, dynamic>>> getStock() async {
    try {
      final response = await _dio.get('/stock');
      return List<Map<String, dynamic>>.from(response.data);
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> addStock(Map<String, dynamic> stockData) async {
    try {
      final response = await _dio.post('/stock/add', data: stockData);
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> reduceStock(Map<String, dynamic> stockData) async {
    try {
      final response = await _dio.post('/stock/reduce', data: stockData);
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> updateStock(int id, int quantity) async {
    try {
      final response = await _dio.put('/products/$id/stock', data: {
        'quantity': quantity,
      });
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  // Sales
  Future<Map<String, dynamic>> getSales({
    int page = 1,
    int limit = 10,
    String? startDate,
    String? endDate,
  }) async {
    try {
      final response = await _dio.get('/sales', queryParameters: {
        'page': page,
        'limit': limit,
        if (startDate != null) 'startDate': startDate,
        if (endDate != null) 'endDate': endDate,
      });
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> createSale(Map<String, dynamic> saleData) async {
    try {
      final response = await _dio.post('/sales', data: saleData);
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  // Suppliers
  Future<List<Map<String, dynamic>>> getSuppliers() async {
    try {
      final response = await _dio.get('/suppliers');
      return List<Map<String, dynamic>>.from(response.data);
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> createSupplier(Map<String, dynamic> supplierData) async {
    try {
      final response = await _dio.post('/suppliers', data: supplierData);
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> updateSupplier(int id, Map<String, dynamic> supplierData) async {
    try {
      final response = await _dio.put('/suppliers/$id', data: supplierData);
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<void> deleteSupplier(int id) async {
    try {
      await _dio.delete('/suppliers/$id');
    } catch (e) {
      throw _handleError(e);
    }
  }

  // Users (Admin only)
  Future<List<Map<String, dynamic>>> getUsers() async {
    try {
      final response = await _dio.get('/users');
      return List<Map<String, dynamic>>.from(response.data);
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> createUser(Map<String, dynamic> userData) async {
    try {
      final response = await _dio.post('/users', data: userData);
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> updateUser(int id, Map<String, dynamic> userData) async {
    try {
      final response = await _dio.put('/users/$id', data: userData);
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<void> deleteUser(int id) async {
    try {
      await _dio.delete('/users/$id');
    } catch (e) {
      throw _handleError(e);
    }
  }

  // Reports
  Future<List<Map<String, dynamic>>> getLowStockReport({int threshold = 5}) async {
    try {
      final response = await _dio.get('/reports/low-stock', queryParameters: {
        'threshold': threshold,
      });
      return List<Map<String, dynamic>>.from(response.data);
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> getStockReport() async {
    try {
      final response = await _dio.get('/reports/stock');
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> getSalesReport({String? from, String? to}) async {
    try {
      final response = await _dio.get('/reports/sales', queryParameters: {
        if (from != null) 'from': from,
        if (to != null) 'to': to,
      });
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> getProfitLossReport({String? from, String? to}) async {
    try {
      final response = await _dio.get('/reports/profit-loss', queryParameters: {
        if (from != null) 'from': from,
        if (to != null) 'to': to,
      });
      return response.data;
    } catch (e) {
      throw _handleError(e);
    }
  }

  // Error handling
  Exception _handleError(dynamic error) {
    if (error is DioException) {
      if (error.response != null) {
        final statusCode = error.response!.statusCode;
        final message = error.response!.data['message'] ?? 'An error occurred';
        
        switch (statusCode) {
          case 400:
            return Exception('Bad request: $message');
          case 401:
            return Exception('Unauthorized: $message');
          case 403:
            return Exception('Forbidden: $message');
          case 404:
            return Exception('Not found: $message');
          case 409:
            return Exception('Conflict: $message');
          case 422:
            return Exception('Validation error: $message');
          case 500:
            return Exception('Server error: $message');
          default:
            return Exception('Error $statusCode: $message');
        }
      } else {
        return Exception('Network error: ${error.message}');
      }
    }
    return Exception('Unexpected error: $error');
  }

  // Check if user is authenticated
  Future<bool> isAuthenticated() async {
    final token = await _storage.read(key: tokenKey);
    return token != null;
  }

  // Get stored token
  Future<String?> getToken() async {
    return await _storage.read(key: tokenKey);
  }
}
