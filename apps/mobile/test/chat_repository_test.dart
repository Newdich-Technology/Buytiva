import 'package:flutter_test/flutter_test.dart';

import 'package:buytiva_mobile/features/chat/chat_repository.dart';

void main() {
  test('creates unique UUIDv4 identifiers for persisted message retries', () {
    final first = createClientMessageId();
    final second = createClientMessageId();
    final uuidV4 = RegExp(
      r'^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',
    );

    expect(uuidV4.hasMatch(first), isTrue);
    expect(uuidV4.hasMatch(second), isTrue);
    expect(second, isNot(first));
  });
}
