import 'package:flutter/material.dart';

import '../../core/auth/secure_session_store.dart';
import 'shopping_list_details_content.dart';
import 'shopping_item_form_dialog.dart';
import 'shopping_list_repository.dart';

class ShoppingListDetailsScreen extends StatefulWidget {
  const ShoppingListDetailsScreen({
    super.key,
    required this.listId,
    this.repository,
    this.tokenLoader,
    this.initialList,
  });

  final String listId;
  final ShoppingListRepository? repository;
  final Future<String?> Function()? tokenLoader;
  final Map<String, dynamic>? initialList;

  @override
  State<ShoppingListDetailsScreen> createState() =>
      _ShoppingListDetailsScreenState();
}

class _ShoppingListDetailsScreenState extends State<ShoppingListDetailsScreen> {
  late final ShoppingListRepository _repository;
  String? _error;
  Map<String, dynamic>? _list;
  bool _busy = true;

  @override
  void initState() {
    super.initState();
    _repository = widget.repository ?? ShoppingListRepository();
    _list = widget.initialList;
    _load();
  }

  Future<String> _accessToken() async {
    final token = widget.tokenLoader != null
        ? await widget.tokenLoader!()
        : (await const SecureSessionStore().read())?['accessToken'] as String?;
    if (token == null || token.isEmpty) {
      throw StateError('Please sign in to manage shopping lists.');
    }
    return token;
  }

  Future<void> _load() async {
    if (!mounted) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final result = await _repository.get(await _accessToken(), widget.listId);
      if (mounted) setState(() => _list = result);
    } catch (error) {
      if (mounted) setState(() => _error = _list == null
          ? error.toString()
          : 'Showing the saved list. Could not refresh: $error');
    }
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _mutate(
    Future<Map<String, dynamic>> Function(String token) action,
  ) async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final result = await action(await _accessToken());
      if (mounted) setState(() => _list = result);
    } catch (error) {
      if (mounted) setState(() => _error = error.toString());
    }
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _rename() async {
    final controller = TextEditingController(
      text: _list?['title'] as String? ?? '',
    );
    final title = await showDialog<String>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Rename list'),
        content: TextField(
          controller: controller,
          autofocus: true,
          maxLength: 120,
          decoration: const InputDecoration(labelText: 'List name'),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () {
              if (controller.text.trim().isNotEmpty) {
                Navigator.pop(context, controller.text.trim());
              }
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
    controller.dispose();
    if (title != null && mounted) {
      await _mutate((token) => _repository.rename(token, widget.listId, title));
    }
  }

  Future<void> _editItem([Map<String, dynamic>? item]) async {
    final input = await showDialog<ShoppingItemInput>(
      context: context,
      builder: (_) => ShoppingItemFormDialog(item: item),
    );
    if (input == null || !mounted) return;
    await _mutate(
      (token) => item == null
          ? _repository.addItem(token, widget.listId, input)
          : _repository.updateItem(
              token,
              widget.listId,
              item['id'] as String,
              input,
            ),
    );
  }

  Future<void> _removeItem(Map<String, dynamic> item) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Remove item?'),
        content: Text('Remove ${item['name']} from this list?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Remove'),
          ),
        ],
      ),
    );
    if (confirmed == true && mounted) {
      await _mutate(
        (token) =>
            _repository.removeItem(token, widget.listId, item['id'] as String),
      );
    }
  }

  Future<void> _submit() async {
    if ((_list?['items'] as List<dynamic>? ?? []).isEmpty) {
      setState(
        () => _error = 'Add at least one item before submitting this list.',
      );
      return;
    }
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Submit shopping list?'),
        content: const Text('Submitted lists can no longer be edited.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Keep editing'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Submit'),
          ),
        ],
      ),
    );
    if (confirmed == true && mounted) {
      await _mutate((token) => _repository.submit(token, widget.listId));
    }
  }

  Future<void> _delete() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Delete shopping list?'),
        content: const Text(
          'This draft and its items will be permanently deleted.',
        ),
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
    if (confirmed != true || !mounted) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await _repository.delete(await _accessToken(), widget.listId);
      if (mounted) {
        Navigator.pop(context, true);
      }
    } catch (error) {
      if (mounted) {
        setState(() {
          _error = error.toString();
          _busy = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) => ShoppingListDetailsContent(
    list: _list,
    busy: _busy,
    error: _error,
    onRetry: _load,
    onRename: _rename,
    onDelete: _delete,
    onAddItem: () => _editItem(),
    onSubmit: _submit,
    onEditItem: _editItem,
    onRemoveItem: _removeItem,
  );
}
