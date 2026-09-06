class NetworkException implements Exception {
  final String message;
  NetworkException([this.message = 'Network error. Check your connection.']);
}

class ServerException implements Exception {
  final String message;
  final int? statusCode;
  ServerException(this.message, {this.statusCode});
}

class UnauthorizedException implements Exception {
  final String message;
  UnauthorizedException([this.message = 'Session expired. Please login again.']);
}

class ValidationException implements Exception {
  final String message;
  final Map<String, List<String>> errors;
  ValidationException(this.message, this.errors);
}

class NotFoundException implements Exception {
  final String message;
  NotFoundException([this.message = 'Resource not found.']);
}

class ForbiddenException implements Exception {
  final String message;
  ForbiddenException([this.message = 'Access denied.']);
}
