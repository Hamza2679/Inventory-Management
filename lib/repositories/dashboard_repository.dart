import 'package:inventory_management/models/dashboard_data.dart';
import 'package:inventory_management/services/api_service.dart';

class DashboardRepository {
  final ApiService _apiService;

  DashboardRepository(this._apiService);

  Future<DashboardData> getDashboardData() async {
    final data = await _apiService.getDashboardData();
    return DashboardData.fromJson(data);
  }
}
