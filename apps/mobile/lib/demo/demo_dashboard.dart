import 'package:flutter/material.dart';
import 'package:phosphor_flutter/phosphor_flutter.dart';

import 'demo_common.dart';
import 'demo_conversation.dart';
import 'demo_coverage.dart';
import 'demo_notifications.dart';
import 'demo_orders.dart';
import 'demo_profile.dart';
import 'demo_shopping_lists.dart';
import 'demo_store.dart';
import '../core/design_system/theme_mode_menu.dart';

class DemoDashboard extends StatelessWidget {
  const DemoDashboard({super.key, required this.store});
  final DemoStore store;

  void openDemoScreen(BuildContext context, Widget screen) {
    Navigator.push(context, MaterialPageRoute<void>(builder: (_) => screen));
  }

  Future<void> confirmDemoReset(BuildContext context) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Reset demo data?'),
        content: const Text(
          'All local changes will be replaced with the original synthetic data.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Reset'),
          ),
        ],
      ),
    );
    if (confirmed == true) store.resetDemoData();
  }

  @override
  Widget build(BuildContext context) {
    final role = store.role!;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Buytiva · DEMO'),
        actions: [
          const BuytivaThemeModeMenu(),
          IconButton(
            tooltip: 'Sign out of demo',
            onPressed: store.signOutDemoUser,
            icon: const PhosphorIcon(PhosphorIcons.regular.signOut),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const DemoNotice(),
          Text(
            '${role.label} dashboard',
            style: Theme.of(context).textTheme.headlineSmall,
          ),
          const SizedBox(height: 8),
          Text(
            'Welcome to your simulated ${role.label.toLowerCase()} workspace.',
          ),
          const SizedBox(height: 16),
          ListTile(
            leading: const PhosphorIcon(PhosphorIcons.regular.package),
            title: const Text('Orders'),
            subtitle: Text('${store.orders.length} simulated orders'),
            trailing: const PhosphorIcon(PhosphorIcons.regular.caretRight),
            onTap: () =>
                openDemoScreen(context, DemoOrdersScreen(store: store)),
          ),
          if (role == DemoRole.customer)
            ListTile(
              leading: const PhosphorIcon(PhosphorIcons.regular.shoppingCart),
              title: const Text('Shopping lists'),
              subtitle: Text('${store.shoppingLists.length} local lists'),
              trailing: const PhosphorIcon(PhosphorIcons.regular.caretRight),
              onTap: () => openDemoScreen(
                context,
                DemoShoppingListsScreen(store: store),
              ),
            ),
          ListTile(
            leading: const PhosphorIcon(PhosphorIcons.regular.chatCircleDots),
            title: const Text('Messages'),
            subtitle: const Text('Local sample conversation'),
            trailing: const PhosphorIcon(PhosphorIcons.regular.caretRight),
            onTap: () =>
                openDemoScreen(context, DemoConversationScreen(store: store)),
          ),
          ListTile(
            leading: const PhosphorIcon(PhosphorIcons.regular.headset),
            title: const Text('Support'),
            subtitle: const Text('Local sample help desk'),
            trailing: const PhosphorIcon(PhosphorIcons.regular.caretRight),
            onTap: () => openDemoScreen(
              context,
              DemoConversationScreen(store: store, support: true),
            ),
          ),
          if (role == DemoRole.admin || role == DemoRole.superadmin)
            DemoAdminControls(store: store),
          if (role == DemoRole.procurer)
            ListTile(
              leading: const PhosphorIcon(PhosphorIcons.regular.mapTrifold),
              title: const Text('Coverage & availability'),
              subtitle: const Text('Manage sample service areas'),
              trailing: const PhosphorIcon(PhosphorIcons.regular.caretRight),
              onTap: () =>
                  openDemoScreen(context, DemoCoverageScreen(store: store)),
            ),
          if (role != DemoRole.superadmin)
            ListTile(
              leading: const PhosphorIcon(PhosphorIcons.regular.bell),
              title: const Text('Notifications'),
              subtitle: const Text('Sample updates'),
              trailing: const PhosphorIcon(PhosphorIcons.regular.caretRight),
              onTap: () => openDemoScreen(
                context,
                DemoNotificationsScreen(store: store, role: role),
              ),
            ),
          ListTile(
            leading: const PhosphorIcon(PhosphorIcons.regular.userCircle),
            title: Text(
              role == DemoRole.customer ? 'Profile & address' : 'Profile',
            ),
            subtitle: const Text('Fictional local details'),
            trailing: const PhosphorIcon(PhosphorIcons.regular.caretRight),
            onTap: () => openDemoScreen(
              context,
              DemoProfileScreen(store: store, role: role),
            ),
          ),
          const ListTile(
            leading: PhosphorIcon(PhosphorIcons.regular.lock),
            title: Text('Payments and financial actions unavailable'),
            subtitle: Text(
              'No payment, refund, payout or pricing policy is simulated.',
            ),
          ),
          OutlinedButton.icon(
            onPressed: () => confirmDemoReset(context),
            icon: const PhosphorIcon(PhosphorIcons.regular.arrowsClockwise),
            label: const Text('Reset demo data'),
          ),
        ],
      ),
    );
  }
}

class DemoAdminControls extends StatelessWidget {
  const DemoAdminControls({super.key, required this.store});
  final DemoStore store;

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: store,
    builder: (context, _) => Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Simulated application review',
          style: Theme.of(context).textTheme.titleMedium,
        ),
        Text('Amara Nwosu · ${store.applicationStatus}'),
        Wrap(
          spacing: 8,
          children: [
            OutlinedButton(
              onPressed: () =>
                  store.setApplicationStatus('Marked for follow-up'),
              child: const Text('Mark for follow-up'),
            ),
            OutlinedButton(
              onPressed: () => store.setApplicationStatus('Awaiting review'),
              child: const Text('Restore review'),
            ),
          ],
        ),
        if (store.role == DemoRole.superadmin)
          SwitchListTile(
            title: const Text('Sample staff access'),
            subtitle: const Text(
              'Presentation only · no real permissions changed',
            ),
            value: store.staffAccessEnabled,
            onChanged: store.setStaffAccess,
          ),
      ],
    ),
  );
}
