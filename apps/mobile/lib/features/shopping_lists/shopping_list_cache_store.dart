import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class ShoppingListCacheStore {
  const ShoppingListCacheStore({
    FlutterSecureStorage storage = const FlutterSecureStorage(),
  }) : _storage = storage;

  final FlutterSecureStorage _storage;

  String _key(String ownerId) => 'buytiva_shopping_lists_cache_$ownerId';

  Future<List<Map<String, dynamic>>?> read(String ownerId) async {
    final value = await _storage.read(key: _key(ownerId));
    if (value == null) return null;
    final decoded = jsonDecode(value);
    if (decoded is! List) {
      throw const FormatException('Saved shopping-list cache is invalid.');
    }
    return decoded
        .map((item) => Map<String, dynamic>.from(item as Map))
        .toList();
  }

  Future<void> write(String ownerId, List<Map<String, dynamic>> lists) =>
      _storage.write(key: _key(ownerId), value: jsonEncode(lists));

  Future<void> clear(String ownerId) => _storage.delete(key: _key(ownerId));
}
