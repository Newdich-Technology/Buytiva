import 'package:buytiva_mobile/features/admin/procurer_applications_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'procurer_applications_test_support.dart';

void main() {
  testWidgets('shows pending applications, then details and history', (
    tester,
  ) async {
    final repository = FakeApplicationsRepository();
    await tester.pumpWidget(
      MaterialApp(
        home: ProcurerApplicationsScreen(
          repository: repository,
          sessionLoader: authorizedSession,
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Ada Okafor'), findsOneWidget);
    expect(find.text('Bola Adebayo'), findsNothing);
    await tester.tap(find.text('All'));
    await tester.pumpAndSettle();
    expect(find.text('Bola Adebayo'), findsOneWidget);

    await tester.tap(find.text('Ada Okafor'));
    await tester.pumpAndSettle();
    expect(find.text('Identity: Pending'), findsOneWidget);
    expect(find.text('Application history'), findsOneWidget);
    expect(find.text('UNDER_REVIEW'), findsWidgets);
    expect(
      find.text('Sensitive review actions require recent MFA verification.'),
      findsOneWidget,
    );
  });

  testWidgets(
    'submits a confirmed information request and displays API failures',
    (tester) async {
      final repository = FakeApplicationsRepository();
      await tester.pumpWidget(
        MaterialApp(
          home: ProcurerApplicationsScreen(
            repository: repository,
            sessionLoader: authorizedSession,
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Ada Okafor'));
      await tester.pumpAndSettle();
      await tester.enterText(
        find.widgetWithText(TextField, 'Reason (at least 8 characters)'),
        'Please send a current license.',
      );
      tester.testTextInput.hide();
      await tester.pumpAndSettle();
      await tester.drag(find.byType(ListView).last, const Offset(0, -300));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Request additional information'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Confirm'));
      await tester.pumpAndSettle();
      expect(repository.requestedReason, 'Please send a current license.');
      await tester.drag(find.byType(ListView).last, const Offset(0, 600));
      await tester.pumpAndSettle();
      expect(find.text('Additional information requested.'), findsOneWidget);
    },
  );

  testWidgets(
    'shows permission API failures instead of fabricated applications',
    (tester) async {
      final repository = FakeApplicationsRepository()..denied = true;
      await tester.pumpWidget(
        MaterialApp(
          home: ProcurerApplicationsScreen(
            repository: repository,
            sessionLoader: authorizedSession,
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Review permission required.'), findsOneWidget);
      expect(find.text('Ada Okafor'), findsNothing);
    },
  );
}
