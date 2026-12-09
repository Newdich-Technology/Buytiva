import 'package:flutter/material.dart';

import 'demo_common.dart';
import 'demo_store.dart';

class DemoProfileScreen extends StatelessWidget {
  const DemoProfileScreen({super.key, required this.store, required this.role});
  final DemoStore store;
  final DemoRole role;

  Future<void> editDemoName(BuildContext context) async {
    final name = await askForDemoText(
      context,
      title: 'Edit demo name',
      label: 'Display name',
      initialValue: store.profiles[role]!.name,
    );
    if (name != null) store.updateDemoProfileName(role, name);
  }

  Future<void> editDemoPhone(BuildContext context) async {
    final phone = await askForDemoText(
      context,
      title: 'Edit demo phone',
      label: 'Phone',
      initialValue: store.profiles[role]!.phone,
    );
    if (phone != null) store.updateDemoProfilePhone(role, phone);
  }

  Future<void> editDemoAddress(BuildContext context) async {
    final address = await askForDemoText(
      context,
      title: 'Edit demo address',
      label: 'Delivery address',
      initialValue: store.profiles[DemoRole.customer]!.address,
    );
    if (address != null) store.updateDemoCustomerAddress(address);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Demo profile')),
    body: ListenableBuilder(
      listenable: store,
      builder: (context, _) {
        final profile = store.profiles[role]!;
        return ListView(
          padding: const EdgeInsets.all(20),
          children: [
            const DemoNotice(),
            const Text('Fictional details saved in memory only.'),
            ListTile(
              title: const Text('Name'),
              subtitle: Text(profile.name),
              trailing: TextButton(
                onPressed: () => editDemoName(context),
                child: const Text('Edit name'),
              ),
            ),
            ListTile(
              title: const Text('Phone'),
              subtitle: Text(profile.phone),
              trailing: TextButton(
                onPressed: () => editDemoPhone(context),
                child: const Text('Edit phone'),
              ),
            ),
            if (role == DemoRole.customer)
              ListTile(
                title: const Text('Delivery address'),
                subtitle: Text(profile.address),
                trailing: TextButton(
                  onPressed: () => editDemoAddress(context),
                  child: const Text('Edit address'),
                ),
              ),
          ],
        );
      },
    ),
  );
}
