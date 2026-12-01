List<Map<String, dynamic>> filterLoadedSupportCases({
  required List<Map<String, dynamic>> cases,
  required String search,
  required String status,
  required String priority,
}) {
  final query = search.trim().toLowerCase();
  return cases.where((supportCase) {
    final statusMatches = status == 'ALL' || supportCase['status'] == status;
    final priorityMatches =
        priority == 'ALL' || supportCase['priority'] == priority;
    final searchText = [
      supportCase['reference'],
      supportCase['subject'],
      supportCase['category'],
      supportCase['customerId'],
      supportCase['procurerId'],
      supportCase['orderId'],
      (supportCase['assignedAdmin'] as Map?)?['displayName'],
    ].whereType<String>().join(' ').toLowerCase();
    return statusMatches &&
        priorityMatches &&
        (query.isEmpty || searchText.contains(query));
  }).toList();
}
