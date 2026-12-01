import 'package:flutter/material.dart';

import '../../core/network/api_error.dart';
import 'procurer_application_information.dart';
import 'procurer_application_review_actions.dart';
import 'procurer_applications_repository.dart';

class ProcurerApplicationDetailScreen extends StatefulWidget {
  const ProcurerApplicationDetailScreen({
    super.key,
    required this.applicationId,
    required this.token,
    required this.canReview,
    required this.repository,
  });

  final String applicationId, token;
  final bool canReview;
  final ProcurerApplicationsRepository repository;

  @override
  State<ProcurerApplicationDetailScreen> createState() =>
      _ProcurerApplicationDetailScreenState();
}

class _ProcurerApplicationDetailScreenState
    extends State<ProcurerApplicationDetailScreen> {
  Map<String, dynamic>? _application;
  final _identityReference = TextEditingController();
  final _complianceReference = TextEditingController();
  final _reason = TextEditingController();
  String? _error, _message;
  bool _busy = true;

  @override
  void initState() {
    super.initState();
    _loadApplicationDetails();
  }

  @override
  void dispose() {
    _identityReference.dispose();
    _complianceReference.dispose();
    _reason.dispose();
    super.dispose();
  }

  Future<void> _loadApplicationDetails() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      _application = await widget.repository.getApplication(
        widget.token,
        widget.applicationId,
      );
    } on ApiError catch (error) {
      _error = error.message;
    } catch (_) {
      _error = 'Unable to load application details. Please try again.';
    }
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _recordIdentityAndComplianceChecks() async {
    if (_identityReference.text.trim().length < 16 ||
        _complianceReference.text.trim().length < 16) {
      setState(
        () => _error =
            'Each evidence reference must contain at least 16 characters.',
      );
      return;
    }
    await _performReviewAction(
      () => widget.repository.recordApplicationIdentityChecks(
        widget.token,
        widget.applicationId,
        identityEvidenceReference: _identityReference.text.trim(),
        complianceEvidenceReference: _complianceReference.text.trim(),
      ),
      'Identity and compliance checks recorded.',
    );
  }

  Future<void> _confirmApplicationReviewAction(String action) async {
    final reason = _reason.text.trim();
    if (reason.length < 8) {
      setState(() => _error = 'Enter a reason of at least 8 characters.');
      return;
    }
    final prompt = switch (action) {
      'approve' =>
        'Approve this application and trigger its invitation workflow?',
      'reject' => 'Reject this application with the recorded reason?',
      _ => 'Request additional information using this reason?',
    };
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        content: Text(prompt),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Confirm'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    final operation = switch (action) {
      'approve' => () => widget.repository.approveApplication(
        widget.token,
        widget.applicationId,
        reason,
      ),
      'reject' => () => widget.repository.rejectApplication(
        widget.token,
        widget.applicationId,
        reason,
      ),
      _ => () => widget.repository.requestApplicationInformation(
        widget.token,
        widget.applicationId,
        reason,
      ),
    };
    final message = switch (action) {
      'approve' => 'Application approved; invitation workflow triggered.',
      'reject' => 'Application rejected.',
      _ => 'Additional information requested.',
    };
    await _performReviewAction(operation, message);
  }

  Future<void> _performReviewAction(
    Future<Map<String, dynamic>> Function() operation,
    String successMessage,
  ) async {
    setState(() {
      _busy = true;
      _error = null;
      _message = null;
    });
    try {
      await operation();
      if (!mounted) return;
      _reason.clear();
      _identityReference.clear();
      _complianceReference.clear();
      await _loadApplicationDetails();
      if (mounted) setState(() => _message = successMessage);
    } on ApiError catch (error) {
      if (mounted) {
        setState(() {
          _error = error.message;
          _busy = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _error =
              'The review action could not be completed. Please try again.';
          _busy = false;
        });
      }
    }
  }

  bool get _isReviewable =>
      ['UNDER_REVIEW', 'MORE_INFO_REQUIRED'].contains(_application?['status']);
  bool get _canApprove =>
      _application?['identityVerifiedAt'] != null &&
      _application?['complianceVerifiedAt'] != null;

  @override
  Widget build(BuildContext context) {
    final application = _application;
    return Scaffold(
      appBar: AppBar(title: const Text('Application review')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          if (_busy) const LinearProgressIndicator(),
          if (_error != null) ...[
            Text(
              _error!,
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
            TextButton(
              onPressed: _busy ? null : _loadApplicationDetails,
              child: const Text('Try again'),
            ),
          ],
          if (_message != null) Text(_message!),
          if (application != null) ...[
            ProcurerApplicationInformation(application: application),
            if (widget.canReview && _isReviewable)
              ProcurerApplicationReviewActions(
                identityReferenceController: _identityReference,
                complianceReferenceController: _complianceReference,
                reasonController: _reason,
                busy: _busy,
                canApprove: _canApprove,
                onRecordChecks: _recordIdentityAndComplianceChecks,
                onRequestInformation: () =>
                    _confirmApplicationReviewAction('requestInformation'),
                onApprove: () => _confirmApplicationReviewAction('approve'),
                onReject: () => _confirmApplicationReviewAction('reject'),
              ),
          ],
        ],
      ),
    );
  }
}
