import 'package:flutter/material.dart';

import 'demo_common.dart';
import 'demo_store.dart';

class DemoNotificationsScreen extends StatelessWidget {
  const DemoNotificationsScreen({
    super.key,
    required this.store,
    required this.role,
  });
  final DemoStore store;
  final DemoRole role;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Demo notifications')),
    body: ListenableBuilder(
      listenable: store,
      builder: (context, _) => ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const DemoNotice(),
          const Text('Sample updates only; no notifications are sent.'),
          if (store.notifications[role]!.isEmpty)
            const Text('No sample notifications.'),
          for (final notification in store.notifications[role]!)
            Card(
              child: ListTile(
                title: Text(notification.message),
                subtitle: Text(notification.read ? 'Read locally' : 'Unread'),
                trailing: notification.read
                    ? null
                    : TextButton(
                        onPressed: () =>
                            store.markDemoNotificationRead(notification),
                        child: const Text('Mark read'),
                      ),
              ),
            ),
        ],
      ),
    ),
  );
}
