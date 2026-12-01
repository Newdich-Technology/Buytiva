import 'package:buytiva_mobile/features/support_cases/support_case_status.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('exposes only the backend-supported close and reopen transitions', () {
    expect(supportCaseAvailableStatusChanges('RESOLVED'), [
      'CLOSED',
      'REOPENED',
    ]);
    expect(supportCaseAvailableStatusChanges('CLOSED'), isEmpty);
    expect(
      supportCaseAvailableStatusChanges('OPEN'),
      isNot(contains('CLOSED')),
    );
  });
}
