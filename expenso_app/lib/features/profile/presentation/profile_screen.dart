import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/constants/api_constants.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/network/dio_client.dart';
import '../../../core/storage/secure_storage.dart';
import '../../../features/auth/domain/auth_provider.dart';
import '../../../shared/widgets/custom_button.dart';
import '../../../shared/widgets/custom_text_field.dart';

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  final _nameCtrl        = TextEditingController();
  final _currentPassCtrl = TextEditingController();
  final _newPassCtrl     = TextEditingController();
  final _confirmPassCtrl = TextEditingController();
  String? _email;
  String? _role;
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    _loadProfile();
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _currentPassCtrl.dispose();
    _newPassCtrl.dispose();
    _confirmPassCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadProfile() async {
    try {
      final response = await DioClient.get(ApiConstants.profile);
      final data = (response.data as Map<String, dynamic>)['data'] as Map<String, dynamic>;
      setState(() {
        _nameCtrl.text = data['name'] as String;
        _email  = data['email'] as String;
        _role   = data['role']  as String;
      });
    } catch (_) {}
  }

  Future<void> _saveProfile() async {
    setState(() => _isLoading = true);
    try {
      final body = <String, dynamic>{'name': _nameCtrl.text.trim()};
      if (_newPassCtrl.text.isNotEmpty) {
        body['current_password']      = _currentPassCtrl.text;
        body['password']              = _newPassCtrl.text;
        body['password_confirmation'] = _confirmPassCtrl.text;
      }
      await DioClient.put(ApiConstants.profile, data: body);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Profile updated successfully.')),
        );
        _currentPassCtrl.clear();
        _newPassCtrl.clear();
        _confirmPassCtrl.clear();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error: $e')),
        );
      }
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _logout() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Logout'),
        content: const Text('Are you sure you want to logout?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Logout', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      await ref.read(authProvider.notifier).logout();
      if (mounted) context.go('/login');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Profile'),
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            CircleAvatar(
              radius: 40,
              backgroundColor: AppColors.primary.withOpacity(0.2),
              child: const Icon(Icons.person, size: 48, color: AppColors.primary),
            ),
            if (_email != null) ...[
              const SizedBox(height: 8),
              Text(_email!, textAlign: TextAlign.center, style: const TextStyle(color: Colors.grey)),
              if (_role != null)
                Chip(
                  label: Text(_role!.toUpperCase()),
                  backgroundColor: _role == 'admin' ? AppColors.accent.withOpacity(0.2) : AppColors.primary.withOpacity(0.1),
                ),
            ],
            const SizedBox(height: 24),
            const Text('Personal Info', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 12),
            CustomTextField(controller: _nameCtrl, label: 'Full Name'),
            const SizedBox(height: 24),
            const Text('Change Password', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 12),
            CustomTextField(controller: _currentPassCtrl, label: 'Current Password', obscureText: true),
            const SizedBox(height: 12),
            CustomTextField(controller: _newPassCtrl, label: 'New Password', obscureText: true),
            const SizedBox(height: 12),
            CustomTextField(controller: _confirmPassCtrl, label: 'Confirm New Password', obscureText: true),
            const SizedBox(height: 24),
            CustomButton(label: 'Save Changes', onPressed: _saveProfile, isLoading: _isLoading),
            const SizedBox(height: 12),
            CustomButton(
              label: 'Logout',
              onPressed: _logout,
              outlined: true,
              icon: Icons.logout,
            ),
          ],
        ),
      ),
    );
  }
}
