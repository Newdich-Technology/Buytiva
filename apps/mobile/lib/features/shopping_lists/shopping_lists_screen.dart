import 'package:flutter/material.dart';

import '../../core/auth/secure_session_store.dart';
import 'create_shopping_list_screen.dart';
import 'shopping_list_cache_store.dart';
import 'shopping_list_details_screen.dart';
import 'shopping_list_repository.dart';

class ShoppingListsScreen extends StatefulWidget {
  const ShoppingListsScreen({
    super.key,
    this.repository,
    this.cacheStore,
    this.tokenLoader,
  });
  final ShoppingListRepository? repository;
  final ShoppingListCacheStore? cacheStore;
  final Future<Map<String, dynamic>?> Function()? tokenLoader;

  @override
  State<ShoppingListsScreen> createState() => _ShoppingListsScreenState();
}

class _ShoppingListsScreenState extends State<ShoppingListsScreen> {
  late final ShoppingListRepository _repository;
  late final ShoppingListCacheStore _cache;
  String? _token, _ownerId, _error;
  List<Map<String, dynamic>> _lists = [];
  int _offset = 0;
  bool _busy = true, _usingCache = false;
  static const _pageSize = 20;

  @override
  void initState() {
    super.initState();
    _repository = widget.repository ?? ShoppingListRepository();
    _cache = widget.cacheStore ?? const ShoppingListCacheStore();
    _load();
  }

  Future<void> _load() async {
    if (!mounted) return;
    setState(() {
      _busy = true;
      _error = null;
      _usingCache = false;
    });
    try {
      final session = widget.tokenLoader != null
          ? await widget.tokenLoader!()
          : await const SecureSessionStore().read();
      _token = session?['accessToken'] as String?;
      _ownerId = session?['user']?['id'] as String?;
      if (_token == null || _ownerId == null) {
        throw StateError('Sign in to view shopping lists.');
      }
      final cached = await _cache.read(_ownerId!);
      try {
        final fresh = await _repository.list(
          _token!,
          offset: _offset,
          limit: _pageSize,
        );
        _lists = fresh;
        await _cache.write(_ownerId!, fresh);
      } catch (error) {
        if (cached == null) rethrow;
        _lists = cached;
        _usingCache = true;
        _error = 'Showing the saved copy. Could not refresh: $error';
      }
    } catch (error) {
      _error = error.toString();
    }
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _create() async {
    final result = await Navigator.push<Map<String, dynamic>>(
      context,
      MaterialPageRoute(
        builder: (_) =>
            CreateShoppingListScreen(repository: _repository, token: _token!),
      ),
    );
    if (result != null) await _load();
  }

  Future<void> _open(Map<String, dynamic> list) async {
    await Navigator.push<void>(
      context,
      MaterialPageRoute(
        builder: (_) => ShoppingListDetailsScreen(
          repository: _repository,
          token: _token!,
          initialList: list,
          onChanged: _load,
        ),
      ),
    );
  }

  Future<void> _delete(Map<String, dynamic> list) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Delete draft?'),
        content: Text('Delete "${list['title']}"? This cannot be undone.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      await _repository.delete(_token!, list['id'] as String);
      await _load();
    } catch (error) {
      if (mounted) setState(() => _error = error.toString());
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Shopping lists')),
    floatingActionButton: FloatingActionButton.extended(
      onPressed: _busy || _token == null ? null : _create,
      icon: const Icon(Icons.add),
      label: const Text('New list'),
    ),
    body: RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
        children: [
          if (_busy) const LinearProgressIndicator(),
          if (_error != null) ...[
            Text(
              _error!,
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
            if (!_usingCache)
              TextButton(
                onPressed: _busy ? null : _load,
                child: const Text('Try again'),
              ),
          ],
          if (!_busy && _error == null && _lists.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 40),
              child: Text('No saved lists yet. Create one to get started.'),
            ),
          for (final list in _lists)
            Card(
              child: ListTile(
                title: Text(list['title'] as String? ?? 'Untitled list'),
                subtitle: Text(
                  '${list['status'] == 'DRAFT' ? 'Draft' : 'Submitted'} · ${(list['items'] as List? ?? []).length} items',
                ),
                onTap: _busy ? null : () => _open(list),
                trailing: list['status'] == 'DRAFT'
                    ? IconButton(
                        tooltip: 'Delete draft',
                        onPressed: _busy ? null : () => _delete(list),
                        icon: const Icon(Icons.delete_outline),
                      )
                    : const Icon(Icons.check_circle_outline),
              ),
            ),
          Wrap(
            children: [
              TextButton(
                onPressed: _busy || _offset == 0
                    ? null
                    : () {
                        _offset -= _pageSize;
                        _load();
                      },
                child: const Text('Previous'),
              ),
              TextButton(
                onPressed: _busy || _lists.length < _pageSize
                    ? null
                    : () {
                        _offset += _pageSize;
                        _load();
                      },
                child: const Text('Next'),
              ),
            ],
          ),
        ],
      ),
    ),
  );
}
