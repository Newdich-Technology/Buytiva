import 'package:buytiva_mobile/core/network/api_client.dart';
import 'package:buytiva_mobile/features/admin/procurer_applications_repository.dart';
import 'package:flutter_test/flutter_test.dart';

class RecordedCall {
  const RecordedCall(this.method, this.path, this.token, this.body);
  final String method, path;
  final String? token;
  final Map<String, dynamic>? body;
}

class RecordingApi extends ApiClient {
  final calls = <RecordedCall>[];

  @override
  Future<List<dynamic>> getList(String path, {String? token}) async {
    calls.add(RecordedCall('GET', path, token, null));
    return [
      {'id': 'application-id'},
    ];
  }

  @override
  Future<Map<String, dynamic>> get(String path, {String? token}) async {
    calls.add(RecordedCall('GET', path, token, null));
    return {'id': 'application-id'};
  }

  @override
  Future<Map<String, dynamic>> post(
    String path,
    Map<String, dynamic> body, {
    String? token,
  }) async {
    calls.add(RecordedCall('POST', path, token, body));
    return {'updated': true};
  }
}

void main() {
  test(
    'uses authenticated review endpoints and exact request bodies',
    () async {
      final api = RecordingApi();
      final repository = ProcurerApplicationsRepository(api: api);

      expect(
        (await repository.listApplications('review-token')).single['id'],
        'application-id',
      );
      await repository.getApplication('review-token', 'application/id');
      await repository.recordApplicationIdentityChecks(
        'review-token',
        'application-id',
        identityEvidenceReference: 'identity-evidence-reference',
        complianceEvidenceReference: 'compliance-evidence-reference',
      );
      await repository.requestApplicationInformation(
        'review-token',
        'application-id',
        'Please provide a current license.',
      );
      await repository.approveApplication(
        'review-token',
        'application-id',
        'All verification checks passed.',
      );
      await repository.rejectApplication(
        'review-token',
        'application-id',
        'The submitted records could not be verified.',
      );

      expect(api.calls.map((call) => call.path), [
        '/admin/procurer-applications',
        '/admin/procurer-applications/application%2Fid',
        '/admin/procurer-applications/application-id/identity-checks',
        '/admin/procurer-applications/application-id/request-information',
        '/admin/procurer-applications/application-id/approve',
        '/admin/procurer-applications/application-id/reject',
      ]);
      expect(api.calls.every((call) => call.token == 'review-token'), isTrue);
      expect(api.calls[2].body, {
        'identityEvidenceReference': 'identity-evidence-reference',
        'complianceEvidenceReference': 'compliance-evidence-reference',
      });
      expect(api.calls[3].body, {
        'reason': 'Please provide a current license.',
      });
      expect(api.calls[4].body, {'reason': 'All verification checks passed.'});
      expect(api.calls[5].body, {
        'reason': 'The submitted records could not be verified.',
      });
    },
  );
}
