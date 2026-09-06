import '../../../expenses/data/models/expense_model.dart';

class CategoryTotal {
  final int categoryId;
  final String categoryName;
  final String categoryColor;
  final String categoryIcon;
  final double total;
  final double percentage;

  const CategoryTotal({
    required this.categoryId,
    required this.categoryName,
    required this.categoryColor,
    required this.categoryIcon,
    required this.total,
    required this.percentage,
  });

  factory CategoryTotal.fromJson(Map<String, dynamic> json) => CategoryTotal(
        categoryId:    json['category_id']    as int,
        categoryName:  json['category_name']  as String,
        categoryColor: json['category_color'] as String,
        categoryIcon:  json['category_icon']  as String,
        total:         double.tryParse(json['total'].toString()) ?? 0.0,
        percentage:    (json['percentage'] as num?)?.toDouble() ?? 0.0,
      );
}

class DashboardData {
  final double todayTotal;
  final double thisWeekTotal;
  final double thisMonthTotal;
  final List<CategoryTotal> categoryTotals;
  final Map<String, double> paymentMethodTotals;
  final List<Map<String, dynamic>> recentExpenses;
  final Map<String, dynamic> period;

  const DashboardData({
    required this.todayTotal,
    required this.thisWeekTotal,
    required this.thisMonthTotal,
    required this.categoryTotals,
    required this.paymentMethodTotals,
    required this.recentExpenses,
    required this.period,
  });

  factory DashboardData.fromJson(Map<String, dynamic> json) {
    final catList = (json['category_totals'] as List? ?? [])
        .map((e) => CategoryTotal.fromJson(e as Map<String, dynamic>))
        .toList();

    final paymentMap = (json['payment_method_totals'] as Map<String, dynamic>? ?? {}).map(
      (k, v) => MapEntry(k, double.tryParse(v.toString()) ?? 0.0),
    );

    final recentList = (json['recent_expenses'] as List? ?? [])
        .map((e) => e as Map<String, dynamic>)
        .toList();

    return DashboardData(
      todayTotal:          double.tryParse(json['today_total'].toString()) ?? 0.0,
      thisWeekTotal:       double.tryParse(json['this_week_total'].toString()) ?? 0.0,
      thisMonthTotal:      double.tryParse(json['this_month_total'].toString()) ?? 0.0,
      categoryTotals:      catList,
      paymentMethodTotals: paymentMap,
      recentExpenses:      recentList,
      period:              json['period'] as Map<String, dynamic>? ?? {},
    );
  }
}
