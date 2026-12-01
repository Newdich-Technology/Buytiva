import 'package:flutter/material.dart';

class ProcurerApplicationReviewActions extends StatelessWidget {
  const ProcurerApplicationReviewActions({
    super.key,
    required this.identityReferenceController,
    required this.complianceReferenceController,
    required this.reasonController,
    required this.busy,
    required this.canApprove,
    required this.onRecordChecks,
    required this.onRequestInformation,
    required this.onApprove,
    required this.onReject,
  });

  final TextEditingController identityReferenceController;
  final TextEditingController complianceReferenceController;
  final TextEditingController reasonController;
  final bool busy, canApprove;
  final VoidCallback onRecordChecks, onRequestInformation, onApprove, onReject;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      const Divider(),
      Text(
        'Sensitive review actions require recent MFA verification.',
        style: Theme.of(context).textTheme.bodySmall,
      ),
      TextField(
        controller: identityReferenceController,
        maxLength: 128,
        decoration: const InputDecoration(
          labelText: 'Identity evidence reference',
        ),
      ),
      TextField(
        controller: complianceReferenceController,
        maxLength: 128,
        decoration: const InputDecoration(
          labelText: 'Compliance evidence reference',
        ),
      ),
      FilledButton(
        onPressed: busy ? null : onRecordChecks,
        child: const Text('Record verification checks'),
      ),
      TextField(
        controller: reasonController,
        minLines: 2,
        maxLines: 4,
        maxLength: 1000,
        decoration: const InputDecoration(
          labelText: 'Reason (at least 8 characters)',
        ),
      ),
      OutlinedButton(
        onPressed: busy ? null : onRequestInformation,
        child: const Text('Request additional information'),
      ),
      FilledButton(
        onPressed: busy || !canApprove ? null : onApprove,
        child: const Text('Approve and send invitation'),
      ),
      OutlinedButton(
        onPressed: busy ? null : onReject,
        child: const Text('Reject application'),
      ),
    ],
  );
}
