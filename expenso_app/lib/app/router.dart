import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../core/storage/secure_storage.dart';
import '../features/auth/presentation/login_screen.dart';
import '../features/auth/presentation/register_screen.dart';
import '../features/dashboard/presentation/dashboard_screen.dart';
import '../features/expenses/data/repositories/expense_repository.dart';
import '../features/expenses/presentation/expense_form_screen.dart';
import '../features/expenses/presentation/expense_list_screen.dart';
import '../features/profile/presentation/profile_screen.dart';
import '../features/reports/presentation/reports_screen.dart';

final _rootNavigatorKey = GlobalKey<NavigatorState>();

final router = GoRouter(
  navigatorKey: _rootNavigatorKey,
  initialLocation: '/dashboard',
  redirect: (context, state) async {
    final token    = await SecureStorage.getToken();
    final loggedIn = token != null && token.isNotEmpty;
    final isAuth   = state.matchedLocation.startsWith('/login') || state.matchedLocation.startsWith('/register');

    if (!loggedIn && !isAuth) return '/login';
    if (loggedIn  &&  isAuth) return '/dashboard';
    return null;
  },
  routes: [
    GoRoute(path: '/login',    builder: (_, __) => const LoginScreen()),
    GoRoute(path: '/register', builder: (_, __) => const RegisterScreen()),
    ShellRoute(
      builder: (context, state, child) => _ScaffoldWithNav(child: child, location: state.matchedLocation),
      routes: [
        GoRoute(path: '/dashboard', builder: (_, __) => const DashboardScreen()),
        GoRoute(
          path: '/expenses',
          builder: (_, __) => const ExpenseListScreen(),
          routes: [
            GoRoute(
              path: 'add',
              builder: (_, __) => const ExpenseFormScreen(),
            ),
            GoRoute(
              path: ':id/edit',
              builder: (context, state) {
                // Expense is fetched from the provider in the form
                return const ExpenseFormScreen();
              },
            ),
          ],
        ),
        GoRoute(path: '/reports', builder: (_, __) => const ReportsScreen()),
        GoRoute(path: '/profile', builder: (_, __) => const ProfileScreen()),
      ],
    ),
  ],
);

class _ScaffoldWithNav extends StatelessWidget {
  final Widget child;
  final String location;

  const _ScaffoldWithNav({required this.child, required this.location});

  int _selectedIndex(String location) {
    if (location.startsWith('/dashboard')) return 0;
    if (location.startsWith('/expenses'))  return 1;
    if (location.startsWith('/reports'))   return 2;
    if (location.startsWith('/profile'))   return 3;
    return 0;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: child,
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex(location),
        onDestinationSelected: (index) {
          switch (index) {
            case 0: context.go('/dashboard'); break;
            case 1: context.go('/expenses');  break;
            case 2: context.go('/reports');   break;
            case 3: context.go('/profile');   break;
          }
        },
        destinations: const [
          NavigationDestination(icon: Icon(Icons.dashboard_outlined),   selectedIcon: Icon(Icons.dashboard),   label: 'Dashboard'),
          NavigationDestination(icon: Icon(Icons.receipt_long_outlined), selectedIcon: Icon(Icons.receipt_long), label: 'Expenses'),
          NavigationDestination(icon: Icon(Icons.bar_chart_outlined),   selectedIcon: Icon(Icons.bar_chart),   label: 'Reports'),
          NavigationDestination(icon: Icon(Icons.person_outline),        selectedIcon: Icon(Icons.person),       label: 'Profile'),
        ],
      ),
    );
  }
}
