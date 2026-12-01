import { AppError } from '../../errors/app.error.js';
import { ErrorCode } from '../../enums/errorCode.enum.js';
import type { MessageRepository } from '../../interfaces/conversations/messageRepository.interface.js';
import type { MessageMediaStore } from '../../interfaces/conversations/messageMediaStore.interface.js';
import type { SocketPublisher } from '../../interfaces/conversations/socketPublisher.interface.js';
import type { MessageMediaType, NewMessageInput } from '../../models/conversations/conversation.model.js';
import { sendMessageCommand, sendMessageWithImageCommand } from '../../services/conversations/commands/sendMessage.command.js';
import { listMessagesQuery } from '../../services/conversations/queries/listMessages.query.js';

export class MessageController {
  constructor(
    private readonly repository: MessageRepository,
    private readonly mediaStore: MessageMediaStore,
    private readonly publisher: SocketPublisher
  ) {}

  list(actorId: string, conversationId: string, before: Date | null, limit: number) {
    return listMessagesQuery(this.repository, actorId, conversationId, before, limit);
  }

  send(actorId: string, conversationId: string, input: NewMessageInput) {
    return sendMessageCommand(this.repository, this.publisher, actorId, conversationId, input);
  }

  sendImage(actorId: string, conversationId: string, input: NewMessageInput & { bytes: Buffer; mediaType: MessageMediaType; fileName: string }) {
    return sendMessageWithImageCommand(this.repository, this.mediaStore, this.publisher, actorId, conversationId, input);
  }

  async readAttachment(actorId: string, attachmentId: string) {
    const metadata = await this.repository.getAttachment(actorId, attachmentId);
    if (!metadata) throw new AppError(ErrorCode.NOT_FOUND, 404, 'Image is unavailable or has expired.');
    const bytes = await this.mediaStore.read(metadata.storageKey);
    if (!bytes) throw new AppError(ErrorCode.NOT_FOUND, 404, 'Image is unavailable or has expired.');
    return { bytes, mediaType: metadata.mediaType };
  }
}