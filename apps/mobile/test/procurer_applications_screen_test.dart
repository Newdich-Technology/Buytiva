import 'package:buytiva_mobile/core/network/api_error.dart';
import 'package:buytiva_mobile/features/admin/procurer_applications_repository.dart';
import 'package:buytiva_mobile/features/admin/procurer_applications_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

class FakeApplicationsRepository extends ProcurerApplicationsRepository {
  final applications = [
    {
      'id': 'pending-id',
      'firstName': 'Ada',
      'lastName': 'Okafor',
      'publicReference': 'APP-001',
      'status': 'UNDER_REVIEW',
    },
    {
      'id': 'approved-id',
      'firstName': 'Bola',
      'lastName': 'Adebayo',
      'publicReference': 'APP-002',
      'status': 'APPROVED',
    },
  ];
  Map<String, dynamic> detail = {
    'id': 'pending-id',
    'firstName': 'Ada',
    'lastName': 'Okafor',
    'publicReference': 'APP-001',
    'status': 'UNDER_REVIEW',
    'submittedAt': '2026-01-02T03:04:05.000Z',
    'applicantEmail': 'ada@example.com',
    'phone': '+2348000000000',
    'proposedArea': 'Wuse',
    'proposedCity': 'Abuja',
    'proposedRegion': 'FCT',
    'proposedCountry': 'NG',
    'categories': ['Produce'],
    'experience': null,
    'emailVerifiedAt': '2026-01-02T03:04:05.000Z',
    'identityVerifiedAt': null,
    'complianceVerifiedAt': null,
    'statusHistory': [
      {
        'status': 'UNDER_REVIEW',
        'reason': null,
        'createdAt': '2026-01-02T03:04:05.000Z',
      },
    ],
  };
  bool denied = false;
  String? requestedReason;

  @override
  Future<List<Map<String, dynamic>>> listApplications(String token) async {
    if (denied) {
      throw const ApiError('Review permission required.', statusCode: 403);
    }
    return applications;
  }

  @override
  Future<Map<String, dynamic>> getApplication(String token, String id) async =>
      detail;

  @override
  Future<Map<String, dynamic>> requestApplicationInformation(
    String token,
    String id,
    String reason,
  ) async {
    requestedReason = reason;
    return {'updated': true, 'status': 'MORE_INFO_REQUIRED'};
  }
}

Future<Map<String, dynamic>> authorizedSession() async => {
  'accessToken': 'review-token',
  'user': {
    'roles': ['ADMIN'],
    'permissions': ['procurerApplication.read', 'procurerApplication.review'],
  },
};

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
