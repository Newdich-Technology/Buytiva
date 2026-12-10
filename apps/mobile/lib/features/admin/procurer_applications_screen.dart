import 'package:flutter/material.dart';
import 'package:phosphor_flutter/phosphor_flutter.dart';

import '../../core/auth/secure_session_store.dart';
import '../../core/network/api_error.dart';
import 'procurer_application_detail_screen.dart';
import 'procurer_applications_repository.dart';

class ProcurerApplicationsScreen extends StatefulWidget {
  const ProcurerApplicationsScreen({
    super.key,
    this.repository,
    this.sessionLoader,
  });

  final ProcurerApplicationsRepository? repository;
  final Future<Map<String, dynamic>?> Function()? sessionLoader;

  @override
  State<ProcurerApplicationsScreen> createState() =>
      _ProcurerApplicationsScreenState();
}

class _ProcurerApplicationsScreenState
    extends State<ProcurerApplicationsScreen> {
  late final ProcurerApplicationsRepository _repository;
  List<Map<String, dynamic>> _applications = [];
  String? _token, _error;
  bool _canReview = false, _showAll = false, _busy = true;

  @override
  void initState() {
    super.initState();
    _repository = widget.repository ?? ProcurerApplicationsRepository();
    _loadApplications();
  }

  Future<void> _loadApplications() async {
    if (!mounted) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final session = widget.sessionLoader != null
          ? await widget.sessionLoader!()
          : await const SecureSessionStore().read();
      final user = session?['user'] as Map<String, dynamic>? ?? {};
      final roles = (user['roles'] as List<dynamic>? ?? []).cast<String>();
      final permissions = (user['permissions'] as List<dynamic>? ?? [])
          .cast<String>();
      _canReview =
          roles.contains('SUPER_ADMIN') ||
          permissions.contains('procurerApplication.review');
      final canRead =
          _canReview || permissions.contains('procurerApplication.read');
      _token = session?['accessToken'] as String?;
      if (_token == null || _token!.isEmpty) {
        throw StateError('Sign in again to review applications.');
      }
      if (!canRead) {
        throw StateError('Your account cannot view procurer applications.');
      }
      _applications = await _repository.listApplications(_token!);
    } on ApiError catch (error) {
      _error = error.message;
    } catch (_) {
      _error = 'Unable to load procurer applications. Please try again.';
    }
    if (mounted) setState(() => _busy = false);
  }

  bool _isPendingApplication(Map<String, dynamic> application) =>
      application['status'] == 'UNDER_REVIEW' ||
      application['status'] == 'MORE_INFO_REQUIRED';

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Procurer applications'),
      actions: [
        IconButton(
          onPressed: _busy ? null : _loadApplications,
          tooltip: 'Refresh applications',
          icon: const PhosphorIcon(PhosphorIcons.regular.arrowsClockwise),
        ),
      ],
    ),
    body: ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          'Review pending applications and inspect previous decisions.',
          style: Theme.of(context).textTheme.bodyLarge,
        ),
        const SizedBox(height: 12),
        SegmentedButton<bool>(
          segments: const [
            ButtonSegment(value: false, label: Text('Pending')),
            ButtonSegment(value: true, label: Text('All')),
          ],
          selected: {_showAll},
          onSelectionChanged: _busy
              ? null
              : (selection) => setState(() => _showAll = selection.first),
        ),
        if (_busy) const LinearProgressIndicator(),
        if (_error != null) ...[
          Text(
            _error!,
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
          TextButton(
            onPressed: _busy ? null : _loadApplications,
            child: const Text('Try again'),
          ),
        ],
        if (!_busy && _error == null && _visibleApplications.isEmpty)
          Text(
            _showAll ? 'No applications found.' : 'No pending applications.',
          ),
        for (final application in _visibleApplications)
          Card(
            child: ListTile(
              title: Text(
                '${application['firstName']} ${application['lastName']}',
              ),
              subtitle: Text(
                '${application['publicReference']} · ${application['status']}',
              ),
              trailing: const PhosphorIcon(PhosphorIcons.regular.caretRight),
              onTap: _busy
                  ? null
                  : () => Navigator.push<void>(
                      context,
                      MaterialPageRoute(
                        builder: (_) => ProcurerApplicationDetailScreen(
                          applicationId: application['id'] as String,
                          token: _token!,
                          canReview: _canReview,
                          repository: _repository,
                        ),
                      ),
                    ),
            ),
          ),
      ],
    ),
  );

  List<Map<String, dynamic>> get _visibleApplications => _showAll
      ? _applications
      : _applications.where(_isPendingApplication).toList();
}
