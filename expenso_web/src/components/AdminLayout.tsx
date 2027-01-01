import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AdminSidebar } from './AdminSidebar';
import { Header } from './Header';

const pageTitles: Record<string, string> = {
  '/admin':            'Dashboard',
  '/admin/categories': 'Budget Planner',
  '/admin/expenses':   'All Expenses',
  '/admin/income':     'All Income',
  '/admin/users':      'Users',
  '/admin/budgets':    'Budget Tracker',
  '/admin/saving-categories': 'Savings Categories',
};

const getTitle = (pathname: string): string => {
  return pageTitles[pathname] || 'Admin Panel';
};

export const AdminLayout = () => {
  const location = useLocation();
  const title = getTitle(location.pathname);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <Header title={title} onMenuToggle={() => setSidebarOpen((prev) => !prev)} />
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="mx-auto w-full max-w-[1400px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
