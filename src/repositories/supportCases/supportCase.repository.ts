import { Prisma, type PrismaClient } from '../../generated/prisma/client.js';
import type { SupportCaseRepository } from '../../interfaces/supportCases/supportCaseRepository.interface.js';
import type { SupportFollowUpRepository } from '../../interfaces/supportCases/supportFollowUpRepository.interface.js';
import { supportCaseConflictError, supportCaseNotFoundError } from '../../errors/supportCases/supportCase.error.js';
import { isSupportCaseTransitionAllowed } from '../../models/supportCases/supportCase.model.js';
import type {
  CreateSupportCaseInput,
  SupportCaseActorRole,
  SupportCaseParticipantRole,
  SupportCasePriority,
  SupportCaseStaffRole,
  SupportCaseStatus,
  SupportCaseSummary,
  SupportCaseView
} from '../../models/supportCases/supportCase.model.js';
import {
  mapSupportCaseSummary,
  mapSupportCaseView,
  supportCaseDetailsInclude,
  supportCaseSummaryInclude
} from './supportCase.mapper.js';
import { enqueueSupportCaseOutboxEvent } from './supportCaseOutbox.repository.js';
import { getOwnedSupportCaseOrderId } from './supportCaseLink.repository.js';

type Tx = Prisma.TransactionClient;
type CaseScope = Prisma.SupportCaseWhereInput;

function ownerScope(actorId: string, role: SupportCaseParticipantRole): CaseScope {
  return role === 'CUSTOMER' ? { customerId: actorId } : { procurerId: actorId };
}

function detailsForParticipants() {
  return {
    ...supportCaseDetailsInclude,
    messages: { where: { visibility: 'CUSTOMER_VISIBLE' as const }, ...supportCaseDetailsInclude.messages },
    history: { where: { action: { not: 'INTERNAL_NOTE_ADDED' as const } }, ...supportCaseDetailsInclude.history }
  };
}

