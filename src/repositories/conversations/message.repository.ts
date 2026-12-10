import { Prisma, type PrismaClient } from '../../generated/prisma/client.js';
import type { MessageRepository } from '../../interfaces/conversations/messageRepository.interface.js';
import type { MessageView, NewMessageAttachmentInput, NewMessageInput } from '../../models/conversations/conversation.model.js';
import { AppError } from '../../errors/app.error.js';
import { ErrorCode } from '../../enums/errorCode.enum.js';
import { messageReadInclude, toMessageView } from './messageRead.repository.js';

const unavailable = () => new AppError(ErrorCode.NOT_FOUND, 404, 'Conversation or message unavailable.');
const duplicateMessage = () => new AppError(ErrorCode.CONFLICT, 409, 'Message identifier was already used in another conversation.');
const participantWhere = (actorId: string): Prisma.ShoppingRequestWhereInput => ({
  OR: [{ customerId: actorId }, { procurerId: actorId }]
});

export class PrismaMessageRepository implements MessageRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(actorId: string, conversationId: string, before: Date | null, limit: number): Promise<MessageView[]> {
    if (!await this.canAccess(actorId, conversationId)) throw unavailable();
    const rows = await this.prisma.message.findMany({
      where: { conversationId, ...(before ? { createdAt: { lt: before } } : {}) },
      include: messageReadInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit
    });
    return rows.reverse().map(toMessageView);
  }

  async findByClientId(actorId: string, conversationId: string, clientMessageId: string): Promise<MessageView | null> {
    const row = await this.prisma.message.findFirst({
      where: { senderId: actorId, clientMessageId, conversation: { is: { id: conversationId, request: participantWhere(actorId) } } },
      include: messageReadInclude
    });
    return row ? toMessageView(row) : null;
  }

  async create(actorId: string, conversationId: string, input: NewMessageInput): Promise<MessageView> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.requireConversation(tx, actorId, conversationId);
        const existing = await tx.message.findUnique({ where: { senderId_clientMessageId: { senderId: actorId, clientMessageId: input.clientMessageId } }, include: messageReadInclude });
        if (existing) {
          if (existing.conversationId !== conversationId) throw duplicateMessage();
          return toMessageView(existing);
        }
        await this.requireReply(tx, conversationId, input.replyToId);
        const row = await tx.message.create({
          data: { conversationId, senderId: actorId, clientMessageId: input.clientMessageId, content: input.content, replyToId: input.replyToId },
          include: messageReadInclude
        });
        await tx.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
        return toMessageView(row);
      });
    } catch (error) {
      const retry = await this.findByClientId(actorId, conversationId, input.clientMessageId);
      if (retry) return retry;
      throw error;
    }
  }

  async createWithAttachment(actorId: string, conversationId: string, input: NewMessageAttachmentInput): Promise<{ message: MessageView; created: boolean }> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.requireConversation(tx, actorId, conversationId);
        const existing = await tx.message.findUnique({ where: { senderId_clientMessageId: { senderId: actorId, clientMessageId: input.clientMessageId } }, include: messageReadInclude });
        if (existing) {
          if (existing.conversationId !== conversationId) throw duplicateMessage();
          return { message: toMessageView(existing), created: false };
        }
        await this.requireReply(tx, conversationId, input.replyToId);
        const row = await tx.message.create({
          data: {
            conversationId,
            senderId: actorId,
            clientMessageId: input.clientMessageId,
            content: input.content,
            replyToId: input.replyToId,
            attachments: { create: {
              storageKey: input.storageKey,
              mediaType: input.mediaType,
              fileName: input.fileName,
              byteSize: input.byteSize,
              expiresAt: input.expiresAt
            } }
          },
          include: messageReadInclude
        });
        await tx.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
        return { message: toMessageView(row), created: true };
      });
    } catch (error) {
      const retry = await this.findByClientId(actorId, conversationId, input.clientMessageId);
      if (retry) return { message: retry, created: false };
      throw error;
    }
  }

  async getAttachment(actorId: string, attachmentId: string): Promise<{ storageKey: string; mediaType: string } | null> {
    const row = await this.prisma.messageAttachment.findFirst({
      where: {
        id: attachmentId,
        expiresAt: { gt: new Date() },
        message: { conversation: { request: participantWhere(actorId) } }
      },
      select: { storageKey: true, mediaType: true }
    });
    return row;
  }

  async listExpiredAttachments(now: Date, limit: number) {
    return this.prisma.messageAttachment.findMany({
      where: { expiresAt: { lte: now }, mediaDeletedAt: null },
      select: { id: true, storageKey: true },
      orderBy: [{ expiresAt: 'asc' }, { id: 'asc' }],
      take: limit
    });
  }

  async markExpiredAttachmentsDeleted(ids: readonly string[], now: Date): Promise<number> {
    if (!ids.length) return 0;
    const result = await this.prisma.messageAttachment.updateMany({
      where: { id: { in: [...ids] }, expiresAt: { lte: now }, mediaDeletedAt: null },
      data: { mediaDeletedAt: now }
    });
    return result.count;
  }

  private async canAccess(actorId: string, conversationId: string): Promise<boolean> {
    return Boolean(await this.prisma.conversation.findFirst({
      where: { id: conversationId, request: participantWhere(actorId) },
      select: { id: true }
    }));
  }

  private async requireConversation(tx: Prisma.TransactionClient, actorId: string, conversationId: string): Promise<void> {
    const row = await tx.conversation.findFirst({
      where: { id: conversationId, request: participantWhere(actorId) },
      select: { id: true }
    });
    if (!row) throw unavailable();
  }

  private async requireReply(tx: Prisma.TransactionClient, conversationId: string, replyToId: string | null): Promise<void> {
    if (!replyToId) return;
    const row = await tx.message.findFirst({ where: { id: replyToId, conversationId }, select: { id: true } });
    if (!row) throw unavailable();
  }
}