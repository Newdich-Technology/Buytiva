import 'dart:async';

import 'package:socket_io_client/socket_io_client.dart' as socket_io_client;

import '../../app/app_config.dart';
import '../../core/network/api_error.dart';
import 'chat_repository.dart';

class ChatRealtimeConnection {
  ChatRealtimeConnection({
    required ChatRepository repository,
    required this.token,
    required this.conversationId,
    required this.onMessage,
    required this.onStatus,
  }) : _repository = repository;

  final ChatRepository _repository;
  final String token;
  final String conversationId;
  final void Function(Map<String, dynamic>) onMessage;
  final void Function(String) onStatus;
  socket_io_client.Socket? _socket;
  Timer? _reconnectTimer;
  bool _disposed = false;
  bool _connecting = false;

  Future<void> connect() async {
    if (_disposed || _connecting) return;
    _connecting = true;
    try {
      final ticket = await _repository.createSocketTicket(token);
      if (_disposed) return;
      final socket = socket_io_client.io(Uri.parse(apiBaseUrl).origin, {
        'transports': ['websocket'],
        'auth': {'token': ticket['ticket']},
        'autoConnect': false,
        'reconnection': false,
      });
      _socket = socket;
      socket.onConnect((_) {
        _reconnectTimer?.cancel();
        onStatus('Live');
        socket.emitWithAck(
          'conversation:join',
          conversationId,
          ack: (result) {
            onStatus(
              result is Map && result['ok'] == true ? 'Live' : 'Not authorized',
            );
          },
        );
      });
      socket.on('conversation.message.created', (dynamic data) {
        if (data is Map && data['conversationId'] == conversationId) {
          onMessage(Map<String, dynamic>.from(data));
        }
      });
      socket.onConnectError((_) {
        onStatus('Offline · saved messages shown');
        _scheduleReconnect(socket);
      });
      socket.onDisconnect((_) {
        onStatus('Reconnecting…');
        _scheduleReconnect(socket);
      });
      socket.connect();
    } on ApiError catch (error) {
      onStatus(error.message);
      _scheduleReconnect(_socket);
    } on FormatException catch (error) {
      onStatus(error.message);
      _scheduleReconnect(_socket);
    } finally {
      _connecting = false;
    }
  }

  void _scheduleReconnect(socket_io_client.Socket? socket) {
    if (_disposed) return;
    _reconnectTimer?.cancel();
    _reconnectTimer = Timer(const Duration(seconds: 3), () {
      socket?.dispose();
      if (identical(_socket, socket)) _socket = null;
      unawaited(connect());
    });
  }

  void dispose() {
    _disposed = true;
    _reconnectTimer?.cancel();
    _socket?.emit('conversation:leave', conversationId);
    _socket?.dispose();
  }
}
