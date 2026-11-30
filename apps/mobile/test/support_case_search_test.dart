import 'package:buytiva_mobile/features/support_cases/support_case_search.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('searches and filters only the loaded support cases', () {
    final cases = [
      {
        'reference': 'CASE-1',
        'subject': 'Payment query',
        'status': 'OPEN',
        'priority': 'HIGH',
      },
      {
        'reference': 'CASE-2',
        'subject': 'Address update',
        'status': 'RESOLVED',
        'priority': 'LOW',
      },
    ];

    final results = filterLoadedSupportCases(
      cases: cases,
      search: 'payment',
      status: 'OPEN',
      priority: 'HIGH',
    );

    expect(results, [cases.first]);
  });

  test('returns no matches when filters exclude all loaded cases', () {
    expect(
      filterLoadedSupportCases(
        cases: [
          {'reference': 'CASE-1', 'status': 'OPEN', 'priority': 'LOW'},
        ],
        search: '',
        status: 'CLOSED',
        priority: 'LOW',
      ),
      isEmpty,
    );
  });
}
