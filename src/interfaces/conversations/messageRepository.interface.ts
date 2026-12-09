import type {
  ExpiredMessageAttachment,
  MessageView,
  NewMessageAttachmentInput,
  NewMessageInput
} from '../../models/conversations/conversation.model.js';

export interface MessageRepository {
  list(actorId: string, conversationId: string, before: Date | null, limit: number): Promise<MessageView[]>;
  findByClientId(actorId: string, conversationId: string, clientMessageId: string): Promise<MessageView | null>;
  create(actorId: string, conversationId: string, input: NewMessageInput): Promise<MessageView>;
  createWithAttachment(actorId: string, conversationId: string, input: NewMessageAttachmentInput): Promise<{ message: MessageView; created: boolean }>;
  getAttachment(actorId: string, attachmentId: string): Promise<{ storageKey: string; mediaType: string } | null>;
  listExpiredAttachments(now: Date, limit: number): Promise<ExpiredMessageAttachment[]>;
  markExpiredAttachmentsDeleted(ids: readonly string[], now: Date): Promise<number>;
}