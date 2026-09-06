import { BarChart2, LayoutDashboard, LogOut, Shield, Users, X } from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useSuperAdminFamilies } from '../hooks/useSuperAdmin';

const navItems = [
  { to: '/super-admin',          icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/super-admin/families', icon: Shield,          label: 'Families' },
  { to: '/super-admin/users',    icon: Users,           label: 'All Users' },
];

export const SuperAdminLayout = () => {
  const { user, logout }   = useAuth();
  const navigate           = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { data: familiesData } = useSuperAdminFamilies({ status: 'pending' });
  const pendingCount = (familiesData as { data?: unknown[] } | null)?.data?.length ?? 0;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-full w-64 flex-shrink-0 flex-col bg-violet-900 transition-transform duration-300 ease-in-out md:relative md:z-auto md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/15 px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
              <BarChart2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-[16px] font-bold text-white">Expenso</span>
              <span className="ml-1.5 rounded bg-violet-400/40 px-1.5 py-0.5 text-[10px] font-semibold text-white">SUPER</span>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="md:hidden rounded-lg p-1.5 text-white/70 hover:bg-white/15 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors ${isActive ? 'bg-white/25 text-white' : 'text-white/70 hover:bg-white/15 hover:text-white'}`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-5 w-5" />
                {label}
              </span>
              {label === 'Families' && pendingCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {pendingCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/15 p-4">
          <p className="text-xs text-white/40">Super Admin Panel</p>
        </div>
      </aside>

      {/* Main */}
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <header className="flex h-16 items-center justify-between px-4 md:px-6 bg-violet-800">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden rounded-lg p-2 text-white/70 hover:bg-white/15 hover:text-white"
            >
              <BarChart2 className="h-5 w-5" />
            </button>
            <h1 className="text-xl font-semibold text-white truncate">Super Admin</h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:block text-sm text-white/70">{user?.name}</span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/15 hover:text-white transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
