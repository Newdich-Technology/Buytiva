import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '../../../src/generated/prisma/client.js';
import { PrismaPaymentRepository } from '../../../src/repositories/payments/payment.repository.js';

const databaseUrl = process.env.AUTH_TEST_DATABASE_URL;
const dedicatedDisposableDatabase = (() => {
  try {
    return process.env.BUYTIVA_DISPOSABLE_TEST_DB === '1' && databaseUrl === process.env.DATABASE_URL &&
      new URL(databaseUrl!).pathname === '/buytiva_test';
  } catch {
    return false;
  }
})();
const paymentIntegrationDescribe = dedicatedDisposableDatabase ? describe : describe.skip;

paymentIntegrationDescribe('verified Paystack order payment persistence', () => {
  let prisma: PrismaClient;
  const ids = {
    userIds: [] as string[], applicationIds: [] as string[], profileIds: [] as string[], policyIds: [] as string[],
    listIds: [] as string[], requestIds: [] as string[], quotationIds: [] as string[], orderIds: [] as string[]
  };
  const references: string[] = [];

  beforeAll(async () => {
    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl! }) });
    await prisma.$connect();
  });

  afterAll(async () => {
    if (!prisma) return;
    await prisma.verifiedOrderPayment.deleteMany({ where: { orderId: { in: ids.orderIds } } });
    await prisma.paymentAttempt.deleteMany({ where: { orderId: { in: ids.orderIds } } });
    await prisma.outboxEvent.deleteMany({ where: { aggregateId: { in: references } } });
    await prisma.procurementOrder.deleteMany({ where: { id: { in: ids.orderIds } } });
    await prisma.quotation.deleteMany({ where: { id: { in: ids.quotationIds } } });
    await prisma.shoppingRequest.deleteMany({ where: { id: { in: ids.requestIds } } });
    await prisma.shoppingList.deleteMany({ where: { id: { in: ids.listIds } } });
    await prisma.procurerPricingPolicy.deleteMany({ where: { id: { in: ids.policyIds } } });
    await prisma.procurerProfile.deleteMany({ where: { id: { in: ids.profileIds } } });
    await prisma.procurerApplication.deleteMany({ where: { id: { in: ids.applicationIds } } });
    await prisma.roleAssignment.deleteMany({ where: { userId: { in: ids.userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: ids.userIds } } });
    await prisma.$disconnect();
  });

  it('creates a checkout intent once and writes the order gate only after exact provider verification', async () => {
    const { customerId, orderId } = await createAwaitingPaymentOrder(prisma, ids);
    const repository = new PrismaPaymentRepository(prisma);
    const reference = `buytiva_${randomUUID()}`;
    references.push(reference);
    const first = await repository.createOrGetPaymentAttempt(customerId, orderId, reference);
    const replay = await repository.createOrGetPaymentAttempt(customerId, orderId, `buytiva_${randomUUID()}`);
    expect(first.created).toBe(true);
    expect(replay.created).toBe(false);
    expect(replay.attempt.providerReference).toBe(reference);
    expect(first.attempt.amountMinor).toBe(500_000n);

    await repository.savePaymentAuthorizationUrl(reference, 'https://checkout.paystack.com/test-flow');
    expect(await repository.acceptPaymentWebhook('PAYSTACK_CHARGE_SUCCESS', reference)).toBe(true);
    expect(await repository.acceptPaymentWebhook('PAYSTACK_CHARGE_SUCCESS', reference)).toBe(false);
    expect(await repository.claimPaymentWebhook(new Date(), randomUUID())).toMatchObject({ reference });

    await expect(repository.recordVerifiedPayment(reference, {
      reference, amountMinor: 499_999n, currency: 'NGN', status: 'success'
    }, new Date())).rejects.toThrow();
    expect(await prisma.verifiedOrderPayment.count({ where: { orderId } })).toBe(0);

    const verifiedTransaction = { reference, amountMinor: 500_000n, currency: 'NGN', status: 'success' };
    await repository.recordVerifiedPayment(reference, verifiedTransaction, new Date());
    await repository.recordVerifiedPayment(reference, verifiedTransaction, new Date());
    expect(await prisma.verifiedOrderPayment.findUniqueOrThrow({ where: { orderId } })).toMatchObject({
      provider: 'PAYSTACK', providerReference: reference, currency: 'NGN', amountMinor: 500_000n
    });
    expect((await prisma.paymentAttempt.findFirstOrThrow({ where: { orderId } })).status).toBe('VERIFIED');
  });

  it('preserves failed attempt history and allocates a fresh reference on a user retry', async () => {
    const { customerId, orderId } = await createAwaitingPaymentOrder(prisma, ids);
    const repository = new PrismaPaymentRepository(prisma);
    const firstReference = `buytiva_${randomUUID()}`;
    references.push(firstReference);
    const first = await repository.createOrGetPaymentAttempt(customerId, orderId, firstReference);
    await repository.markPaymentAttemptFailed(firstReference, new Date());
    const secondReference = `buytiva_${randomUUID()}`;
    references.push(secondReference);
    const retry = await repository.createOrGetPaymentAttempt(customerId, orderId, secondReference);
    expect(first.created).toBe(true);
    expect(retry.created).toBe(true);
    expect(retry.attempt.providerReference).not.toBe(firstReference);
    expect(await prisma.paymentAttempt.count({ where: { orderId } })).toBe(2);
  });

});

