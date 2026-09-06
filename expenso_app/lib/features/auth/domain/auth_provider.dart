import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/storage/secure_storage.dart';
import '../data/models/auth_model.dart';
import '../data/repositories/auth_repository.dart';

final authRepositoryProvider = Provider((ref) => AuthRepository());

class AuthState {
  final bool isLoading;
  final String? error;
  final Map<String, List<String>>? validationErrors;
  final UserModel? user;

  const AuthState({
    this.isLoading = false,
    this.error,
    this.validationErrors,
    this.user,
  });

  AuthState copyWith({
    bool? isLoading,
    String? error,
    Map<String, List<String>>? validationErrors,
    UserModel? user,
    bool clearErrors = false,
  }) {
    return AuthState(
      isLoading:        isLoading ?? this.isLoading,
      error:            clearErrors ? null : error ?? this.error,
      validationErrors: clearErrors ? null : validationErrors ?? this.validationErrors,
      user:             user ?? this.user,
    );
  }
}

class AuthNotifier extends StateNotifier<AuthState> {
  final AuthRepository _repo;

  AuthNotifier(this._repo) : super(const AuthState());

  Future<bool> login({
    required String email,
    required String password,
    required String deviceName,
  }) async {
    state = state.copyWith(isLoading: true, clearErrors: true);
    try {
      final auth = await _repo.login(email: email, password: password, deviceName: deviceName);
      state = state.copyWith(isLoading: false, user: auth.user);
      return true;
    } on Exception catch (e) {
      _handleException(e);
      return false;
    }
  }

  Future<bool> register({
    required String name,
    required String email,
    required String password,
    required String passwordConfirmation,
    required String deviceName,
  }) async {
    state = state.copyWith(isLoading: true, clearErrors: true);
    try {
      await _repo.register(
        name: name, email: email, password: password,
        passwordConfirmation: passwordConfirmation, deviceName: deviceName,
      );
      state = state.copyWith(isLoading: false);
      return true;
    } on Exception catch (e) {
      _handleException(e);
      return false;
    }
  }

  Future<void> logout() async {
    await _repo.logout();
    state = const AuthState();
  }

  void _handleException(Exception e) {
    // Import these once exceptions module is resolved
    state = state.copyWith(isLoading: false, error: e.toString());
  }
}

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>(
  (ref) => AuthNotifier(ref.watch(authRepositoryProvider)),
);

final isLoggedInProvider = FutureProvider<bool>((ref) async {
  final token = await SecureStorage.getToken();
  return token != null && token.isNotEmpty;
});

final userRoleProvider = FutureProvider<String?>((ref) => SecureStorage.getUserRole());
