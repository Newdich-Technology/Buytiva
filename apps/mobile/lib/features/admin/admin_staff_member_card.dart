import 'package:flutter/material.dart';

class AdminStaffMemberCard extends StatelessWidget {
  const AdminStaffMemberCard({
    required this.member,
    required this.enabled,
    required this.onEditPermissions,
    required this.onAction,
    super.key,
  });

  final Map<String, dynamic> member;
  final bool enabled;
  final VoidCallback onEditPermissions;
  final ValueChanged<String> onAction;

  @override
  Widget build(BuildContext context) {
    final roles = (member['roles'] as List<dynamic>? ?? []).join(', ');
    final status = member['status'] as String? ?? 'UNKNOWN';
    return Card(
      child: ListTile(
        title: Text(
          member['displayName'] as String? ?? member['email'] as String,
        ),
        subtitle: Text(
          '$roles · $status\nPermissions: ${(member['permissions'] as List<dynamic>? ?? []).join(', ')}',
        ),
        isThreeLine: true,
        trailing: PopupMenuButton<String>(
          tooltip: 'Staff actions',
          enabled: enabled,
          onSelected: (action) {
            if (action == 'permissions') {
              onEditPermissions();
            } else {
              onAction(action);
            }
          },
          itemBuilder: (_) => [
            const PopupMenuItem(
              value: 'permissions',
              child: Text('Edit permissions'),
            ),
            if (status == 'ACTIVE')
              const PopupMenuItem(value: 'suspend', child: Text('Suspend')),
            if (status != 'REVOKED')
              const PopupMenuItem(value: 'revoke', child: Text('Revoke')),
          ],
        ),
      ),
    );
  }
}
