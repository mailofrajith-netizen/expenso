import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

const pageTitles: Record<string, string> = {
  '/dashboard':   'Dashboard',
  '/expenses':    'Expenses',
  '/expenses/new': 'Add Expense',
  '/income':      'Income',
  '/income/new':  'Add Income',
  '/savings':     'Savings',
  '/savings/new': 'Add Saving',
  '/debts':       'Debts & EMIs',
  '/debts/new':   'Add Debt',
  '/reports':     'Reports',
  '/budgets':     'Budgets',
  '/gpay-import': 'Bank Statement Import',
  '/profile':     'Profile',
  '/settings':    'Theme & Colors',
};

const getTitle = (pathname: string): string => {
  if (pageTitles[pathname]) return pageTitles[pathname];
  if (pathname.includes('/expenses/') && pathname.includes('/edit')) return 'Edit Expense';
  if (pathname.includes('/income/')   && pathname.includes('/edit')) return 'Edit Income';
  if (pathname.includes('/savings/')  && pathname.includes('/edit')) return 'Edit Saving';
  if (pathname.includes('/debts/')    && pathname.includes('/edit')) return 'Edit Debt';
  return 'Expenso';
};

export const Layout = () => {
  const location = useLocation();
  const title = getTitle(location.pathname);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <Header title={title} onMenuToggle={() => setSidebarOpen((prev) => !prev)} />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
