import { BarChart2, ClipboardList, LayoutDashboard, Receipt, TrendingUp, UserCheck, Users, Wallet, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { InstallAppButton } from './InstallAppButton';

// Dashboard first, then the budget pages
const adminNavItems = [
  { to: '/admin',                   icon: LayoutDashboard, label: 'Dashboard',      end: true },
  { to: '/admin/categories',        icon: ClipboardList,   label: 'Budget Planner' },
  { to: '/admin/budgets',           icon: Wallet,          label: 'Budget Tracker' },
  { to: '/admin/expenses',          icon: Receipt,         label: 'All Expenses' },
  { to: '/admin/income',            icon: TrendingUp,      label: 'All Income' },
  { to: '/admin/family/members',    icon: UserCheck,       label: 'Family Members' },
  { to: '/admin/user-expenses',     icon: Users,           label: 'User Expenses' },
];

interface AdminSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const AdminSidebar = ({ isOpen = false, onClose }: AdminSidebarProps) => {
  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm md:hidden" onClick={onClose} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-full w-64 flex-shrink-0 flex-col transition-transform duration-300 ease-in-out md:relative md:z-auto md:translate-x-0 border-r border-white/5 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ background: 'var(--sidebar-color)' }}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between px-5">
          <div className="flex items-center gap-2">
            <div className="brand-mark flex h-9 w-9 items-center justify-center rounded-xl">
              <BarChart2 className="h-5 w-5 text-white" strokeWidth={2.4} />
            </div>
            <div>
              <span className="text-[18px] font-bold tracking-tight text-white">Expenso</span>
              <span className="ml-2 rounded-md bg-primary-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary-200 ring-1 ring-inset ring-primary-400/30">Admin</span>
            </div>
          </div>
          <button onClick={onClose} className="md:hidden rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">

          {/* Dashboard (first) */}
          <NavLink
            to="/admin"
            end
            onClick={onClose}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-all ${
                isActive ? 'sidebar-nav-active bg-white/[0.08] text-white' : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
              }`
            }
          >
            <LayoutDashboard className="h-[18px] w-[18px]" />
            Dashboard
          </NavLink>

          {/* Remaining nav items */}
          {adminNavItems.slice(1).map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-all ${
                  isActive ? 'sidebar-nav-active bg-white/[0.08] text-white' : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px]" />
              {label}
            </NavLink>
          ))}
        </nav>

        <InstallAppButton />

        <div className="px-5 pb-4">
          <p className="text-[10px] text-slate-500">Expenso Admin v1.0.0</p>
        </div>
      </aside>
    </>
  );
};
