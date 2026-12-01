import 'package:buytiva_mobile/features/admin/procurer_applications_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'procurer_applications_test_support.dart';

void main() {
  testWidgets('hides unexpected queue and detail exception details', (
    tester,
  ) async {
    final queueRepository = FakeApplicationsRepository()
      ..unexpectedListFailure = true;
    await tester.pumpWidget(
      MaterialApp(
        home: ProcurerApplicationsScreen(
          repository: queueRepository,
          sessionLoader: authorizedSession,
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(
      find.text('Unable to load procurer applications. Please try again.'),
      findsOneWidget,
    );
    expect(find.text('Sensitive transport internals'), findsNothing);

    final detailRepository = FakeApplicationsRepository()
      ..unexpectedDetailFailure = true;
    await tester.pumpWidget(
      MaterialApp(
        home: ProcurerApplicationsScreen(
          key: const ValueKey('detail-error'),
          repository: detailRepository,
          sessionLoader: authorizedSession,
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Ada Okafor'));
    await tester.pumpAndSettle();
    expect(
      find.text('Unable to load application details. Please try again.'),
      findsOneWidget,
    );
    expect(find.text('Sensitive transport internals'), findsNothing);
  });

  testWidgets('hides unexpected review-action exception details', (
    tester,
  ) async {
    final repository = FakeApplicationsRepository()
      ..unexpectedActionFailure = true;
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
    await tester.drag(find.byType(ListView).last, const Offset(0, 600));
    await tester.pumpAndSettle();
    expect(
      find.text('The review action could not be completed. Please try again.'),
      findsOneWidget,
    );
    expect(find.text('Sensitive transport internals'), findsNothing);
  });
}
