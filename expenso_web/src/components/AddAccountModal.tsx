import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useAuth } from '../hooks/useAuth';
import { Modal } from './Modal';

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

type FormData = z.infer<typeof schema>;

interface AddAccountModalProps {
  onClose: () => void;
  /** Prefilled when a saved account has to sign in again. */
  email?: string;
  notice?: string;
}

const inputClass =
  'w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-100';

/** Sign in to another account on this device, then switch to it. */
export const AddAccountModal = ({ onClose, email = '', notice }: AddAccountModalProps) => {
  const { addAccount } = useAuth();
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email, password: '' },
  });

  const onSubmit = async (data: FormData) => {
    setServerError('');
    try {
      await addAccount(data); // reloads the app as the new account
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      setServerError(e.response?.data?.message || e.message || 'Could not sign in. Please try again.');
    }
  };

  // Portal: the header's backdrop blur would otherwise trap the fixed overlay.
  return createPortal(
    <Modal isOpen onClose={onClose} title={email ? 'Sign in again' : 'Add another account'} maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <p className="text-sm text-gray-500">
          {notice ?? 'Sign in once. After that you can switch between accounts from the profile menu.'}
        </p>
        {serverError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {serverError}
          </div>
        )}
        <div>
          <label htmlFor="add-account-email" className="mb-1.5 block text-sm font-medium text-gray-700">Email</label>
          <input id="add-account-email" type="email" autoComplete="username" autoFocus={!email} {...register('email')} className={inputClass} />
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
        </div>
        <div>
          <label htmlFor="add-account-password" className="mb-1.5 block text-sm font-medium text-gray-700">Password</label>
          <input id="add-account-password" type="password" autoComplete="current-password" autoFocus={!!email} {...register('password')} className={inputClass} />
          {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-primary-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700 disabled:opacity-60"
        >
          {isSubmitting ? 'Signing in...' : 'Sign in and switch'}
        </button>
      </form>
    </Modal>,
    document.body,
  );
};
