import 'package:flutter/material.dart';

class SupportCaseMessageCard extends StatelessWidget {
  const SupportCaseMessageCard({
    required this.message,
    required this.internal,
    super.key,
  });

  final Map<String, dynamic> message;
  final bool internal;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Card(
      color: internal ? colors.tertiaryContainer : colors.primaryContainer,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(
                  internal ? Icons.lock_outline : Icons.visibility_outlined,
                  size: 18,
                ),
                const SizedBox(width: 8),
                Text(
                  internal
                      ? 'INTERNAL NOTE — STAFF ONLY'
                      : 'CUSTOMER-VISIBLE MESSAGE',
                  style: Theme.of(context).textTheme.labelLarge,
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(message['body'] as String? ?? ''),
            const SizedBox(height: 8),
            Text(
              '${message['actorRole'] ?? 'Staff'} · ${_formatSupportCaseTime(message['createdAt'])}',
            ),
          ],
        ),
      ),
    );
  }
}

class SupportCaseHistoryTile extends StatelessWidget {
  const SupportCaseHistoryTile({required this.entry, super.key});

  final Map<String, dynamic> entry;

  @override
  Widget build(BuildContext context) {
    final action = (entry['action'] as String? ?? 'UPDATE').replaceAll(
      '_',
      ' ',
    );
    final fromStatus = entry['fromStatus'] as String?;
    final toStatus = entry['toStatus'] as String?;
    final change = fromStatus != null || toStatus != null
        ? ' · ${fromStatus ?? '—'} → ${toStatus ?? '—'}'
        : '';
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: const Icon(Icons.history),
      title: Text('$action$change'),
      subtitle: Text(
        '${entry['actorRole'] ?? 'System'} · ${_formatSupportCaseTime(entry['createdAt'])}',
      ),
    );
  }
}

String _formatSupportCaseTime(Object? value) {
  if (value is! String) return 'Time unavailable';
  final parsed = DateTime.tryParse(value);
  if (parsed == null) return 'Time unavailable';
  final local = parsed.toLocal();
  final date =
      '${local.year.toString().padLeft(4, '0')}-'
      '${local.month.toString().padLeft(2, '0')}-'
      '${local.day.toString().padLeft(2, '0')}';
  final time =
      '${local.hour.toString().padLeft(2, '0')}:'
      '${local.minute.toString().padLeft(2, '0')}';
  return '$date $time';
}
