import 'package:flutter/material.dart';
import '../core/constants/app_colors.dart';
import 'router.dart';

class ExpensoApp extends StatelessWidget {
  const ExpensoApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title:        'Expenso',
      debugShowCheckedModeBanner: false,
      routerConfig: router,
      theme: ThemeData(
        useMaterial3:  true,
        colorScheme:   ColorScheme.fromSeed(seedColor: AppColors.primary),
        appBarTheme:   const AppBarTheme(elevation: 0),
        cardTheme:     const CardThemeData(elevation: 2),
      ),
      darkTheme: ThemeData(
        useMaterial3: true,
        colorScheme:  ColorScheme.fromSeed(seedColor: AppColors.primary, brightness: Brightness.dark),
      ),
      themeMode: ThemeMode.system,
    );
  }
}
