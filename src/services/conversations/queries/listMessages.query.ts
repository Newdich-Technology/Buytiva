import type { MessageRepository } from '../../../interfaces/conversations/messageRepository.interface.js';

export async function listMessagesQuery(repository: MessageRepository, actorId: string, conversationId: string, before: Date | null, limit: number) {
  return repository.list(actorId, conversationId, before, limit);
}