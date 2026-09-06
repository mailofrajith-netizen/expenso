import { BarChart2, Mail, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { authApi } from '../../api/auth';

export const CheckEmailPage = () => {
  const location = useLocation();
  const email    = (location.state as { email?: string })?.email || '';
  const [resent, setResent]   = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError]     = useState('');

  const handleResend = async () => {
    if (!email) return;
    setSending(true);
    setError('');
    try {
      await authApi.resendVerification(email);
      setResent(true);
    } catch {
      setError('Failed to resend. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary-50 via-white to-primary-50 px-4">
      <div className="w-full max-w-md text-center">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-600 shadow-lg shadow-primary-200 mb-6">
          <BarChart2 className="h-9 w-9 text-white" />
        </div>

        <div className="rounded-2xl bg-white p-8 shadow-xl shadow-gray-100">
          <div className="flex justify-center mb-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100">
              <Mail className="h-7 w-7 text-blue-600" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Check your email</h2>
          <p className="text-gray-500 text-sm mb-1">
            We sent a verification link to
          </p>
          {email && (
            <p className="font-semibold text-gray-800 mb-4">{email}</p>
          )}
          <p className="text-sm text-gray-500 mb-6">
            Click the link in the email to verify your address. After verification, your family registration will be reviewed by our team.
          </p>

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {resent ? (
            <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700 mb-4">
              Verification email resent successfully!
            </div>
          ) : (
            email && (
              <button
                onClick={handleResend}
                disabled={sending}
                className="flex items-center gap-2 mx-auto rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-60 transition-colors"
              >
                <RefreshCw className={`h-4 w-4 ${sending ? 'animate-spin' : ''}`} />
                {sending ? 'Sending...' : 'Resend verification email'}
              </button>
            )
          )}

          <p className="mt-6 text-sm text-gray-400">
            Wrong email?{' '}
            <Link to="/register" className="text-primary-600 hover:underline">
              Start over
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
