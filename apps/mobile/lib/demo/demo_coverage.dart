import 'package:flutter/material.dart';
import 'package:buytiva_mobile/core/design_system/phosphor_icons.dart';

import 'demo_common.dart';
import 'demo_store.dart';

class DemoCoverageScreen extends StatelessWidget {
  const DemoCoverageScreen({super.key, required this.store});
  final DemoStore store;

  Future<void> addDemoServiceArea(BuildContext context) async {
    final area = await askForDemoText(
      context,
      title: 'Add sample service area',
      label: 'Area',
    );
    if (area != null) store.addDemoServiceArea(area);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Demo coverage')),
    body: ListenableBuilder(
      listenable: store,
      builder: (context, _) => ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const DemoNotice(),
          const Text(
            'Sample settings only. No real availability or service coverage changes.',
          ),
          SwitchListTile(
            title: const Text('Taking sample requests'),
            subtitle: Text(
              store.procurerAvailable ? 'Available in demo' : 'Paused in demo',
            ),
            value: store.procurerAvailable,
            onChanged: store.setDemoProcurerAvailability,
          ),
          Text(
            'Sample service areas',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          for (final area in store.serviceAreas)
            SwitchListTile(
              title: Text(area.name),
              subtitle: Text(area.active ? 'Active in demo' : 'Paused in demo'),
              value: area.active,
              onChanged: (active) =>
                  store.setDemoServiceAreaActive(area, active),
            ),
          FilledButton.icon(
            onPressed: () => addDemoServiceArea(context),
            icon: const Icon(PhosphorIconsRegular.plus),
            label: const Text('Add sample area'),
          ),
        ],
      ),
    ),
  );
}