export class PrismaSupportCaseRepository implements SupportCaseRepository {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly followUpRepository: SupportFollowUpRepository
  ) {}

  async create(actorId: string, actorRole: SupportCaseParticipantRole, input: CreateSupportCaseInput): Promise<SupportCaseView> {
    return this.prisma.$transaction(async (tx) => {
      const supportCase = await tx.supportCase.create({
        data: {
          orderId: input.orderId ? await getOwnedSupportCaseOrderId(tx, actorId, actorRole, input.orderId) : null,
          customerId: actorRole === 'CUSTOMER' ? actorId : null,
          procurerId: actorRole === 'PROCURER' ? actorId : null,
          category: input.category,
          subject: input.subject
        }
      });
      await tx.supportCaseMessage.create({
        data: { caseId: supportCase.id, actorId, actorRole, visibility: 'CUSTOMER_VISIBLE', body: input.description }
      });
      await tx.supportCaseHistory.create({
        data: { caseId: supportCase.id, actorId, actorRole, action: 'CREATED' }
      });
      await enqueueSupportCaseOutboxEvent(tx, 'SUPPORT_CASE_CREATED', supportCase.id, supportCase.id, {
        supportCaseReference: supportCase.reference,
        recipientId: null,
        recipientRole: 'ADMIN'
      });
      return this.getDetails(tx, supportCase.id);
    });
  }

  async listOwned(actorId: string, actorRole: SupportCaseParticipantRole, offset: number, limit: number): Promise<SupportCaseSummary[]> {
    const rows = await this.prisma.supportCase.findMany({
      where: ownerScope(actorId, actorRole),
      include: supportCaseSummaryInclude,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      skip: offset,
      take: limit
    });
    return rows.map(mapSupportCaseSummary);
  }

  async getOwned(actorId: string, actorRole: SupportCaseParticipantRole, caseId: string): Promise<SupportCaseView | null> {
    const row = await this.prisma.supportCase.findFirst({
      where: { id: caseId, ...ownerScope(actorId, actorRole) },
      include: detailsForParticipants()
    });
    return row ? mapSupportCaseView(row) : null;
  }

  async listStaff(offset: number, limit: number): Promise<SupportCaseSummary[]> {
    const rows = await this.prisma.supportCase.findMany({
      include: supportCaseSummaryInclude,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      skip: offset,
      take: limit
    });
    return rows.map(mapSupportCaseSummary);
  }

  async getForStaff(caseId: string, includeInternalNotes: boolean): Promise<SupportCaseView | null> {
    const include = includeInternalNotes ? supportCaseDetailsInclude : detailsForParticipants();
    const row = await this.prisma.supportCase.findUnique({ where: { id: caseId }, include });
    return row ? mapSupportCaseView(row) : null;
  }

  async addMessage(actorId: string, actorRole: SupportCaseActorRole, caseId: string, body: string, internal: boolean): Promise<SupportCaseView | null> {
    if (internal && actorRole !== 'ADMIN' && actorRole !== 'SUPER_ADMIN') throw supportCaseConflictError('Only support staff can add internal notes.');
    const scope = actorRole === 'CUSTOMER' || actorRole === 'PROCURER' ? ownerScope(actorId, actorRole) : {};
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.supportCase.findFirst({ where: { id: caseId, ...scope } });
      if (!current) return null;
      if (current.status === 'CLOSED') throw supportCaseConflictError('Closed support cases cannot receive messages.');
      const locked = await tx.supportCase.updateMany({
        where: { id: caseId, status: current.status, ...scope },
        data: { updatedAt: new Date() }
      });
      if (locked.count !== 1) throw supportCaseConflictError('Support case changed concurrently; retry the message.');
      const message = await tx.supportCaseMessage.create({
        data: {
          caseId, actorId, actorRole,
          visibility: internal ? 'INTERNAL' : 'CUSTOMER_VISIBLE',
          body
        }
      });
      await tx.supportCaseHistory.create({
        data: { caseId, actorId, actorRole, action: internal ? 'INTERNAL_NOTE_ADDED' : 'MESSAGE_SENT' }
      });
      if (!internal) {
        const participantReply = actorRole === 'CUSTOMER' || actorRole === 'PROCURER';
        const recipientId = participantReply ? current.assignedAdminId : current.customerId ?? current.procurerId;
        const recipientRole = participantReply ? 'ADMIN' : current.customerId ? 'CUSTOMER' : 'PROCURER';
        await enqueueSupportCaseOutboxEvent(tx, 'SUPPORT_CASE_REPLY', caseId, message.id, { recipientId, recipientRole });
      }
      return this.getDetails(tx, caseId, internal);
    });
  }

  async transition(actorId: string, actorRole: SupportCaseActorRole, caseId: string, target: SupportCaseStatus, resolutionDetails?: string): Promise<SupportCaseView | null> {
    const scope = actorRole === 'CUSTOMER' || actorRole === 'PROCURER' ? ownerScope(actorId, actorRole) : {};
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.supportCase.findFirst({ where: { id: caseId, ...scope } });
      if (!current) return null;
      if (!isSupportCaseTransitionAllowed(current.status, target, actorRole)) {
        throw supportCaseConflictError(`Cannot change support case from ${current.status} to ${target}.`);
      }
      const changed = await tx.supportCase.updateMany({
        where: { id: caseId, status: current.status, ...scope },
        data: {
          status: target,
          ...(target === 'RESOLVED' ? { resolutionDetails, resolvedAt: new Date() } : {}),
          ...(target === 'REOPENED' ? { resolutionDetails: null, resolvedAt: null } : {})
        }
      });
      if (changed.count !== 1) throw supportCaseConflictError('Support case changed concurrently; retry the transition.');
      if (target === 'RESOLVED' || target === 'CLOSED') {
        await tx.supportCaseFollowUp.updateMany({
          where: { caseId, remindedAt: null, cancelledAt: null },
          data: { cancelledAt: new Date() }
        });
      }
      await tx.supportCaseHistory.create({
        data: {
          caseId, actorId, actorRole, action: 'STATUS_CHANGED', fromStatus: current.status, toStatus: target,
          details: target === 'RESOLVED' ? { resolutionDetails } : undefined
        }
      });
      if (target === 'ESCALATED') {
        await enqueueSupportCaseOutboxEvent(tx, 'SUPPORT_CASE_ESCALATED', caseId, current.id, {
          recipientId: current.assignedAdminId,
          recipientRole: 'ADMIN'
        });
      }
      return this.getDetails(tx, caseId);
    });
  }

  async assign(actorId: string, actorRole: SupportCaseStaffRole, caseId: string, adminUserId: string): Promise<SupportCaseView | null> {
    return this.prisma.$transaction(async (tx) => {
      const assignee = await tx.user.findFirst({
        where: {
          id: adminUserId,
          status: 'ACTIVE',
          staffProfile: { is: { status: 'ACTIVE' } },
          roleAssignments: { some: { role: { in: ['ADMIN', 'SUPER_ADMIN'] }, revokedAt: null } }
        },
        select: { id: true }
      });
      if (!assignee) throw supportCaseNotFoundError();
      const current = await tx.supportCase.findUnique({ where: { id: caseId } });
      if (!current) return null;
      if (current.status === 'RESOLVED' || current.status === 'CLOSED') {
        throw supportCaseConflictError('Resolved or closed support cases cannot be assigned.');
      }
      if (current.assignedAdminId === adminUserId) throw supportCaseConflictError('Support case is already assigned to this administrator.');
      const targetStatus = current.status === 'OPEN' ? 'ASSIGNED' : current.status;
      const updated = await tx.supportCase.updateMany({
        where: { id: caseId, status: current.status, assignedAdminId: current.assignedAdminId },
        data: { assignedAdminId: adminUserId, status: targetStatus }
      });
      if (updated.count !== 1) throw supportCaseConflictError('Support case changed concurrently; retry the assignment.');
      await tx.supportCaseHistory.create({
        data: {
          caseId, actorId, actorRole,
          action: current.assignedAdminId ? 'REASSIGNED' : 'ASSIGNED',
          fromStatus: current.status === targetStatus ? null : current.status,
          toStatus: current.status === targetStatus ? null : targetStatus,
          details: { previousAdminId: current.assignedAdminId, newAdminId: adminUserId }
        }
      });
      await enqueueSupportCaseOutboxEvent(tx, 'SUPPORT_CASE_ASSIGNED', caseId, current.id, { recipientId: adminUserId, actorId });
      return this.getDetails(tx, caseId);
    });
  }

  async setPriority(actorId: string, actorRole: SupportCaseStaffRole, caseId: string, priority: SupportCasePriority): Promise<SupportCaseView | null> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.supportCase.findUnique({ where: { id: caseId } });
      if (!current) return null;
      if (current.status === 'CLOSED') throw supportCaseConflictError('Closed support cases cannot change priority.');
      if (current.priority === priority) return this.getDetails(tx, caseId);
      const updated = await tx.supportCase.updateMany({
        where: { id: caseId, status: current.status, priority: current.priority },
        data: { priority }
      });
      if (updated.count !== 1) throw supportCaseConflictError('Support case changed concurrently; retry the priority update.');
      await tx.supportCaseHistory.create({
        data: { caseId, actorId, actorRole, action: 'PRIORITY_CHANGED', details: { from: current.priority, to: priority } }
      });
      return this.getDetails(tx, caseId);
    });
  }

  scheduleFollowUp(actorId: string, actorRole: 'ADMIN' | 'SUPER_ADMIN', caseId: string, dueAt: Date): Promise<SupportCaseView | null> {
    return this.followUpRepository.schedule(actorId, actorRole, caseId, dueAt);
  }

  private async getDetails(tx: Tx, caseId: string, includeInternalNotes = false): Promise<SupportCaseView> {
    const include = includeInternalNotes ? supportCaseDetailsInclude : detailsForParticipants();
    return mapSupportCaseView(await tx.supportCase.findUniqueOrThrow({ where: { id: caseId }, include }));
  }

}
