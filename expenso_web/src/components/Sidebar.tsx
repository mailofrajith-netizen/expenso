import { BarChart2, CalendarDays, HandCoins, Landmark, LayoutDashboard, Receipt, TrendingUp, Wallet, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { InstallAppButton } from './InstallAppButton';

// Dashboard always first; rest sorted alphabetically — Profile & Settings in header dropdown
const navItems = [
  { to: '/dashboard',   icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/bank-import', icon: Landmark,        label: 'Bank Import' },
  { to: '/budgets',     icon: Wallet,          label: 'Budgets' },
  { to: '/calendar',    icon: CalendarDays,    label: 'Calendar' },
  { to: '/expenses',    icon: Receipt,         label: 'Expenses' },
  { to: '/income',      icon: TrendingUp,      label: 'Income' },
  { to: '/savings',     icon: HandCoins,       label: 'Savings' },
];

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar = ({ isOpen = false, onClose }: SidebarProps) => {

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-full w-64 flex-shrink-0 flex-col transition-transform duration-300 ease-in-out md:relative md:z-auto md:translate-x-0 border-r border-white/5 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ background: 'var(--sidebar-color)' }}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <div className="flex items-center gap-2">
            <div className="brand-mark flex h-9 w-9 items-center justify-center rounded-xl">
              <BarChart2 className="h-5 w-5 text-white" strokeWidth={2.4} />
            </div>
            <span className="text-[18px] font-bold tracking-tight text-white">Expenso</span>
          </div>
          <button
            onClick={onClose}
            className="md:hidden rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-all ${
                  isActive
                    ? 'sidebar-nav-active bg-white/[0.08] text-white'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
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
          <p className="text-[10px] text-slate-500">Expenso v1.0.0</p>
        </div>
      </aside>
    </>
  );
};
