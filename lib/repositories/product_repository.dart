import 'package:inventory_management/models/product.dart';
import 'package:inventory_management/services/api_service.dart';

class ProductRepository {
  final ApiService _apiService;

  ProductRepository(this._apiService);

  Future<List<Product>> getProducts() async {
    final data = await _apiService.getProducts();
    return data.map((json) => Product.fromJson(json)).toList();
  }

  Future<Product> getProduct(int id) async {
    final data = await _apiService.getProduct(id);
    return Product.fromJson(data);
  }

  Future<Product> createProduct(Map<String, dynamic> productData) async {
    final data = await _apiService.createProduct(productData);
    return Product.fromJson(data);
  }

  Future<Product> updateProduct(int id, Map<String, dynamic> productData) async {
    final data = await _apiService.updateProduct(id, productData);
    return Product.fromJson(data);
  }

  Future<void> deleteProduct(int id) async {
    await _apiService.deleteProduct(id);
  }

  Future<Product> updateStock(int id, int quantity) async {
    final data = await _apiService.updateStock(id, quantity);
    return Product.fromJson(data);
  }
}
