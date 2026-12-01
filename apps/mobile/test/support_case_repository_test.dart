import 'package:buytiva_mobile/core/network/api_client.dart';
import 'package:buytiva_mobile/features/support_cases/support_case_repository.dart';
import 'package:flutter_test/flutter_test.dart';

class RecordingApi extends ApiClient {
  final calls = <Map<String, dynamic>>[];

  @override
  Future<Map<String, dynamic>> get(String path, {String? token}) async {
    calls.add({'method': 'GET', 'path': path, 'token': token});
    return {
      'id': 'admin-1',
      'roles': ['ADMIN'],
      'permissions': ['support.read'],
    };
  }

  @override
  Future<List<dynamic>> getList(String path, {String? token}) async {
    calls.add({'method': 'GET_LIST', 'path': path, 'token': token});
    return [
      {'id': 'case-1'},
    ];
  }

  @override
  Future<Map<String, dynamic>> post(
    String path,
    Map<String, dynamic> body, {
    String? token,
  }) async {
    calls.add({'method': 'POST', 'path': path, 'body': body, 'token': token});
    return {};
  }

  @override
  Future<Map<String, dynamic>> patch(
    String path,
    Map<String, dynamic> body, {
    String? token,
  }) async {
    calls.add({'method': 'PATCH', 'path': path, 'body': body, 'token': token});
    return {};
  }
}

void main() {
  test(
    'uses the protected staff endpoints and server permission snapshot',
    () async {
      final api = RecordingApi();
      final repository = SupportCaseRepository(api: api);

      final user = await repository.getCurrentUser('staff-token');
      final access = SupportStaffAccess.fromCurrentUser(user);
      expect(access.canRead, isTrue);
      expect(access.canReadNotes, isFalse);
      expect(api.calls.single, {
        'method': 'GET',
        'path': '/me',
        'token': 'staff-token',
      });

      final cases = await repository.listCases(
        'staff-token',
        offset: 100,
        limit: 100,
      );
      expect(cases.single['id'], 'case-1');
      expect(api.calls.last, {
        'method': 'GET_LIST',
        'path': '/admin/support/cases?offset=100&limit=100',
        'token': 'staff-token',
      });
    },
  );

  test(
    'keeps customer replies, internal notes, and supported mutations distinct',
    () async {
      final api = RecordingApi();
      final repository = SupportCaseRepository(api: api);

      await repository.sendReply('token', 'case/1', 'Visible reply');
      await repository.addInternalNote('token', 'case/1', 'Private note');
      await repository.changeStatus(
        'token',
        'case/1',
        'RESOLVED',
        resolutionDetails: 'Completed review',
      );
      await repository.changeStatus('token', 'case/1', 'CLOSED');
      await repository.assignToAdministrator('token', 'case/1', 'admin-2');
      await repository.changePriority('token', 'case/1', 'URGENT');

      expect(api.calls[0], {
        'method': 'POST',
        'path': '/admin/support/cases/case%2F1/messages',
        'body': {'body': 'Visible reply'},
        'token': 'token',
      });
      expect(api.calls[1]['path'], '/admin/support/cases/case%2F1/notes');
      expect(api.calls[1]['body'], {'body': 'Private note'});
      expect(api.calls[2]['body'], {
        'status': 'RESOLVED',
        'resolutionDetails': 'Completed review',
      });
      expect(api.calls[3]['body'], {'status': 'CLOSED'});
      expect(api.calls[4]['body'], {'adminUserId': 'admin-2'});
      expect(api.calls[5]['body'], {'priority': 'URGENT'});
      expect(api.calls.every((call) => call['token'] == 'token'), isTrue);
    },
  );
}
