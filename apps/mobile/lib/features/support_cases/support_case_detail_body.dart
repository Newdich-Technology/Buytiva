import 'package:flutter/material.dart';

import 'support_case_content.dart';
import 'support_case_controls.dart';
import 'support_case_repository.dart';

class SupportCaseDetailBody extends StatelessWidget {
  const SupportCaseDetailBody({
    required this.supportCase,
    required this.access,
    required this.busy,
    required this.error,
    required this.notice,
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
  final SupportStaffAccess access;
  final bool busy;
  final String? error;
  final String? notice;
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
  Widget build(BuildContext context) => ListView(
    padding: const EdgeInsets.all(16),
    children: [
      if (busy) const LinearProgressIndicator(),
      if (error != null)
        Text(
          error!,
          style: TextStyle(color: Theme.of(context).colorScheme.error),
        ),
      if (notice != null) Text(notice!),
      SupportCaseOverview(supportCase: supportCase),
      const Divider(),
      SupportCaseControls(
        supportCase: supportCase,
        userId: access.userId,
        canManage: access.canManage,
        canAssign: access.canAssign,
        canReadNotes: access.canReadNotes,
        busy: busy,
        selectedStatus: selectedStatus,
        selectedPriority: selectedPriority,
        replyController: replyController,
        noteController: noteController,
        resolutionController: resolutionController,
        onStatusSelected: onStatusSelected,
        onPrioritySelected: onPrioritySelected,
        onChangeStatus: onChangeStatus,
        onAssignToMe: onAssignToMe,
        onChangePriority: onChangePriority,
        onSendMessage: onSendMessage,
        onComposerChanged: onComposerChanged,
      ),
      const SizedBox(height: 12),
      SupportCaseConversation(
        supportCase: supportCase,
        canReadNotes: access.canReadNotes,
      ),
    ],
  );
}
