import 'package:flutter/material.dart';

import '../../core/auth/secure_session_store.dart';
import '../../core/network/api_error.dart';
import 'support_case_detail_screen.dart';
import 'support_case_filters.dart';
import 'support_case_repository.dart';
import 'support_case_search.dart';

class SupportCasesScreen extends StatefulWidget {
  const SupportCasesScreen({super.key, this.repository, this.tokenLoader});

  final SupportCaseRepository? repository;
  final Future<String?> Function()? tokenLoader;

  @override
  State<SupportCasesScreen> createState() => _SupportCasesScreenState();
}

class _SupportCasesScreenState extends State<SupportCasesScreen> {
  late final SupportCaseRepository _repository;
  final _searchController = TextEditingController();
  String? _token;
  String? _error;
  String _statusFilter = 'ALL';
  String _priorityFilter = 'ALL';
  SupportStaffAccess? _access;
  List<Map<String, dynamic>> _cases = [];
  bool _busy = true;
  bool _loadingMore = false;
  bool _hasMore = false;
  static const _pageSize = 100;

  @override
  void initState() {
    super.initState();
    _repository = widget.repository ?? SupportCaseRepository();
    _loadSupportCases();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadSupportCases() async {
    setState(() {
      _busy = true;
      _loadingMore = false;
      _error = null;
      _access = null;
      _cases = [];
      _hasMore = false;
    });
    try {
      _token = widget.tokenLoader != null
          ? await widget.tokenLoader!()
          : (await const SecureSessionStore().read())?['accessToken']
                as String?;
      if (!mounted) return;
      if (_token == null || _token!.isEmpty) {
        throw StateError('Sign in again to access support cases.');
      }
      final user = await _repository.getCurrentUser(_token!);
      if (!mounted) return;
      final access = SupportStaffAccess.fromCurrentUser(user);
      if (!access.canRead) {
        setState(() => _access = access);
        return;
      }
      final cases = await _repository.listCases(_token!, limit: _pageSize);
      if (mounted) {
        setState(() {
          _access = access;
          _cases = cases;
          _hasMore = cases.length == _pageSize;
        });
      }
    } catch (error) {
      if (mounted) setState(() => _error = _formatSupportCaseError(error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _loadMoreSupportCases() async {
    if (_token == null || _loadingMore || !_hasMore) return;
    setState(() {
      _loadingMore = true;
      _error = null;
    });
    try {
      final nextPage = await _repository.listCases(
        _token!,
        offset: _cases.length,
        limit: _pageSize,
      );
      if (mounted) {
        setState(() {
          _cases.addAll(nextPage);
          _hasMore = nextPage.length == _pageSize;
        });
      }
    } catch (error) {
      if (mounted) setState(() => _error = _formatSupportCaseError(error));
    } finally {
      if (mounted) setState(() => _loadingMore = false);
    }
  }

  Future<void> _openSupportCase(Map<String, dynamic> supportCase) async {
    final access = _access;
    final token = _token;
    if (access == null || token == null) return;
    await Navigator.push<void>(
      context,
      MaterialPageRoute(
        builder: (_) => SupportCaseDetailScreen(
          caseId: supportCase['id'] as String,
          access: access,
          token: token,
          repository: _repository,
        ),
      ),
    );
    if (mounted) await _loadSupportCases();
  }

  @override
  Widget build(BuildContext context) {
    final access = _access;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Support cases'),
        actions: [
          IconButton(
            onPressed: _busy ? null : _loadSupportCases,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: _busy && _cases.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : access != null && !access.canRead
          ? const Center(
              child: Text('You do not have permission to read support cases.'),
            )
          : _buildCaseList(context),
    );
  }

  Widget _buildCaseList(BuildContext context) {
    final visibleCases = filterLoadedSupportCases(
      cases: _cases,
      search: _searchController.text,
      status: _statusFilter,
      priority: _priorityFilter,
    );
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        if (_error != null) ...[
          Text(
            _error!,
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
          TextButton(
            onPressed: _busy ? null : _loadSupportCases,
            child: const Text('Try again'),
          ),
        ],
        TextField(
          controller: _searchController,
          onChanged: (_) => setState(() {}),
          decoration: const InputDecoration(
            labelText: 'Search loaded cases',
            hintText: 'Reference, subject, category, customer, order',
            prefixIcon: Icon(Icons.search),
          ),
        ),
        const SizedBox(height: 8),
        DropdownButtonFormField<String>(
          initialValue: _statusFilter,
          decoration: const InputDecoration(labelText: 'Status'),
          items: supportCaseFilterItems([
            'OPEN',
            'ASSIGNED',
            'IN_PROGRESS',
            'INVESTIGATING',
            'WAITING_FOR_CUSTOMER',
            'WAITING_FOR_PROCURER',
            'ESCALATED',
            'RESOLVED',
            'CLOSED',
            'REOPENED',
          ]),
          onChanged: (value) => setState(() => _statusFilter = value ?? 'ALL'),
        ),
        DropdownButtonFormField<String>(
          initialValue: _priorityFilter,
          decoration: const InputDecoration(labelText: 'Priority'),
          items: supportCaseFilterItems(['LOW', 'NORMAL', 'HIGH', 'URGENT']),
          onChanged: (value) =>
              setState(() => _priorityFilter = value ?? 'ALL'),
        ),
        const SizedBox(height: 8),
        Text('Showing ${visibleCases.length} of ${_cases.length} loaded cases'),
        if (!_busy && visibleCases.isEmpty && _error == null)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 24),
            child: Text('No cases match these filters.'),
          ),
        for (final supportCase in visibleCases)
          Card(
            child: ListTile(
              title: Text(
                '${supportCase['reference']} · ${supportCase['subject']}',
              ),
              subtitle: Text(
                '${supportCase['category']} · ${supportCase['status']} · ${supportCase['priority']}',
              ),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => _openSupportCase(supportCase),
            ),
          ),
        if (_hasMore)
          OutlinedButton(
            onPressed: _loadingMore ? null : _loadMoreSupportCases,
            child: Text(_loadingMore ? 'Loading…' : 'Load more cases'),
          ),
      ],
    );
  }

  String _formatSupportCaseError(Object error) =>
      error is ApiError ? error.message : error.toString();
}
