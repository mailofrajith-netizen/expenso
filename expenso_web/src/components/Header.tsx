import { AlertTriangle, Bell, CalendarDays, LogOut, Menu, Settings, Shield, User, UserCircle2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useDashboard } from '../hooks/useDashboard';
import { useEventAlerts } from '../hooks/useCalendar';
import { notifyDueEvents } from '../utils/eventNotifications';

interface HeaderProps {
  title: string;
  onMenuToggle?: () => void;
}

export const Header = ({ title, onMenuToggle }: HeaderProps) => {
  const { user, logout, switchView, viewMode } = useAuth();
  const navigate    = useNavigate();
  const location    = useLocation();
  const isRoleAdmin = user?.role === 'admin';
  const isAdminView = location.pathname.startsWith('/admin');

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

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
      className="flex h-16 items-center justify-between px-6"
      style={{ background: 'var(--header-color, #156F8A)' }}
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuToggle}
          className="md:hidden rounded-lg p-2 text-white/70 hover:bg-white/15 hover:text-white transition-colors shrink-0"
          aria-label="Toggle menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-xl sm:text-[30px] font-semibold text-white truncate leading-snug pb-1">{title}</h1>
      </div>
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">

        {/* Role view — segmented toggle (desktop) */}
        {isRoleAdmin && (
          <>
            {/* Desktop: pill segmented control */}
            <div className="hidden sm:flex items-center rounded-lg bg-black/20 p-0.5 border border-white/10 shrink-0">
              <button
                onClick={() => { switchView('admin'); navigate('/admin'); }}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  viewMode === 'admin'
                    ? 'bg-white shadow-sm text-gray-800'
                    : 'text-white/55 hover:text-white'
                }`}
                title="Admin Panel"
              >
                <Shield className="h-3.5 w-3.5" />
                Admin
              </button>
              <button
                onClick={() => { switchView('user'); navigate('/dashboard'); }}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  viewMode === 'user'
                    ? 'bg-white shadow-sm text-gray-800'
                    : 'text-white/55 hover:text-white'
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
              className="sm:hidden rounded-lg p-2 text-white/70 hover:bg-white/15 hover:text-white transition-colors"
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
            className="relative rounded-lg p-2 text-white/70 hover:bg-white/15 hover:text-white transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
            {totalNotifications > 0 && (
              <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white leading-none">
                {totalNotifications}
              </span>
            )}
          </button>

          {bellOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-gray-200 bg-white shadow-lg z-50">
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
            className="flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-2 sm:px-3 py-1.5 hover:bg-white/20 transition-colors"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 shrink-0">
              <User className="h-4 w-4 text-white" />
            </div>
            <div className="leading-tight hidden sm:block text-left">
              <p className="text-sm font-medium text-white">{user?.name}</p>
              <p className="text-xs text-white/60 capitalize">{user?.role?.replace('_', ' ')}</p>
            </div>
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-52 rounded-xl border border-gray-200 bg-white shadow-lg z-50 overflow-hidden">
              <div className="border-b border-gray-100 px-4 py-3">
                <p className="text-sm font-semibold text-gray-900 truncate">{user?.name}</p>
                <p className="text-xs text-gray-400 truncate">{user?.email}</p>
              </div>
              <div className="py-1">
                <button
                  onClick={() => { navigate('/profile'); setUserMenuOpen(false); }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <User className="h-4 w-4 text-gray-400" />
                  Profile
                </button>
                <button
                  onClick={() => {
                    navigate(isAdminView ? '/admin/settings' : '/settings');
                    setUserMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Settings className="h-4 w-4 text-gray-400" />
                  Theme &amp; Colors
                </button>
                <div className="border-t border-gray-100 mt-1 pt-1">
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
