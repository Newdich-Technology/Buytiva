import 'package:buytiva_mobile/core/network/api_error.dart';
import 'package:buytiva_mobile/features/admin/procurer_applications_repository.dart';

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
  bool unexpectedListFailure = false;
  bool unexpectedDetailFailure = false;
  bool unexpectedActionFailure = false;
  String? requestedReason;

  @override
  Future<List<Map<String, dynamic>>> listApplications(String token) async {
    if (unexpectedListFailure) {
      throw StateError('Sensitive transport internals');
    }
    if (denied) {
      throw const ApiError('Review permission required.', statusCode: 403);
    }
    return applications;
  }

  @override
  Future<Map<String, dynamic>> getApplication(String token, String id) async {
    if (unexpectedDetailFailure) {
      throw StateError('Sensitive transport internals');
    }
    return detail;
  }

  @override
  Future<Map<String, dynamic>> requestApplicationInformation(
    String token,
    String id,
    String reason,
  ) async {
    if (unexpectedActionFailure) {
      throw StateError('Sensitive transport internals');
    }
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
