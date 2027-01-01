import { AlertTriangle, Bell, CalendarDays, LogOut, Menu, Shield, User, UserCircle2, UserPlus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AddAccountModal } from './AddAccountModal';
import type { ViewMode } from '../contexts/AuthContext';
import type { SavedAccount } from '../lib/savedAccounts';
import { useAuth } from '../hooks/useAuth';
import { useDashboard } from '../hooks/useDashboard';
import { useEventAlerts } from '../hooks/useCalendar';
import { notifyDueEvents } from '../utils/eventNotifications';

interface HeaderProps {
  title: string;
  onMenuToggle?: () => void;
}

const VIEWS = [
  { mode: 'admin', label: 'Admin', icon: Shield,      home: '/admin' },
  { mode: 'user',  label: 'User',  icon: UserCircle2, home: '/dashboard' },
] as const;

export const Header = ({ title, onMenuToggle }: HeaderProps) => {
  const { user, logout, switchView, viewMode, otherAccounts, switchAccount, removeAccount } = useAuth();
  const navigate    = useNavigate();
  const isRoleAdmin = user?.role === 'admin';

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Account switching: the sign-in popup, the row being switched to, and errors
  const [signIn, setSignIn]           = useState<{ email?: string; notice?: string } | null>(null);
  const [switchingId, setSwitchingId] = useState<number | null>(null);
  const [switchError, setSwitchError] = useState('');

  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);


  // Financial health alerts — only fetched/used for admins (data from cache)
  const { data: dashData }    = useDashboard();
  const fh                    = isRoleAdmin ? (dashData as any)?.financial_health : null;
  const incomeAlert           = isRoleAdmin && !!fh?.income_alert;
  const networthAlert         = isRoleAdmin && !!fh?.networth_alert;
  const financialAlertCount   = (incomeAlert ? 1 : 0) + (networthAlert ? 1 : 0);

  // Calendar events due today or tomorrow. The bell is the half of this that
  // always works; the popup below only can while a tab is open.
  const { data: eventAlerts } = useEventAlerts();
  const events                = eventAlerts ?? [];
  const totalNotifications    = financialAlertCount + events.length;

  // Raise a desktop notification for anything due today, once per event per
  // device. Runs here rather than on the Calendar page so it fires wherever
  // the user happens to be in the app.
  useEffect(() => {
    if (events.length > 0) notifyDueEvents(events);
  }, [events]);

  const handleSwitch = async (account: SavedAccount, view?: ViewMode) => {
    setSwitchError('');
    setSwitchingId(account.id);
    try {
      if (await switchAccount(account, view)) return; // the app is reloading
      setUserMenuOpen(false);
      setSignIn({ email: account.email, notice: `${account.name}'s session on this device has ended. Enter the password to continue.` });
    } catch {
      setSwitchError('Could not switch. Check your connection and try again.');
    }
    setSwitchingId(null);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header
      className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-gray-200/70 px-4 backdrop-blur-xl md:px-8"
      style={{ background: 'var(--header-color)' }}
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuToggle}
          className="md:hidden rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors shrink-0"
          aria-label="Toggle menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-lg sm:text-[22px] font-semibold tracking-tight text-gray-900 truncate">{title}</h1>
      </div>
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">

        {/* Role view — segmented toggle (desktop) */}
        {isRoleAdmin && (
          <>
            {/* Desktop: pill segmented control */}
            <div className="hidden sm:flex items-center rounded-xl bg-gray-100 p-1 ring-1 ring-inset ring-gray-200/70 shrink-0">
              <button
                onClick={() => { switchView('admin'); navigate('/admin'); }}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  viewMode === 'admin'
                    ? 'bg-white shadow-sm text-primary-700'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
                title="Admin Panel"
              >
                <Shield className="h-3.5 w-3.5" />
                Admin
              </button>
              <button
                onClick={() => { switchView('user'); navigate('/dashboard'); }}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  viewMode === 'user'
                    ? 'bg-white shadow-sm text-primary-700'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
                title="User View"
              >
                <UserCircle2 className="h-3.5 w-3.5" />
                User
              </button>
            </div>

            {/* Mobile: icon-only toggle */}
            <button
              onClick={() => {
                if (viewMode === 'admin') { switchView('user'); navigate('/dashboard'); }
                else { switchView('admin'); navigate('/admin'); }
              }}
              className="sm:hidden rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors"
              title={viewMode === 'admin' ? 'Switch to User View' : 'Switch to Admin Panel'}
            >
              {viewMode === 'admin' ? <UserCircle2 className="h-5 w-5" /> : <Shield className="h-5 w-5" />}
            </button>
          </>
        )}

        {/* Live notification bell */}
        <div ref={bellRef} className="relative">
          <button
            onClick={() => setBellOpen((prev) => !prev)}
            className="relative rounded-xl p-2 text-gray-500 ring-1 ring-inset ring-gray-200/70 bg-white hover:bg-gray-50 hover:text-gray-900 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
            {totalNotifications > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-500 ring-2 ring-white text-[10px] font-bold text-white leading-none">
                {totalNotifications}
              </span>
            )}
          </button>

          {bellOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 rounded-2xl border border-gray-200/80 bg-white shadow-xl z-50">
              <div className="border-b border-gray-100 px-4 py-3 flex items-center justify-between">
                <p className="text-sm font-semibold text-gray-800">Notifications</p>
                {totalNotifications > 0 && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                    {totalNotifications}
                  </span>
                )}
              </div>

              {/* Financial health alerts (admin only) */}
              {incomeAlert && (
                <div className="flex items-start gap-3 border-b border-orange-100 bg-orange-50 px-4 py-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-orange-800 leading-snug">
                      Income Alert — {fh?.income_used_pct?.toFixed(1)}% of monthly income used
                    </p>
                    <p className="mt-0.5 text-[11px] text-orange-600">
                      Family has consumed 95%+ of this month's income
                    </p>
                  </div>
                </div>
              )}
              {networthAlert && (
                <div className="flex items-start gap-3 border-b border-red-100 bg-red-50 px-4 py-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-red-800 leading-snug">
                      Net Worth Alert
                    </p>
                    <p className="mt-0.5 text-[11px] text-red-600">
                      Net worth is below remaining budget requirements of ₹{Number(fh?.safety_threshold).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              )}

              {/* Calendar events */}
              {events.length > 0 && (
                <>
                  <div className="border-b border-gray-100 bg-gray-50 px-4 py-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                      Calendar
                    </p>
                  </div>
                  <div className="max-h-64 divide-y divide-gray-50 overflow-y-auto">
                    {events.map((event) => (
                      <button
                        key={event.id}
                        type="button"
                        onClick={() => { setBellOpen(false); navigate('/calendar'); }}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 ${
                          event.status === 'today' ? 'bg-primary-50/60' : ''
                        }`}
                      >
                        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold leading-snug text-gray-800">
                            {event.description}
                          </p>
                          <p className="mt-0.5 text-[11px] text-gray-500">
                            {event.status === 'today' ? 'Today' : 'Tomorrow'}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {totalNotifications === 0 && (
                <div className="px-4 py-6 text-center text-sm text-gray-400">
                  No notifications for today.
                </div>
              )}
            </div>
          )}
        </div>

        {/* User menu dropdown */}
        <div ref={userMenuRef} className="relative">
          <button
            onClick={() => setUserMenuOpen((v) => !v)}
            className="flex items-center gap-2.5 rounded-xl bg-white py-1 pl-1 pr-1 sm:pr-3 ring-1 ring-inset ring-gray-200/70 hover:bg-gray-50 transition-colors"
          >
            <div className="brand-mark flex h-8 w-8 items-center justify-center rounded-lg shrink-0 text-xs font-bold text-white">
              {(user?.name ?? '?').trim().charAt(0).toUpperCase()}
            </div>
            <div className="leading-tight hidden sm:block text-left">
              <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
              <p className="text-[11px] text-gray-500 capitalize">{user?.role?.replace('_', ' ')}</p>
            </div>
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-gray-200/80 bg-white shadow-xl z-50 overflow-hidden">
              <div className="border-b border-gray-100 px-4 py-3">
                <p className="text-sm font-semibold text-gray-900 truncate">{user?.name}</p>
                <p className="text-xs text-gray-400 truncate">{user?.email}</p>
                {isRoleAdmin && (
                  <div role="group" aria-label="View" className="mt-3 flex gap-1 rounded-lg bg-gray-100 p-1">
                    {VIEWS.map(({ mode, label, icon: Icon, home }) => (
                      <button
                        key={mode}
                        onClick={() => { switchView(mode); setUserMenuOpen(false); navigate(home); }}
                        aria-pressed={viewMode === mode}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                          viewMode === mode ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-500 hover:text-gray-900'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="border-b border-gray-100 py-1">
                {otherAccounts.length > 0 && (
                  <p className="px-4 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                    Switch account
                  </p>
                )}
                {otherAccounts.map((account) => (
                  <div key={account.id} className="flex items-center pr-2 hover:bg-gray-50 transition-colors">
                    <button
                      onClick={() => handleSwitch(account)}
                      disabled={switchingId !== null}
                      className="flex min-w-0 flex-1 items-center gap-3 py-2 pl-4 pr-2 text-left disabled:opacity-60"
                    >
                      <span className="brand-mark flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white">
                        {account.name.trim().charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0 leading-tight">
                        <span className="block truncate text-sm font-medium text-gray-800">{account.name}</span>
                        <span className="block truncate text-[11px] text-gray-400">
                          {switchingId === account.id ? 'Switching...' : account.email}
                        </span>
                      </span>
                    </button>
                    {/* A saved family admin can be opened straight in either view */}
                    {account.role === 'admin' && VIEWS.map(({ mode, label, icon: Icon }) => (
                      <button
                        key={mode}
                        onClick={() => handleSwitch(account, mode)}
                        disabled={switchingId !== null}
                        aria-label={`Switch to ${account.name}, ${label} view`}
                        title={`${label} view`}
                        className="shrink-0 rounded-md p-1.5 text-gray-400 hover:bg-gray-200 hover:text-primary-700"
                      >
                        <Icon className="h-4 w-4" />
                      </button>
                    ))}
                    <button
                      onClick={() => removeAccount(account)}
                      disabled={switchingId !== null}
                      aria-label={`Sign ${account.name} out of this device`}
                      title="Sign out of this device"
                      className="shrink-0 rounded-md p-1.5 text-gray-400 hover:bg-gray-200 hover:text-gray-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {switchError && <p role="alert" className="px-4 py-1 text-xs text-red-600">{switchError}</p>}
                <button
                  onClick={() => { setUserMenuOpen(false); setSignIn({}); }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <UserPlus className="h-4 w-4 text-gray-400" />
                  Add another account
                </button>
              </div>
              <div className="py-1">
                <button
                  onClick={() => { navigate('/profile'); setUserMenuOpen(false); }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <User className="h-4 w-4 text-gray-400" />
                  Profile
                </button>
                <div className="border-t border-gray-100 mt-1 pt-1">
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    {otherAccounts.length > 0 ? 'Log out of all accounts' : 'Logout'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {signIn && <AddAccountModal {...signIn} onClose={() => setSignIn(null)} />}
    </header>
  );
};
