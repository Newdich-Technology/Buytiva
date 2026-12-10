import 'package:flutter/material.dart';

import 'demo_common.dart';
import 'demo_store.dart';

class DemoConversationScreen extends StatefulWidget {
  const DemoConversationScreen({
    super.key,
    required this.store,
    this.support = false,
  });
  final DemoStore store;
  final bool support;

  @override
  State<DemoConversationScreen> createState() => _DemoConversationScreenState();
}

class _DemoConversationScreenState extends State<DemoConversationScreen> {
  final message = TextEditingController();

  @override
  void dispose() {
    message.dispose();
    super.dispose();
  }

  void addLocalMessage() {
    if (message.text.trim().isEmpty) return;
    widget.store.addDemoMessage(message.text, support: widget.support);
    message.clear();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(widget.support ? 'Demo support' : 'Demo messages'),
    ),
    body: ListenableBuilder(
      listenable: widget.store,
      builder: (context, _) => ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const DemoNotice(),
          Text(
            widget.support
                ? 'Messages stay on this device and are not sent to support.'
                : 'Messages stay on this device and are not sent to anyone.',
          ),
          for (final entry
              in widget.support
                  ? widget.store.supportMessages
                  : widget.store.messages)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Text(entry),
              ),
            ),
          TextField(
            controller: message,
            maxLength: 500,
            minLines: 1,
            maxLines: 4,
            decoration: const InputDecoration(labelText: 'Local message'),
          ),
          FilledButton(
            onPressed: addLocalMessage,
            child: const Text('Add local message'),
          ),
        ],
      ),
    ),
  );
}
