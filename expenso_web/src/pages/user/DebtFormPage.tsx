import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { useCategories } from '../../hooks/useCategories';
import { useCreateDebt, useDebt, useUpdateDebt } from '../../hooks/useDebts';

const schema = z.object({
  name:       z.string().min(1, 'Loan name is required').max(255, 'Too long'),
  lender:     z.string().max(255, 'Too long').optional().default(''),
  monthly_emi: z
    .number({ invalid_type_error: 'EMI amount must be a number' })
    .min(1, 'Must be at least 1'),
  total_emis: z
    .number({ invalid_type_error: 'Total EMIs must be a number' })
    .int('Must be a whole number')
    .min(1, 'Must be at least 1')
    .max(600, 'Cannot exceed 600'),
  paid_emis: z
    .number({ invalid_type_error: 'Paid EMIs must be a number' })
    .int('Must be a whole number')
    .min(0, 'Cannot be negative')
    .optional()
    .default(0),
  start_date: z.string().min(1, 'Start date is required'),
  notes:      z.string().max(500, 'Notes are too long').optional().default(''),
  is_active:  z.boolean().default(true),
  emi_debit_day: z.number().int().min(1).max(28).optional(),
  expense_category_id: z.number().int().optional(),
});

type FormData = z.infer<typeof schema>;

