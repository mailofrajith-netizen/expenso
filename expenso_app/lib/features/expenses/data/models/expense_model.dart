import '../../../categories/data/models/category_model.dart';

class ExpenseModel {
  final int id;
  final int userId;
  final CategoryModel category;
  final double amount;
  final String? notes;
  final String paymentMethod;
  final DateTime expenseDate;
  final String? createdAt;
  final String? updatedAt;

  const ExpenseModel({
    required this.id,
    required this.userId,
    required this.category,
    required this.amount,
    this.notes,
    required this.paymentMethod,
    required this.expenseDate,
    this.createdAt,
    this.updatedAt,
  });

  factory ExpenseModel.fromJson(Map<String, dynamic> json) => ExpenseModel(
        id:            json['id'] as int,
        userId:        json['user_id'] as int,
        category:      CategoryModel.fromJson(json['category'] as Map<String, dynamic>),
        amount:        double.tryParse(json['amount'].toString()) ?? 0.0,
        notes:         json['notes'] as String?,
        paymentMethod: json['payment_method'] as String,
        expenseDate:   DateTime.parse(json['expense_date'] as String),
        createdAt:     json['created_at'] as String?,
        updatedAt:     json['updated_at'] as String?,
      );

  String get paymentMethodDisplay => switch (paymentMethod) {
    'cash'          => 'Cash',
    'upi'           => 'UPI',
    'card'          => 'Card',
    'bank_transfer' => 'Bank Transfer',
    _               => paymentMethod,
  };
}

class ExpenseFilter {
  final String? dateFrom;
  final String? dateTo;
  final int? categoryId;
  final String? paymentMethod;
  final String? search;
  final int page;
  final int perPage;
  final String sortBy;
  final String sortDir;

  const ExpenseFilter({
    this.dateFrom,
    this.dateTo,
    this.categoryId,
    this.paymentMethod,
    this.search,
    this.page    = 1,
    this.perPage = 15,
    this.sortBy  = 'expense_date',
    this.sortDir = 'desc',
  });

  Map<String, dynamic> toQueryParams() {
    return {
      if (dateFrom      != null) 'date_from':      dateFrom,
      if (dateTo        != null) 'date_to':        dateTo,
      if (categoryId    != null) 'category_id':    categoryId,
      if (paymentMethod != null) 'payment_method': paymentMethod,
      if (search        != null) 'search':         search,
      'page':     page,
      'per_page': perPage,
      'sort_by':  sortBy,
      'sort_dir': sortDir,
    };
  }

  ExpenseFilter copyWith({
    String? dateFrom,
    String? dateTo,
    int? categoryId,
    String? paymentMethod,
    String? search,
    int? page,
    int? perPage,
    bool clearDateFrom = false,
    bool clearDateTo   = false,
    bool clearCategory = false,
    bool clearPayment  = false,
    bool clearSearch   = false,
  }) {
    return ExpenseFilter(
      dateFrom:      clearDateFrom   ? null : dateFrom      ?? this.dateFrom,
      dateTo:        clearDateTo     ? null : dateTo        ?? this.dateTo,
      categoryId:    clearCategory   ? null : categoryId    ?? this.categoryId,
      paymentMethod: clearPayment    ? null : paymentMethod ?? this.paymentMethod,
      search:        clearSearch     ? null : search        ?? this.search,
      page:          page     ?? this.page,
      perPage:       perPage  ?? this.perPage,
      sortBy:        this.sortBy,
      sortDir:       this.sortDir,
    );
  }
}
