import 'package:buytiva_mobile/demo/demo_app.dart';
import 'package:buytiva_mobile/demo/demo_dashboard.dart';
import 'package:buytiva_mobile/demo/demo_store.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('role selector fills credentials and routes to that role', (
    tester,
  ) async {
    await tester.pumpWidget(const DemoApp());
    await tester.tap(find.byType(DropdownButtonFormField<DemoRole>));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Procurer').last);
    await tester.pumpAndSettle();
    final fields = tester
        .widgetList<TextField>(find.byType(TextField))
        .toList();
    expect(fields[0].controller!.text, 'procurer@demo.buytiva.test');
    expect(fields[1].controller!.text, DemoStore.password);
    await tester.ensureVisible(find.text('Sign in to demo'));
    await tester.tap(find.text('Sign in to demo'));
    await tester.pumpAndSettle();
    expect(find.text('Procurer dashboard'), findsOneWidget);
  });

  for (final role in DemoRole.values) {
    testWidgets('${role.label} sees appropriate account navigation', (
      tester,
    ) async {
      final store = DemoStore()
        ..signInDemoUser('${role.name}@demo.buytiva.test', DemoStore.password);
      await tester.pumpWidget(MaterialApp(home: DemoDashboard(store: store)));
      await tester.scrollUntilVisible(find.text('Reset demo data'), 250);
      expect(
        find.text(role == DemoRole.customer ? 'Profile & address' : 'Profile'),
        findsOneWidget,
      );
      expect(
        find.text('Coverage & availability'),
        role == DemoRole.procurer ? findsOneWidget : findsNothing,
      );
      expect(
        find.text('Notifications'),
        role == DemoRole.superadmin ? findsNothing : findsOneWidget,
      );
      await tester.pumpWidget(const SizedBox());
      store.dispose();
    });
  }

  testWidgets('customer edits address and marks notification read locally', (
    tester,
  ) async {
    final store = DemoStore()
      ..signInDemoUser('customer@demo.buytiva.test', DemoStore.password);
    await tester.pumpWidget(MaterialApp(home: DemoDashboard(store: store)));
    await tester.scrollUntilVisible(find.text('Profile & address'), 200);
    await tester.ensureVisible(find.text('Profile & address'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Profile & address'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Edit address'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), '8 Sample Avenue, Yaba');
    await tester.tap(find.text('Save locally'));
    await tester.pumpAndSettle();
    expect(store.profiles[DemoRole.customer]!.address, '8 Sample Avenue, Yaba');
    await tester.pageBack();
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Notifications'));
    await tester.tap(find.text('Notifications'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Mark read').first);
    await tester.pumpAndSettle();
    expect(store.notifications[DemoRole.customer]!.first.read, isTrue);
    expect(find.text('Read locally'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    store.dispose();
  });

  testWidgets('procurer changes local availability and adds an area', (
    tester,
  ) async {
    final store = DemoStore()
      ..signInDemoUser('procurer@demo.buytiva.test', DemoStore.password);
    await tester.pumpWidget(MaterialApp(home: DemoDashboard(store: store)));
    await tester.scrollUntilVisible(find.text('Coverage & availability'), 200);
    await tester.tap(find.text('Coverage & availability'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Taking sample requests'));
    await tester.pumpAndSettle();
    expect(store.procurerAvailable, isFalse);
    await tester.ensureVisible(find.text('Add sample area'));
    await tester.tap(find.text('Add sample area'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'Surulere, Lagos');
    await tester.tap(find.text('Save locally'));
    await tester.pumpAndSettle();
    expect(store.serviceAreas.last.name, 'Surulere, Lagos');
    expect(store.serviceAreas.last.active, isTrue);
    store.resetDemoData();
    expect(store.procurerAvailable, isTrue);
    expect(store.serviceAreas.length, 2);
    await tester.pumpWidget(const SizedBox());
    store.dispose();
  });

  test('reset restores profiles, areas and per-role notifications', () {
    final store = DemoStore();
    store.updateDemoProfileName(DemoRole.admin, 'Sample Admin');
    store.updateDemoProfilePhone(DemoRole.admin, '000');
    store.updateDemoCustomerAddress('Changed');
    store.markDemoNotificationRead(
      store.notifications[DemoRole.customer]!.first,
    );
    store.setDemoServiceAreaActive(store.serviceAreas.first, false);
    store.resetDemoData();
    expect(store.profiles[DemoRole.admin]!.name, 'Zara Musa');
    expect(
      store.profiles[DemoRole.customer]!.address,
      '12 Demo Crescent, Ikeja, Lagos',
    );
    expect(store.notifications[DemoRole.customer]!.first.read, isFalse);
    expect(store.serviceAreas.first.active, isTrue);
    store.dispose();
  });
}
