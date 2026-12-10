import 'package:flutter/material.dart';

import '../app/app_theme.dart';
import '../core/design_system/theme_mode_controller.dart';
import '../core/design_system/theme_mode_menu.dart';
import 'demo_dashboard.dart';
import 'demo_store.dart';

class DemoApp extends StatefulWidget {
  const DemoApp({super.key});

  @override
  State<DemoApp> createState() => _DemoAppState();
}

class _DemoAppState extends State<DemoApp> {
  final DemoStore store = DemoStore();

  @override
  void dispose() {
    store.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) =>
      ValueListenableBuilder<ThemeMode>(
        valueListenable: BuytivaThemeModeController.mode,
        builder: (context, themeMode, _) => MaterialApp(
          title: 'Buytiva Demo',
          theme: buildBuytivaTheme(),
          darkTheme: buildBuytivaDarkTheme(),
          themeMode: themeMode,
          home: ListenableBuilder(
            listenable: store,
            builder: (context, _) => store.role == null
                ? DemoLoginScreen(store: store)
                : DemoDashboard(store: store),
          ),
        ),
      );
}

class DemoLoginScreen extends StatefulWidget {
  const DemoLoginScreen({super.key, required this.store});
  final DemoStore store;

  @override
  State<DemoLoginScreen> createState() => _DemoLoginScreenState();
}

class _DemoLoginScreenState extends State<DemoLoginScreen> {
  final email = TextEditingController();
  final password = TextEditingController();
  String? error;
  DemoRole? selectedRole;

  @override
  void dispose() {
    email.dispose();
    password.dispose();
    super.dispose();
  }

  void signInDemoUser() {
    if (!widget.store.signInDemoUser(email.text, password.text)) {
      setState(() => error = 'Invalid demo credentials. See the demo README.');
    }
  }

  void selectDemoRole(DemoRole? role) {
    if (role == null) return;
    setState(() {
      selectedRole = role;
      email.text = '${role.name}@demo.buytiva.test';
      password.text = DemoStore.password;
      error = null;
    });
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Buytiva · DEMO'),
      actions: const [BuytivaThemeModeMenu()],
    ),
    body: Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 520),
        child: ListView(
          padding: const EdgeInsets.all(24),
          shrinkWrap: true,
          children: [
            Text(
              'Offline simulation',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 12),
            const Text(
              'Fictitious accounts and data only. No network, real accounts or payments. Changes are temporary.',
            ),
            const SizedBox(height: 24),
            DropdownButtonFormField<DemoRole>(
              initialValue: selectedRole,
              decoration: const InputDecoration(
                labelText: 'Choose a demo role',
              ),
              items: [
                for (final role in DemoRole.values)
                  DropdownMenuItem(value: role, child: Text(role.label)),
              ],
              onChanged: selectDemoRole,
            ),
            const SizedBox(height: 12),
            TextField(
              controller: email,
              keyboardType: TextInputType.emailAddress,
              autofillHints: const [AutofillHints.username],
              decoration: const InputDecoration(labelText: 'Demo email'),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: password,
              obscureText: true,
              onSubmitted: (_) => signInDemoUser(),
              decoration: const InputDecoration(labelText: 'Demo password'),
            ),
            if (error != null)
              Semantics(
                liveRegion: true,
                child: Text(
                  error!,
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                ),
              ),
            const SizedBox(height: 24),
            FilledButton(
              onPressed: signInDemoUser,
              child: const Text('Sign in to demo'),
            ),
          ],
        ),
      ),
    ),
  );
}
