import type { MessageView } from '../../models/conversations/conversation.model.js';

export interface SocketPublisher {
  publishMessage(conversationId: string, message: MessageView): void;
}