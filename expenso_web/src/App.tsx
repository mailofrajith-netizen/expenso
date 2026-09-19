import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './components/AdminLayout';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SuperAdminLayout } from './components/SuperAdminLayout';
import { AuthProvider } from './contexts/AuthContext';
import { useSettings, applyTheme } from './hooks/useSettings';
import { AdminBudgetPage } from './pages/admin/AdminBudgetPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminExpensesPage } from './pages/admin/AdminExpensesPage';
import { AdminIncomePage } from './pages/admin/AdminIncomePage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminUserExpensesPage } from './pages/admin/AdminUserExpensesPage';
import { AdminSavingCategoriesPage } from './pages/admin/AdminSavingCategoriesPage';
import { FamilyMembersPage } from './pages/admin/FamilyMembersPage';
import { CheckEmailPage } from './pages/auth/CheckEmailPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { RegistrationPendingPage } from './pages/auth/RegistrationPendingPage';
import { RegistrationRejectedPage } from './pages/auth/RegistrationRejectedPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { SuperAdminDashboardPage } from './pages/super-admin/SuperAdminDashboardPage';
import { SuperAdminFamiliesPage } from './pages/super-admin/SuperAdminFamiliesPage';
import { SuperAdminUsersPage } from './pages/super-admin/SuperAdminUsersPage';
import { BudgetsPage } from './pages/user/BudgetsPage';
import { DashboardPage } from './pages/user/DashboardPage';
import { DebtFormPage } from './pages/user/DebtFormPage';
import { DebtsPage } from './pages/user/DebtsPage';
import { ExpenseFormPage } from './pages/user/ExpenseFormPage';
import { ExpensesPage } from './pages/user/ExpensesPage';
import { BankImportPage } from './pages/user/BankImportPage';
import { GPayImportPage } from './pages/user/GPayImportPage';
import { IncomeFormPage } from './pages/user/IncomeFormPage';
import { IncomePage } from './pages/user/IncomePage';
import { ProfilePage } from './pages/user/ProfilePage';
import { SettingsPage } from './pages/user/SettingsPage';
import { ReportsPage } from './pages/user/ReportsPage';
import { SavingFormPage } from './pages/user/SavingFormPage';
import { SavingsPage } from './pages/user/SavingsPage';
import { TasksPage } from './pages/user/TasksPage';

const ThemeLoader = () => {
  const { data: settings } = useSettings();
  useEffect(() => {
    if (settings) applyTheme(settings);
  }, [settings]);
  return null;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ThemeLoader />
        <Routes>
          {/* Public routes */}
          <Route path="/login"                  element={<LoginPage />} />
          <Route path="/forgot-password"        element={<ForgotPasswordPage />} />
          <Route path="/reset-password"         element={<ResetPasswordPage />} />
          <Route path="/register"               element={<RegisterPage />} />
          <Route path="/check-email"            element={<CheckEmailPage />} />
          <Route path="/registration-pending"   element={<RegistrationPendingPage />} />
          <Route path="/registration-rejected"  element={<RegistrationRejectedPage />} />

          {/* Root redirect */}
          <Route
            index
            element={
              <ProtectedRoute>
                <Navigate to="/dashboard" replace />
              </ProtectedRoute>
            }
          />

          {/* User routes */}
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="/dashboard"          element={<DashboardPage />} />
            <Route path="/expenses"           element={<ExpensesPage />} />
            <Route path="/expenses/new"       element={<ExpenseFormPage />} />
            <Route path="/expenses/:id/edit"  element={<ExpenseFormPage />} />
            <Route path="/income"             element={<IncomePage />} />
            <Route path="/income/new"         element={<IncomeFormPage />} />
            <Route path="/income/:id/edit"    element={<IncomeFormPage />} />
            <Route path="/reports"            element={<ReportsPage />} />
            <Route path="/budgets"            element={<BudgetsPage />} />
            <Route path="/savings"            element={<SavingsPage />} />
            <Route path="/savings/new"        element={<SavingFormPage />} />
            <Route path="/savings/:id/edit"   element={<SavingFormPage />} />
            <Route path="/debts"              element={<DebtsPage />} />
            <Route path="/debts/new"          element={<DebtFormPage />} />
            <Route path="/debts/:id/edit"     element={<DebtFormPage />} />
            <Route path="/gpay-import"        element={<GPayImportPage />} />
            <Route path="/bank-import"        element={<BankImportPage />} />
            <Route path="/profile"            element={<ProfilePage />} />
            <Route path="/tasks"              element={<TasksPage />} />
            <Route path="/settings"           element={<SettingsPage />} />
          </Route>

          {/* Admin routes */}
          <Route element={<ProtectedRoute requireAdmin><AdminLayout /></ProtectedRoute>}>
            <Route path="/admin"                     element={<AdminDashboardPage />} />
            <Route path="/admin/budgets"             element={<AdminBudgetPage />} />
            <Route path="/admin/categories"          element={<AdminCategoriesPage />} />
            <Route path="/admin/expenses"            element={<AdminExpensesPage />} />
            <Route path="/admin/income"              element={<AdminIncomePage />} />
            <Route path="/admin/users"               element={<AdminUsersPage />} />
            <Route path="/admin/user-expenses"       element={<AdminUserExpensesPage />} />
            <Route path="/admin/family/members"      element={<FamilyMembersPage />} />
            <Route path="/admin/saving-categories"   element={<AdminSavingCategoriesPage />} />
            <Route path="/admin/settings"            element={<AdminSettingsPage />} />
          </Route>

          {/* Super admin routes */}
          <Route element={<ProtectedRoute requireSuperAdmin><SuperAdminLayout /></ProtectedRoute>}>
            <Route path="/super-admin"          element={<SuperAdminDashboardPage />} />
            <Route path="/super-admin/families" element={<SuperAdminFamiliesPage />} />
            <Route path="/super-admin/users"    element={<SuperAdminUsersPage />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
