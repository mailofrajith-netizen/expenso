import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { SearchableSelect } from '../../components/SearchableSelect';
import { useCreateSaving, useSaving, useUpdateSaving } from '../../hooks/useSavings';
import { useSavingCategories } from '../../hooks/useSavingCategories';

const schema = z.object({
  saving_category_id: z.number({ invalid_type_error: 'Please select a category' }).min(1, 'Category is required'),
  amount:             z.number({ invalid_type_error: 'Amount must be a number' }).positive('Amount must be positive'),
  date:               z.string().min(1, 'Date is required'),
  description:        z.string().max(500).optional().default(''),
  is_recurring:       z.boolean().default(false),
});

type FormData = z.infer<typeof schema>;

export const SavingFormPage = () => {
  const navigate  = useNavigate();
  const { id }    = useParams<{ id?: string }>();
  const isEditing = !!id;
  const savingId  = id ? parseInt(id, 10) : 0;

  const { data: saving, isLoading: savingLoading } = useSaving(savingId);
  const { data: savingCategories }                 = useSavingCategories({ is_active: true });
  const createMutation = useCreateSaving();
  const updateMutation = useUpdateSaving();

  const [descFocused, setDescFocused] = useState(false);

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
      date:         new Date().toISOString().split('T')[0],
      description:  '',
      is_recurring: false,
    },
  });

  const isRecurring = watch('is_recurring');

  useEffect(() => {
    if (isEditing && saving) {
      reset({
        saving_category_id: (saving as any).saving_category_id ?? undefined,
        amount:             Number(saving.amount),
        date:               saving.date,
        description:        saving.description ?? saving.notes ?? '',
        is_recurring:       saving.is_recurring ?? false,
      });
    }
  }, [saving, isEditing, reset]);

  const onSubmit = async (data: FormData) => {
    try {
      if (isEditing) {
        await updateMutation.mutateAsync({ id: savingId, data });
      } else {
        await createMutation.mutateAsync(data);
      }
      navigate('/savings');
    } catch (err: unknown) {
      console.error('Save failed:', err);
    }
  };

  const serverError = createMutation.error || updateMutation.error;

  if (isEditing && savingLoading) return <PageLoader />;

  const inputClass = 'w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-100';
  const labelClass = 'mb-1.5 block text-sm font-medium text-gray-700';
  const errorClass = 'mt-1 text-xs text-red-600';

  // Build category options for SearchableSelect
  const categoryOptions = (savingCategories ?? []).map((c) => ({
    value: c.id,
    label: c.name,
    icon:  c.icon,
    color: c.color,
  }));

  return (
    <div className="mx-auto max-w-2xl">
      <button
        onClick={() => navigate('/savings')}
        className="mb-5 flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Savings
      </button>

      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h1 className="mb-6 text-2xl font-semibold text-gray-900">
          {isEditing ? 'Edit Saving' : 'Add New Saving'}
        </h1>

        {serverError && (
          <ErrorMessage
            message={(serverError as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Failed to save'}
            className="mb-4"
          />
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

          {/* Savings Category — searchable dropdown */}
          <div>
            <label className={labelClass}>
              Savings Category <span className="text-red-500">*</span>
            </label>
            <SearchableSelect
              options={categoryOptions}
              value={watch('saving_category_id') ?? null}
              onChange={(val) => setValue('saving_category_id', val as number, { shouldValidate: true })}
              placeholder="Search or select a category..."
            />
            {errors.saving_category_id && <p className={errorClass}>{errors.saving_category_id.message}</p>}
          </div>

          {/* Amount + Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Amount <span className="text-red-500">*</span></label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-500">₹</span>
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
                Date <span className="text-red-500">*</span>
                {isRecurring && <span className="ml-2 text-[11px] text-gray-400">(auto on recurring)</span>}
              </label>
              <input
                {...register('date')}
                type="date"
                max={new Date().toISOString().split('T')[0]}
                disabled={isRecurring}
                className={`${inputClass} ${isRecurring ? 'cursor-not-allowed bg-gray-50 text-gray-400' : ''}`}
              />
              {errors.date && <p className={errorClass}>{errors.date.message}</p>}
            </div>
          </div>

          {/* Description — optional, expands on focus */}
          <div>
            <label className={labelClass}>
              Description
              <span className="ml-1 text-xs font-normal text-gray-400">(optional)</span>
            </label>
            <textarea
              {...register('description')}
              placeholder="Add a description or notes..."
              onFocus={() => setDescFocused(true)}
              onBlur={(e) => { if (!e.target.value) setDescFocused(false); }}
              rows={descFocused ? 4 : 1}
              className={`${inputClass} resize-none transition-all duration-200`}
            />
            {errors.description && <p className={errorClass}>{errors.description.message}</p>}
          </div>

          {/* Recurring toggle */}
          <label className="flex cursor-pointer items-center gap-3">
            <div className="relative shrink-0">
              <input
                type="checkbox"
                className="sr-only"
                checked={isRecurring}
                onChange={(e) => setValue('is_recurring', e.target.checked)}
              />
              <div className={`h-5 w-9 rounded-full transition-colors ${isRecurring ? 'bg-primary-600' : 'bg-gray-300'}`} />
              <div className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${isRecurring ? 'translate-x-4' : 'translate-x-0.5'}`} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700">Recurring saving</p>
              <p className="text-xs text-gray-400">Repeats every month — date is set automatically</p>
            </div>
          </label>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate('/savings')} className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="flex-1 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60 transition-colors">
              {isSubmitting ? 'Saving...' : isEditing ? 'Update Saving' : 'Add Saving'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
