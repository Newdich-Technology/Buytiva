import { AppError } from '../../../errors/app.error.js';
import { ErrorCode } from '../../../enums/errorCode.enum.js';
import type { ConversationRepository } from '../../../interfaces/conversations/conversationRepository.interface.js';

export async function getConversationQuery(repository: ConversationRepository, actorId: string, conversationId: string) {
  const conversation = await repository.get(actorId, conversationId);
  if (!conversation) throw new AppError(ErrorCode.NOT_FOUND, 404, 'Conversation not found.');
  return conversation;
}