import 'package:flutter/material.dart';
import 'package:phosphor_flutter/phosphor_flutter.dart';

import '../../core/auth/secure_session_store.dart';
import '../auth/auth_repository.dart';
import '../../core/design_system/theme_mode_menu.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _store = const SecureSessionStore();
  Map<String, dynamic>? _session;

  @override
  void initState() {
    super.initState();
    _loadSession();
  }

  Future<void> _loadSession() async {
    final session = await _store.read();
    if (mounted) setState(() => _session = session);
  }

  Future<void> _signOut() async {
    final accessToken = _session?['accessToken'] as String?;
    if (accessToken != null) {
      await AuthRepository(store: _store).signOut(accessToken);
    }
    if (mounted) {
      Navigator.pushNamedAndRemoveUntil(context, '/login', (_) => false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = _session?['user'] as Map<String, dynamic>? ?? {};
    final roles = (user['roles'] as List<dynamic>? ?? []).cast<String>();
    final permissions = (user['permissions'] as List<dynamic>? ?? [])
        .cast<String>();
    final currentRole =
        user['currentRole'] as String? ??
        (roles.isEmpty ? 'CUSTOMER' : roles.first);
    final canReviewApplications =
        roles.contains('SUPER_ADMIN') ||
        permissions.contains('procurerApplication.review');
    final canReadApplications =
        canReviewApplications ||
        permissions.contains('procurerApplication.read');
    return Scaffold(
      appBar: AppBar(
        title: const Text('Buytiva'),
        actions: [
          const BuytivaThemeModeMenu(),
          IconButton(
            onPressed: _signOut,
            icon: const PhosphorIcon(PhosphorIcons.regular.signOut),
            tooltip: 'Sign out',
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          Text(
            'Welcome ${user['displayName'] ?? user['email'] ?? ''}',
            style: Theme.of(context).textTheme.headlineSmall,
          ),
          Text('Active role: $currentRole'),
          if (currentRole == 'PROCURER')
            const ListTile(
              title: Text('Procurer workspace'),
              subtitle: Text(
                'Application and invitation flows are connected. Profile, service-area and order screens are not yet connected; payouts are disabled.',
              ),
            ),
          if (currentRole == 'CUSTOMER')
            const ListTile(
              title: Text('Customer workspace'),
              subtitle: Text(
                'Manage shopping lists, delivery addresses, and account security.',
              ),
            ),
          if (currentRole == 'ADMIN' && canReadApplications)
            FilledButton(
              onPressed: () =>
                  Navigator.pushNamed(context, '/admin/procurer-applications'),
              child: const Text('Review procurer applications'),
            ),
          if (currentRole == 'ADMIN' && !canReadApplications)
            const ListTile(
              title: Text('Administration workspace'),
              subtitle: Text(
                'Your account does not have permission to view procurer applications.',
              ),
            ),
          if (currentRole == 'SUPER_ADMIN')
            const ListTile(
              title: Text('Super Administrator'),
              subtitle: Text(
                'Staff invitations and access controls are available. Mobile permission editing and audit-log views are not implemented.',
              ),
            ),
          if (currentRole == 'SUPER_ADMIN' && canReviewApplications)
            FilledButton(
              onPressed: () =>
                  Navigator.pushNamed(context, '/admin/procurer-applications'),
              child: const Text('Review procurer applications'),
            ),
          if (currentRole == 'SUPER_ADMIN')
            FilledButton(
              onPressed: () => Navigator.pushNamed(context, '/admin/staff'),
              child: const Text('Manage staff'),
            ),
          if (roles.contains('CUSTOMER'))
            OutlinedButton(
              onPressed: () => Navigator.pushNamed(context, '/addresses'),
              child: const Text('Delivery addresses'),
            ),
          if (currentRole == 'CUSTOMER')
            FilledButton.icon(
              onPressed: () => Navigator.pushNamed(context, '/shopping-lists'),
              icon: const PhosphorIcon(PhosphorIcons.regular.shoppingCart),
              label: const Text('Shopping lists'),
            ),
          if (roles.contains('CUSTOMER') || roles.contains('PROCURER'))
            OutlinedButton.icon(
              onPressed: () => Navigator.pushNamed(context, '/messages'),
              icon: const PhosphorIcon(PhosphorIcons.regular.chatCircle),
              label: const Text('Messages'),
            ),
          OutlinedButton.icon(
            onPressed: () => Navigator.pushNamed(context, '/security'),
            icon: const PhosphorIcon(PhosphorIcons.regular.shieldCheck),
            label: const Text('Security settings'),
          ),
        ],
      ),
    );
  }
}
