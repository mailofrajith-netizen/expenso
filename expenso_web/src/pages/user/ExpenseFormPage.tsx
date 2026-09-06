import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CalendarDays,
  CreditCard,
  Landmark,
  Plus,
  QrCode,
  X,
  XCircle,
} from 'lucide-react';
import { SearchableSelect } from '../../components/SearchableSelect';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { useCategories } from '../../hooks/useCategories';
import { useCreateExpense, useExpense, useUpdateExpense } from '../../hooks/useExpenses';
import type { BudgetAlert, PaymentMethod } from '../../types';
import { formatDate, todayISO } from '../../utils/dateFormat';

const schema = z.object({
  amount:         z.number({ invalid_type_error: 'Amount must be a number' }).positive('Amount must be positive'),
  category_id:    z.number({ invalid_type_error: 'Please select a category' }).min(1, 'Category is required'),
  notes:          z.string().max(500, 'Too long').optional().default(''),
  payment_method: z.enum(['cash', 'upi', 'card', 'bank_transfer'], { errorMap: () => ({ message: 'Select a payment method' }) }),
  expense_date:   z.string().min(1, 'Date is required'),
});

type FormData = z.infer<typeof schema>;

const PAYMENT_METHODS: { value: PaymentMethod; label: string; icon: React.ElementType }[] = [
  { value: 'cash',          label: 'Cash',          icon: Banknote  },
  { value: 'upi',           label: 'UPI',           icon: QrCode    },
  { value: 'card',          label: 'Card',          icon: CreditCard },
  { value: 'bank_transfer', label: 'Bank Transfer', icon: Landmark  },
];

