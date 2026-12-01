import type { ConversationRepository } from '../../../interfaces/conversations/conversationRepository.interface.js';

export async function listConversationsQuery(repository: ConversationRepository, actorId: string) {
  return repository.list(actorId);
}