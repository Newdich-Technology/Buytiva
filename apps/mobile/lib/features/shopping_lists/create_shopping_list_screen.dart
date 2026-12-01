import 'package:flutter/material.dart';

import 'shopping_list_repository.dart';

class CreateShoppingListScreen extends StatefulWidget {
  const CreateShoppingListScreen({
    super.key,
    required this.repository,
    required this.token,
  });
  final ShoppingListRepository repository;
  final String token;

  @override
  State<CreateShoppingListScreen> createState() =>
      _CreateShoppingListScreenState();
}

class _CreateShoppingListScreenState extends State<CreateShoppingListScreen> {
  final _formKey = GlobalKey<FormState>();
  final _title = TextEditingController();
  final _notes = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _title.dispose();
    _notes.dispose();
    super.dispose();
  }

  Future<void> _create() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final result = await widget.repository.create(
        widget.token,
        title: _title.text.trim(),
        notes: _notes.text.trim().isEmpty ? null : _notes.text.trim(),
      );
      if (mounted) Navigator.pop(context, result);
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
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Create shopping list')),
    body: Form(
      key: _formKey,
      child: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          TextFormField(
            controller: _title,
            maxLength: 120,
            decoration: const InputDecoration(labelText: 'List name'),
            validator: (value) => value == null || value.trim().isEmpty
                ? 'Enter a list name.'
                : null,
          ),
          TextFormField(
            controller: _notes,
            maxLength: 2000,
            maxLines: 3,
            decoration: const InputDecoration(
              labelText: 'List notes (optional)',
            ),
          ),
          if (_error != null) ...[
            Text(
              _error!,
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
            TextButton(
              onPressed: _busy ? null : _create,
              child: const Text('Try again'),
            ),
          ],
          FilledButton(
            onPressed: _busy ? null : _create,
            child: Text(_busy ? 'Saving…' : 'Create list'),
          ),
        ],
      ),
    ),
  );
}