interface PaymentFixtureIds {
  readonly userIds: string[];
  readonly applicationIds: string[];
  readonly profileIds: string[];
  readonly policyIds: string[];
  readonly listIds: string[];
  readonly requestIds: string[];
  readonly quotationIds: string[];
  readonly orderIds: string[];
}

async function createAwaitingPaymentOrder(
  prisma: PrismaClient,
  ids: PaymentFixtureIds
): Promise<{ customerId: string; orderId: string }> {
  const customerId = randomUUID();
  const procurerId = randomUUID();
  const customerEmail = `${customerId}@example.invalid`;
  const procurerEmail = `${procurerId}@example.invalid`;
  const customer = await prisma.user.create({ data: {
    id: customerId, email: customerEmail, emailNormalized: customerEmail, emailVerifiedAt: new Date(),
    roleAssignments: { create: { role: 'CUSTOMER' } }
  } });
  const procurer = await prisma.user.create({ data: {
    id: procurerId, email: procurerEmail, emailNormalized: procurerEmail, emailVerifiedAt: new Date(),
    roleAssignments: { create: { role: 'PROCURER' } }
  } });
  ids.userIds.push(customer.id, procurer.id);
  const application = await prisma.procurerApplication.create({ data: {
    applicantEmail: procurerEmail, applicantEmailNormalized: procurerEmail, firstName: 'Test', lastName: 'Procurer',
    proposedCountry: 'NG', proposedCity: 'Test City', categories: [], consentAt: new Date(), status: 'APPROVED'
  } });
  ids.applicationIds.push(application.id);
  const profile = await prisma.procurerProfile.create({ data: { userId: procurer.id, applicationId: application.id, status: 'ACTIVE' } });
  ids.profileIds.push(profile.id);
  const policy = await prisma.procurerPricingPolicy.create({ data: {
    profileId: profile.id, version: 1, currency: 'NGN', fixedFeeMinor: 0n, thresholdMinor: 0n, percentageBasisPoints: 0
  } });
  ids.policyIds.push(policy.id);
  const list = await prisma.shoppingList.create({ data: { customerId, title: 'Payment test', currency: 'NGN' } });
  ids.listIds.push(list.id);
  const request = await prisma.shoppingRequest.create({ data: {
    customerId, procurerId, shoppingListId: list.id, addressSnapshot: {}, listSnapshot: {}, status: 'ACCEPTED'
  } });
  ids.requestIds.push(request.id);
  const quotation = await prisma.quotation.create({ data: {
    requestId: request.id, revision: 1, status: 'ACCEPTED', policyId: policy.id, commissionPolicyVersion: 'test',
    commissionBasisPoints: 0, currency: 'NGN', subtotalMinor: 500_000n, serviceFeeMinor: 0n, deliveryFeeMinor: 0n,
    totalMinor: 500_000n, platformCommissionMinor: 0n, procurerEarningsMinor: 0n, expiresAt: new Date(Date.now() + 60_000)
  } });
  ids.quotationIds.push(quotation.id);
  const order = await prisma.procurementOrder.create({ data: { quotationId: quotation.id, requestId: request.id } });
  ids.orderIds.push(order.id);
  return { customerId, orderId: order.id };
}
