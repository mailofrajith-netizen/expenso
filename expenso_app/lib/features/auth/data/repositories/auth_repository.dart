import '../../../../core/constants/api_constants.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/storage/secure_storage.dart';
import '../models/auth_model.dart';

class AuthRepository {
  Future<AuthResponse> register({
    required String name,
    required String email,
    required String password,
    required String passwordConfirmation,
    required String deviceName,
  }) async {
    final response = await DioClient.post(ApiConstants.register, data: {
      'name':                  name,
      'email':                 email,
      'password':              password,
      'password_confirmation': passwordConfirmation,
      'device_name':           deviceName,
    });

    final data = response.data as Map<String, dynamic>;
    return AuthResponse.fromJson(data['data'] as Map<String, dynamic>);
  }

  Future<AuthResponse> login({
    required String email,
    required String password,
    required String deviceName,
  }) async {
    final response = await DioClient.post(ApiConstants.login, data: {
      'email':       email,
      'password':    password,
      'device_name': deviceName,
    });

    final data = response.data as Map<String, dynamic>;
    final auth = AuthResponse.fromJson(data['data'] as Map<String, dynamic>);
    await _saveSession(auth);
    return auth;
  }

  Future<void> logout() async {
    try {
      await DioClient.post(ApiConstants.logout);
    } catch (_) {}
    await SecureStorage.clearAll();
  }

  Future<void> _saveSession(AuthResponse auth) async {
    await SecureStorage.saveToken(auth.token);
    await SecureStorage.saveUserRole(auth.user.role);
    await SecureStorage.saveUserId(auth.user.id);
    await SecureStorage.saveUserName(auth.user.name);
  }
}
