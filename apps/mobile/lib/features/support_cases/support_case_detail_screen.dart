import 'package:flutter/material.dart';

import '../../core/network/api_error.dart';
import 'support_case_detail_body.dart';
import 'support_case_repository.dart';
import 'support_case_status.dart';

class SupportCaseDetailScreen extends StatefulWidget {
  const SupportCaseDetailScreen({
    required this.caseId,
    required this.access,
    required this.token,
    required this.repository,
    super.key,
  });

  final String caseId;
  final SupportStaffAccess access;
  final String token;
  final SupportCaseRepository repository;

  @override
  State<SupportCaseDetailScreen> createState() =>
      _SupportCaseDetailScreenState();
}

class _SupportCaseDetailScreenState extends State<SupportCaseDetailScreen> {
  final _replyController = TextEditingController();
  final _noteController = TextEditingController();
  final _resolutionController = TextEditingController();
  Map<String, dynamic>? _case;
  String? _error;
  String? _notice;
  String? _nextStatus;
  String? _nextPriority;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _loadSupportCase();
  }

  @override
  void dispose() {
    _replyController.dispose();
    _noteController.dispose();
    _resolutionController.dispose();
    super.dispose();
  }

  Future<void> _loadSupportCase() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final supportCase = await widget.repository.getCase(
        widget.token,
        widget.caseId,
      );
      if (mounted) _setDisplayedSupportCase(supportCase);
    } catch (error) {
      if (mounted) setState(() => _error = _formatSupportCaseError(error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _setDisplayedSupportCase(Map<String, dynamic> supportCase) {
    setState(() {
      _case = supportCase;
      _nextPriority = supportCase['priority'] as String?;
      _nextStatus = supportCaseAvailableStatusChanges(
        supportCase['status'] as String? ?? '',
      ).firstOrNull;
    });
  }

  Future<void> _performSupportCaseMutationAndRefresh(
    Future<Map<String, dynamic>> Function() action,
    String successMessage,
  ) async {
    setState(() {
      _busy = true;
      _error = null;
      _notice = null;
    });
    try {
      await action();
      if (!mounted) return;
      setState(() => _notice = '$successMessage Refreshing case…');
      try {
        final supportCase = await widget.repository.getCase(
          widget.token,
          widget.caseId,
        );
        if (mounted) {
          _setDisplayedSupportCase(supportCase);
          setState(() => _notice = successMessage);
        }
      } catch (error) {
        if (mounted) {
          setState(() {
            _notice = null;
            _error =
                '$successMessage Case refresh failed: ${_formatSupportCaseError(error)}';
          });
        }
      }
    } catch (error) {
      if (mounted) setState(() => _error = _formatSupportCaseError(error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _submitSupportCaseMessage({required bool internal}) async {
    final controller = internal ? _noteController : _replyController;
    final body = controller.text.trim();
    if (body.isEmpty) return;
    var messageSaved = false;
    await _performSupportCaseMutationAndRefresh(() async {
      final response = internal
          ? await widget.repository.addInternalNote(
              widget.token,
              widget.caseId,
              body,
            )
          : await widget.repository.sendReply(
              widget.token,
              widget.caseId,
              body,
            );
      messageSaved = true;
      return response;
    }, internal ? 'Internal note saved.' : 'Customer-visible reply sent.');
    if (messageSaved && mounted) {
      controller.clear();
      setState(() {});
    }
  }

  Future<void> _changeSupportCaseStatus() async {
    final status = _nextStatus;
    if (status == null) return;
    final resolution = _resolutionController.text.trim();
    if (status == 'RESOLVED' && resolution.isEmpty) {
      setState(
        () => _error = 'Resolution details are required to resolve a case.',
      );
      return;
    }
    await _performSupportCaseMutationAndRefresh(
      () => widget.repository.changeStatus(
        widget.token,
        widget.caseId,
        status,
        resolutionDetails: status == 'RESOLVED' ? resolution : null,
      ),
      'Status updated.',
    );
  }

  @override
  Widget build(BuildContext context) {
    final supportCase = _case;
    return Scaffold(
      appBar: AppBar(
        title: Text(supportCase?['reference'] as String? ?? 'Support case'),
        actions: [
          IconButton(
            onPressed: _busy ? null : _loadSupportCase,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: _busy && supportCase == null
          ? const Center(child: CircularProgressIndicator())
          : supportCase == null
          ? _errorView(context)
          : SupportCaseDetailBody(
              supportCase: supportCase,
              access: widget.access,
              busy: _busy,
              error: _error,
              notice: _notice,
              selectedStatus: _nextStatus,
              selectedPriority: _nextPriority,
              replyController: _replyController,
              noteController: _noteController,
              resolutionController: _resolutionController,
              onStatusSelected: (value) => setState(() => _nextStatus = value),
              onPrioritySelected: (value) =>
                  setState(() => _nextPriority = value),
              onChangeStatus: _changeSupportCaseStatus,
              onAssignToMe: () => _performSupportCaseMutationAndRefresh(
                () => widget.repository.assignToAdministrator(
                  widget.token,
                  widget.caseId,
                  widget.access.userId,
                ),
                'Case assigned to you.',
              ),
              onChangePriority: () => _performSupportCaseMutationAndRefresh(
                () => widget.repository.changePriority(
                  widget.token,
                  widget.caseId,
                  _nextPriority!,
                ),
                'Priority updated.',
              ),
              onSendMessage: (internal) =>
                  _submitSupportCaseMessage(internal: internal),
              onComposerChanged: () => setState(() {}),
            ),
    );
  }

  Widget _errorView(BuildContext context) => Center(
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(_error ?? 'Case details are unavailable.'),
        TextButton(
          onPressed: _busy ? null : _loadSupportCase,
          child: const Text('Try again'),
        ),
      ],
    ),
  );

  String _formatSupportCaseError(Object error) =>
      error is ApiError ? error.message : error.toString();
}
