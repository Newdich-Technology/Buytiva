import 'package:flutter/material.dart';

import '../../core/auth/secure_session_store.dart';
import 'shopping_list_repository.dart';

class ShoppingListsScreen extends StatefulWidget {
  const ShoppingListsScreen({super.key, this.repository, this.tokenLoader});
  final ShoppingListRepository? repository;
  final Future<String?> Function()? tokenLoader;

  @override
  State<ShoppingListsScreen> createState() => _ShoppingListsScreenState();
}

class _ShoppingListsScreenState extends State<ShoppingListsScreen> {
  late final ShoppingListRepository _repository;
  String? _token, _error;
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
      _token = widget.tokenLoader != null
          ? await widget.tokenLoader!()
          : (await const SecureSessionStore().read())?['accessToken']
                as String?;
      if (_token == null || _token!.isEmpty) {
        throw StateError('Please sign in to view shopping lists.');
      }
      final lists = await _repository.list(
        _token!,
        offset: _offset,
        limit: _pageSize,
      );
      if (mounted) setState(() => _lists = lists);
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
    await Navigator.pushNamed(
      context,
      '/shopping-lists/details',
      arguments: list['id'] as String,
    );
    if (mounted) await _load();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Shopping lists')),
    floatingActionButton: FloatingActionButton.extended(
      onPressed: _busy ? null : _create,
      icon: const Icon(Icons.add),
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
                    child: Icon(Icons.shopping_basket_outlined, size: 48),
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
                trailing: const Icon(Icons.chevron_right),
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
