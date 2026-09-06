import '../../../../core/constants/api_constants.dart';
import '../../../../core/models/pagination_meta.dart';
import '../../../../core/network/dio_client.dart';
import '../models/expense_model.dart';

class ExpenseRepository {
  Future<(List<ExpenseModel>, PaginationMeta?)> getExpenses(ExpenseFilter filter) async {
    final response = await DioClient.get(ApiConstants.expenses, queryParameters: filter.toQueryParams());
    final body     = response.data as Map<String, dynamic>;
    final list     = (body['data'] as List).map((e) => ExpenseModel.fromJson(e as Map<String, dynamic>)).toList();

    PaginationMeta? meta;
    final metaJson = body['meta'];
    if (metaJson is Map && metaJson['pagination'] != null) {
      meta = PaginationMeta.fromJson(metaJson['pagination'] as Map<String, dynamic>);
    }

    return (list, meta);
  }

  Future<ExpenseModel> getExpense(int id) async {
    final response = await DioClient.get(ApiConstants.expenseById(id));
    return ExpenseModel.fromJson((response.data as Map<String, dynamic>)['data'] as Map<String, dynamic>);
  }

  Future<ExpenseModel> createExpense({
    required int categoryId,
    required double amount,
    String? notes,
    required String paymentMethod,
    required String expenseDate,
  }) async {
    final response = await DioClient.post(ApiConstants.expenses, data: {
      'category_id':    categoryId,
      'amount':         amount,
      if (notes != null) 'notes': notes,
      'payment_method': paymentMethod,
      'expense_date':   expenseDate,
    });
    return ExpenseModel.fromJson((response.data as Map<String, dynamic>)['data'] as Map<String, dynamic>);
  }

  Future<ExpenseModel> updateExpense(int id, {
    int? categoryId,
    double? amount,
    String? notes,
    String? paymentMethod,
    String? expenseDate,
  }) async {
    final body = <String, dynamic>{};
    if (categoryId    != null) body['category_id']    = categoryId;
    if (amount        != null) body['amount']         = amount;
    if (notes         != null) body['notes']          = notes;
    if (paymentMethod != null) body['payment_method'] = paymentMethod;
    if (expenseDate   != null) body['expense_date']   = expenseDate;

    final response = await DioClient.put(ApiConstants.expenseById(id), data: body);
    return ExpenseModel.fromJson((response.data as Map<String, dynamic>)['data'] as Map<String, dynamic>);
  }

  Future<void> deleteExpense(int id) async {
    await DioClient.delete(ApiConstants.expenseById(id));
  }
}
