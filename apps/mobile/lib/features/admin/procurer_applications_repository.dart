import '../../constants/auth_constants.dart';
import '../../core/network/api_client.dart';

class ProcurerApplicationsRepository {
  ProcurerApplicationsRepository({ApiClient? api}) : _api = api ?? ApiClient();

  final ApiClient _api;

  Future<List<Map<String, dynamic>>> listApplications(String token) async {
    final applications = await _api.getList(
      applicationReviewApiPaths['applications']!,
      token: token,
    );
    return applications
        .map((application) => Map<String, dynamic>.from(application as Map))
        .toList();
  }

  Future<Map<String, dynamic>> getApplication(String token, String id) =>
      _api.get(_applicationReviewPathFor('application', id), token: token);

  Future<Map<String, dynamic>> recordApplicationIdentityChecks(
    String token,
    String id, {
    required String identityEvidenceReference,
    required String complianceEvidenceReference,
  }) => _api.post(_applicationReviewPathFor('recordChecks', id), {
    'identityEvidenceReference': identityEvidenceReference,
    'complianceEvidenceReference': complianceEvidenceReference,
  }, token: token);

  Future<Map<String, dynamic>> requestApplicationInformation(
    String token,
    String id,
    String reason,
  ) => _api.post(_applicationReviewPathFor('requestInformation', id), {
    'reason': reason,
  }, token: token);

  Future<Map<String, dynamic>> approveApplication(
    String token,
    String id,
    String reason,
  ) => _api.post(_applicationReviewPathFor('approve', id), {
    'reason': reason,
  }, token: token);

  Future<Map<String, dynamic>> rejectApplication(
    String token,
    String id,
    String reason,
  ) => _api.post(_applicationReviewPathFor('reject', id), {
    'reason': reason,
  }, token: token);

  String _applicationReviewPathFor(String action, String id) =>
      applicationReviewApiPaths[action]!.replaceFirst(
        '{id}',
        Uri.encodeComponent(id),
      );
}
