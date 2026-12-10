import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class MessageCacheStore {
  const MessageCacheStore({
    FlutterSecureStorage storage = const FlutterSecureStorage(),
  }) : _storage = storage;

  final FlutterSecureStorage _storage;

  String _key(String ownerId, String conversationId) =>
      'buytiva_messages_v1_${ownerId}_$conversationId';
  String _savedAtKey(String ownerId, String conversationId) =>
      '${_key(ownerId, conversationId)}_saved_at';

  Future<List<Map<String, dynamic>>?> read(
    String ownerId,
    String conversationId,
  ) async {
    final value = await _storage.read(key: _key(ownerId, conversationId));
    if (value == null) return null;
    final decoded = jsonDecode(value);
    if (decoded is! List ||
        decoded.any((item) => item is! Map<String, dynamic>)) {
      throw const FormatException('Saved messages cache is invalid.');
    }
    return decoded.cast<Map<String, dynamic>>();
  }

  Future<void> write(
    String ownerId,
    String conversationId,
    List<Map<String, dynamic>> messages,
  ) async {
    await _storage.write(
      key: _key(ownerId, conversationId),
      value: jsonEncode(messages.take(100).toList()),
    );
    await _storage.write(
      key: _savedAtKey(ownerId, conversationId),
      value: DateTime.now().millisecondsSinceEpoch.toString(),
    );
  }

  Future<bool> isRecent(String ownerId, String conversationId) async {
    final value = await _storage.read(
      key: _savedAtKey(ownerId, conversationId),
    );
    final savedAt = int.tryParse(value ?? '');
    return savedAt != null &&
        DateTime.now().millisecondsSinceEpoch - savedAt < 30000;
  }

  Future<void> clear(String ownerId, String conversationId) async {
    await _storage.delete(key: _key(ownerId, conversationId));
    await _storage.delete(key: _savedAtKey(ownerId, conversationId));
  }
}
