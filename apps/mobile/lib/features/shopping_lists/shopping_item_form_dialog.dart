import 'package:flutter/material.dart';

import 'shopping_list_price.dart';
import 'shopping_list_repository.dart';

class ShoppingItemFormDialog extends StatefulWidget {
  const ShoppingItemFormDialog({super.key, this.item});
  final Map<String, dynamic>? item;

  @override
  State<ShoppingItemFormDialog> createState() => _ShoppingItemFormDialogState();
}

class _ShoppingItemFormDialogState extends State<ShoppingItemFormDialog> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _name;
  late final TextEditingController _quantity;
  late final TextEditingController _price;
  late final TextEditingController _notes;

  @override
  void initState() {
    super.initState();
    final item = widget.item;
    _name = TextEditingController(text: item?['name'] as String? ?? '');
    _quantity = TextEditingController(
      text: item?['quantity'] as String? ?? '1',
    );
    final minor = item?['expectedUnitPriceMinor'] as String? ?? '0';
    _price = TextEditingController(text: minorToNairaInput(minor));
    _notes = TextEditingController(text: item?['notes'] as String? ?? '');
  }

  @override
  void dispose() {
    _name.dispose();
    _quantity.dispose();
    _price.dispose();
    _notes.dispose();
    super.dispose();
  }

  void _save() {
    if (!_formKey.currentState!.validate()) return;
    Navigator.pop(
      context,
      ShoppingItemInput(
        name: _name.text.trim(),
        quantity: _quantity.text.trim(),
        expectedUnitPriceMinor: nairaInputToMinor(_price.text),
        notes: _notes.text.trim().isEmpty ? null : _notes.text.trim(),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: Text(widget.item == null ? 'Add item' : 'Edit item'),
    content: SingleChildScrollView(
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextFormField(
              controller: _name,
              decoration: const InputDecoration(labelText: 'Item name'),
              maxLength: 160,
              validator: (value) => value == null || value.trim().isEmpty
                  ? 'Enter an item name'
                  : null,
            ),
            TextFormField(
              controller: _quantity,
              decoration: const InputDecoration(labelText: 'Quantity'),
              keyboardType: const TextInputType.numberWithOptions(
                decimal: true,
              ),
              validator: _validateQuantity,
            ),
            TextFormField(
              controller: _price,
              decoration: const InputDecoration(
                labelText: 'Expected unit price (NGN)',
                prefixText: '₦',
              ),
              keyboardType: const TextInputType.numberWithOptions(
                decimal: true,
              ),
              validator: _validatePrice,
            ),
            TextFormField(
              controller: _notes,
              decoration: const InputDecoration(labelText: 'Notes (optional)'),
              maxLength: 1000,
              maxLines: 2,
            ),
          ],
        ),
      ),
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Cancel'),
      ),
      FilledButton(onPressed: _save, child: const Text('Save item')),
    ],
  );

  String? _validateQuantity(String? value) {
    if (value == null ||
        !RegExp(r'^(0|[1-9]\d{0,5})(\.\d{1,3})?$').hasMatch(value.trim())) {
      return 'Enter a quantity with up to 3 decimal places';
    }
    final parts = value.trim().split('.');
    final milli =
        int.parse(parts.first) * 1000 +
        int.parse((parts.length == 2 ? parts[1] : '').padRight(3, '0'));
    return milli == 0 ? 'Quantity must be greater than zero' : null;
  }

  String? _validatePrice(String? value) {
    if (value == null ||
        !RegExp(r'^(0|[1-9]\d{0,15})(\.\d{1,2})?$').hasMatch(value.trim())) {
      return 'Enter an NGN amount with up to 2 decimal places';
    }
    return null;
  }
}
