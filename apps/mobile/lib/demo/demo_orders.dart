import 'package:flutter/material.dart';
import 'package:phosphor_flutter/phosphor_flutter.dart';

import 'demo_common.dart';
import 'demo_store.dart';

class DemoOrdersScreen extends StatelessWidget {
  const DemoOrdersScreen({super.key, required this.store});
  final DemoStore store;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Demo orders')),
    body: ListenableBuilder(
      listenable: store,
      builder: (context, _) => ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const DemoNotice(),
          for (final order in store.orders)
            Card(
              child: ListTile(
                title: Text(order.title),
                subtitle: Text('${order.reference} · ${order.status}'),
                trailing: const PhosphorIcon(PhosphorIcons.regular.caretRight),
                onTap: () => Navigator.push(
                  context,
                  MaterialPageRoute<void>(
                    builder: (_) =>
                        DemoOrderDetailScreen(store: store, order: order),
                  ),
                ),
              ),
            ),
        ],
      ),
    ),
  );
}

class DemoOrderDetailScreen extends StatelessWidget {
  const DemoOrderDetailScreen({
    super.key,
    required this.store,
    required this.order,
  });
  final DemoStore store;
  final DemoOrder order;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Demo order details')),
    body: ListenableBuilder(
      listenable: store,
      builder: (context, _) => ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const DemoNotice(),
          Text(order.title, style: Theme.of(context).textTheme.headlineSmall),
          Text(order.reference),
          const SizedBox(height: 12),
          Text(order.description),
          const SizedBox(height: 12),
          Text('Simulated status: ${order.status}'),
          if (store.role == DemoRole.procurer) ...[
            const SizedBox(height: 16),
            const Text('Change local status (no real fulfilment):'),
            for (final status in [
              'Awaiting review',
              'Being prepared',
              'Ready for delivery',
            ])
              ListTile(
                title: Text(status),
                selected: status == order.status,
                trailing: status == order.status
                    ? const PhosphorIcon(
                        PhosphorIcons.fill.checkCircle,
                        semanticLabel: 'Current status',
                      )
                    : null,
                onTap: () => store.setOrderStatus(order, status),
              ),
          ],
        ],
      ),
    ),
  );
}
