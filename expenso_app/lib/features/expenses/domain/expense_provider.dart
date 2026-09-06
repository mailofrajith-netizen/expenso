import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/models/pagination_meta.dart';
import '../data/models/expense_model.dart';
import '../data/repositories/expense_repository.dart';

final expenseRepositoryProvider = Provider((ref) => ExpenseRepository());

class ExpenseListState {
  final List<ExpenseModel> expenses;
  final PaginationMeta? pagination;
  final bool isLoading;
  final bool isLoadingMore;
  final String? error;
  final ExpenseFilter filter;

  const ExpenseListState({
    this.expenses     = const [],
    this.pagination,
    this.isLoading    = false,
    this.isLoadingMore = false,
    this.error,
    this.filter       = const ExpenseFilter(),
  });

  ExpenseListState copyWith({
    List<ExpenseModel>? expenses,
    PaginationMeta? pagination,
    bool? isLoading,
    bool? isLoadingMore,
    String? error,
    ExpenseFilter? filter,
    bool clearError = false,
  }) {
    return ExpenseListState(
      expenses:      expenses      ?? this.expenses,
      pagination:    pagination    ?? this.pagination,
      isLoading:     isLoading     ?? this.isLoading,
      isLoadingMore: isLoadingMore ?? this.isLoadingMore,
      error:         clearError ? null : error ?? this.error,
      filter:        filter        ?? this.filter,
    );
  }
}

class ExpenseNotifier extends StateNotifier<ExpenseListState> {
  final ExpenseRepository _repo;

  ExpenseNotifier(this._repo) : super(const ExpenseListState());

  Future<void> load([ExpenseFilter? filter]) async {
    final f = filter ?? state.filter;
    state = state.copyWith(isLoading: true, clearError: true, filter: f.copyWith(page: 1));
    try {
      final (expenses, meta) = await _repo.getExpenses(state.filter);
      state = state.copyWith(isLoading: false, expenses: expenses, pagination: meta);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  Future<void> loadMore() async {
    final meta = state.pagination;
    if (meta == null || !meta.hasNextPage || state.isLoadingMore) return;

    final nextFilter = state.filter.copyWith(page: meta.currentPage + 1);
    state = state.copyWith(isLoadingMore: true, filter: nextFilter);
    try {
      final (more, newMeta) = await _repo.getExpenses(state.filter);
      state = state.copyWith(
        isLoadingMore: false,
        expenses:      [...state.expenses, ...more],
        pagination:    newMeta,
      );
    } catch (e) {
      state = state.copyWith(isLoadingMore: false, error: e.toString());
    }
  }

  Future<bool> create({
    required int categoryId,
    required double amount,
    String? notes,
    required String paymentMethod,
    required String expenseDate,
  }) async {
    try {
      await _repo.createExpense(
        categoryId: categoryId, amount: amount, notes: notes,
        paymentMethod: paymentMethod, expenseDate: expenseDate,
      );
      await load();
      return true;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return false;
    }
  }

  Future<bool> update(int id, {int? categoryId, double? amount, String? notes, String? paymentMethod, String? expenseDate}) async {
    try {
      await _repo.updateExpense(id,
        categoryId: categoryId, amount: amount, notes: notes,
        paymentMethod: paymentMethod, expenseDate: expenseDate,
      );
      await load();
      return true;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return false;
    }
  }

  Future<bool> delete(int id) async {
    try {
      await _repo.deleteExpense(id);
      await load();
      return true;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return false;
    }
  }
}

final expenseProvider = StateNotifierProvider.autoDispose<ExpenseNotifier, ExpenseListState>(
  (ref) => ExpenseNotifier(ref.watch(expenseRepositoryProvider)),
);
