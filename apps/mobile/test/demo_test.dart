import 'package:buytiva_mobile/demo/demo_app.dart';
import 'package:buytiva_mobile/demo/demo_dashboard.dart';
import 'package:buytiva_mobile/demo/demo_store.dart';
import 'package:buytiva_mobile/main.dart' as entry;
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('entry point selects demo only with compile-time flag', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues({});
    await entry.main();
    await tester.pumpAndSettle();
    if (entry.demoModeEnabled) {
      expect(find.text('Offline simulation'), findsOneWidget);
    } else {
      expect(find.text('Offline simulation'), findsNothing);
      expect(find.text('Anything you need, in one list.'), findsOneWidget);
    }
  });

  test('demo credentials and local mutations reset to seed data', () {
    final store = DemoStore();
    expect(
      store.signInDemoUser('customer@demo.buytiva.test', 'wrong'),
      isFalse,
    );
    expect(
      store.signInDemoUser('real@example.com', DemoStore.password),
      isFalse,
    );
    expect(
      store.signInDemoUser('customer@demo.buytiva.test', DemoStore.password),
      isTrue,
    );
    store.createShoppingList('Market');
    final list = store.shoppingLists.last;
    store.renameShoppingList(list, 'Weekend');
    store.addShoppingListItem(list, 'Apples · 3');
    expect(list.title, 'Weekend');
    expect(list.items, ['Apples · 3']);
    store.removeShoppingListItem(list, 0);
    expect(list.items, isEmpty);
    store.setOrderStatus(store.orders.first, 'Ready for delivery');
    store.addDemoMessage('Hello');
    store.addDemoMessage('Help', support: true);
    store.setApplicationStatus('Marked for follow-up');
    store.setStaffAccess(false);
    store.resetDemoData();
    expect(store.shoppingLists.length, 2);
    expect(store.orders.first.status, 'Being prepared');
    expect(store.messages.length, 2);
    expect(store.supportMessages.length, 1);
    expect(store.applicationStatus, 'Awaiting review');
    expect(store.staffAccessEnabled, isTrue);
    store.dispose();
  });

  for (final role in DemoRole.values) {
    testWidgets('${role.label} credentials open their own dashboard', (
      tester,
    ) async {
      await tester.pumpWidget(const DemoApp());
      await tester.enterText(
        find.byType(TextField).first,
        '${role.name}@demo.buytiva.test',
      );
      await tester.enterText(find.byType(TextField).last, DemoStore.password);
      await tester.ensureVisible(find.text('Sign in to demo'));
      await tester.tap(find.text('Sign in to demo'));
      await tester.pumpAndSettle();
      expect(find.text('${role.label} dashboard'), findsOneWidget);
      expect(
        find.text('Shopping lists'),
        role == DemoRole.customer ? findsOneWidget : findsNothing,
      );
      expect(
        find.text('Simulated application review'),
        role == DemoRole.admin || role == DemoRole.superadmin
            ? findsOneWidget
            : findsNothing,
      );
    });
  }

  testWidgets('customer creates and edits a list locally', (tester) async {
    final store = DemoStore()
      ..signInDemoUser('customer@demo.buytiva.test', DemoStore.password);
    await tester.pumpWidget(MaterialApp(home: DemoDashboard(store: store)));
    await tester.tap(find.text('Shopping lists'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('New list'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'Weekend market');
    await tester.tap(find.text('Save locally'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Weekend market'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Add item'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'Apples · 3');
    await tester.tap(find.text('Save locally'));
    await tester.pumpAndSettle();
    expect(find.text('Apples · 3'), findsOneWidget);
    expect(store.shoppingLists.last.items, ['Apples · 3']);
    await tester.pumpWidget(const SizedBox());
    store.dispose();
  });
}
