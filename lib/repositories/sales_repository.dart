import 'package:inventory_management/models/sale.dart';
import 'package:inventory_management/services/api_service.dart';

class SalesRepository {
  final ApiService _apiService;

  SalesRepository(this._apiService);

  Future<Map<String, dynamic>> getSales({
    int page = 1,
    int limit = 10,
    String? startDate,
    String? endDate,
  }) async {
    return await _apiService.getSales(
      page: page,
      limit: limit,
      startDate: startDate,
      endDate: endDate,
    );
  }

  Future<Sale> createSale(Map<String, dynamic> saleData) async {
    final data = await _apiService.createSale(saleData);
    return Sale.fromJson(data);
  }
}
