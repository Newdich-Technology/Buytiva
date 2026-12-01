import type { MessageRepository } from '../../../interfaces/conversations/messageRepository.interface.js';
import type { MessageMediaStore } from '../../../interfaces/conversations/messageMediaStore.interface.js';
import type { SocketPublisher } from '../../../interfaces/conversations/socketPublisher.interface.js';
import type { MessageMediaType, NewMessageInput } from '../../../models/conversations/conversation.model.js';
import { validateImageBytes } from '../../../validators/conversations/conversation.validator.js';

const retentionMilliseconds = 14 * 24 * 60 * 60 * 1000;

export async function sendMessageCommand(
  repository: MessageRepository,
  publisher: SocketPublisher,
  actorId: string,
  conversationId: string,
  input: NewMessageInput
) {
  const message = await repository.create(actorId, conversationId, input);
  publisher.publishMessage(conversationId, message);
  return message;
}

export async function sendMessageWithImageCommand(
  repository: MessageRepository,
  mediaStore: MessageMediaStore,
  publisher: SocketPublisher,
  actorId: string,
  conversationId: string,
  input: NewMessageInput & { bytes: Buffer; mediaType: MessageMediaType; fileName: string },
  now = new Date()
) {
  validateImageBytes(input.bytes, input.mediaType);
  const storageKey = await mediaStore.store(input.bytes, input.mediaType);
  let result;
  try {
    result = await repository.createWithAttachment(actorId, conversationId, {
      clientMessageId: input.clientMessageId,
      content: input.content,
      replyToId: input.replyToId,
      storageKey,
      mediaType: input.mediaType,
      fileName: input.fileName,
      byteSize: input.bytes.length,
      expiresAt: new Date(now.getTime() + retentionMilliseconds)
    });
  } catch (error) {
    try {
      await mediaStore.remove(storageKey);
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Message persistence failed and stored image cleanup also failed.');
    }
    throw error;
  }
  if (!result.created) await mediaStore.remove(storageKey);
  publisher.publishMessage(conversationId, result.message);
  return result.message;
}