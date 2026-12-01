import 'package:flutter/material.dart';

import 'support_case_status.dart';

class SupportCaseControls extends StatelessWidget {
  const SupportCaseControls({
    required this.supportCase,
    required this.userId,
    required this.canManage,
    required this.canAssign,
    required this.canReadNotes,
    required this.busy,
    required this.selectedStatus,
    required this.selectedPriority,
    required this.replyController,
    required this.noteController,
    required this.resolutionController,
    required this.onStatusSelected,
    required this.onPrioritySelected,
    required this.onChangeStatus,
    required this.onAssignToMe,
    required this.onChangePriority,
    required this.onSendMessage,
    required this.onComposerChanged,
    super.key,
  });

  final Map<String, dynamic> supportCase;
  final String userId;
  final bool canManage;
  final bool canAssign;
  final bool canReadNotes;
  final bool busy;
  final String? selectedStatus;
  final String? selectedPriority;
  final TextEditingController replyController;
  final TextEditingController noteController;
  final TextEditingController resolutionController;
  final ValueChanged<String?> onStatusSelected;
  final ValueChanged<String?> onPrioritySelected;
  final VoidCallback onChangeStatus;
  final VoidCallback onAssignToMe;
  final VoidCallback onChangePriority;
  final ValueChanged<bool> onSendMessage;
  final VoidCallback onComposerChanged;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      if (canManage) _buildStatusControls(context),
      if (canAssign) _buildAssignmentControl(),
      if (canManage) _buildPriorityControl(),
      if (canManage) _buildMessageComposer(context, internal: false),
      if (canReadNotes) _buildMessageComposer(context, internal: true),
    ],
  );

  Widget _buildStatusControls(BuildContext context) {
    final options = supportCaseAvailableStatusChanges(
      supportCase['status'] as String? ?? '',
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Update status', style: Theme.of(context).textTheme.titleMedium),
        if (options.isEmpty)
          const Text('No further status changes are supported.'),
        if (options.isNotEmpty)
          DropdownButtonFormField<String>(
            initialValue: options.contains(selectedStatus)
                ? selectedStatus
                : options.first,
            items: options
                .map(
                  (value) => DropdownMenuItem(value: value, child: Text(value)),
                )
                .toList(),
            onChanged: busy ? null : onStatusSelected,
          ),
        if (selectedStatus == 'RESOLVED')
          TextField(
            controller: resolutionController,
            maxLines: 3,
            decoration: const InputDecoration(
              labelText: 'Resolution details (required)',
            ),
          ),
        if (options.isNotEmpty)
          FilledButton(
            onPressed: busy || selectedStatus == null ? null : onChangeStatus,
            child: const Text('Save status'),
          ),
      ],
    );
  }

  Widget _buildAssignmentControl() {
    final assigned = supportCase['assignedAdmin'] as Map<String, dynamic>?;
    final alreadyAssigned = assigned?['id'] == userId;
    final unavailable = ['RESOLVED', 'CLOSED'].contains(supportCase['status']);
    return Align(
      alignment: Alignment.centerLeft,
      child: OutlinedButton.icon(
        onPressed: busy || alreadyAssigned || unavailable || userId.isEmpty
            ? null
            : onAssignToMe,
        icon: const Icon(Icons.person_add_alt_1),
        label: Text(alreadyAssigned ? 'Assigned to you' : 'Assign to me'),
      ),
    );
  }

  Widget _buildPriorityControl() => Row(
    children: [
      Expanded(
        child: DropdownButtonFormField<String>(
          initialValue: selectedPriority,
          decoration: const InputDecoration(labelText: 'Priority'),
          items: ['LOW', 'NORMAL', 'HIGH', 'URGENT']
              .map(
                (value) => DropdownMenuItem(value: value, child: Text(value)),
              )
              .toList(),
          onChanged: busy || supportCase['status'] == 'CLOSED'
              ? null
              : onPrioritySelected,
        ),
      ),
      const SizedBox(width: 8),
      FilledButton(
        onPressed:
            busy ||
                supportCase['status'] == 'CLOSED' ||
                selectedPriority == null ||
                selectedPriority == supportCase['priority']
            ? null
            : onChangePriority,
        child: const Text('Save'),
      ),
    ],
  );

  Widget _buildMessageComposer(BuildContext context, {required bool internal}) {
    final controller = internal ? noteController : replyController;
    final closed = supportCase['status'] == 'CLOSED';
    return Card(
      color: internal
          ? Theme.of(context).colorScheme.tertiaryContainer
          : Theme.of(context).colorScheme.primaryContainer,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(internal ? 'Internal note — staff only' : 'Reply to customer'),
            TextField(
              controller: controller,
              minLines: 2,
              maxLines: 5,
              maxLength: 5000,
              onChanged: (_) => onComposerChanged(),
              decoration: InputDecoration(
                labelText: internal
                    ? 'Private investigation note'
                    : 'Customer-visible reply',
              ),
            ),
            FilledButton(
              onPressed: busy || closed || controller.text.trim().isEmpty
                  ? null
                  : () => onSendMessage(internal),
              child: Text(internal ? 'Add internal note' : 'Send reply'),
            ),
          ],
        ),
      ),
    );
  }
}
