import 'package:buytiva_mobile/core/network/api_client.dart';
import 'package:buytiva_mobile/core/network/api_error.dart';
import 'package:buytiva_mobile/features/admin/admin_administrators_screen.dart';
import 'package:buytiva_mobile/features/auth/auth_repository.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test(
    'patches permissions using the staff endpoint and required payload',
    () async {
      final api = CapturingApiClient();
      final repository = AuthRepository(api: api);

      await repository.updateStaffPermissions(
        'access-token',
        'staff/id',
        permissionCodes: ['orders.read'],
        reason: 'Reviewed access',
      );

      expect(api.path, '/super-admin/staff/staff%2Fid/permissions');
      expect(api.token, 'access-token');
      expect(api.body, {
        'permissionCodes': ['orders.read'],
        'reason': 'Reviewed access',
      });
    },
  );

  testWidgets('requires a valid reason before submitting permission changes', (
    tester,
  ) async {
    final repository = FakeStaffAuthRepository();
    await _showStaffScreen(tester, repository);
    await _openPermissionEditor(tester);

    await tester.tap(find.text('Save permissions'));
    await tester.pumpAndSettle();
    expect(
      find.text('Enter a reason of at least 8 characters.'),
      findsOneWidget,
    );
    expect(repository.updateCount, 0);

    await tester.enterText(find.byType(TextFormField), 'brief');
    await tester.tap(find.text('Save permissions'));
    await tester.pumpAndSettle();
    expect(
      find.text('Enter a reason of at least 8 characters.'),
      findsOneWidget,
    );
    expect(repository.updateCount, 0);
  });

  testWidgets('updates and reloads the displayed staff permissions', (
    tester,
  ) async {
    final repository = FakeStaffAuthRepository();
    await _showStaffScreen(tester, repository);
    await _openPermissionEditor(tester);

    final newPermission = find.text('procurerApplication.read');
    await tester.ensureVisible(newPermission);
    await tester.tap(newPermission);
    await tester.enterText(find.byType(TextFormField), 'Role change approved');
    await tester.tap(find.text('Save permissions'));
    await tester.pumpAndSettle();

    expect(repository.updateCount, 1);
    expect(repository.listCount, 2);
    expect(repository.updatedReason, 'Role change approved');
    expect(repository.updatedCodes, contains('procurerApplication.read'));
    expect(find.textContaining('procurerApplication.read'), findsOneWidget);
  });

  testWidgets('shows recent-MFA rejection and does not change assignments', (
    tester,
  ) async {
    final repository = FakeStaffAuthRepository()..rejectUpdate = true;
    await _showStaffScreen(tester, repository);
    await _openPermissionEditor(tester);
    await tester.enterText(find.byType(TextFormField), 'Role change approved');
    await tester.tap(find.text('Save permissions'));
    await tester.pumpAndSettle();

    expect(find.text('Recent MFA verification is required.'), findsOneWidget);
    expect(repository.updateCount, 1);
    expect(repository.listCount, 1);
    expect(find.textContaining('orders.read'), findsOneWidget);
  });
}

Future<void> _showStaffScreen(
  WidgetTester tester,
  FakeStaffAuthRepository repository,
) async {
  await tester.pumpWidget(
    MaterialApp(
      home: AdminAdministratorsScreen(
        repository: repository,
        sessionLoader: () async => {'accessToken': 'staff-token'},
      ),
    ),
  );
  await tester.pumpAndSettle();
  expect(find.text('Alex Staff'), findsOneWidget);
}

Future<void> _openPermissionEditor(WidgetTester tester) async {
  await tester.tap(find.byType(PopupMenuButton<String>));
  await tester.pumpAndSettle();
  await tester.tap(find.text('Edit permissions'));
  await tester.pumpAndSettle();
}

class FakeStaffAuthRepository extends AuthRepository {
  final List<Map<String, dynamic>> staff = [
    {
      'id': 'staff-id',
      'email': 'alex@example.com',
      'displayName': 'Alex Staff',
      'roles': ['ADMIN'],
      'status': 'ACTIVE',
      'permissions': ['orders.read'],
    },
  ];
  int updateCount = 0;
  int listCount = 0;
  bool rejectUpdate = false;
  String? updatedReason;
  List<String>? updatedCodes;

  @override
  Future<List<dynamic>> listStaff(String accessToken) async {
    listCount++;
    return staff;
  }

  @override
  Future<Map<String, dynamic>> getStaffPermissions(String accessToken) async =>
      {
        'codes': ['procurerApplication.read', 'orders.read', 'audit.read'],
        'profiles': <String, dynamic>{
          'OPERATIONS_ADMIN': ['orders.read'],
        },
      };

  @override
  Future<void> updateStaffPermissions(
    String accessToken,
    String userId, {
    required List<String> permissionCodes,
    required String reason,
  }) async {
    updateCount++;
    if (rejectUpdate) {
      throw const ApiError(
        'Recent MFA verification is required.',
        statusCode: 403,
      );
    }
    updatedReason = reason;
    updatedCodes = permissionCodes;
    staff[0] = {...staff[0], 'permissions': permissionCodes};
  }
}

class CapturingApiClient extends ApiClient {
  String? path;
  String? token;
  Map<String, dynamic>? body;

  @override
  Future<Map<String, dynamic>> patch(
    String path,
    Map<String, dynamic> body, {
    String? token,
  }) async {
    this.path = path;
    this.token = token;
    this.body = body;
    return {'updated': true};
  }
}
