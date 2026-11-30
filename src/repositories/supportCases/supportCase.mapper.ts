import { Prisma } from '../../generated/prisma/client.js';
import type { SupportCaseSummary, SupportCaseView } from '../../models/supportCases/supportCase.model.js';

export const supportCaseDetailsInclude = {
  assignedAdmin: { select: { id: true, displayName: true } },
  messages: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
  history: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
  followUps: { orderBy: [{ dueAt: 'asc' }, { id: 'asc' }] }
} satisfies Prisma.SupportCaseInclude;

export const supportCaseParticipantDetailsInclude = {
  ...supportCaseDetailsInclude,
  messages: { where: { visibility: 'CUSTOMER_VISIBLE' as const }, ...supportCaseDetailsInclude.messages },
  history: {
    where: { action: { notIn: ['INTERNAL_NOTE_ADDED', 'ASSIGNED', 'REASSIGNED', 'FOLLOW_UP_SCHEDULED', 'FOLLOW_UP_REMINDER_DUE'] } },
    ...supportCaseDetailsInclude.history
  },
  followUps: { where: { id: { in: [] } }, ...supportCaseDetailsInclude.followUps }
} satisfies Prisma.SupportCaseInclude;

export const supportCaseStaffDetailsWithoutInternalNotesInclude = {
  ...supportCaseDetailsInclude,
  messages: { where: { visibility: 'CUSTOMER_VISIBLE' as const }, ...supportCaseDetailsInclude.messages },
  history: { where: { action: { not: 'INTERNAL_NOTE_ADDED' as const } }, ...supportCaseDetailsInclude.history }
} satisfies Prisma.SupportCaseInclude;

export const supportCaseSummaryInclude = {
  assignedAdmin: { select: { id: true, displayName: true } }
} satisfies Prisma.SupportCaseInclude;

export type SupportCaseDetailRow = Prisma.SupportCaseGetPayload<{ include: typeof supportCaseDetailsInclude }>;
export type SupportCaseSummaryRow = Prisma.SupportCaseGetPayload<{ include: typeof supportCaseSummaryInclude }>;

export function mapSupportCaseSummary(row: SupportCaseSummaryRow): SupportCaseSummary {
  return {
    id: row.id,
    reference: row.reference,
    orderId: row.orderId,
    customerId: row.customerId,
    procurerId: row.procurerId,
    category: row.category,
    subject: row.subject,
    priority: row.priority,
    status: row.status,
    assignedAdmin: row.assignedAdmin,
    resolutionDetails: row.resolutionDetails,
    resolvedAt: row.resolvedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  };
}

export function mapSupportCaseView(row: SupportCaseDetailRow): SupportCaseView {
  return {
    ...mapSupportCaseSummary(row),
    messages: row.messages.map((message) => ({
      id: message.id,
      actorId: message.actorId,
      actorRole: message.actorRole,
      visibility: message.visibility,
      body: message.body,
      createdAt: message.createdAt.toISOString()
    })),
    history: row.history.map((entry) => ({
      id: entry.id,
      actorId: entry.actorId,
      actorRole: entry.actorRole,
      action: entry.action,
      fromStatus: entry.fromStatus,
      toStatus: entry.toStatus,
      details: entry.details,
      createdAt: entry.createdAt.toISOString()
    })),
    followUps: row.followUps.map((followUp) => ({
      id: followUp.id,
      dueAt: followUp.dueAt.toISOString(),
      remindedAt: followUp.remindedAt?.toISOString() ?? null,
      cancelledAt: followUp.cancelledAt?.toISOString() ?? null
    }))
  };
}
