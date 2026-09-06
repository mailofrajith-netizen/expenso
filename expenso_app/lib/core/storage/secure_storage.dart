import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class SecureStorage {
  static const _storage = FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  );

  static const _keyToken  = 'auth_token';
  static const _keyRole   = 'user_role';
  static const _keyUserId = 'user_id';
  static const _keyUserName = 'user_name';

  static Future<void> saveToken(String token) => _storage.write(key: _keyToken, value: token);
  static Future<String?> getToken()           => _storage.read(key: _keyToken);

  static Future<void> saveUserRole(String role) => _storage.write(key: _keyRole, value: role);
  static Future<String?> getUserRole()          => _storage.read(key: _keyRole);

  static Future<void> saveUserId(int id)  => _storage.write(key: _keyUserId, value: id.toString());
  static Future<int?> getUserId() async {
    final val = await _storage.read(key: _keyUserId);
    return val != null ? int.tryParse(val) : null;
  }

  static Future<void> saveUserName(String name) => _storage.write(key: _keyUserName, value: name);
  static Future<String?> getUserName()          => _storage.read(key: _keyUserName);

  static Future<void> clearAll() => _storage.deleteAll();
}
