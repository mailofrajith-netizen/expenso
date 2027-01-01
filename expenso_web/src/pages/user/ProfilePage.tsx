import { Mail, Shield, User } from 'lucide-react';
import { AppLockCard } from '../../components/AppLockCard';
import { ReminderSettingsCard } from '../../components/ReminderSettingsCard';
import { useAuth } from '../../hooks/useAuth';

export const ProfilePage = () => {
  const { user } = useAuth();

  if (!user) return null;

  const fields = [
    { label: 'Full Name', value: user.name, icon: User },
    { label: 'Email Address', value: user.email, icon: Mail },
    { label: 'Role', value: user.role.charAt(0).toUpperCase() + user.role.slice(1), icon: Shield },
  ];

  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-xl bg-white p-6 shadow-sm">
        {/* Avatar header */}
        <div className="mb-8 flex flex-col items-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary-100">
            <User className="h-12 w-12 text-primary-600" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-gray-900">{user.name}</h2>
          <span
            className={`mt-2 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
              user.role === 'admin'
                ? 'bg-amber-100 text-amber-700'
                : 'bg-primary-100 text-primary-700'
            }`}
          >
            {user.role === 'admin' ? 'Administrator' : 'User'}
          </span>
        </div>

        {/* Info fields */}
        <div className="space-y-4">
          {fields.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="flex items-center gap-4 rounded-lg border border-gray-100 p-4"
            >
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-gray-100">
                <Icon className="h-5 w-5 text-gray-500" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500">{label}</p>
                <p className="mt-0.5 text-sm font-semibold text-gray-900">{value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Account status */}
        <div className="mt-6 rounded-lg border border-gray-100 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Account Status</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                user.is_active
                  ? 'bg-green-100 text-green-700'
                  : 'bg-red-100 text-red-700'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  user.is_active ? 'bg-green-500' : 'bg-red-500'
                }`}
              />
              {user.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
      </div>

      {user.role !== 'super_admin' && <ReminderSettingsCard />}

      <AppLockCard />
    </div>
  );
};
