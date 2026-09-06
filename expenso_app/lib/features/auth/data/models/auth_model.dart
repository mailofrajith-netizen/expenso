class UserModel {
  final int id;
  final String name;
  final String email;
  final String role;
  final bool isActive;
  final String? createdAt;

  const UserModel({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    required this.isActive,
    this.createdAt,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) => UserModel(
        id:        json['id'] as int,
        name:      json['name'] as String,
        email:     json['email'] as String,
        role:      json['role'] as String,
        isActive:  json['is_active'] as bool? ?? true,
        createdAt: json['created_at'] as String?,
      );

  bool get isAdmin => role == 'admin';
}

class AuthResponse {
  final String token;
  final UserModel user;

  const AuthResponse({required this.token, required this.user});

  factory AuthResponse.fromJson(Map<String, dynamic> json) => AuthResponse(
        token: json['token'] as String,
        user:  UserModel.fromJson(json['user'] as Map<String, dynamic>),
      );
}
