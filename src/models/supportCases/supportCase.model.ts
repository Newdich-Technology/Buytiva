export const SUPPORT_CASE_STATUSES = [
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'WAITING_FOR_CUSTOMER',
  'WAITING_FOR_PROCURER',
  'ESCALATED',
  'RESOLVED',
  'CLOSED',
  'REOPENED',
  'INVESTIGATING'
] as const;
export type SupportCaseStatus = (typeof SUPPORT_CASE_STATUSES)[number];
export const SUPPORT_CASE_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;
export type SupportCasePriority = (typeof SUPPORT_CASE_PRIORITIES)[number];
export type SupportCaseActorRole = 'CUSTOMER' | 'PROCURER' | 'ADMIN' | 'SUPER_ADMIN' | 'SYSTEM';
export type SupportCaseParticipantRole = 'CUSTOMER' | 'PROCURER';
export type SupportCaseStaffRole = 'ADMIN' | 'SUPER_ADMIN';

const transitions: Readonly<Record<SupportCaseStatus, readonly SupportCaseStatus[]>> = {
  OPEN: ['ASSIGNED', 'IN_PROGRESS', 'INVESTIGATING', 'WAITING_FOR_CUSTOMER', 'WAITING_FOR_PROCURER', 'ESCALATED', 'RESOLVED'],
  ASSIGNED: ['OPEN', 'IN_PROGRESS', 'INVESTIGATING', 'WAITING_FOR_CUSTOMER', 'WAITING_FOR_PROCURER', 'ESCALATED', 'RESOLVED'],
  IN_PROGRESS: ['ASSIGNED', 'INVESTIGATING', 'WAITING_FOR_CUSTOMER', 'WAITING_FOR_PROCURER', 'ESCALATED', 'RESOLVED'],
  WAITING_FOR_CUSTOMER: ['ASSIGNED', 'IN_PROGRESS', 'INVESTIGATING', 'ESCALATED', 'RESOLVED'],
  WAITING_FOR_PROCURER: ['ASSIGNED', 'IN_PROGRESS', 'INVESTIGATING', 'ESCALATED', 'RESOLVED'],
  ESCALATED: ['ASSIGNED', 'IN_PROGRESS', 'INVESTIGATING', 'WAITING_FOR_CUSTOMER', 'WAITING_FOR_PROCURER', 'RESOLVED'],
  RESOLVED: ['CLOSED', 'REOPENED'],
  CLOSED: [],
  REOPENED: ['ASSIGNED', 'IN_PROGRESS', 'INVESTIGATING', 'WAITING_FOR_CUSTOMER', 'WAITING_FOR_PROCURER', 'ESCALATED', 'RESOLVED'],
  INVESTIGATING: ['ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_CUSTOMER', 'WAITING_FOR_PROCURER', 'ESCALATED', 'RESOLVED']
};

export function isSupportCaseTransitionAllowed(
  current: SupportCaseStatus,
  target: SupportCaseStatus,
  actorRole: SupportCaseActorRole
): boolean {
  if (actorRole === 'SYSTEM') return false;
  if (actorRole === 'CUSTOMER' || actorRole === 'PROCURER') {
    return current === 'RESOLVED' && target === 'REOPENED';
  }
  return transitions[current].includes(target);
}

export interface SupportCaseSummary {
  readonly id: string;
  readonly reference: string;
  readonly orderId: string | null;
  readonly customerId: string | null;
  readonly procurerId: string | null;
  readonly category: string;
  readonly subject: string;
  readonly priority: SupportCasePriority;
  readonly status: SupportCaseStatus;
  readonly assignedAdmin: { readonly id: string; readonly displayName: string | null } | null;
  readonly resolutionDetails: string | null;
  readonly resolvedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface SupportCaseView extends SupportCaseSummary {
  readonly messages: {
    readonly id: string;
    readonly actorId: string;
    readonly actorRole: SupportCaseActorRole;
    readonly visibility: 'CUSTOMER_VISIBLE' | 'INTERNAL';
    readonly body: string;
    readonly createdAt: string;
  }[];
  readonly history: {
    readonly id: string;
    readonly actorId: string | null;
    readonly actorRole: SupportCaseActorRole;
    readonly action: string;
    readonly fromStatus: SupportCaseStatus | null;
    readonly toStatus: SupportCaseStatus | null;
    readonly details: unknown;
    readonly createdAt: string;
  }[];
  readonly followUps: {
    readonly id: string;
    readonly dueAt: string;
    readonly remindedAt: string | null;
    readonly cancelledAt: string | null;
  }[];
}

export interface CreateSupportCaseInput {
  readonly category: string;
  readonly subject: string;
  readonly description: string;
  readonly orderId?: string;
}
