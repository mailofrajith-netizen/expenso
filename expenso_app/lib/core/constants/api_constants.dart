class ApiConstants {
  static const String baseUrl = 'https://api.expenso.com/api/v1';

  static const String register = '/auth/register';
  static const String login    = '/auth/login';
  static const String logout   = '/auth/logout';

  static const String profile = '/user/profile';

  static const String categories = '/categories';
  static String categoryById(int id)   => '/categories/$id';
  static String categoryToggle(int id) => '/categories/$id/toggle';

  static const String expenses = '/expenses';
  static String expenseById(int id) => '/expenses/$id';

  static const String dashboard = '/dashboard';

  static const String reports       = '/reports';
  static const String reportsExport = '/reports/export';

  static const String adminExpenses  = '/admin/expenses';
  static const String adminUsers     = '/admin/users';
  static const String adminAnalytics = '/admin/analytics';
}
