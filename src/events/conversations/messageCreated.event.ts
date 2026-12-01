import type { MessageView } from '../../models/conversations/conversation.model.js';

export interface MessageCreatedEvent {
  readonly type: 'conversation.message.created';
  readonly conversationId: string;
  readonly message: MessageView;
}

export function createMessageCreatedEvent(conversationId: string, message: MessageView): MessageCreatedEvent {
  return { type: 'conversation.message.created', conversationId, message };
}