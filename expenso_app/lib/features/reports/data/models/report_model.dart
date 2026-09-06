class ReportSummary {
  final double totalAmount;
  final int totalCount;
  final String dateFrom;
  final String dateTo;
  final double averagePerDay;

  const ReportSummary({
    required this.totalAmount,
    required this.totalCount,
    required this.dateFrom,
    required this.dateTo,
    required this.averagePerDay,
  });

  factory ReportSummary.fromJson(Map<String, dynamic> json) => ReportSummary(
        totalAmount:   double.tryParse(json['total_amount'].toString()) ?? 0.0,
        totalCount:    json['total_count'] as int? ?? 0,
        dateFrom:      json['date_from']   as String? ?? '',
        dateTo:        json['date_to']     as String? ?? '',
        averagePerDay: double.tryParse(json['average_per_day'].toString()) ?? 0.0,
      );
}

class ReportData {
  final ReportSummary summary;
  final List<Map<String, dynamic>> breakdownByCategory;
  final Map<String, dynamic> breakdownByPaymentMethod;
  final List<Map<String, dynamic>> expenses;

  const ReportData({
    required this.summary,
    required this.breakdownByCategory,
    required this.breakdownByPaymentMethod,
    required this.expenses,
  });

  factory ReportData.fromJson(Map<String, dynamic> json) => ReportData(
        summary:                  ReportSummary.fromJson(json['summary'] as Map<String, dynamic>),
        breakdownByCategory:      (json['breakdown_by_category'] as List? ?? []).cast<Map<String, dynamic>>(),
        breakdownByPaymentMethod: json['breakdown_by_payment_method'] as Map<String, dynamic>? ?? {},
        expenses:                 (json['expenses'] as List? ?? []).cast<Map<String, dynamic>>(),
      );
}
