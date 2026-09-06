import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'app/app.dart';
import 'core/network/dio_client.dart';
import 'app/router.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  DioClient.initialize(() => router.go('/login'));
  runApp(const ProviderScope(child: ExpensoApp()));
}
