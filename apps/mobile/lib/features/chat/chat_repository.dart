import 'dart:typed_data';
import 'dart:math';

import '../../core/network/api_client.dart';

class ChatRepository {
  ChatRepository({ApiClient? api}) : _api = api ?? ApiClient();

  final ApiClient _api;

  Future<List<Map<String, dynamic>>> listConversations(String token) async =>
      _mapList(await _api.getList('/conversations', token: token));

  Future<List<Map<String, dynamic>>> listRequests(
    String token, {
    required bool procurer,
  }) async => _mapList(
    await _api.getList(
      procurer
          ? '/procurer-services/me/requests?offset=0&limit=100'
          : '/shopping-requests?offset=0&limit=100',
      token: token,
    ),
  );

  Future<Map<String, dynamic>> createConversation(
    String token,
    String requestId,
  ) => _api.post('/conversations', {'requestId': requestId}, token: token);

  Future<List<Map<String, dynamic>>> listMessages(
    String token,
    String conversationId,
  ) async => _mapList(
    await _api.getList(
      '/conversations/${Uri.encodeComponent(conversationId)}/messages?limit=100',
      token: token,
    ),
  );

  Future<Map<String, dynamic>> sendMessage(
    String token,
    String conversationId, {
    required String clientMessageId,
    required String content,
    String? replyToId,
  }) => _api.post(
    '/conversations/${Uri.encodeComponent(conversationId)}/messages',
    {
      'clientMessageId': clientMessageId,
      'content': content,
      'replyToId': replyToId,
    },
    token: token,
  );

  Future<Map<String, dynamic>> sendImage(
    String token,
    String conversationId, {
    required String clientMessageId,
    required Uint8List bytes,
    required String fileName,
    required String mediaType,
    String? content,
    String? replyToId,
  }) => _api.postMultipart(
    '/conversations/${Uri.encodeComponent(conversationId)}/attachments',
    fields: {
      'clientMessageId': clientMessageId,
      'content': content ?? '',
      'replyToId': replyToId ?? '',
    },
    bytes: bytes,
    fileName: fileName,
    mediaType: mediaType,
    token: token,
  );

  Future<Map<String, dynamic>> createSocketTicket(String token) =>
      _api.post('/auth/socket-ticket', const {}, token: token);

  Future<ApiBinaryResponse> getImage(String token, String attachmentId) =>
      _api.getBytes(
        '/conversations/attachments/${Uri.encodeComponent(attachmentId)}',
        token: token,
      );

  List<Map<String, dynamic>> _mapList(List<dynamic> items) =>
      items.map((item) => Map<String, dynamic>.from(item as Map)).toList();
}

String createClientMessageId() {
  final random = Random.secure();
  final values = List<int>.generate(16, (_) => random.nextInt(256));
  values[6] = (values[6] & 0x0f) | 0x40;
  values[8] = (values[8] & 0x3f) | 0x80;
  final hex = values
      .map((value) => value.toRadixString(16).padLeft(2, '0'))
      .join();
  return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
}
