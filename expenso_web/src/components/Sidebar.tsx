import { BarChart2, CheckSquare, CreditCard, FileText, HandCoins, Landmark, LayoutDashboard, Palette, Receipt, TrendingUp, Wallet, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';

// Dashboard always first; rest sorted alphabetically — Profile & Settings in header dropdown
const navItems = [
  { to: '/dashboard',   icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/bank-import', icon: Landmark,        label: 'Bank Import' },
  { to: '/budgets',     icon: Wallet,          label: 'Budgets' },
  { to: '/debts',       icon: CreditCard,      label: 'Debts & EMIs' },
  { to: '/expenses',    icon: Receipt,         label: 'Expenses' },
  { to: '/income',      icon: TrendingUp,      label: 'Income' },
  { to: '/reports',     icon: FileText,        label: 'Reports' },
  { to: '/savings',     icon: HandCoins,       label: 'Savings' },
  { to: '/tasks',       icon: CheckSquare,     label: 'Task Planner' },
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
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-full w-64 flex-shrink-0 flex-col transition-transform duration-300 ease-in-out md:relative md:z-auto md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ background: 'var(--sidebar-color, #0F7A99)' }}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/15 px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
              <BarChart2 className="h-5 w-5 text-white" />
            </div>
            <span className="text-[18px] font-bold text-white">Expenso</span>
          </div>
          <button
            onClick={onClose}
            className="md:hidden rounded-lg p-1.5 text-white/70 hover:bg-white/15 hover:text-white transition-colors"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors ${
                  isActive
                    ? 'bg-white/25 text-white'
                    : 'text-white/70 hover:bg-white/15 hover:text-white'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          ))}
        </nav>
        {/* Theme & Colors — separate glazing module */}
        <div className="px-3 pb-2">
          <NavLink
            to="/settings"
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-xl px-4 py-3 text-[13px] font-semibold transition-all ${
                isActive ? 'text-white' : 'text-white/85 hover:text-white'
              }`
            }
            style={{
              background: 'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 100%)',
              border: '1px solid rgba(255,255,255,0.28)',
              backdropFilter: 'blur(10px)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.2), 0 2px 6px rgba(0,0,0,0.15)',
            }}
          >
            <Palette className="h-4 w-4" />
            Theme &amp; Colors
          </NavLink>
        </div>

        <div className="px-5 pb-4">
          <p className="text-[10px] text-white/30">Expenso v1.0.0</p>
        </div>
      </aside>
    </>
  );
};
