import { Type } from 'typebox';
const uuid = Type.String({ format: 'uuid' });
const status = Type.Union([
  Type.Literal('OPEN'), Type.Literal('ASSIGNED'), Type.Literal('IN_PROGRESS'), Type.Literal('INVESTIGATING'),
  Type.Literal('WAITING_FOR_CUSTOMER'), Type.Literal('WAITING_FOR_PROCURER'), Type.Literal('ESCALATED'),
  Type.Literal('RESOLVED'), Type.Literal('CLOSED'), Type.Literal('REOPENED')
]);
const priority = Type.Union([Type.Literal('LOW'), Type.Literal('NORMAL'), Type.Literal('HIGH'), Type.Literal('URGENT')]);
const message = Type.Object({ body: Type.String({ minLength: 1, maxLength: 5000 }) }, { additionalProperties: false });

export const supportCaseParams = Type.Object({ caseId: uuid });
export const createSupportCaseBody = Type.Object({
  category: Type.String({ minLength: 1, maxLength: 64 }),
  subject: Type.String({ minLength: 1, maxLength: 160 }),
  description: Type.String({ minLength: 1, maxLength: 5000 }),
  orderId: Type.Optional(uuid)
}, { additionalProperties: false });
export const supportCaseMessageBody = message;
export const supportCaseStatusBody = Type.Object({
  status,
  resolutionDetails: Type.Optional(Type.String({ maxLength: 2000 }))
}, { additionalProperties: false });
export const supportCaseAssigneeBody = Type.Object({ adminUserId: uuid }, { additionalProperties: false });
export const supportCasePriorityBody = Type.Object({ priority }, { additionalProperties: false });
export const supportCaseFollowUpBody = Type.Object({ dueAt: Type.String({ format: 'date-time' }) }, { additionalProperties: false });
export const supportCaseListQuery = Type.Object({
  offset: Type.Optional(Type.Integer({ minimum: 0, maximum: 100000 })),
  limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 }))
});

const supportCaseSummary = Type.Object({
  id: uuid,
  reference: Type.String(),
  orderId: Type.Union([uuid, Type.Null()]),
  customerId: Type.Union([uuid, Type.Null()]),
  procurerId: Type.Union([uuid, Type.Null()]),
  category: Type.String(),
  subject: Type.String(),
  priority,
  status,
  assignedAdmin: Type.Union([Type.Object({ id: uuid, displayName: Type.Union([Type.String(), Type.Null()]) }), Type.Null()]),
  resolutionDetails: Type.Union([Type.String(), Type.Null()]),
  resolvedAt: Type.Union([Type.String(), Type.Null()]),
  createdAt: Type.String(),
  updatedAt: Type.String()
});

export const supportCaseResponse = Type.Intersect([supportCaseSummary, Type.Object({
  messages: Type.Array(Type.Object({
    id: uuid, actorId: uuid, actorRole: Type.String(), visibility: Type.String(), body: Type.String(), createdAt: Type.String()
  })),
  history: Type.Array(Type.Object({
    id: uuid, actorId: Type.Union([uuid, Type.Null()]), actorRole: Type.String(), action: Type.String(),
    fromStatus: Type.Union([status, Type.Null()]), toStatus: Type.Union([status, Type.Null()]),
    details: Type.Unknown(), createdAt: Type.String()
  })),
  followUps: Type.Array(Type.Object({
    id: uuid, dueAt: Type.String(), remindedAt: Type.Union([Type.String(), Type.Null()]),
    cancelledAt: Type.Union([Type.String(), Type.Null()])
  }))
})]);
export const supportCaseListResponse = Type.Array(supportCaseSummary);
