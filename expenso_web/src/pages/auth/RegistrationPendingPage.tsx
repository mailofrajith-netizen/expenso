import { BarChart2, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

export const RegistrationPendingPage = () => (
  <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-amber-50 via-white to-amber-50 px-4">
    <div className="w-full max-w-md text-center">
      <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-600 shadow-lg shadow-primary-200 mb-6">
        <BarChart2 className="h-9 w-9 text-white" />
      </div>

      <div className="rounded-2xl bg-white p-8 shadow-xl shadow-gray-100">
        <div className="flex justify-center mb-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100">
            <Clock className="h-7 w-7 text-amber-600" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Email Verified!</h2>
        <p className="text-gray-500 text-sm mb-6">
          Your email is confirmed. Your family registration is now <strong>pending approval</strong> by our super admin. You'll receive an email once your registration is reviewed.
        </p>

        <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-4 text-sm text-amber-800 mb-6 text-left space-y-1">
          <p className="font-semibold">What happens next?</p>
          <p>1. Our team reviews your family registration</p>
          <p>2. You receive an approval/rejection email</p>
          <p>3. Once approved, you can log in and start managing expenses</p>
        </div>

        <Link
          to="/login"
          className="inline-block rounded-lg bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 transition-colors"
        >
          Back to Login
        </Link>
      </div>
    </div>
  </div>
);
