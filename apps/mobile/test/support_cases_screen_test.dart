import 'package:buytiva_mobile/features/support_cases/support_case_detail_screen.dart';
import 'package:buytiva_mobile/features/support_cases/support_case_repository.dart';
import 'package:buytiva_mobile/features/support_cases/support_cases_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

class FakeSupportCases extends SupportCaseRepository {
  Map<String, dynamic> currentUser = {
    'id': 'admin-1',
    'roles': ['ADMIN'],
    'permissions': ['support.read', 'support.case.manage'],
  };
  List<Map<String, dynamic>> rows = [];
  int listCalls = 0;
  Map<String, dynamic> detail = _caseDetails();

  @override
  Future<Map<String, dynamic>> getCurrentUser(String token) async =>
      currentUser;

  @override
  Future<List<Map<String, dynamic>>> listCases(
    String token, {
    int offset = 0,
    int limit = 100,
  }) async {
    listCalls++;
    return rows.skip(offset).take(limit).toList();
  }

  @override
  Future<Map<String, dynamic>> getCase(String token, String caseId) async =>
      detail;
}

void main() {
  testWidgets('denies case-list requests without the support.read permission', (
    tester,
  ) async {
    final repository = FakeSupportCases()
      ..currentUser = {
        'id': 'admin-1',
        'roles': ['ADMIN'],
        'permissions': ['orders.read'],
      };

    await tester.pumpWidget(
      MaterialApp(
        home: SupportCasesScreen(
          repository: repository,
          tokenLoader: () async => 'staff-token',
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(
      find.text('You do not have permission to read support cases.'),
      findsOneWidget,
    );
    expect(repository.listCalls, 0);
  });

  testWidgets('searches loaded cases after permission verification', (
    tester,
  ) async {
    final repository = FakeSupportCases()
      ..rows = [
        {
          'id': '1',
          'reference': 'CASE-1',
          'subject': 'Payment query',
          'category': 'Payments',
          'status': 'OPEN',
          'priority': 'HIGH',
        },
        {
          'id': '2',
          'reference': 'CASE-2',
          'subject': 'Address update',
          'category': 'Account',
          'status': 'RESOLVED',
          'priority': 'LOW',
        },
      ];

    await tester.pumpWidget(
      MaterialApp(
        home: SupportCasesScreen(
          repository: repository,
          tokenLoader: () async => 'staff-token',
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'CASE-1');
    await tester.pump();

    expect(find.text('CASE-1 · Payment query'), findsOneWidget);
    expect(find.text('CASE-2 · Address update'), findsNothing);
    expect(find.text('Showing 1 of 2 loaded cases'), findsOneWidget);
  });

  testWidgets('hides internal notes unless the staff permission allows them', (
    tester,
  ) async {
    final repository = FakeSupportCases();
    await tester.pumpWidget(
      MaterialApp(
        home: SupportCaseDetailScreen(
          caseId: 'case-1',
          access: SupportStaffAccess.fromCurrentUser(repository.currentUser),
          token: 'staff-token',
          repository: repository,
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(
      find.text('Customer reply text'),
      250,
      scrollable: find.byType(Scrollable).first,
    );

    expect(find.text('Customer reply text'), findsOneWidget);
    expect(find.text('Secret investigator text'), findsNothing);
    expect(find.text('Internal note — staff only'), findsNothing);
    expect(find.text('CUSTOMER-VISIBLE MESSAGE'), findsOneWidget);
  });

  testWidgets('labels and renders notes separately for authorized staff', (
    tester,
  ) async {
    final repository = FakeSupportCases()
      ..currentUser = {
        'id': 'admin-1',
        'roles': ['ADMIN'],
        'permissions': [
          'support.read',
          'support.case.manage',
          'support.case.notes',
        ],
      };
    await tester.pumpWidget(
      MaterialApp(
        home: SupportCaseDetailScreen(
          caseId: 'case-1',
          access: SupportStaffAccess.fromCurrentUser(repository.currentUser),
          token: 'staff-token',
          repository: repository,
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(
      find.text('Secret investigator text'),
      250,
      scrollable: find.byType(Scrollable).first,
    );

    expect(find.text('Secret investigator text'), findsOneWidget);
    expect(find.text('INTERNAL NOTE — STAFF ONLY'), findsOneWidget);
    expect(find.text('CUSTOMER-VISIBLE MESSAGE'), findsOneWidget);
  });
}

Map<String, dynamic> _caseDetails() => {
  'id': 'case-1',
  'reference': 'CASE-1',
  'orderId': null,
  'customerId': 'customer-1',
  'procurerId': null,
  'category': 'Account',
  'subject': 'Access help',
  'priority': 'NORMAL',
  'status': 'OPEN',
  'assignedAdmin': null,
  'resolutionDetails': null,
  'resolvedAt': null,
  'createdAt': '2026-01-01T10:00:00.000Z',
  'updatedAt': '2026-01-01T10:00:00.000Z',
  'messages': [
    {
      'id': 'message-1',
      'visibility': 'CUSTOMER_VISIBLE',
      'actorRole': 'CUSTOMER',
      'body': 'Customer reply text',
      'createdAt': '2026-01-01T10:00:00.000Z',
    },
    {
      'id': 'message-2',
      'visibility': 'INTERNAL',
      'actorRole': 'ADMIN',
      'body': 'Secret investigator text',
      'createdAt': '2026-01-01T11:00:00.000Z',
    },
  ],
  'history': [],
  'followUps': [],
};
