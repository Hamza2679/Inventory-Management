import 'package:inventory_management/models/user.dart';
import 'package:inventory_management/services/api_service.dart';

class AuthRepository {
  final ApiService _apiService;

  AuthRepository(this._apiService);

  Future<Map<String, dynamic>> login(String email, String password) async {
    return await _apiService.login(email, password);
  }

  Future<void> logout() async {
    await _apiService.logout();
  }

  Future<User> getProfile() async {
    final data = await _apiService.getProfile();
    return User.fromJson(data);
  }

  Future<bool> isAuthenticated() async {
    return await _apiService.isAuthenticated();
  }
}
