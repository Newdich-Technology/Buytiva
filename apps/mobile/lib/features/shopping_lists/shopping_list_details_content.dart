import 'package:flutter/material.dart';
import 'package:buytiva_mobile/core/design_system/phosphor_icons.dart';

import 'shopping_list_price.dart';

class ShoppingListDetailsContent extends StatelessWidget {
  const ShoppingListDetailsContent({
    super.key,
    required this.list,
    required this.busy,
    required this.error,
    required this.onRetry,
    required this.onRename,
    required this.onDelete,
    required this.onAddItem,
    required this.onSubmit,
    required this.onEditItem,
    required this.onRemoveItem,
  });

  final Map<String, dynamic>? list;
  final bool busy;
  final String? error;
  final VoidCallback onRetry, onRename, onDelete, onAddItem, onSubmit;
  final ValueChanged<Map<String, dynamic>> onEditItem, onRemoveItem;

  @override
  Widget build(BuildContext context) {
    final isDraft = list?['status'] == 'DRAFT';
    final items = list?['items'] as List<dynamic>? ?? [];
    return Scaffold(
      appBar: AppBar(title: Text(list?['title'] as String? ?? 'Shopping list')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          if (busy)
            Semantics(
              label: 'Loading or updating shopping list',
              liveRegion: true,
              child: LinearProgressIndicator(),
            ),
          if (error != null) ...[
            Semantics(
              liveRegion: true,
              child: Text(
                error!,
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
            ),
            TextButton(
              onPressed: busy ? null : onRetry,
              child: const Text('Try again'),
            ),
          ],
          if (list != null) ...[
            Text(
              '${list!['status']}',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            if ((list!['notes'] as String?)?.isNotEmpty == true)
              Text(list!['notes'] as String),
            if (isDraft)
              Wrap(
                spacing: 8,
                children: [
                  TextButton(
                    onPressed: busy ? null : onRename,
                    child: const Text('Rename'),
                  ),
                  TextButton(
                    onPressed: busy ? null : onDelete,
                    child: const Text('Delete draft'),
                  ),
                ],
              ),
            const SizedBox(height: 12),
            if (items.isEmpty) const Text('No items have been added yet.'),
            for (final item in items.cast<Map<String, dynamic>>())
              _itemCard(context, item, isDraft),
            if (isDraft) ...[
              OutlinedButton.icon(
                onPressed: busy ? null : onAddItem,
                icon: const Icon(PhosphorIconsRegular.plus),
                label: const Text('Add item'),
              ),
              FilledButton(
                onPressed: busy ? null : onSubmit,
                child: const Text('Submit list'),
              ),
            ] else
              const Text('This list has been submitted and is read-only.'),
          ],
        ],
      ),
    );
  }

  Widget _itemCard(
    BuildContext context,
    Map<String, dynamic> item,
    bool isDraft,
  ) => Card(
    child: Padding(
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            item['name'] as String,
            style: Theme.of(context).textTheme.titleMedium,
          ),
          Text(
            'Quantity: ${item['quantity']} · ${formatNairaMinor(item['expectedUnitPriceMinor'] as String)} each',
          ),
          if ((item['notes'] as String?)?.isNotEmpty == true)
            Text(item['notes'] as String),
          if (isDraft)
            Wrap(
              spacing: 8,
              children: [
                TextButton(
                  onPressed: busy ? null : () => onEditItem(item),
                  child: const Text('Edit'),
                ),
                TextButton(
                  onPressed: busy ? null : () => onRemoveItem(item),
                  child: const Text('Remove'),
                ),
              ],
            ),
        ],
      ),
    ),
  );
}
