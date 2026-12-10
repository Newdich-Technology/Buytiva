import type { ConversationRepository } from '../../../interfaces/conversations/conversationRepository.interface.js';

export async function createConversationCommand(repository: ConversationRepository, actorId: string, requestId: string) {
  return repository.start(actorId, requestId);
}