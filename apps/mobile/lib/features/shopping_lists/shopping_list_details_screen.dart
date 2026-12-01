import 'package:flutter/material.dart';

import 'shopping_list_item_dialog.dart';
import 'shopping_list_money.dart';
import 'shopping_list_repository.dart';

class ShoppingListDetailsScreen extends StatefulWidget {
  const ShoppingListDetailsScreen({
    super.key,
    required this.repository,
    required this.token,
    required this.initialList,
    required this.onChanged,
  });
  final ShoppingListRepository repository;
  final String token;
  final Map<String, dynamic> initialList;
  final Future<void> Function() onChanged;

  @override
  State<ShoppingListDetailsScreen> createState() =>
      _ShoppingListDetailsScreenState();
}

class _ShoppingListDetailsScreenState extends State<ShoppingListDetailsScreen> {
  late Map<String, dynamic> _list;
  bool _busy = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _list = widget.initialList;
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      _list = await widget.repository.get(widget.token, _list['id'] as String);
    } catch (error) {
      _error = 'Showing the saved list. Could not refresh: $error';
    }
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _rename() async {
    final controller = TextEditingController(
      text: _list['title'] as String? ?? '',
    );
    final title = await showDialog<String>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Rename list'),
        content: TextField(
          controller: controller,
          maxLength: 120,
          autofocus: true,
          decoration: const InputDecoration(labelText: 'List name'),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, controller.text.trim()),
            child: const Text('Save'),
          ),
        ],
      ),
    );
    controller.dispose();
    if (title == null || title.isEmpty || title == _list['title']) return;
    await _run(
      () async => _list = await widget.repository.rename(
        widget.token,
        _list['id'] as String,
        title,
      ),
    );
  }

  Future<void> _editItem([Map<String, dynamic>? item]) async {
    final input = await showDialog<ShoppingItemInput>(
      context: context,
      builder: (context) => ShoppingListItemDialog(item: item),
    );
    if (input == null) return;
    await _run(() async {
      _list = item == null
          ? await widget.repository.addItem(
              widget.token,
              _list['id'] as String,
              input,
            )
          : await widget.repository.updateItem(
              widget.token,
              _list['id'] as String,
              item['id'] as String,
              input,
            );
    });
  }

  Future<void> _removeItem(Map<String, dynamic> item) async {
    await _run(
      () async => _list = await widget.repository.removeItem(
        widget.token,
        _list['id'] as String,
        item['id'] as String,
      ),
    );
  }

  Future<void> _submit() async {
    if ((_list['items'] as List? ?? []).isEmpty) return;
    await _run(
      () async => _list = await widget.repository.submit(
        widget.token,
        _list['id'] as String,
      ),
    );
  }

  Future<void> _run(Future<void> Function() operation) async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await operation();
      await widget.onChanged();
    } catch (error) {
      _error = error.toString();
    }
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    final items = (_list['items'] as List? ?? []).cast<Map>();
    final isDraft = _list['status'] == 'DRAFT';
    return Scaffold(
      appBar: AppBar(
        title: Text(_list['title'] as String? ?? 'Shopping list'),
        actions: [
          if (isDraft)
            IconButton(
              tooltip: 'Rename list',
              onPressed: _busy ? null : _rename,
              icon: const Icon(Icons.edit_outlined),
            ),
        ],
      ),
      floatingActionButton: isDraft
          ? FloatingActionButton.extended(
              onPressed: _busy ? null : () => _editItem(),
              icon: const Icon(Icons.add),
              label: const Text('Add item'),
            )
          : null,
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
          children: [
            if (_busy) const LinearProgressIndicator(),
            if (_error != null)
              Text(
                _error!,
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
            if (!_busy && items.isEmpty)
              const Text('This list is empty. Add an item before submitting.'),
            for (final rawItem in items)
              Card(
                child: ListTile(
                  title: Text(rawItem['name'] as String? ?? ''),
                  subtitle: Text(
                    '${rawItem['quantity']} · ${formatNgnMinorUnits(rawItem['expectedUnitPriceMinor'] as String? ?? '')}${rawItem['notes'] == null ? '' : '\n${rawItem['notes']}'}',
                  ),
                  isThreeLine: rawItem['notes'] != null,
                  onTap: isDraft && !_busy
                      ? () => _editItem(Map<String, dynamic>.from(rawItem))
                      : null,
                  trailing: isDraft
                      ? IconButton(
                          tooltip: 'Remove ${rawItem['name']}',
                          onPressed: _busy
                              ? null
                              : () => _removeItem(
                                  Map<String, dynamic>.from(rawItem),
                                ),
                          icon: const Icon(Icons.remove_circle_outline),
                        )
                      : null,
                ),
              ),
            if (isDraft)
              FilledButton(
                onPressed: _busy || items.isEmpty ? null : _submit,
                child: const Text('Submit list'),
              ),
            if (!isDraft)
              Text('Submitted ${_list['submittedAt'] ?? _list['updatedAt']}'),
          ],
        ),
      ),
    );
  }
}
