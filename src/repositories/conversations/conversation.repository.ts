import { Prisma, type PrismaClient } from '../../generated/prisma/client.js';
import type { ConversationRepository } from '../../interfaces/conversations/conversationRepository.interface.js';
import type { ConversationView } from '../../models/conversations/conversation.model.js';
import { AppError } from '../../errors/app.error.js';
import { ErrorCode } from '../../enums/errorCode.enum.js';
import { messageReadInclude, toMessageView } from './messageRead.repository.js';

const include = {
  request: {
    select: {
      customerId: true,
      customer: { select: { displayName: true } },
      procurer: { select: { publicName: true, user: { select: { displayName: true } } } }
    }
  },
  messages: {
    take: 1,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    include: messageReadInclude
  }
} satisfies Prisma.ConversationInclude;

type ConversationRow = Prisma.ConversationGetPayload<{ include: typeof include }>;
const unavailable = () => new AppError(ErrorCode.NOT_FOUND, 404, 'Conversation or request unavailable.');
const participantWhere = (actorId: string): Prisma.ShoppingRequestWhereInput => ({
  OR: [{ customerId: actorId }, { procurerId: actorId }]
});

export class PrismaConversationRepository implements ConversationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async start(actorId: string, requestId: string): Promise<ConversationView> {
    const request = await this.prisma.shoppingRequest.findFirst({
      where: { id: requestId, ...participantWhere(actorId), status: { not: 'CANCELLED' } },
      select: { id: true }
    });
    if (!request) throw unavailable();
    const existing = await this.prisma.conversation.findUnique({ where: { requestId }, include });
    if (existing) return toConversationView(existing, actorId);
    try {
      const created = await this.prisma.conversation.create({ data: { requestId }, include });
      return toConversationView(created, actorId);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const concurrent = await this.prisma.conversation.findUnique({ where: { requestId }, include });
        if (concurrent) return toConversationView(concurrent, actorId);
      }
      throw error;
    }
  }

  async list(actorId: string): Promise<ConversationView[]> {
    const rows = await this.prisma.conversation.findMany({
      where: { request: participantWhere(actorId) },
      include,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      take: 100
    });
    return rows.map((row) => toConversationView(row, actorId));
  }

  async get(actorId: string, conversationId: string): Promise<ConversationView | null> {
    const row = await this.prisma.conversation.findFirst({
      where: { id: conversationId, request: participantWhere(actorId) },
      include
    });
    return row ? toConversationView(row, actorId) : null;
  }

  async canAccess(actorId: string, conversationId: string): Promise<boolean> {
    return Boolean(await this.prisma.conversation.findFirst({
      where: { id: conversationId, request: participantWhere(actorId) },
      select: { id: true }
    }));
  }
}

function toConversationView(row: ConversationRow, actorId: string): ConversationView {
  const { request } = row;
  const otherParticipantName = request.customerId === actorId
    ? request.procurer.publicName ?? request.procurer.user.displayName
    : request.customer.displayName;
  return {
    id: row.id,
    requestId: row.requestId,
    otherParticipantName,
    lastMessage: row.messages[0] ? toMessageView(row.messages[0]) : null,
    updatedAt: row.updatedAt.toISOString()
  };
}