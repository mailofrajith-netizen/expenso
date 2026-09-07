export type UserRole = 'super_admin' | 'admin' | 'user';
export type FamilyStatus = 'pending' | 'approved' | 'rejected';

export interface Family {
  id: number;
  name: string;
  status: FamilyStatus;
  rejection_reason?: string | null;
  member_count?: number;
  admin?: { name: string; email: string } | null;
  created_at?: string;
}

export interface FamilyMember {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  family_id: number;
  created_at?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  family_id?: number | null;
  email_verified_at?: string | null;
  family?: { id: number; name: string; status: FamilyStatus } | null;
}

export interface RegisterFamilyCredentials {
  family_name: string;
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface Category {
  id: number;
  name: string;
  icon: string;
  color: string;
  is_active: boolean;
  budget_limit?: string | null;
  budget_warning?: string | null;
  budget_period?: string | null;
}

export type PaymentMethod = 'cash' | 'upi' | 'card' | 'bank_transfer';

export interface Expense {
  id: number;
  amount: number | string;
  category_id?: number;
  category: Category;
  notes: string | null;
  payment_method: PaymentMethod;
  expense_date: string;
  user?: User;
  user_id?: number;
  created_at?: string;
  updated_at?: string;
}

export interface CategoryTotal {
  category_id: number;
  category_name: string;
  category_color: string;
  category_icon: string;
  total: string;
  percentage: number;
}

export type IncomeType = 'salary' | 'freelance' | 'business' | 'investment' | 'rental' | 'bonus' | 'gift' | 'other';

export interface Income {
  id: number;
  user_id: number;
  source: string;
  income_type: IncomeType;
  amount: number | string;
  notes: string | null;
  income_date: string;
  is_recurring: boolean;
  user?: User;
  created_at?: string;
  updated_at?: string;
}

export interface IncomeFormData {
  source: string;
  amount: number;
  income_type: IncomeType;
  income_date: string;
  notes?: string;
  is_recurring: boolean;
}

export interface IncomeFilters {
  income_type?: IncomeType | string;
  date_from?: string;
  date_to?: string;
  search?: string;
  page?: number;
}

export interface AdminIncomeFilters {
  income_type?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
  page?: number;
}

export interface MonthlyGraph {
  month: string;
  expense: number;
  income: number;
  savings: number;
}

export type SavingType = 'fd' | 'rd' | 'savings_account' | 'ppf' | 'mutual_fund' | 'gold_etf' | 'stocks' | 'other';

export interface Saving {
  id: number;
  user_id: number;
  type: SavingType;
  description: string;
  amount: number | string;
  notes: string | null;
  date: string;
  is_recurring: boolean;
  is_lumpsum: boolean;
  created_at?: string;
}

export interface SavingFormData {
  saving_category_id?: number;
  type?:               SavingType;
  amount:              number;
  date?:               string;
  description?:        string;
  notes?:              string;
  is_recurring:        boolean;
  is_lumpsum?:         boolean;
}

export interface LumpsumFormData {
  type:        SavingType;
  amount:      number;
  description: string;
  date:        string;
  notes?:      string;
}

export interface SavingFilters {
  type?: SavingType | string;
  date_from?: string;
  date_to?: string;
  search?: string;
  is_lumpsum?: boolean;
  page?: number;
}

export interface DebtSummary {
  id: number;
  name: string;
  lender: string | null;
  monthly_emi: string;
  total_emis: number;
  paid_emis: number;
  remaining_emis: number;
  remaining_amount: string;
  completion_percentage: number;
  start_date: string;
  notes: string | null;
  is_active: boolean;
  emi_debit_day?: number | null;
  expense_category_id?: number | null;
  last_emi_recorded_date?: string | null;
}

export interface DebtFormData {
  name: string;
  lender?: string;
  monthly_emi: number;
  total_emis: number;
  paid_emis?: number;
  start_date: string;
  notes?: string;
  is_active?: boolean;
  emi_debit_day?: number;
  expense_category_id?: number;
}

export interface EmiAlert {
  id: number;
  name: string;
  monthly_emi: string;
  emi_debit_day: number;
  remaining_emis: number;
  last_emi_recorded_date: string | null;
}

export interface BudgetStatus {
  category_id: number;
  category_name: string;
  category_icon: string;
  category_color: string;
  period: string;
  limit: number;
  warning: number;
  spent: number;
  remaining: number;
  percentage: number;
  status: 'ok' | 'warning' | 'exceeded';
}

export interface BudgetFormData {
  category_id: number;
  budget_limit: number;
  budget_warning: number;
  budget_period: 'weekly' | 'monthly' | 'yearly';
}

export interface BudgetAlert {
  status: 'warning' | 'exceeded';
  category_name: string;
  spent: string;
  limit: string;
  warning: string;
  remaining: string;
  period: string;
}

export interface SavingsGroupTotals {
  /** Contributed this month. */
  monthly: string;
  /** All-time invested — recurring entries counted amount × months active. */
  total:   string;
  count:   number;
}

/** Savings grouped for the dashboard card. SIP folds in mutual funds. */
export interface SavingsBreakdown {
  sip:       SavingsGroupTotals;
  rd:        SavingsGroupTotals;
  fd:        SavingsGroupTotals;
  insurance: SavingsGroupTotals;
}

export interface DashboardData {
  today_total: string;
  this_week_total: string;
  this_month_total: string;
  family_month_total: string;
  this_month_income: string;
  net_balance: string;
  /** Income − (expenses + EMIs debited so far + savings) for the current month. */
  monthly_balance: string;
  /** EMI that has actually left the account this month (debit day passed). */
  month_emi_debited: string;
  all_time_income: string;
  all_time_expenses: string;
  all_time_balance: string;
  budget_statuses: BudgetStatus[];
  budget_alerts_count: number;
  category_totals: CategoryTotal[];
  payment_method_totals: Record<string, string>;
  recent_expenses: Expense[];
  income_by_type: { income_type: string; total: string; count: number }[];
  monthly_trend: MonthlyGraph[];
  period: { month: number; year: number; label: string };
  this_month_savings: string;
  all_time_savings: string;
  savings_breakdown?:        SavingsBreakdown;
  family_savings_breakdown?: SavingsBreakdown;
  active_debts: DebtSummary[];
  total_debt: string;
  monthly_emi_total: string;
  category_trend: { category_id: number; category_name: string; color: string; data: { month: string; total: number }[] }[];
  family_month_income?:     string;
  family_net_balance?:      string;
  /** Family equivalent of monthly_balance — income − (expenses + EMIs debited + savings). */
  family_monthly_balance?:   string;
  family_month_emi_debited?: string;
  family_net_worth?:        string;
  family_month_savings?:    string;
  family_all_time_savings?: string;
  family_monthly_emi?:      string;
  financial_health?: {
    income_used_pct:    number;
    income_alert:       boolean;
    networth_alert:     boolean;
    remaining_balance:  string;
    remaining_budget:   string;
    upcoming_emi_total: string;
    safety_threshold:   string;
    family_net_worth:   string;
    total_budget_sum:   string;
  } | null;
}

export interface ReportFilters {
  period?: 'daily' | 'weekly' | 'monthly' | 'custom';
  date_from?: string;
  date_to?: string;
  category_id?: number | string;
}

export interface ReportSummary {
  total_amount: string;
  total_count: number;
  date_from: string;
  date_to: string;
  average_per_day: string;
}

export interface ReportData {
  summary: ReportSummary;
  breakdown_by_category: {
    category_id: number;
    category_name: string;
    total: string;
    count: number;
    percentage: number;
  }[];
  breakdown_by_payment_method: Record<string, { total: string; count: number }>;
  expenses: Expense[];
}

export interface AdminAnalytics {
  period: { month: number; year: number; label: string };
  totals: {
    total_expenses_amount: string;
    total_expenses_count: number;
    total_users: number;
    active_users_this_month: number;
  };
  top_categories: {
    category_id: number;
    category_name: string;
    total: string;
    count: number;
    percentage: number;
  }[];
  top_spenders: {
    user_id: number;
    name: string;
    total: string;
    count: number;
  }[];
  daily_trend: { date: string; total: string; count: number }[];
  payment_method_breakdown: Record<string, { total: string; count: number }>;
}

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'pending' | 'in_progress' | 'completed';

export interface Task {
  id: number;
  user_id: number;
  title: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface TaskFormData {
  title: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_date?: string;
  notes?: string;
}

export interface TaskFilters {
  status?: TaskStatus | string;
  priority?: TaskPriority | string;
  due_date_from?: string;
  due_date_to?: string;
  search?: string;
  page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface ExpenseFilters {
  category_id?: number | string;
  payment_method?: PaymentMethod | string;
  date_from?: string;
  date_to?: string;
  search?: string;
  page?: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface CategoryFormData {
  name: string;
  icon: string;
  color: string;
}

export interface ExpenseFormData {
  amount: number;
  category_id: number;
  notes: string;
  payment_method: PaymentMethod;
  expense_date: string;
}

export interface AppSettings {
  sidebar_color:       string;
  header_color:        string;
  card_networth_color: string;
  card_income_color:   string;
  card_expenses_color: string;
  card_balance_color:  string;
  card_savings_color:  string;
  card_emi_color:      string;
  card_budget_color:   string;
}