export const DebtFormPage = () => {
  const navigate  = useNavigate();
  const { id }    = useParams<{ id?: string }>();
  const isEditing = !!id;
  const debtId    = id ? parseInt(id, 10) : 0;

  const { data: debt, isLoading: debtLoading } = useDebt(debtId);
  const { data: categories } = useCategories();
  const createMutation = useCreateDebt();
  const updateMutation = useUpdateDebt();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      start_date: new Date().toISOString().split('T')[0],
      paid_emis:  0,
      is_active:  true,
      notes:      '',
      lender:     '',
    },
  });

  useEffect(() => {
    if (isEditing && debt) {
      reset({
        name:                debt.name,
        lender:              debt.lender ?? '',
        monthly_emi:         Number(debt.monthly_emi),
        total_emis:          debt.total_emis,
        paid_emis:           debt.paid_emis,
        start_date:          debt.start_date,
        notes:               debt.notes ?? '',
        is_active:           debt.is_active,
        emi_debit_day:       debt.emi_debit_day ?? undefined,
        expense_category_id: debt.expense_category_id ?? undefined,
      });
    }
  }, [debt, isEditing, reset]);

  const onSubmit = async (data: FormData) => {
    try {
      const payload = {
        ...data,
        lender: data.lender || undefined,
        notes:  data.notes  || undefined,
      };
      if (isEditing) {
        await updateMutation.mutateAsync({ id: debtId, data: payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      navigate('/debts');
    } catch (err: unknown) {
      console.error('Save failed:', err);
    }
  };

  const serverError = createMutation.error || updateMutation.error;

  if (isEditing && debtLoading) return <PageLoader />;

  const inputClass =
    'w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-100';
  const labelClass = 'mb-1.5 block text-sm font-medium text-gray-700';
  const errorClass = 'mt-1 text-xs text-red-600';

  return (
    <div className="mx-auto max-w-2xl">
      <button
        onClick={() => navigate('/debts')}
        className="mb-5 flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Debts
      </button>

      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h1 className="mb-6 text-2xl font-semibold text-gray-900">
          {isEditing ? 'Edit Debt' : 'Add New Debt'}
        </h1>

        {serverError && (
          <ErrorMessage
            message={
              (serverError as { response?: { data?: { message?: string } } })?.response?.data
                ?.message ?? 'Failed to save debt'
            }
            className="mb-4"
          />
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

          {/* Loan Name + Lender */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>
                Loan Name <span className="text-red-500">*</span>
              </label>
              <input
                {...register('name')}
                type="text"
                placeholder="e.g. Home Loan, Car Loan"
                className={inputClass}
              />
              {errors.name && <p className={errorClass}>{errors.name.message}</p>}
            </div>
            <div>
              <label className={labelClass}>Lender / Bank</label>
              <input
                {...register('lender')}
                type="text"
                placeholder="e.g. SBI, HDFC"
                className={inputClass}
              />
              {errors.lender && <p className={errorClass}>{errors.lender.message}</p>}
            </div>
          </div>

          {/* Monthly EMI + Start Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>
                Monthly EMI <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-500">₹</span>
                <input
                  {...register('monthly_emi', { valueAsNumber: true })}
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  className={`${inputClass} pl-7`}
                />
              </div>
              {errors.monthly_emi && <p className={errorClass}>{errors.monthly_emi.message}</p>}
            </div>
            <div>
              <label className={labelClass}>
                Start Date <span className="text-red-500">*</span>
              </label>
              <input
                {...register('start_date')}
                type="date"
                className={inputClass}
              />
              {errors.start_date && <p className={errorClass}>{errors.start_date.message}</p>}
            </div>
          </div>

          {/* EMI Debit Day + Expense Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Auto-Debit Day of Month</label>
              <input
                {...register('emi_debit_day', { valueAsNumber: true })}
                type="number"
                min="1"
                max="28"
                placeholder="e.g. 5 (5th of every month)"
                className={inputClass}
              />
              <p className="mt-1 text-xs text-gray-400">Day when bank auto-debits EMI (1–28)</p>
              {errors.emi_debit_day && <p className={errorClass}>{errors.emi_debit_day.message}</p>}
            </div>
            <div>
              <label className={labelClass}>Expense Category for EMI</label>
              <select {...register('expense_category_id', { valueAsNumber: true })} className={inputClass}>
                <option value="">None (don't auto-log expense)</option>
                {categories?.filter(c => c.is_active).map(c => (
                  <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                ))}
              </select>
              <p className="mt-1 text-xs text-gray-400">When EMI is paid, log it as this expense category</p>
              {errors.expense_category_id && <p className={errorClass}>{errors.expense_category_id.message}</p>}
            </div>
          </div>

          {/* Total EMIs + Paid EMIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>
                Total EMIs <span className="text-red-500">*</span>
              </label>
              <input
                {...register('total_emis', { valueAsNumber: true })}
                type="number"
                step="1"
                min="1"
                max="600"
                placeholder="e.g. 60"
                className={inputClass}
              />
              {errors.total_emis && <p className={errorClass}>{errors.total_emis.message}</p>}
            </div>
            <div>
              <label className={labelClass}>Paid EMIs</label>
              <input
                {...register('paid_emis', { valueAsNumber: true })}
                type="number"
                step="1"
                min="0"
                placeholder="0"
                className={inputClass}
              />
              {errors.paid_emis && <p className={errorClass}>{errors.paid_emis.message}</p>}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className={labelClass}>Notes</label>
            <textarea
              {...register('notes')}
              rows={3}
              placeholder="Optional notes about this loan..."
              className={`${inputClass} resize-none`}
            />
            {errors.notes && <p className={errorClass}>{errors.notes.message}</p>}
          </div>

          {/* Is Active */}
          <label className="flex cursor-pointer items-center gap-3">
            <div className="relative shrink-0">
              <input
                type="checkbox"
                className="sr-only"
                checked={watch('is_active')}
                onChange={(e) => setValue('is_active', e.target.checked)}
              />
              <div className={`h-5 w-9 rounded-full transition-colors ${watch('is_active') ? 'bg-primary-600' : 'bg-gray-300'}`} />
              <div className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${watch('is_active') ? 'translate-x-4' : 'translate-x-0.5'}`} />
            </div>
            <p className="text-sm font-medium text-gray-700">This loan is active</p>
          </label>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/debts')}
              className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60 transition-colors"
            >
              {isSubmitting ? 'Saving...' : isEditing ? 'Update Debt' : 'Add Debt'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
