import { BarChart2, XCircle } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

export const RegistrationRejectedPage = () => {
  const location = useLocation();
  const reason   = (location.state as { reason?: string })?.reason || '';

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-red-50 via-white to-red-50 px-4">
      <div className="w-full max-w-md text-center">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-600 shadow-lg shadow-primary-200 mb-6">
          <BarChart2 className="h-9 w-9 text-white" />
        </div>

        <div className="rounded-2xl bg-white p-8 shadow-xl shadow-gray-100">
          <div className="flex justify-center mb-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
              <XCircle className="h-7 w-7 text-red-600" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Registration Rejected</h2>
          <p className="text-gray-500 text-sm mb-4">
            Your family registration was not approved.
          </p>

          {reason && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800 mb-6 text-left">
              <p className="font-semibold mb-1">Reason:</p>
              <p>{reason}</p>
            </div>
          )}

          <p className="text-sm text-gray-500 mb-6">
            If you believe this is a mistake, please contact our support team.
          </p>

          <div className="flex gap-3 justify-center">
            <Link
              to="/register"
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Register Again
            </Link>
            <Link
              to="/login"
              className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 transition-colors"
            >
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
