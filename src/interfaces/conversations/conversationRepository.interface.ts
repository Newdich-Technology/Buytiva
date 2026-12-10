import type { ConversationView } from '../../models/conversations/conversation.model.js';

export interface ConversationRepository {
  start(actorId: string, requestId: string): Promise<ConversationView>;
  list(actorId: string): Promise<ConversationView[]>;
  get(actorId: string, conversationId: string): Promise<ConversationView | null>;
  canAccess(actorId: string, conversationId: string): Promise<boolean>;
}