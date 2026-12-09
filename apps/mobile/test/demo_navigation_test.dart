import 'package:buytiva_mobile/demo/demo_dashboard.dart';
import 'package:buytiva_mobile/demo/demo_store.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('procurer changes a simulated order status', (tester) async {
    final store = DemoStore()
      ..signInDemoUser('procurer@demo.buytiva.test', DemoStore.password);
    await tester.pumpWidget(MaterialApp(home: DemoDashboard(store: store)));
    await tester.tap(find.text('Orders'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Weekly groceries'));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Ready for delivery'));
    await tester.tap(find.text('Ready for delivery'));
    await tester.pumpAndSettle();
    expect(store.orders.first.status, 'Ready for delivery');
    expect(find.text('Simulated status: Ready for delivery'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    store.dispose();
  });

  testWidgets('support messages stay in the local support conversation', (
    tester,
  ) async {
    final store = DemoStore()
      ..signInDemoUser('customer@demo.buytiva.test', DemoStore.password);
    await tester.pumpWidget(MaterialApp(home: DemoDashboard(store: store)));
    await tester.tap(find.text('Support'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'Where is my order?');
    await tester.tap(find.text('Add local message'));
    await tester.pumpAndSettle();
    expect(find.text('You: Where is my order?'), findsOneWidget);
    expect(store.supportMessages.last, 'You: Where is my order?');
    expect(store.messages.length, 2);
    await tester.pumpWidget(const SizedBox());
    store.dispose();
  });

  testWidgets('dashboard scrolls on a small screen with enlarged text', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 568);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final store = DemoStore()
      ..signInDemoUser('superadmin@demo.buytiva.test', DemoStore.password);
    await tester.pumpWidget(
      MaterialApp(
        home: MediaQuery(
          data: const MediaQueryData(textScaler: TextScaler.linear(1.5)),
          child: DemoDashboard(store: store),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(find.text('Reset demo data'), 250);
    expect(find.text('Reset demo data'), findsOneWidget);
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox());
    store.dispose();
  });
}
