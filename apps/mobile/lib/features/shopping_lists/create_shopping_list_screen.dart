import 'package:flutter/material.dart';

import '../../core/auth/secure_session_store.dart';
import 'shopping_list_repository.dart';

class CreateShoppingListScreen extends StatefulWidget {
  const CreateShoppingListScreen({
    super.key,
    this.repository,
    this.tokenLoader,
  });
  final ShoppingListRepository? repository;
  final Future<String?> Function()? tokenLoader;

  @override
  State<CreateShoppingListScreen> createState() =>
      _CreateShoppingListScreenState();
}

class _CreateShoppingListScreenState extends State<CreateShoppingListScreen> {
  final _formKey = GlobalKey<FormState>();
  final _title = TextEditingController();
  final _notes = TextEditingController();
  late final ShoppingListRepository _repository;
  String? _error;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _repository = widget.repository ?? ShoppingListRepository();
  }

  @override
  void dispose() {
    _title.dispose();
    _notes.dispose();
    super.dispose();
  }

  Future<void> _create() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final token = widget.tokenLoader != null
          ? await widget.tokenLoader!()
          : (await const SecureSessionStore().read())?['accessToken']
                as String?;
      if (token == null || token.isEmpty) {
        throw StateError('Please sign in to create a shopping list.');
      }
      await _repository.create(
        token,
        title: _title.text.trim(),
        notes: _notes.text.trim().isEmpty ? null : _notes.text.trim(),
      );
      if (mounted) {
        Navigator.pop(context, true);
      }
    } catch (error) {
      if (mounted) {
        setState(() {
          _error = error.toString();
          _saving = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('New shopping list')),
    body: ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Form(
          key: _formKey,
          child: Column(
            children: [
              TextFormField(
                controller: _title,
                decoration: const InputDecoration(labelText: 'List name'),
                maxLength: 120,
                validator: (value) => value == null || value.trim().isEmpty
                    ? 'Enter a list name'
                    : null,
              ),
              TextFormField(
                controller: _notes,
                decoration: const InputDecoration(
                  labelText: 'Notes (optional)',
                ),
                maxLength: 2000,
                maxLines: 3,
              ),
            ],
          ),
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
            onPressed: _saving ? null : _create,
            child: const Text('Try again'),
          ),
        ],
        const SizedBox(height: 12),
        FilledButton(
          onPressed: _saving ? null : _create,
          child: _saving
              ? Semantics(
                  label: 'Creating shopping list',
                  liveRegion: true,
                  child: CircularProgressIndicator(),
                )
              : const Text('Create list'),
        ),
      ],
    ),
  );
}
