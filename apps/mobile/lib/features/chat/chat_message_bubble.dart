import 'dart:typed_data';

import 'package:flutter/material.dart';

import '../../core/network/api_error.dart';
import 'chat_repository.dart';

class ChatMessageBubble extends StatefulWidget {
  const ChatMessageBubble({
    super.key,
    required this.message,
    required this.ownerId,
    required this.token,
    required this.repository,
    required this.onReply,
  });

  final Map<String, dynamic> message;
  final String ownerId;
  final String token;
  final ChatRepository repository;
  final ValueChanged<Map<String, dynamic>> onReply;

  @override
  State<ChatMessageBubble> createState() => _ChatMessageBubbleState();
}

class _ChatMessageBubbleState extends State<ChatMessageBubble> {
  final Map<String, Future<Uint8List?>> _imageLoads = {};

  Future<Uint8List?> _loadImage(String id) async {
    try {
      return (await widget.repository.getImage(widget.token, id)).bytes;
    } on ApiError {
      return null;
    }
  }

  @override
  Widget build(BuildContext context) {
    final message = widget.message;
    final own = message['senderId'] == widget.ownerId;
    final reply = message['replyTo'] as Map<String, dynamic>?;
    final attachments = message['attachments'] as List? ?? const [];
    return Align(
      alignment: own ? Alignment.centerRight : Alignment.centerLeft,
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: MediaQuery.sizeOf(context).width * .78,
        ),
        child: Card(
          color: own ? Theme.of(context).colorScheme.primaryContainer : null,
          child: InkWell(
            onLongPress: () => widget.onReply(message),
            child: Padding(
              padding: const EdgeInsets.all(10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (reply != null)
                    Text(
                      '↪ ${reply['senderName'] ?? 'Reply'}: ${reply['content'] ?? 'Image'}',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ...attachments.map(_buildAttachment),
                  if (message['content'] is String &&
                      (message['content'] as String).isNotEmpty)
                    Text(message['content'] as String),
                  const SizedBox(height: 4),
                  Text(
                    _formatTime(message['createdAt']),
                    style: Theme.of(context).textTheme.labelSmall,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildAttachment(dynamic raw) {
    final attachment = Map<String, dynamic>.from(raw as Map);
    final id = attachment['id'] as String;
    final future = _imageLoads.putIfAbsent(id, () => _loadImage(id));
    return FutureBuilder<Uint8List?>(
      future: future,
      builder: (context, snapshot) => snapshot.data == null
          ? const Padding(
              padding: EdgeInsets.all(12),
              child: Text('Image unavailable or expired'),
            )
          : Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Image.memory(snapshot.data!, fit: BoxFit.contain),
            ),
    );
  }

  String _formatTime(dynamic value) {
    final date = DateTime.tryParse(value?.toString() ?? '');
    if (date == null) return '';
    final local = date.toLocal();
    return '${local.day}/${local.month}/${local.year} ${local.hour.toString().padLeft(2, '0')}:${local.minute.toString().padLeft(2, '0')}';
  }
}
