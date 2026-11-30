import { expect } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { PrismaClient } from '../../../src/generated/prisma/client.js';

interface SupportCaseTestActor {
  readonly id: string;
  readonly headers: { readonly authorization: string };
}

export async function verifySupportCaseAssignmentOutboxAndParticipantPrivacy(
  prisma: PrismaClient,
  app: FastifyInstance,
  caseId: string,
  writer: SupportCaseTestActor,
  customer: SupportCaseTestActor,
  reader: SupportCaseTestActor,
  followUpId: string
): Promise<void> {
  const reassignment = await app.inject({
    method: 'PATCH',
    url: `/api/v1/admin/support/cases/${caseId}/assignee`,
    headers: writer.headers,
    payload: { adminUserId: writer.id }
  });
  expect(reassignment.statusCode).toBe(200);
  const historyIds = (await prisma.supportCaseHistory.findMany({
    where: { caseId, action: { in: ['ASSIGNED', 'REASSIGNED'] } },
    select: { id: true },
    orderBy: { createdAt: 'asc' }
  })).map(({ id }) => id);
  const dedupeKeys = (await prisma.outboxEvent.findMany({
    where: { eventType: 'SUPPORT_CASE_ASSIGNED', aggregateId: caseId },
    select: { dedupeKey: true }
  })).map(({ dedupeKey }) => dedupeKey);
  expect(dedupeKeys.sort()).toEqual(historyIds.map((id) =>
    `support-case:${caseId}:SUPPORT_CASE_ASSIGNED:${id}`).sort());

  const participant = (await app.inject({
    method: 'GET', url: `/api/v1/support/cases/${caseId}`, headers: customer.headers
  })).json<{ history: { action: string }[]; followUps: unknown[] }>();
  expect(participant.followUps).toEqual([]);
  expect(participant.history.map(({ action }) => action)).not.toEqual(expect.arrayContaining([
    'ASSIGNED', 'REASSIGNED', 'FOLLOW_UP_SCHEDULED', 'FOLLOW_UP_REMINDER_DUE'
  ]));
  expect(JSON.stringify(participant.history)).not.toMatch(/previousAdminId|followUpId/);

  const staff = (await app.inject({
    method: 'GET', url: `/api/v1/admin/support/cases/${caseId}`, headers: reader.headers
  })).json<{ history: { action: string }[]; followUps: { id: string }[] }>();
  expect(staff.history.map(({ action }) => action)).toEqual(expect.arrayContaining(['REASSIGNED', 'FOLLOW_UP_REMINDER_DUE']));
  expect(staff.followUps.map(({ id }) => id)).toContain(followUpId);
}
