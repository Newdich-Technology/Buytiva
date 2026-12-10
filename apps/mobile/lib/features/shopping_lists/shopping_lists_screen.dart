import 'package:flutter/material.dart';
import 'package:phosphor_flutter/phosphor_flutter.dart';

import '../../core/auth/secure_session_store.dart';
import 'shopping_list_cache_store.dart';
import 'shopping_list_details_screen.dart';
import 'shopping_list_repository.dart';

class ShoppingListsScreen extends StatefulWidget {
  const ShoppingListsScreen({super.key, this.repository, this.tokenLoader, this.cacheStore});
  final ShoppingListRepository? repository;
  final Future<String?> Function()? tokenLoader;
  final ShoppingListCacheStore? cacheStore;

  @override
  State<ShoppingListsScreen> createState() => _ShoppingListsScreenState();
}

class _ShoppingListsScreenState extends State<ShoppingListsScreen> {
  late final ShoppingListRepository _repository;
  String? _token, _error;
  String? _ownerId;
  List<Map<String, dynamic>> _lists = [];
  int _offset = 0;
  bool _busy = true;
  static const _pageSize = 20;

  @override
  void initState() {
    super.initState();
    _repository = widget.repository ?? ShoppingListRepository();
    _load();
  }

  Future<void> _load() async {
    if (!mounted) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final session = widget.tokenLoader == null
          ? await const SecureSessionStore().read()
          : null;
      _token = widget.tokenLoader != null
          ? await widget.tokenLoader!()
          : session?['accessToken'] as String?;
      _ownerId = (session?['user'] as Map<String, dynamic>?)?['id'] as String?;
      if (_token == null || _token!.isEmpty) {
        throw StateError('Please sign in to view shopping lists.');
      }
      try {
        final lists = await _repository.list(
          _token!,
          offset: _offset,
          limit: _pageSize,
        );
        if (mounted) setState(() => _lists = lists);
        if (_ownerId != null && _offset == 0) {
          try {
            await (widget.cacheStore ?? const ShoppingListCacheStore()).write(_ownerId!, lists);
          } catch (_) {
            // A cache failure must not hide a successful API response.
          }
        }
      } catch (error) {
        final cached = _ownerId != null && _offset == 0
            ? await (widget.cacheStore ?? const ShoppingListCacheStore()).read(_ownerId!)
            : null;
        if (cached == null) rethrow;
        if (mounted) setState(() {
          _lists = cached;
          _error = 'Showing the saved copy. Could not refresh: $error';
        });
      }
    } catch (error) {
      if (mounted) setState(() => _error = error.toString());
    }
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _create() async {
    final created = await Navigator.pushNamed(
      context,
      '/shopping-lists/create',
    );
    if (created == true && mounted) await _load();
  }

  Future<void> _open(Map<String, dynamic> list) async {
    await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => ShoppingListDetailsScreen(
          listId: list['id'] as String,
          repository: _repository,
          tokenLoader: () async => _token,
          initialList: list,
        ),
      ),
    );
    if (mounted) await _load();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Shopping lists')),
    floatingActionButton: FloatingActionButton.extended(
      onPressed: _busy ? null : _create,
      icon: const PhosphorIcon(PhosphorIcons.regular.plus),
      label: const Text('New list'),
    ),
    body: RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 96),
        children: [
          if (_busy)
            Semantics(
              label: 'Loading shopping lists',
              liveRegion: true,
              child: LinearProgressIndicator(),
            ),
          if (_error != null) ...[
            Semantics(
              liveRegion: true,
              child: Text(
                _error!,
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
            ),
            TextButton(
              onPressed: _busy ? null : _load,
              child: const Text('Try again'),
            ),
          ],
          if (!_busy && _error == null && _lists.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 40),
              child: Column(
                children: [
                  ExcludeSemantics(
                    child: PhosphorIcon(
                      PhosphorIcons.duotone.shoppingCart,
                      size: 48,
                    ),
                  ),
                  SizedBox(height: 12),
                  Text('No shopping lists yet'),
                  Text('Create a list to start planning your shopping.'),
                ],
              ),
            ),
          for (final list in _lists)
            Card(
              child: ListTile(
                title: Text(list['title'] as String? ?? 'Untitled list'),
                subtitle: Text(
                  '${list['status']} · ${(list['items'] as List<dynamic>? ?? []).length} items',
                ),
                trailing: const PhosphorIcon(PhosphorIcons.regular.caretRight),
                onTap: _busy ? null : () => _open(list),
              ),
            ),
          if (_error == null)
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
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
