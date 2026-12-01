import type { ConversationRepository } from '../../interfaces/conversations/conversationRepository.interface.js';
import { createConversationCommand } from '../../services/conversations/commands/createConversation.command.js';
import { getConversationQuery } from '../../services/conversations/queries/getConversation.query.js';
import { listConversationsQuery } from '../../services/conversations/queries/listConversations.query.js';

export class ConversationController {
  constructor(private readonly repository: ConversationRepository) {}

  create(actorId: string, requestId: string) {
    return createConversationCommand(this.repository, actorId, requestId);
  }

  get(actorId: string, conversationId: string) {
    return getConversationQuery(this.repository, actorId, conversationId);
  }

  list(actorId: string) {
    return listConversationsQuery(this.repository, actorId);
  }
}