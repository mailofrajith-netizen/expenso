import 'package:dio/dio.dart';
import '../constants/api_constants.dart';
import '../errors/exceptions.dart';
import 'auth_interceptor.dart';

class DioClient {
  static Dio? _instance;
  static void Function()? _onUnauthenticated;

  static void initialize(void Function() onUnauthenticated) {
    _onUnauthenticated = onUnauthenticated;
    _instance = null;
  }

  static Dio get instance {
    _instance ??= _createDio();
    return _instance!;
  }

  static Dio _createDio() {
    final dio = Dio(
      BaseOptions(
        baseUrl:        ApiConstants.baseUrl,
        connectTimeout: const Duration(seconds: 30),
        receiveTimeout: const Duration(seconds: 30),
        headers: {
          'Content-Type': 'application/json',
          'Accept':       'application/json',
        },
      ),
    );

    dio.interceptors.add(
      AuthInterceptor(onUnauthenticated: _onUnauthenticated ?? () {}),
    );

    return dio;
  }

  static Never _handleError(DioException e) {
    if (e.type == DioExceptionType.connectionError ||
        e.type == DioExceptionType.receiveTimeout ||
        e.type == DioExceptionType.sendTimeout ||
        e.type == DioExceptionType.connectionTimeout) {
      throw NetworkException();
    }

    final response  = e.response;
    final status    = response?.statusCode;
    final body      = response?.data as Map<String, dynamic>?;
    final message   = body?['message'] as String? ?? 'An error occurred.';

    if (status == 401) throw UnauthorizedException(message);
    if (status == 403) throw ForbiddenException(message);
    if (status == 404) throw NotFoundException(message);
    if (status == 422) {
      final errors = (body?['errors'] as Map<String, dynamic>?)?.map(
        (k, v) => MapEntry(k, (v as List).map((e) => e.toString()).toList()),
      ) ?? {};
      throw ValidationException(message, errors);
    }

    throw ServerException(message, statusCode: status);
  }

  static Future<Response> get(String path, {Map<String, dynamic>? queryParameters}) async {
    try {
      return await instance.get(path, queryParameters: queryParameters);
    } on DioException catch (e) {
      _handleError(e);
    }
  }

  static Future<Response> post(String path, {dynamic data}) async {
    try {
      return await instance.post(path, data: data);
    } on DioException catch (e) {
      _handleError(e);
    }
  }

  static Future<Response> put(String path, {dynamic data}) async {
    try {
      return await instance.put(path, data: data);
    } on DioException catch (e) {
      _handleError(e);
    }
  }

  static Future<Response> patch(String path, {dynamic data}) async {
    try {
      return await instance.patch(path, data: data);
    } on DioException catch (e) {
      _handleError(e);
    }
  }

  static Future<Response> delete(String path) async {
    try {
      return await instance.delete(path);
    } on DioException catch (e) {
      _handleError(e);
    }
  }

  static Future<String> download(String path, String savePath, {Map<String, dynamic>? queryParameters}) async {
    try {
      await instance.download(path, savePath, queryParameters: queryParameters);
      return savePath;
    } on DioException catch (e) {
      _handleError(e);
    }
  }
}
