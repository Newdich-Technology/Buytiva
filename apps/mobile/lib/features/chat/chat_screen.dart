import 'dart:async';

import 'package:flutter/material.dart';

import '../../core/network/api_error.dart';
import 'chat_message_bubble.dart';
import 'chat_composer.dart';
import 'chat_realtime.dart';
import 'chat_repository.dart';
import 'message_cache_store.dart';

class ChatScreen extends StatefulWidget {
  const ChatScreen({
    super.key,
    required this.conversation,
    required this.ownerId,
    required this.token,
  });
  final Map<String, dynamic> conversation;
  final String ownerId;
  final String token;

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _repository = ChatRepository();
  final _cache = const MessageCacheStore();
  final _scrollController = ScrollController();
  List<Map<String, dynamic>> _messages = [];
  Map<String, dynamic>? _replyTo;
  String? _error;
  String _connection = 'Connecting…';
  bool _loading = true;
  late final ChatRealtimeConnection _realtime;

  String get _conversationId => widget.conversation['id'] as String;

  @override
  void initState() {
    super.initState();
    _realtime = ChatRealtimeConnection(
      repository: _repository,
      token: widget.token,
      conversationId: _conversationId,
      onMessage: _appendMessage,
      onStatus: (status) {
        if (mounted) setState(() => _connection = status);
      },
    );
    _loadMessages();
  }

  @override
  void dispose() {
    _realtime.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _loadMessages() async {
    String? cacheError;
    try {
      final cached = await _cache.read(widget.ownerId, _conversationId);
      if (cached != null && mounted) setState(() => _messages = cached);
      if (cached != null &&
          await _cache.isRecent(widget.ownerId, _conversationId)) {
        if (mounted)
          setState(() {
            _loading = false;
            _error = null;
          });
        if (mounted) unawaited(_realtime.connect());
        return;
      }
    } on FormatException catch (error) {
      cacheError = error.message;
    } on Exception catch (error) {
      cacheError = 'Device message cache could not be read: $error';
    }
    try {
      final messages = await _repository.listMessages(
        widget.token,
        _conversationId,
      );
      if (!mounted) return;
      setState(() {
        _messages = messages;
        _error = cacheError;
        _loading = false;
      });
      await _saveCache();
      _scrollToLatest();
    } on ApiError catch (error) {
      if (!mounted) return;
      setState(() {
        _error = _messages.isEmpty
            ? error.message
            : 'Offline. Showing messages saved on this device.';
        _loading = false;
      });
    } on Exception catch (error) {
      if (!mounted) return;
      setState(() {
        _error = _messages.isEmpty
            ? 'Messages could not be loaded: $error'
            : 'Offline. Showing messages saved on this device.';
        _loading = false;
      });
    }
    if (mounted) unawaited(_realtime.connect());
  }

  Future<void> _saveCache() async {
    try {
      await _cache.write(widget.ownerId, _conversationId, _messages);
    } on Exception catch (error) {
      if (mounted)
        setState(
          () => _error =
              'Messages are saved on the server, but device cache failed: $error',
        );
    }
  }

  void _appendMessage(Map<String, dynamic> message) {
    if (message['conversationId'] != _conversationId) return;
    if (mounted) {
      setState(() {
        _messages =
            [..._messages.where((item) => item['id'] != message['id']), message]
              ..sort(
                (left, right) => (left['createdAt'] as String).compareTo(
                  right['createdAt'] as String,
                ),
              );
      });
      unawaited(_saveCache());
      _scrollToLatest();
    }
  }

  void _scrollToLatest() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients)
        _scrollController.jumpTo(_scrollController.position.maxScrollExtent);
    });
  }

  @override
  Widget build(BuildContext context) {
    final name =
        widget.conversation['otherParticipantName'] as String? ??
        'Buytiva participant';
    return Scaffold(
      appBar: AppBar(
        title: Text(name),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(22),
          child: Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Text(
              _connection,
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ),
        ),
      ),
      body: Column(
        children: [
          if (_error != null)
            MaterialBanner(
              content: Text(_error!),
              actions: [
                TextButton(
                  onPressed: _loadMessages,
                  child: const Text('Retry'),
                ),
              ],
            ),
          Expanded(
            child: _loading && _messages.isEmpty
                ? const Center(child: CircularProgressIndicator())
                : ListView(
                    controller: _scrollController,
                    padding: const EdgeInsets.all(14),
                    children: _messages
                        .map(
                          (message) => ChatMessageBubble(
                            message: message,
                            ownerId: widget.ownerId,
                            token: widget.token,
                            repository: _repository,
                            onReply: (selected) =>
                                setState(() => _replyTo = selected),
                          ),
                        )
                        .toList(),
                  ),
          ),
          ChatComposer(
            repository: _repository,
            token: widget.token,
            conversationId: _conversationId,
            replyTo: _replyTo,
            onMessageSent: (message) {
              _appendMessage(message);
              setState(() => _replyTo = null);
            },
            onReplyCancelled: () => setState(() => _replyTo = null),
          ),
        ],
      ),
    );
  }
}
