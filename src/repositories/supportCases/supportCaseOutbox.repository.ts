import { randomUUID } from 'node:crypto';
import { type Prisma } from '../../generated/prisma/client.js';

export async function enqueueSupportCaseOutboxEvent(
  tx: Prisma.TransactionClient,
  eventType: string,
  caseId: string,
  eventKey: string,
  payload: Prisma.InputJsonValue
): Promise<void> {
  await tx.outboxEvent.create({
    data: {
      eventType,
      aggregateType: 'support_case',
      aggregateId: caseId,
      dedupeKey: `support-case:${caseId}:${eventType}:${eventKey}:${randomUUID()}`,
      payload
    }
  });
}