export const ExpenseFormPage = () => {
  const navigate  = useNavigate();
  const { id }    = useParams<{ id?: string }>();
  const isEditing = !!id;
  const expenseId = id ? parseInt(id, 10) : 0;

  const [budgetAlert, setBudgetAlert]         = useState<BudgetAlert | null>(null);
  const [showDescription, setShowDescription] = useState(false);

  const dateInputRef = useRef<HTMLInputElement>(null);

  const { data: categories, isLoading: categoriesLoading } = useCategories();
  const { data: expense,    isLoading: expenseLoading }    = useExpense(expenseId);

  const createMutation = useCreateExpense();
  const updateMutation = useUpdateExpense();

  const today = todayISO();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { expense_date: today, payment_method: 'upi', notes: '' },
  });

  const selectedPayment = watch('payment_method');
  const currentDate     = watch('expense_date');

  useEffect(() => {
    if (isEditing && expense) {
      if (expense.notes) setShowDescription(true);
      reset({
        amount:         Number(expense.amount),
        category_id:    expense.category?.id,
        notes:          expense.notes || '',
        payment_method: expense.payment_method,
        expense_date:   expense.expense_date,
      });
    }
  }, [expense, isEditing, reset]);

  const openDatePicker = () => {
    const input = dateInputRef.current;
    if (!input) return;
    if (typeof input.showPicker === 'function') {
      input.showPicker();
    } else {
      input.click();
    }
  };

  const onSubmit = async (data: FormData) => {
    try {
      let result: { budget_alert: BudgetAlert | null };
      if (isEditing) {
        result = await updateMutation.mutateAsync({ id: expenseId, data });
      } else {
        result = await createMutation.mutateAsync(data);
      }
      if (result?.budget_alert) {
        setBudgetAlert(result.budget_alert);
      } else {
        navigate('/expenses');
      }
    } catch (err: unknown) {
      console.error('Save failed:', err);
    }
  };

  const serverError = createMutation.error || updateMutation.error;

  if ((isEditing && expenseLoading) || categoriesLoading) return <PageLoader />;

  const inputClass = 'w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-100';
  const errClass   = 'mt-1 text-xs text-red-600';

  /* ---- Budget alert screen ---- */
  if (budgetAlert) {
    const isExceeded = budgetAlert.status === 'exceeded';
    return (
      <div className="mx-auto max-w-lg">
        <div className={`rounded-xl p-6 shadow-sm border ${isExceeded ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'}`}>
          <div className="flex items-start gap-3">
            {isExceeded
              ? <XCircle       className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
              : <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />}
            <div className="flex-1">
              <h2 className={`text-base font-semibold ${isExceeded ? 'text-red-800' : 'text-amber-800'}`}>
                {isExceeded ? 'Budget Exceeded' : 'Budget Warning'}
              </h2>
              <p className={`mt-1 text-sm ${isExceeded ? 'text-red-700' : 'text-amber-700'}`}>
                {isExceeded
                  ? `You've spent ₹${budgetAlert.spent} against your ₹${budgetAlert.limit} ${budgetAlert.period} limit for ${budgetAlert.category_name}.`
                  : `You've spent ₹${budgetAlert.spent} of your ₹${budgetAlert.limit} ${budgetAlert.period} limit for ${budgetAlert.category_name}. ₹${budgetAlert.remaining} remaining.`}
              </p>
              <button
                onClick={() => navigate('/expenses')}
                className={`mt-4 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-colors ${isExceeded ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-500 hover:bg-amber-600'}`}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---- Main form ---- */
  return (
    <div className="mx-auto max-w-lg">
      <button
        onClick={() => navigate('/expenses')}
        className="mb-5 flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Expenses
      </button>

      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h1 className="mb-6 text-2xl font-semibold text-gray-900">
          {isEditing ? 'Edit Expense' : 'Add Expense'}
        </h1>

        {serverError && (
          <ErrorMessage
            message={(serverError as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to save expense'}
            className="mb-4"
          />
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

          {/* ── Amount + Category ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Amount <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-400">₹</span>
                <input
                  {...register('amount', { valueAsNumber: true })}
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  autoFocus={!isEditing}
                  className={`${inputClass} pl-7`}
                />
              </div>
              {errors.amount && <p className={errClass}>{errors.amount.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Category <span className="text-red-500">*</span>
              </label>
              <SearchableSelect
                options={(categories ?? [])
                  .filter((c) => c.is_active)
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((c) => ({ value: c.id, label: c.name, icon: c.icon, color: c.color }))}
                value={watch('category_id') || null}
                onChange={(val) => setValue('category_id', val as number, { shouldValidate: true })}
                placeholder="Search or select category..."
              />
              {errors.category_id && <p className={errClass}>{errors.category_id.message}</p>}
            </div>
          </div>

          {/* ── Description (expandable) ── */}
          {!showDescription ? (
            <button
              type="button"
              onClick={() => setShowDescription(true)}
              className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Add description
            </button>
          ) : (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">Description</label>
                <button
                  type="button"
                  onClick={() => { setValue('notes', ''); setShowDescription(false); }}
                  className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="h-3 w-3" /> Remove
                </button>
              </div>
              <input
                {...register('notes')}
                type="text"
                placeholder="e.g. Lunch at restaurant"
                autoFocus
                className={inputClass}
              />
              {errors.notes && <p className={errClass}>{errors.notes.message}</p>}
            </div>
          )}

          {/* ── Date + Payment ── */}
          <div className="flex flex-wrap items-start gap-4 pt-1">

            {/* Date chip — calendar icon triggers showPicker on hidden input */}
            <div>
              <p className="mb-1.5 text-xs font-medium text-gray-500">Date</p>
              <button
                type="button"
                onClick={openDatePicker}
                className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 hover:border-primary-400 hover:bg-primary-50 transition-colors"
              >
                <CalendarDays className="h-4 w-4 text-gray-400" />
                {formatDate(currentDate)}
              </button>
              {/* Hidden date input wired to react-hook-form */}
              <input
                {...register('expense_date')}
                ref={(e) => {
                  register('expense_date').ref(e);
                  (dateInputRef as React.MutableRefObject<HTMLInputElement | null>).current = e;
                }}
                type="date"
                max={today}
                className="sr-only"
              />
              {errors.expense_date && <p className={errClass}>{errors.expense_date.message}</p>}
            </div>

            {/* Payment method — icon pills */}
            <div className="flex-1">
              <p className="mb-1.5 text-xs font-medium text-gray-500">Payment</p>
              <div className="flex flex-wrap gap-2">
                {PAYMENT_METHODS.map(({ value, label, icon: Icon }) => {
                  const active = selectedPayment === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      title={label}
                      onClick={() => setValue('payment_method', value, { shouldValidate: true })}
                      className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                        active
                          ? 'bg-primary-600 text-white border-primary-600'
                          : 'bg-white text-gray-500 border-gray-200 hover:border-primary-400 hover:text-primary-600'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      {active && <span>{label}</span>}
                    </button>
                  );
                })}
              </div>
              {errors.payment_method && <p className={errClass}>{errors.payment_method.message}</p>}
            </div>
          </div>

          {/* ── Actions ── */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/expenses')}
              className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60 transition-colors"
            >
              {isSubmitting ? 'Saving...' : isEditing ? 'Update Expense' : 'Add Expense'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
