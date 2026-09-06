import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/utils/date_formatter.dart';
import '../../../core/utils/icon_map.dart';
import '../../../features/categories/domain/category_provider.dart';
import '../../../shared/widgets/custom_button.dart';
import '../../../shared/widgets/custom_text_field.dart';
import '../data/models/expense_model.dart';
import '../domain/expense_provider.dart';

class ExpenseFormScreen extends ConsumerStatefulWidget {
  final ExpenseModel? expense;

  const ExpenseFormScreen({super.key, this.expense});

  @override
  ConsumerState<ExpenseFormScreen> createState() => _ExpenseFormScreenState();
}

class _ExpenseFormScreenState extends ConsumerState<ExpenseFormScreen> {
  final _formKey      = GlobalKey<FormState>();
  final _amountCtrl   = TextEditingController();
  final _notesCtrl    = TextEditingController();
  final _dateCtrl     = TextEditingController();
  int? _categoryId;
  String _paymentMethod = 'cash';
  DateTime _selectedDate = DateTime.now();
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    final e = widget.expense;
    if (e != null) {
      _amountCtrl.text  = e.amount.toStringAsFixed(2);
      _notesCtrl.text   = e.notes ?? '';
      _categoryId       = e.category.id;
      _paymentMethod    = e.paymentMethod;
      _selectedDate     = e.expenseDate;
    }
    _dateCtrl.text = DateFormatter.formatDate(_selectedDate);
  }

  @override
  void dispose() {
    _amountCtrl.dispose();
    _notesCtrl.dispose();
    _dateCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime(2000),
      lastDate: DateTime.now(),
    );
    if (picked != null) {
      setState(() {
        _selectedDate = picked;
        _dateCtrl.text = DateFormatter.formatDate(picked);
      });
    }
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    if (_categoryId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please select a category')),
      );
      return;
    }

    setState(() => _isLoading = true);

    final amount = double.tryParse(_amountCtrl.text) ?? 0.0;
    final dateStr = DateFormatter.formatDateApi(_selectedDate);
    final notes  = _notesCtrl.text.isEmpty ? null : _notesCtrl.text;

    bool success;
    if (widget.expense != null) {
      success = await ref.read(expenseProvider.notifier).update(
        widget.expense!.id,
        categoryId:    _categoryId,
        amount:        amount,
        notes:         notes,
        paymentMethod: _paymentMethod,
        expenseDate:   dateStr,
      );
    } else {
      success = await ref.read(expenseProvider.notifier).create(
        categoryId:    _categoryId!,
        amount:        amount,
        notes:         notes,
        paymentMethod: _paymentMethod,
        expenseDate:   dateStr,
      );
    }

    setState(() => _isLoading = false);

    if (success && mounted) {
      context.pop();
    } else if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Failed to save expense. Please try again.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final categoriesAsync = ref.watch(categoriesProvider);
    final isEdit = widget.expense != null;

    return Scaffold(
      appBar: AppBar(
        title: Text(isEdit ? 'Edit Expense' : 'Add Expense'),
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              categoriesAsync.when(
                loading: () => const LinearProgressIndicator(),
                error:   (_, __) => const Text('Failed to load categories'),
                data:    (cats) => DropdownButtonFormField<int>(
                  value: _categoryId,
                  decoration: const InputDecoration(labelText: 'Category *', border: OutlineInputBorder()),
                  hint: const Text('Select category'),
                  items: cats.map((c) {
                    final color = Color(int.parse(c.color.replaceFirst('#', '0xFF')));
                    return DropdownMenuItem(
                      value: c.id,
                      child: Row(
                        children: [
                          Icon(IconMap.get(c.icon), color: color, size: 20),
                          const SizedBox(width: 8),
                          Text(c.name),
                        ],
                      ),
                    );
                  }).toList(),
                  onChanged: (v) => setState(() => _categoryId = v),
                  validator: (v) => v == null ? 'Please select a category' : null,
                ),
              ),
              const SizedBox(height: 16),
              CustomTextField(
                controller: _amountCtrl,
                label: 'Amount *',
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                validator: (v) {
                  if (v == null || v.isEmpty) return 'Amount is required';
                  final n = double.tryParse(v);
                  if (n == null || n <= 0) return 'Enter a valid amount';
                  return null;
                },
              ),
              const SizedBox(height: 16),
              DropdownButtonFormField<String>(
                value: _paymentMethod,
                decoration: const InputDecoration(labelText: 'Payment Method *', border: OutlineInputBorder()),
                items: const [
                  DropdownMenuItem(value: 'cash', child: Text('Cash')),
                  DropdownMenuItem(value: 'upi',  child: Text('UPI')),
                  DropdownMenuItem(value: 'card', child: Text('Card')),
                  DropdownMenuItem(value: 'bank_transfer', child: Text('Bank Transfer')),
                ],
                onChanged: (v) => setState(() => _paymentMethod = v!),
              ),
              const SizedBox(height: 16),
              CustomTextField(
                controller: _dateCtrl,
                label: 'Expense Date *',
                readOnly: true,
                onTap: _pickDate,
                suffix: const Icon(Icons.calendar_today),
              ),
              const SizedBox(height: 16),
              CustomTextField(
                controller: _notesCtrl,
                label: 'Notes (optional)',
                maxLines: 3,
                maxLength: 500,
              ),
              const SizedBox(height: 24),
              CustomButton(
                label: isEdit ? 'Update Expense' : 'Add Expense',
                onPressed: _submit,
                isLoading: _isLoading,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
