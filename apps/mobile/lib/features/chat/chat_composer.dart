import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:phosphor_flutter/phosphor_flutter.dart';

import '../../core/network/api_error.dart';
import 'chat_repository.dart';

class ChatComposer extends StatefulWidget {
  const ChatComposer({
    super.key,
    required this.repository,
    required this.token,
    required this.conversationId,
    required this.replyTo,
    required this.onMessageSent,
    required this.onReplyCancelled,
  });

  final ChatRepository repository;
  final String token;
  final String conversationId;
  final Map<String, dynamic>? replyTo;
  final ValueChanged<Map<String, dynamic>> onMessageSent;
  final VoidCallback onReplyCancelled;

  @override
  State<ChatComposer> createState() => _ChatComposerState();
}

class _ChatComposerState extends State<ChatComposer> {
  final _picker = ImagePicker();
  final _controller = TextEditingController();
  bool _sending = false;
  String? _error;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _sendText() async {
    final content = _controller.text.trim();
    if (content.isEmpty || _sending) return;
    await _send(content: content);
  }

  Future<void> _sendImage() async {
    final image = await _picker.pickImage(
      source: ImageSource.gallery,
      imageQuality: 85,
      maxWidth: 2000,
      maxHeight: 2000,
    );
    if (image == null || !mounted) return;
    final name = image.name.toLowerCase();
    final mediaType = name.endsWith('.png')
        ? 'image/png'
        : name.endsWith('.webp')
        ? 'image/webp'
        : name.endsWith('.jpg') || name.endsWith('.jpeg')
        ? 'image/jpeg'
        : null;
    if (mediaType == null) {
      setState(() => _error = 'Choose a JPEG, PNG, or WebP image.');
      return;
    }
    try {
      final bytes = await image.readAsBytes();
      if (bytes.length > 5 * 1024 * 1024) {
        setState(() => _error = 'Images must be no larger than 5 MB.');
        return;
      }
      await _send(
        imageBytes: bytes,
        fileName: image.name,
        mediaType: mediaType,
      );
    } on Exception catch (error) {
      if (mounted) setState(() => _error = 'Image could not be read: $error');
    }
  }

  Future<void> _send({
    String? content,
    Uint8List? imageBytes,
    String? fileName,
    String? mediaType,
  }) async {
    setState(() {
      _sending = true;
      _error = null;
    });
    try {
      final clientId = createClientMessageId();
      final replyId = widget.replyTo?['id'] as String?;
      final message = imageBytes == null
          ? await widget.repository.sendMessage(
              widget.token,
              widget.conversationId,
              clientMessageId: clientId,
              content: content!,
              replyToId: replyId,
            )
          : await widget.repository.sendImage(
              widget.token,
              widget.conversationId,
              clientMessageId: clientId,
              bytes: imageBytes,
              fileName: fileName!,
              mediaType: mediaType!,
              content: content,
              replyToId: replyId,
            );
      widget.onMessageSent(message);
      if (mounted) _controller.clear();
    } on ApiError catch (error) {
      if (mounted) setState(() => _error = error.message);
    } on Exception catch (error) {
      if (mounted) setState(() => _error = 'Message could not be sent: $error');
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) => Column(
    mainAxisSize: MainAxisSize.min,
    children: [
      if (_error != null)
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14),
          child: Text(
            _error!,
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
        ),
      if (widget.replyTo != null)
        ListTile(
          dense: true,
          title: Text(
            'Replying to ${widget.replyTo?['senderName'] ?? 'message'}',
          ),
          subtitle: Text(
            widget.replyTo?['content'] as String? ?? 'Image',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
          trailing: IconButton(
            onPressed: widget.onReplyCancelled,
            icon: const PhosphorIcon(PhosphorIcons.regular.x),
            tooltip: 'Cancel reply',
          ),
        ),
      SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(12, 6, 12, 12),
          child: Row(
            children: [
              IconButton(
                onPressed: _sending ? null : _sendImage,
                icon: const PhosphorIcon(PhosphorIcons.regular.image),
                tooltip: 'Attach image',
              ),
              Expanded(
                child: TextField(
                  controller: _controller,
                  maxLength: 4000,
                  minLines: 1,
                  maxLines: 4,
                  decoration: const InputDecoration(
                    hintText: 'Write a message…',
                    counterText: '',
                  ),
                  onSubmitted: (_) => _sendText(),
                ),
              ),
              IconButton(
                onPressed: _sending ? null : _sendText,
                icon: const PhosphorIcon(PhosphorIcons.regular.paperPlaneRight),
                tooltip: 'Send message',
              ),
            ],
          ),
        ),
      ),
      const Padding(
        padding: EdgeInsets.only(bottom: 8),
        child: Text(
          'Images expire after 14 days.',
          style: TextStyle(fontSize: 11),
        ),
      ),
    ],
  );
}
