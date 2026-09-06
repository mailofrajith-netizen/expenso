import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:open_filex/open_filex.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/utils/currency_formatter.dart';
import '../../../core/utils/date_formatter.dart';
import '../data/models/report_model.dart';
import '../data/repositories/report_repository.dart';

final reportRepositoryProvider = Provider((ref) => ReportRepository());

class ReportState {
  final ReportData? data;
  final bool isLoading;
  final String? error;
  final String? selectedPeriod;
  final bool isExporting;

  const ReportState({
    this.data,
    this.isLoading  = false,
    this.error,
    this.selectedPeriod = 'monthly',
    this.isExporting    = false,
  });

  ReportState copyWith({
    ReportData? data,
    bool? isLoading,
    String? error,
    String? selectedPeriod,
    bool? isExporting,
    bool clearError = false,
  }) {
    return ReportState(
      data:           data           ?? this.data,
      isLoading:      isLoading      ?? this.isLoading,
      error:          clearError ? null : error ?? this.error,
      selectedPeriod: selectedPeriod ?? this.selectedPeriod,
      isExporting:    isExporting    ?? this.isExporting,
    );
  }
}

class ReportNotifier extends StateNotifier<ReportState> {
  final ReportRepository _repo;

  ReportNotifier(this._repo) : super(const ReportState());

  Future<void> load([String? period]) async {
    final p = period ?? state.selectedPeriod ?? 'monthly';
    state = state.copyWith(isLoading: true, clearError: true, selectedPeriod: p);
    try {
      final (data, _) = await _repo.getReport(period: p);
      state = state.copyWith(isLoading: false, data: data);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  Future<void> export(String format) async {
    state = state.copyWith(isExporting: true);
    try {
      final path = await _repo.exportReport(
        period: state.selectedPeriod,
        format: format,
      );
      state = state.copyWith(isExporting: false);
      await OpenFilex.open(path);
    } catch (e) {
      state = state.copyWith(isExporting: false, error: e.toString());
    }
  }
}

final reportProvider = StateNotifierProvider.autoDispose<ReportNotifier, ReportState>(
  (ref) => ReportNotifier(ref.watch(reportRepositoryProvider)),
);

class ReportsScreen extends ConsumerStatefulWidget {
  const ReportsScreen({super.key});

  @override
  ConsumerState<ReportsScreen> createState() => _ReportsScreenState();
}

class _ReportsScreenState extends ConsumerState<ReportsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => ref.read(reportProvider.notifier).load());
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(reportProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Reports'),
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
        actions: [
          if (state.isExporting)
            const Padding(padding: EdgeInsets.all(12), child: SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2)))
          else
            PopupMenuButton<String>(
              icon: const Icon(Icons.download),
              onSelected: (format) => ref.read(reportProvider.notifier).export(format),
              itemBuilder: (_) => [
                const PopupMenuItem(value: 'pdf',   child: Text('Export PDF')),
                const PopupMenuItem(value: 'excel', child: Text('Export Excel')),
              ],
            ),
        ],
      ),
      body: Column(
        children: [
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            child: Row(
              children: ['daily', 'weekly', 'monthly'].map((p) {
                final selected = state.selectedPeriod == p;
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    label: Text(p[0].toUpperCase() + p.substring(1)),
                    selected: selected,
                    onSelected: (_) => ref.read(reportProvider.notifier).load(p),
                    selectedColor: AppColors.primary,
                    labelStyle: TextStyle(color: selected ? Colors.white : null),
                  ),
                );
              }).toList(),
            ),
          ),
          Expanded(
            child: state.isLoading
                ? const Center(child: CircularProgressIndicator())
                : state.error != null
                    ? Center(child: Text('Error: ${state.error}'))
                    : state.data == null
                        ? const Center(child: Text('Select a period to view report'))
                        : _ReportContent(data: state.data!),
          ),
        ],
      ),
    );
  }
}

class _ReportContent extends StatelessWidget {
  final ReportData data;

  const _ReportContent({required this.data});

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  _SummaryRow('Total Amount',  CurrencyFormatter.format(data.summary.totalAmount)),
                  _SummaryRow('Transactions',  data.summary.totalCount.toString()),
                  _SummaryRow('Avg/Day',       CurrencyFormatter.format(data.summary.averagePerDay)),
                  _SummaryRow('Period',        '${data.summary.dateFrom} – ${data.summary.dateTo}'),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Text('By Category', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          ...data.breakdownByCategory.map((cat) => ListTile(
            contentPadding: EdgeInsets.zero,
            title:    Text(cat['category_name'] as String),
            subtitle: Text('${cat['count']} transactions'),
            trailing: Text(
              CurrencyFormatter.formatString(cat['total'] as String),
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
          )),
          const SizedBox(height: 16),
          Text('Recent Expenses', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          ...data.expenses.take(20).map((e) => ListTile(
            contentPadding: EdgeInsets.zero,
            title:    Text((e['category'] as Map<String, dynamic>)['name'] as String),
            subtitle: Text(DateFormatter.formatDate(DateTime.parse(e['expense_date'] as String))),
            trailing: Text(CurrencyFormatter.formatString(e['amount'] as String)),
          )),
        ],
      ),
    );
  }
}

class _SummaryRow extends StatelessWidget {
  final String label;
  final String value;

  const _SummaryRow(this.label, this.value);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: const TextStyle(color: Colors.grey)),
          Text(value, style: const TextStyle(fontWeight: FontWeight.bold)),
        ],
      ),
    );
  }
}
