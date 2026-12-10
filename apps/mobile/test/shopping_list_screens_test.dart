import 'dart:async';

import 'package:buytiva_mobile/features/shopping_lists/create_shopping_list_screen.dart';
import 'package:buytiva_mobile/features/shopping_lists/shopping_list_details_screen.dart';
import 'package:buytiva_mobile/features/shopping_lists/shopping_list_repository.dart';
import 'package:buytiva_mobile/features/shopping_lists/shopping_lists_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

class FakeShoppingLists extends ShoppingListRepository {
  FakeShoppingLists({List<Map<String, dynamic>>? initial})
    : rows = initial ?? [];

  final List<Map<String, dynamic>> rows;
  String? token;
  ShoppingItemInput? savedItem;
  String? createdTitle;
  Completer<void>? createGate;
  bool failList = false;

  @override
  Future<List<Map<String, dynamic>>> list(
    String token, {
    int offset = 0,
    int limit = 20,
  }) async {
    this.token = token;
    if (failList) throw StateError('Shopping lists are unavailable');
    return List.of(rows);
  }

  @override
  Future<Map<String, dynamic>> create(
    String token, {
    required String title,
    String? notes,
  }) async {
    this.token = token;
    createdTitle = title;
    final gate = createGate;
    if (gate != null) await gate.future;
    return {'id': 'new-list', 'title': title, 'notes': notes};
  }

  @override
  Future<Map<String, dynamic>> get(String token, String id) async {
    this.token = token;
    return rows.single;
  }

  @override
  Future<Map<String, dynamic>> addItem(
    String token,
    String id,
    ShoppingItemInput item,
  ) async {
    this.token = token;
    savedItem = item;
    final items = rows.single['items'] as List<dynamic>;
    items.add({'id': 'item-2', ...item.toJson()});
    return rows.single;
  }

  @override
  Future<Map<String, dynamic>> submit(String token, String id) async {
    this.token = token;
    rows.single['status'] = 'SUBMITTED';
    return rows.single;
  }
}

void main() {
  testWidgets(
    'customer list loads authenticated data and reports API failures',
    (tester) async {
      final semantics = tester.ensureSemantics();
      final repo = FakeShoppingLists(
        initial: [
          {
            'id': 'list-1',
            'title': 'Groceries',
            'status': 'DRAFT',
            'items': [],
          },
        ],
      );
      await tester.pumpWidget(
        MaterialApp(
          home: ShoppingListsScreen(
            repository: repo,
            tokenLoader: () async => 'customer-token',
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Groceries'), findsOneWidget);
      expect(repo.token, 'customer-token');

      final failing = FakeShoppingLists()..failList = true;
      await tester.pumpWidget(
        MaterialApp(
          home: ShoppingListsScreen(
            key: UniqueKey(),
            repository: failing,
            tokenLoader: () async => 'customer-token',
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(
        find.textContaining('Shopping lists are unavailable'),
        findsOneWidget,
      );
      final error = find.textContaining('Shopping lists are unavailable');
      expect(
        tester
            .getSemantics(error)
            .getSemanticsData()
            .flagsCollection
            .isLiveRegion,
        isTrue,
      );
      expect(find.text('Try again'), findsOneWidget);
      semantics.dispose();
    },
  );

  testWidgets('shopping list creation submits the entered title', (
    tester,
  ) async {
    final repo = FakeShoppingLists();
    await tester.pumpWidget(
      MaterialApp(
        home: CreateShoppingListScreen(
          repository: repo,
          tokenLoader: () async => 'customer-token',
        ),
      ),
    );
    await tester.enterText(
      find.widgetWithText(TextFormField, 'List name'),
      'Weekend groceries',
    );
    await tester.tap(find.text('Create list'));
    await tester.pumpAndSettle();
    expect(repo.createdTitle, 'Weekend groceries');
    expect(repo.token, 'customer-token');
  });

  testWidgets('announces shopping list creation progress to screen readers', (
    tester,
  ) async {
    final semantics = tester.ensureSemantics();
    final repo = FakeShoppingLists()..createGate = Completer<void>();
    await tester.pumpWidget(
      MaterialApp(
        home: CreateShoppingListScreen(
          repository: repo,
          tokenLoader: () async => 'customer-token',
        ),
      ),
    );
    await tester.enterText(
      find.widgetWithText(TextFormField, 'List name'),
      'Weekend groceries',
    );
    await tester.tap(find.text('Create list'));
    await tester.pump();
    await tester.pump();

    final progress = find.bySemanticsLabel('Creating shopping list');
    expect(progress, findsOneWidget);
    expect(
      tester
          .getSemantics(progress)
          .getSemanticsData()
          .flagsCollection
          .isLiveRegion,
      isTrue,
    );

    repo.createGate!.complete();
    await tester.pumpAndSettle();
    semantics.dispose();
  });

  testWidgets(
    'draft item price converts exactly to minor units and submits the list',
    (tester) async {
      final repo = FakeShoppingLists(
        initial: [
          {
            'id': 'list-1',
            'title': 'Groceries',
            'status': 'DRAFT',
            'notes': null,
            'items': <dynamic>[],
          },
        ],
      );
      await tester.pumpWidget(
        MaterialApp(
          home: ShoppingListDetailsScreen(
            listId: 'list-1',
            repository: repo,
            tokenLoader: () async => 'customer-token',
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Add item'));
      await tester.pumpAndSettle();
      await tester.enterText(
        find.widgetWithText(TextFormField, 'Item name'),
        'Rice',
      );
      await tester.enterText(
        find.widgetWithText(TextFormField, 'Quantity'),
        '1.125',
      );
      await tester.enterText(
        find.widgetWithText(TextFormField, 'Expected unit price (NGN)'),
        '1234.50',
      );
      await tester.tap(find.text('Save item'));
      await tester.pumpAndSettle();
      expect(repo.savedItem?.expectedUnitPriceMinor, '123450');
      expect(repo.savedItem?.quantity, '1.125');
      await tester.tap(find.text('Submit list'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Submit').last);
      await tester.pumpAndSettle();
      expect(repo.rows.single['status'], 'SUBMITTED');
      expect(
        find.text('This list has been submitted and is read-only.'),
        findsOneWidget,
      );
    },
  );
}
