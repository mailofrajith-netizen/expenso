import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Receipt, BarChart2, User,
  Tag, Users, TrendingUp, LogOut, Wallet,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { logout } from '../../services/auth.service'
import { getUser, isAdmin as checkAdmin } from '../../lib/auth'

const userNav = [
  { to: '/dashboard',        label: 'Dashboard', icon: LayoutDashboard },
  { to: '/expenses',         label: 'Expenses',  icon: Receipt },
  { to: '/reports',          label: 'Reports',   icon: BarChart2 },
  { to: '/profile',          label: 'Profile',   icon: User },
]

const adminNav = [
  { to: '/admin/analytics',  label: 'Analytics',   icon: TrendingUp },
  { to: '/admin/expenses',   label: 'All Expenses', icon: Receipt },
  { to: '/admin/users',      label: 'Users',        icon: Users },
  { to: '/admin/categories', label: 'Categories',   icon: Tag },
]

export function Sidebar() {
  const navigate  = useNavigate()
  const user      = getUser()
  const isAdmin   = checkAdmin()

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <aside className="flex h-full w-64 flex-col bg-white border-r border-gray-200">
      <div className="flex items-center gap-2 px-6 py-5 border-b border-gray-100">
        <Wallet className="h-7 w-7 text-primary-600" />
        <span className="text-xl font-bold text-primary-700">Expenso</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {userNav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to} to={to}
            className={({ isActive }) => cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary-50 text-primary-700'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}

        {isAdmin && (
          <>
            <div className="my-3 border-t border-gray-100" />
            <p className="px-3 text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">Admin</p>
            {adminNav.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to} to={to}
                className={({ isActive }) => cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </>
        )}
      </nav>

      <div className="border-t border-gray-100 p-4">
        <div className="mb-3 flex items-center gap-2 px-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-primary-700 text-sm font-bold">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-gray-900">{user?.name}</p>
            <p className="truncate text-xs text-gray-500">{user?.role}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors">
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </aside>
  )
}
