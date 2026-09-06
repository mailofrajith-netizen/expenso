import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { useCreateIncome, useIncome, useUpdateIncome } from '../../hooks/useIncome';
import type { IncomeType } from '../../types';

const INCOME_TYPES: { value: IncomeType; label: string }[] = [
  { value: 'salary',     label: 'Salary' },
  { value: 'freelance',  label: 'Freelance' },
  { value: 'business',   label: 'Business' },
  { value: 'investment', label: 'Investment' },
  { value: 'rental',     label: 'Rental' },
  { value: 'bonus',      label: 'Bonus' },
  { value: 'gift',       label: 'Gift' },
  { value: 'other',      label: 'Other' },
];

const schema = z.object({
  source: z
    .string()
    .min(1, 'Income source is required')
    .max(255, 'Source is too long'),
  amount: z
    .number({ invalid_type_error: 'Amount must be a number' })
    .positive('Amount must be positive')
    .max(9999999.99, 'Amount is too large'),
  income_type: z.enum(
    ['salary', 'freelance', 'business', 'investment', 'rental', 'bonus', 'gift', 'other'],
    { errorMap: () => ({ message: 'Please select an income type' }) }
  ),
  income_date: z.string().min(1, 'Date is required'),
  notes: z.string().max(500, 'Notes are too long').optional().default(''),
  is_recurring: z.boolean().default(false),
});

type FormData = z.infer<typeof schema>;

export const IncomeFormPage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEditing = !!id;
  const incomeId = id ? parseInt(id, 10) : 0;

  const { data: income, isLoading: incomeLoading } = useIncome(incomeId);
  const createMutation = useCreateIncome();
  const updateMutation = useUpdateIncome();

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
      income_date: new Date().toISOString().split('T')[0],
      income_type: 'salary',
      is_recurring: false,
    },
  });

  useEffect(() => {
    if (isEditing && income) {
      reset({
        source:       income.source,
        amount:       Number(income.amount),
        income_type:  income.income_type,
        income_date:  income.income_date,
        notes:        income.notes ?? '',
        is_recurring: income.is_recurring,
      });
    }
  }, [income, isEditing, reset]);

  const onSubmit = async (data: FormData) => {
    try {
      if (isEditing) {
        await updateMutation.mutateAsync({ id: incomeId, data });
      } else {
        await createMutation.mutateAsync(data);
      }
      navigate('/income');
    } catch (err: unknown) {
      console.error('Save failed:', err);
    }
  };

  const serverError = createMutation.error || updateMutation.error;

  if (isEditing && incomeLoading) {
    return <PageLoader />;
  }

  const inputClass =
    'w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-100';
  const labelClass = 'mb-1.5 block text-sm font-medium text-gray-700';
  const errorClass = 'mt-1 text-xs text-red-600';

  return (
    <div className="mx-auto max-w-2xl">
      <button
        onClick={() => navigate('/income')}
        className="mb-5 flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Income
      </button>

      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h1 className="mb-6 text-2xl font-semibold text-gray-900">
          {isEditing ? 'Edit Income' : 'Add New Income'}
        </h1>

        {serverError && (
          <ErrorMessage
            message={
              (serverError as { response?: { data?: { message?: string } } })?.response?.data
                ?.message ?? 'Failed to save income'
            }
            className="mb-4"
          />
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Source */}
          <div>
            <label className={labelClass}>
              Income Source <span className="text-red-500">*</span>
            </label>
            <input
              {...register('source')}
              type="text"
              placeholder="e.g. Monthly Salary, Freelance Project"
              className={inputClass}
            />
            {errors.source && <p className={errorClass}>{errors.source.message}</p>}
          </div>

          {/* Amount + Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>
                Amount <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-500">
                  ₹
                </span>
                <input
                  {...register('amount', { valueAsNumber: true })}
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  className={`${inputClass} pl-7`}
                />
              </div>
              {errors.amount && <p className={errorClass}>{errors.amount.message}</p>}
            </div>

            <div>
              <label className={labelClass}>
                Income Date <span className="text-red-500">*</span>
              </label>
              <input
                {...register('income_date')}
                type="date"
                max={new Date().toISOString().split('T')[0]}
                className={inputClass}
              />
              {errors.income_date && <p className={errorClass}>{errors.income_date.message}</p>}
            </div>
          </div>

          {/* Income Type */}
          <div>
            <label className={labelClass}>
              Income Type <span className="text-red-500">*</span>
            </label>
            <select {...register('income_type')} className={inputClass}>
              <option value="">Select type</option>
              {INCOME_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            {errors.income_type && <p className={errorClass}>{errors.income_type.message}</p>}
          </div>

          {/* Notes */}
          <div>
            <label className={labelClass}>Notes</label>
            <textarea
              {...register('notes')}
              rows={3}
              placeholder="Optional notes about this income..."
              className={`${inputClass} resize-none`}
            />
            {errors.notes && <p className={errorClass}>{errors.notes.message}</p>}
          </div>

          {/* Is Recurring */}
          <label className="flex cursor-pointer items-center gap-3">
            <div className="relative shrink-0">
              <input
                type="checkbox"
                className="sr-only"
                checked={watch('is_recurring')}
                onChange={(e) => setValue('is_recurring', e.target.checked)}
              />
              <div className={`h-5 w-9 rounded-full transition-colors ${watch('is_recurring') ? 'bg-primary-600' : 'bg-gray-300'}`} />
              <div className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${watch('is_recurring') ? 'translate-x-4' : 'translate-x-0.5'}`} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700">Recurring income</p>
              <p className="text-xs text-gray-400">Repeats every month</p>
            </div>
          </label>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/income')}
              className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60 transition-colors"
            >
              {isSubmitting ? 'Saving...' : isEditing ? 'Update Income' : 'Add Income'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
