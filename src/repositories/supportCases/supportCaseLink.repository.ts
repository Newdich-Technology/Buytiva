import { type Prisma } from '../../generated/prisma/client.js';
import { supportCaseNotFoundError } from '../../errors/supportCases/supportCase.error.js';
import type { SupportCaseParticipantRole } from '../../models/supportCases/supportCase.model.js';

export async function getOwnedSupportCaseOrderId(
  tx: Prisma.TransactionClient,
  actorId: string,
  actorRole: SupportCaseParticipantRole,
  orderId: string
): Promise<string> {
  const requestScope = actorRole === 'CUSTOMER' ? { customerId: actorId } : { procurerId: actorId };
  const order = await tx.procurementOrder.findFirst({
    where: { id: orderId, request: { is: requestScope } },
    select: { id: true }
  });
  if (!order) throw supportCaseNotFoundError();
  return order.id;
}
