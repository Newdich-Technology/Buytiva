import 'package:flutter/material.dart';
import 'package:phosphor_flutter/phosphor_flutter.dart';

import 'demo_common.dart';
import 'demo_store.dart';

class DemoShoppingListsScreen extends StatelessWidget {
  const DemoShoppingListsScreen({super.key, required this.store});
  final DemoStore store;

  Future<void> createDemoList(BuildContext context) async {
    final title = await askForDemoText(
      context,
      title: 'New demo list',
      label: 'List name',
    );
    if (title != null) store.createShoppingList(title);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Demo shopping lists')),
    body: ListenableBuilder(
      listenable: store,
      builder: (context, _) => ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const DemoNotice(),
          FilledButton.icon(
            onPressed: () => createDemoList(context),
            icon: const PhosphorIcon(PhosphorIcons.regular.plus),
            label: const Text('New list'),
          ),
          for (final list in store.shoppingLists)
            Card(
              child: ListTile(
                title: Text(list.title),
                subtitle: Text('${list.items.length} items · local draft'),
                trailing: const PhosphorIcon(PhosphorIcons.regular.caretRight),
                onTap: () => Navigator.push(
                  context,
                  MaterialPageRoute<void>(
                    builder: (_) =>
                        DemoShoppingListDetailScreen(store: store, list: list),
                  ),
                ),
              ),
            ),
        ],
      ),
    ),
  );
}

class DemoShoppingListDetailScreen extends StatelessWidget {
  const DemoShoppingListDetailScreen({
    super.key,
    required this.store,
    required this.list,
  });
  final DemoStore store;
  final DemoShoppingList list;

  Future<void> renameDemoList(BuildContext context) async {
    final title = await askForDemoText(
      context,
      title: 'Rename list',
      label: 'List name',
      initialValue: list.title,
    );
    if (title != null) store.renameShoppingList(list, title);
  }

  Future<void> addDemoItem(BuildContext context) async {
    final item = await askForDemoText(
      context,
      title: 'Add item',
      label: 'Item and quantity',
    );
    if (item != null) store.addShoppingListItem(list, item);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Demo list details')),
    body: ListenableBuilder(
      listenable: store,
      builder: (context, _) => ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const DemoNotice(),
          Text(list.title, style: Theme.of(context).textTheme.headlineSmall),
          Wrap(
            spacing: 8,
            children: [
              OutlinedButton(
                onPressed: () => renameDemoList(context),
                child: const Text('Rename list'),
              ),
              FilledButton(
                onPressed: () => addDemoItem(context),
                child: const Text('Add item'),
              ),
            ],
          ),
          if (list.items.isEmpty) const Text('No items yet.'),
          for (var index = 0; index < list.items.length; index++)
            ListTile(
              title: Text(list.items[index]),
              trailing: IconButton(
                tooltip: 'Remove ${list.items[index]}',
                icon: const PhosphorIcon(PhosphorIcons.regular.trash),
                onPressed: () => store.removeShoppingListItem(list, index),
              ),
            ),
          const Text(
            'Local draft only. Submitting or pricing an order is unavailable.',
          ),
        ],
      ),
    ),
  );
}
