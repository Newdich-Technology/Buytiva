import 'package:flutter/material.dart';
import 'package:phosphor_flutter/phosphor_flutter.dart';

import '../../core/auth/secure_session_store.dart';
import 'chat_provider.dart';
import 'chat_screen.dart';

class ConversationsScreen extends StatefulWidget {
  const ConversationsScreen({super.key});

  @override
  State<ConversationsScreen> createState() => _ConversationsScreenState();
}

class _ConversationsScreenState extends State<ConversationsScreen> {
  final _provider = ChatProvider();
  Map<String, dynamic>? _session;
  String? _sessionError;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _provider.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final session = await const SecureSessionStore().read();
      if (session == null) {
        if (!mounted) return;
        setState(() => _sessionError = 'Sign in to view your messages.');
        return;
      }
      final user = Map<String, dynamic>.from(session['user'] as Map);
      final roles = user['roles'] as List<dynamic>? ?? [];
      final role =
          user['currentRole'] ?? (roles.isEmpty ? 'CUSTOMER' : roles.first);
      if (!mounted) return;
      setState(() {
        _session = {...session, 'activeUserId': user['id'], 'activeRole': role};
        _sessionError = null;
      });
      await _provider.load(
        session['accessToken'] as String,
        procurer: role == 'PROCURER',
      );
    } on FormatException catch (error) {
      setState(() => _sessionError = error.message);
    }
  }

  Future<void> _open(Map<String, dynamic> conversation) async {
    final session = _session;
    if (session == null) return;
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => ChatScreen(
          conversation: conversation,
          ownerId: session['activeUserId'] as String,
          token: session['accessToken'] as String,
        ),
      ),
    );
  }

  Future<void> _start(String requestId) async {
    final session = _session;
    if (session == null) return;
    final conversation = await _provider.openConversation(
      session['accessToken'] as String,
      requestId,
    );
    if (conversation != null && mounted) await _open(conversation);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Messages')),
    body: _sessionError != null
        ? Center(child: Text(_sessionError!, textAlign: TextAlign.center))
        : AnimatedBuilder(
            animation: _provider,
            builder: (context, _) => RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  if (_provider.errorMessage != null)
                    _ErrorCard(
                      message: _provider.errorMessage!,
                      onRetry: _load,
                    ),
                  if (_provider.requestError != null)
                    _ErrorCard(
                      message: _provider.requestError!,
                      onRetry: _load,
                    ),
                  if (_provider.isBusy && _provider.conversations.isEmpty)
                    const Center(
                      child: Padding(
                        padding: EdgeInsets.all(32),
                        child: CircularProgressIndicator(),
                      ),
                    ),
                  if (_provider.conversations.isEmpty &&
                      !_provider.isBusy &&
                      _provider.errorMessage == null)
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 22),
                      child: Text(
                        'No conversations yet. Start from one of your shopping requests.',
                      ),
                    ),
                  ..._provider.conversations.map(
                    (conversation) => _ConversationTile(
                      conversation: conversation,
                      onTap: () => _open(conversation),
                    ),
                  ),
                  if (_provider.requests.isNotEmpty) ...[
                    const Padding(
                      padding: EdgeInsets.only(top: 24, bottom: 8),
                      child: Text(
                        'Shopping requests',
                        style: TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    ..._provider.requests
                        .where((request) {
                          final id = request['id'];
                          return request['status'] != 'CANCELLED' &&
                              !_provider.conversations.any(
                                (conversation) =>
                                    conversation['requestId'] == id,
                              );
                        })
                        .map(
                          (request) => Card(
                            child: ListTile(
                              title: Text(
                                (request['list'] as Map?)?['title']
                                        ?.toString() ??
                                    'Shopping request',
                              ),
                              subtitle: Text(
                                '${request['status']} · ${_formatDate(request['createdAt'])}',
                              ),
                              trailing: const PhosphorIcon(
                                PhosphorIcons.regular.chatCircle,
                              ),
                              onTap: () => _start(request['id'] as String),
                            ),
                          ),
                        ),
                  ],
                ],
              ),
            ),
          ),
  );
}

class _ConversationTile extends StatelessWidget {
  const _ConversationTile({required this.conversation, required this.onTap});
  final Map<String, dynamic> conversation;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final lastMessage = conversation['lastMessage'] as Map<String, dynamic>?;
    final preview =
        lastMessage?['content'] as String? ??
        ((lastMessage?['attachments'] as List?)?.isNotEmpty == true
            ? 'Image'
            : 'No messages yet');
    final name =
        conversation['otherParticipantName'] as String? ??
        'Buytiva participant';
    return Card(
      child: ListTile(
        leading: CircleAvatar(
          child: Text(name.isEmpty ? 'B' : name.substring(0, 1).toUpperCase()),
        ),
        title: Text(name),
        subtitle: Text(preview, maxLines: 1, overflow: TextOverflow.ellipsis),
        trailing: const PhosphorIcon(PhosphorIcons.regular.caretRight),
        onTap: onTap,
      ),
    );
  }
}

class _ErrorCard extends StatelessWidget {
  const _ErrorCard({required this.message, required this.onRetry});
  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Card(
    color: Theme.of(context).colorScheme.errorContainer,
    child: ListTile(
      title: Text(message),
      trailing: IconButton(
        onPressed: onRetry,
        icon: const PhosphorIcon(PhosphorIcons.regular.arrowsClockwise),
        tooltip: 'Retry',
      ),
    ),
  );
}

String _formatDate(dynamic value) {
  final parsed = DateTime.tryParse(value?.toString() ?? '');
  return parsed == null ? '' : '${parsed.day}/${parsed.month}/${parsed.year}';
}
