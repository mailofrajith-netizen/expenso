import { BarChart2, ChevronDown, HandCoins, Layers, LayoutDashboard, Palette, Receipt, Tag, TrendingUp, UserCheck, Users, Wallet, X } from 'lucide-react';
import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

const CATEGORY_SUBS = [
  { to: '/admin/categories',        icon: Tag,       label: 'Expense Categories' },
  { to: '/admin/saving-categories', icon: HandCoins, label: 'Savings Categories' },
];

// Dashboard always first; rest sorted alphabetically
const adminNavItems = [
  { to: '/admin',                   icon: LayoutDashboard, label: 'Dashboard',      end: true },
  { to: '/admin/budgets',           icon: Wallet,          label: 'Budgets' },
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
  const location = useLocation();

  // Auto-expand if any category sub-route is active
  const categoryActive  = CATEGORY_SUBS.some((s) => location.pathname.startsWith(s.to));
  const [catOpen, setCatOpen] = useState(categoryActive);

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={onClose} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-full w-64 flex-shrink-0 flex-col transition-transform duration-300 ease-in-out md:relative md:z-auto md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ background: 'var(--sidebar-color, #0F7A99)' }}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between border-b border-white/15 px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
              <BarChart2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-[18px] font-bold text-white">Expenso</span>
              <span className="ml-2 rounded bg-white/20 px-1.5 py-0.5 text-xs font-medium text-white">Admin</span>
            </div>
          </div>
          <button onClick={onClose} className="md:hidden rounded-lg p-1.5 text-white/70 hover:bg-white/15 hover:text-white transition-colors" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1 overflow-y-auto p-4">

          {/* Dashboard (first) */}
          <NavLink
            to="/admin"
            end
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors ${
                isActive ? 'bg-white/25 text-white' : 'text-white/70 hover:bg-white/15 hover:text-white'
              }`
            }
          >
            <LayoutDashboard className="h-5 w-5" />
            Dashboard
          </NavLink>

          {/* Categories — collapsible group */}
          <div>
            <button
              onClick={() => setCatOpen((v) => !v)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors ${
                categoryActive ? 'bg-white/25 text-white' : 'text-white/70 hover:bg-white/15 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Layers className="h-5 w-5" />
                Categories
              </span>
              <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${catOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Sub-items */}
            {catOpen && (
              <div className="mt-1 ml-4 space-y-0.5 border-l border-white/15 pl-3">
                {CATEGORY_SUBS.map(({ to, icon: Icon, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-[14px] font-medium transition-colors ${
                        isActive ? 'bg-white/25 text-white' : 'text-white/60 hover:bg-white/15 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </NavLink>
                ))}
              </div>
            )}
          </div>

          {/* Remaining nav items */}
          {adminNavItems.slice(1).map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors ${
                  isActive ? 'bg-white/25 text-white' : 'text-white/70 hover:bg-white/15 hover:text-white'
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
            to="/admin/settings"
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
          <p className="text-[10px] text-white/30">Expenso Admin v1.0.0</p>
        </div>
      </aside>
    </>
  );
};
