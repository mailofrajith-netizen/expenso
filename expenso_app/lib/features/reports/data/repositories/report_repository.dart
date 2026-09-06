import 'dart:io';
import 'package:path_provider/path_provider.dart';
import '../../../../core/constants/api_constants.dart';
import '../../../../core/models/pagination_meta.dart';
import '../../../../core/network/dio_client.dart';
import '../models/report_model.dart';

class ReportRepository {
  Future<(ReportData, PaginationMeta?)> getReport({
    String? period,
    String? dateFrom,
    String? dateTo,
    int? categoryId,
    String? paymentMethod,
    int page     = 1,
    int perPage  = 15,
  }) async {
    final params = <String, dynamic>{
      if (period        != null) 'period':         period,
      if (dateFrom      != null) 'date_from':      dateFrom,
      if (dateTo        != null) 'date_to':        dateTo,
      if (categoryId    != null) 'category_id':    categoryId,
      if (paymentMethod != null) 'payment_method': paymentMethod,
      'page':     page,
      'per_page': perPage,
    };

    final response = await DioClient.get(ApiConstants.reports, queryParameters: params);
    final body     = response.data as Map<String, dynamic>;
    final data     = ReportData.fromJson(body['data'] as Map<String, dynamic>);

    PaginationMeta? meta;
    final metaJson = body['meta'];
    if (metaJson is Map && metaJson['pagination'] != null) {
      meta = PaginationMeta.fromJson(metaJson['pagination'] as Map<String, dynamic>);
    }

    return (data, meta);
  }

  Future<String> exportReport({
    String? period,
    String? dateFrom,
    String? dateTo,
    int? categoryId,
    String? paymentMethod,
    required String format,
  }) async {
    final params = <String, dynamic>{
      if (period        != null) 'period':         period,
      if (dateFrom      != null) 'date_from':      dateFrom,
      if (dateTo        != null) 'date_to':        dateTo,
      if (categoryId    != null) 'category_id':    categoryId,
      if (paymentMethod != null) 'payment_method': paymentMethod,
      'format': format,
    };

    final dir      = await getTemporaryDirectory();
    final ext      = format == 'pdf' ? 'pdf' : 'xlsx';
    final savePath = '${dir.path}/expenso-report-${DateTime.now().millisecondsSinceEpoch}.$ext';

    return DioClient.download(ApiConstants.reportsExport, savePath, queryParameters: params);
  }
}
