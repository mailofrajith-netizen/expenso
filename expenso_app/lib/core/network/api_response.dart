import '../models/pagination_meta.dart';

class ApiResponse<T> {
  final bool success;
  final String message;
  final T? data;
  final Map<String, dynamic>? errors;
  final PaginationMeta? pagination;

  const ApiResponse({
    required this.success,
    required this.message,
    this.data,
    this.errors,
    this.pagination,
  });

  factory ApiResponse.fromJson(
    Map<String, dynamic> json,
    T Function(dynamic)? fromData,
  ) {
    PaginationMeta? pagination;
    final meta = json['meta'];
    if (meta is Map && meta['pagination'] != null) {
      pagination = PaginationMeta.fromJson(meta['pagination'] as Map<String, dynamic>);
    }

    return ApiResponse(
      success:    json['success'] as bool? ?? false,
      message:    json['message'] as String? ?? '',
      data:       fromData != null && json['data'] != null ? fromData(json['data']) : null,
      errors:     json['errors'] as Map<String, dynamic>?,
      pagination: pagination,
    );
  }
}
