import 'package:flutter/material.dart';

import 'shopping_list_money.dart';
import 'shopping_list_repository.dart';

class ShoppingListItemDialog extends StatefulWidget {
  const ShoppingListItemDialog({super.key, this.item});
  final Map<String, dynamic>? item;

  @override
  State<ShoppingListItemDialog> createState() => _ShoppingListItemDialogState();
}

class _ShoppingListItemDialogState extends State<ShoppingListItemDialog> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _name, _quantity, _price, _notes;

  @override
  void initState() {
    super.initState();
    final item = widget.item;
    _name = TextEditingController(text: item?['name'] as String? ?? '');
    _quantity = TextEditingController(text: item?['quantity'] as String? ?? '');
    final minor =
        BigInt.tryParse(item?['expectedUnitPriceMinor'] as String? ?? '') ??
        BigInt.zero;
    _price = TextEditingController(
      text:
          '${minor ~/ BigInt.from(100)}.${(minor % BigInt.from(100)).toString().padLeft(2, '0')}',
    );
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
        expectedUnitPriceMinor: convertNgnAmountToMinorUnits(_price.text)!,
        notes: _notes.text.trim().isEmpty ? null : _notes.text.trim(),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: Text(widget.item == null ? 'Add item' : 'Edit item'),
    content: Form(
      key: _formKey,
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextFormField(
              controller: _name,
              maxLength: 160,
              decoration: const InputDecoration(labelText: 'Item name'),
              validator: (value) => value == null || value.trim().isEmpty
                  ? 'Enter an item name.'
                  : null,
            ),
            TextFormField(
              controller: _quantity,
              keyboardType: const TextInputType.numberWithOptions(
                decimal: true,
              ),
              decoration: const InputDecoration(labelText: 'Quantity'),
              validator: (value) =>
                  value == null || !isShoppingListQuantityValid(value)
                  ? 'Use a quantity above 0 with up to 3 decimal places.'
                  : null,
            ),
            TextFormField(
              controller: _price,
              keyboardType: const TextInputType.numberWithOptions(
                decimal: true,
              ),
              decoration: const InputDecoration(
                labelText: 'Expected unit price (NGN)',
              ),
              validator: (value) =>
                  value == null || convertNgnAmountToMinorUnits(value) == null
                  ? 'Enter an NGN amount with up to 2 decimal places.'
                  : null,
            ),
            TextFormField(
              controller: _notes,
              maxLength: 1000,
              maxLines: 2,
              decoration: const InputDecoration(
                labelText: 'Item notes (optional)',
              ),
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
      TextButton(onPressed: _save, child: const Text('Save')),
    ],
  );
}
