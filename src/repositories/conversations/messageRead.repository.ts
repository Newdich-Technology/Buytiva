import { Prisma } from '../../generated/prisma/client.js';
import type { MessageMediaType, MessageView } from '../../models/conversations/conversation.model.js';
import { AppError } from '../../errors/app.error.js';
import { ErrorCode } from '../../enums/errorCode.enum.js';

export const messageReadInclude = {
  sender: { select: { id: true, displayName: true } },
  replyTo: { include: { sender: { select: { id: true, displayName: true } } } },
  attachments: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] }
} satisfies Prisma.MessageInclude;

export type MessageReadRow = Prisma.MessageGetPayload<{ include: typeof messageReadInclude }>;

function validateStoredMessageMediaType(mediaType: string): MessageMediaType {
  if (mediaType === 'image/jpeg' || mediaType === 'image/png' || mediaType === 'image/webp') return mediaType;
  throw new AppError(ErrorCode.INTERNAL, 500, 'Stored message image has an unsupported media type.');
}

export function toMessageView(row: MessageReadRow): MessageView {
  return {
    id: row.id,
    conversationId: row.conversationId,
    senderId: row.senderId,
    senderName: row.sender.displayName,
    clientMessageId: row.clientMessageId,
    content: row.content,
    replyTo: row.replyTo ? {
      id: row.replyTo.id,
      senderId: row.replyTo.senderId,
      senderName: row.replyTo.sender.displayName,
      content: row.replyTo.content
    } : null,
    attachments: row.attachments.map((attachment) => ({
      id: attachment.id,
      mediaType: validateStoredMessageMediaType(attachment.mediaType),
      fileName: attachment.fileName,
      byteSize: attachment.byteSize,
      expiresAt: attachment.expiresAt.toISOString(),
      url: `/api/v1/conversations/attachments/${attachment.id}`
    })),
    createdAt: row.createdAt.toISOString()
  };
}