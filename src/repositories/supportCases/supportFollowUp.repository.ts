import { type PrismaClient } from '../../generated/prisma/client.js';
import type { SupportFollowUpRepository } from '../../interfaces/supportCases/supportFollowUpRepository.interface.js';
import { supportCaseConflictError } from '../../errors/supportCases/supportCase.error.js';
import { mapSupportCaseView, supportCaseDetailsInclude } from './supportCase.mapper.js';

export class PrismaSupportFollowUpRepository implements SupportFollowUpRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async schedule(actorId: string, actorRole: 'ADMIN' | 'SUPER_ADMIN', caseId: string, dueAt: Date) {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.supportCase.findUnique({ where: { id: caseId } });
      if (!current) return null;
      if (current.status === 'RESOLVED' || current.status === 'CLOSED') {
        throw supportCaseConflictError('Follow-ups can only be scheduled for active support cases.');
      }
      const locked = await tx.supportCase.updateMany({
        where: { id: caseId, status: current.status },
        data: { updatedAt: new Date() }
      });
      if (locked.count !== 1) throw supportCaseConflictError('Support case changed concurrently; retry the follow-up.');
      const followUp = await tx.supportCaseFollowUp.create({
        data: { caseId, createdById: actorId, actorRole, dueAt }
      });
      await tx.supportCaseHistory.create({
        data: {
          caseId, actorId, actorRole, action: 'FOLLOW_UP_SCHEDULED',
          details: { followUpId: followUp.id, dueAt: dueAt.toISOString() }
        }
      });
      const row = await tx.supportCase.findUniqueOrThrow({
        where: { id: caseId },
        include: {
          ...supportCaseDetailsInclude,
          messages: { where: { visibility: 'CUSTOMER_VISIBLE' }, ...supportCaseDetailsInclude.messages },
          history: { where: { action: { not: 'INTERNAL_NOTE_ADDED' } }, ...supportCaseDetailsInclude.history }
        }
      });
      return mapSupportCaseView(row);
    });
  }

  async createDueReminders(now: Date, limit: number): Promise<number> {
    return this.prisma.$transaction(async (tx) => {
      const dueFollowUps = await tx.supportCaseFollowUp.findMany({
        where: {
          dueAt: { lte: now },
          remindedAt: null,
          cancelledAt: null,
          supportCase: { is: { status: { notIn: ['RESOLVED', 'CLOSED'] } } }
        },
        orderBy: [{ dueAt: 'asc' }, { id: 'asc' }],
        take: limit
      });
      let remindersCreated = 0;
      for (const followUp of dueFollowUps) {
        const claimed = await tx.supportCaseFollowUp.updateMany({
          where: {
            id: followUp.id,
            dueAt: { lte: now },
            remindedAt: null,
            cancelledAt: null,
            supportCase: { is: { status: { notIn: ['RESOLVED', 'CLOSED'] } } }
          },
          data: { remindedAt: now }
        });
        if (claimed.count !== 1) continue;
        await tx.outboxEvent.create({
          data: {
            eventType: 'SUPPORT_CASE_FOLLOW_UP_DUE',
            aggregateType: 'support_case_follow_up',
            aggregateId: followUp.id,
            dedupeKey: `support-case-follow-up:${followUp.id}:due`,
            payload: { supportCaseId: followUp.caseId, followUpId: followUp.id, dueAt: followUp.dueAt.toISOString() }
          }
        });
        await tx.supportCaseHistory.create({
          data: {
            caseId: followUp.caseId,
            actorRole: 'SYSTEM',
            action: 'FOLLOW_UP_REMINDER_DUE',
            details: { followUpId: followUp.id, dueAt: followUp.dueAt.toISOString() }
          }
        });
        remindersCreated += 1;
      }
      return remindersCreated;
    });
  }
}
