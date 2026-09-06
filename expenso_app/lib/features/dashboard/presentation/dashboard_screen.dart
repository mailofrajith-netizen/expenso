import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/utils/currency_formatter.dart';
import '../../../core/utils/date_formatter.dart';
import '../../../core/utils/icon_map.dart';
import '../data/models/dashboard_model.dart';
import '../domain/dashboard_provider.dart';

class DashboardScreen extends ConsumerWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final dashAsync = ref.watch(dashboardProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Dashboard'),
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => ref.invalidate(dashboardProvider),
          ),
        ],
      ),
      body: dashAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error:   (e, _) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text('Error: $e', textAlign: TextAlign.center),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => ref.invalidate(dashboardProvider),
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
        data: (data) => RefreshIndicator(
          onRefresh: () async => ref.invalidate(dashboardProvider),
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(child: _StatCard(label: "Today", amount: data.todayTotal, color: AppColors.primary)),
                    const SizedBox(width: 12),
                    Expanded(child: _StatCard(label: "This Month", amount: data.thisMonthTotal, color: AppColors.accent)),
                  ],
                ),
                const SizedBox(height: 16),
                _StatCard(label: "This Week", amount: data.thisWeekTotal, color: Colors.indigo, fullWidth: true),
                const SizedBox(height: 24),
                if (data.categoryTotals.isNotEmpty) ...[
                  Text('Spending by Category', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 12),
                  SizedBox(height: 220, child: _CategoryPieChart(categories: data.categoryTotals)),
                  const SizedBox(height: 24),
                ],
                Text('Recent Expenses', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                ...data.recentExpenses.map((e) => _RecentExpenseItem(expense: e)),
                const SizedBox(height: 8),
                TextButton(
                  onPressed: () => context.go('/expenses'),
                  child: const Text('View All Expenses'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  final String label;
  final double amount;
  final Color color;
  final bool fullWidth;

  const _StatCard({required this.label, required this.amount, required this.color, this.fullWidth = false});

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
            const SizedBox(height: 4),
            Text(
              CurrencyFormatter.format(amount),
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: color),
            ),
          ],
        ),
      ),
    );
  }
}

class _CategoryPieChart extends StatelessWidget {
  final List<CategoryTotal> categories;

  const _CategoryPieChart({required this.categories});

  @override
  Widget build(BuildContext context) {
    final sections = categories.asMap().entries.map((entry) {
      final cat   = entry.value;
      final color = Color(int.parse(cat.categoryColor.replaceFirst('#', '0xFF')));
      return PieChartSectionData(
        value:         cat.percentage,
        color:         color,
        title:         '${cat.percentage.toStringAsFixed(0)}%',
        radius:        60,
        titleStyle:    const TextStyle(fontSize: 11, color: Colors.white, fontWeight: FontWeight.bold),
      );
    }).toList();

    return Row(
      children: [
        Expanded(
          child: PieChart(PieChartData(sections: sections, sectionsSpace: 2, centerSpaceRadius: 40)),
        ),
        const SizedBox(width: 8),
        Flexible(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: categories.take(5).map((cat) {
              final color = Color(int.parse(cat.categoryColor.replaceFirst('#', '0xFF')));
              return Padding(
                padding: const EdgeInsets.symmetric(vertical: 2),
                child: Row(
                  children: [
                    Container(width: 12, height: 12, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
                    const SizedBox(width: 6),
                    Expanded(child: Text(cat.categoryName, style: const TextStyle(fontSize: 12), overflow: TextOverflow.ellipsis)),
                  ],
                ),
              );
            }).toList(),
          ),
        ),
      ],
    );
  }
}

class _RecentExpenseItem extends StatelessWidget {
  final Map<String, dynamic> expense;

  const _RecentExpenseItem({required this.expense});

  @override
  Widget build(BuildContext context) {
    final cat   = expense['category'] as Map<String, dynamic>;
    final color = Color(int.parse((cat['color'] as String).replaceFirst('#', '0xFF')));

    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: CircleAvatar(
        backgroundColor: color.withOpacity(0.2),
        child: Icon(IconMap.get(cat['icon'] as String), color: color, size: 20),
      ),
      title:    Text(cat['name'] as String),
      subtitle: Text(DateFormatter.formatDate(DateTime.parse(expense['expense_date'] as String))),
      trailing: Text(
        CurrencyFormatter.formatString(expense['amount'] as String),
        style: const TextStyle(fontWeight: FontWeight.bold),
      ),
    );
  }
}
