import 'package:flutter/material.dart';

import 'support_case_activity.dart';

class SupportCaseOverview extends StatelessWidget {
  const SupportCaseOverview({required this.supportCase, super.key});

  final Map<String, dynamic> supportCase;

  @override
  Widget build(BuildContext context) {
    final assigned = supportCase['assignedAdmin'] as Map<String, dynamic>?;
    return Column(
      children: [
        Text(
          supportCase['subject'] as String? ?? '',
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        Text(
          '${supportCase['category']} · ${supportCase['status']} · ${supportCase['priority']}',
        ),
        _buildCaseField('Customer reference', supportCase['customerId']),
        _buildCaseField('Procurer reference', supportCase['procurerId']),
        _buildCaseField('Related order', supportCase['orderId']),
        _buildCaseField(
          'Assigned administrator',
          assigned?['displayName'] ?? assigned?['id'] ?? 'Unassigned',
        ),
        _buildCaseField('Created', supportCase['createdAt']),
        _buildCaseField('Last updated', supportCase['updatedAt']),
        _buildCaseField(
          'Resolution details',
          supportCase['resolutionDetails'] ?? 'Not resolved',
        ),
        _buildCaseField('Resolved at', supportCase['resolvedAt'] ?? '—'),
      ],
    );
  }

  Widget _buildCaseField(String label, Object? value) => ListTile(
    dense: true,
    title: Text(label),
    subtitle: Text(value?.toString() ?? '—'),
  );
}

class SupportCaseConversation extends StatelessWidget {
  const SupportCaseConversation({
    required this.supportCase,
    required this.canReadNotes,
    super.key,
  });

  final Map<String, dynamic> supportCase;
  final bool canReadNotes;

  @override
  Widget build(BuildContext context) {
    final messages = (supportCase['messages'] as List<dynamic>? ?? [])
        .whereType<Map>()
        .map((message) => Map<String, dynamic>.from(message))
        .where(
          (message) =>
              message['visibility'] == 'CUSTOMER_VISIBLE' ||
              (message['visibility'] == 'INTERNAL' && canReadNotes),
        );
    final history = (supportCase['history'] as List<dynamic>? ?? [])
        .whereType<Map>()
        .map((entry) => Map<String, dynamic>.from(entry))
        .where(
          (entry) => entry['action'] != 'INTERNAL_NOTE_ADDED' || canReadNotes,
        );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Message history', style: Theme.of(context).textTheme.titleLarge),
        if (messages.isEmpty) const Text('No messages recorded.'),
        for (final message in messages)
          SupportCaseMessageCard(
            message: message,
            internal: message['visibility'] == 'INTERNAL',
          ),
        const SizedBox(height: 12),
        Text('Case activity', style: Theme.of(context).textTheme.titleLarge),
        const Text(
          'Status, assignment, priority, and escalation events recorded by the API.',
        ),
        if (history.isEmpty) const Text('No activity recorded.'),
        for (final entry in history) SupportCaseHistoryTile(entry: entry),
        const Divider(),
        const ListTile(
          leading: Icon(Icons.attach_file),
          title: Text('Attachments are not available in the support-case API.'),
        ),
        const ListTile(
          leading: Icon(Icons.receipt_long_outlined),
          title: Text(
            'Related transactions are not exposed by the support-case API.',
          ),
        ),
      ],
    );
  }
}
