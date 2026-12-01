import '../../core/network/api_client.dart';

class SupportStaffAccess {
  const SupportStaffAccess({
    required this.userId,
    required this.roles,
    required this.permissions,
  });

  factory SupportStaffAccess.fromCurrentUser(Map<String, dynamic> user) {
    return SupportStaffAccess(
      userId: user['id'] as String? ?? '',
      roles: (user['roles'] as List<dynamic>? ?? []).cast<String>().toSet(),
      permissions: (user['permissions'] as List<dynamic>? ?? [])
          .cast<String>()
          .toSet(),
    );
  }

  final String userId;
  final Set<String> roles;
  final Set<String> permissions;

  bool get isSuperAdmin => roles.contains('SUPER_ADMIN');
  bool get canRead =>
      isSuperAdmin ||
      (roles.contains('ADMIN') && permissions.contains('support.read'));
  bool get canManage =>
      isSuperAdmin || permissions.contains('support.case.manage');
  bool get canAssign =>
      isSuperAdmin || permissions.contains('support.case.assign');
  bool get canReadNotes =>
      isSuperAdmin || permissions.contains('support.case.notes');
}

class SupportCaseRepository {
  SupportCaseRepository({ApiClient? api}) : _api = api ?? ApiClient();

  final ApiClient _api;

  Future<Map<String, dynamic>> getCurrentUser(String token) =>
      _api.get('/me', token: token);

  Future<List<Map<String, dynamic>>> listCases(
    String token, {
    int offset = 0,
    int limit = 100,
  }) async {
    final query = Uri(
      queryParameters: {'offset': '$offset', 'limit': '$limit'},
    ).query;
    final values = await _api.getList(
      '/admin/support/cases?$query',
      token: token,
    );
    return values
        .map((value) => Map<String, dynamic>.from(value as Map))
        .toList();
  }

  Future<Map<String, dynamic>> getCase(String token, String caseId) =>
      _api.get(_supportCasePath(caseId), token: token);

  Future<Map<String, dynamic>> sendReply(
    String token,
    String caseId,
    String body,
  ) => _api.post('${_supportCasePath(caseId)}/messages', {
    'body': body,
  }, token: token);

  Future<Map<String, dynamic>> addInternalNote(
    String token,
    String caseId,
    String body,
  ) => _api.post('${_supportCasePath(caseId)}/notes', {
    'body': body,
  }, token: token);

  Future<Map<String, dynamic>> changeStatus(
    String token,
    String caseId,
    String status, {
    String? resolutionDetails,
  }) => _api.patch('${_supportCasePath(caseId)}/status', {
    'status': status,
    'resolutionDetails': ?resolutionDetails,
  }, token: token);

  Future<Map<String, dynamic>> assignToAdministrator(
    String token,
    String caseId,
    String adminUserId,
  ) => _api.patch('${_supportCasePath(caseId)}/assignee', {
    'adminUserId': adminUserId,
  }, token: token);

  Future<Map<String, dynamic>> changePriority(
    String token,
    String caseId,
    String priority,
  ) => _api.patch('${_supportCasePath(caseId)}/priority', {
    'priority': priority,
  }, token: token);

  String _supportCasePath(String caseId) =>
      '/admin/support/cases/${Uri.encodeComponent(caseId)}';
}
