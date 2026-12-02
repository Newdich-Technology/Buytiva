import { randomUUID } from 'node:crypto';
import { Prisma, OutboxStatus, PaymentAttemptStatus, PrismaClient } from '../../generated/prisma/client.js';
import type { PaymentRepository, PaymentWebhookEvent } from '../../interfaces/payments/paymentRepository.interface.js';
import type { PaymentCheckoutContext, PaymentAttempt } from '../../models/payments/paymentAttempt.model.js';
import type { PaymentProviderTransaction } from '../../interfaces/payments/paymentGateway.interface.js';
import { paymentAmountMismatchError } from '../../errors/payments/paymentAmountMismatch.error.js';
import { AppError } from '../../errors/app.error.js';
import { ErrorCode } from '../../enums/errorCode.enum.js';

const paymentWebhookTypes = ['PAYSTACK_CHARGE_SUCCESS', 'PAYSTACK_CHARGE_FAILED'];
const maximumWebhookAttempts = 8;
const webhookLeaseMilliseconds = 5 * 60_000;

export class PrismaPaymentRepository implements PaymentRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createOrGetPaymentAttempt(customerId: string, orderId: string, reference: string): Promise<PaymentCheckoutContext> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const order = await tx.procurementOrder.findFirst({
          where: { id: orderId, request: { customerId } },
          include: { quotation: true, payment: true, request: { select: { customer: { select: { email: true } } } } }
        });
        if (!order) throw new AppError(ErrorCode.NOT_FOUND, 404, 'Order not found.');
        const existing = await tx.paymentAttempt.findFirst({
          where: { orderId, status: { not: PaymentAttemptStatus.FAILED } },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }]
        });
        if (existing) return paymentCheckoutContext(existing, order.request.customer.email, false);
        if (order.status !== 'AWAITING_PAYMENT' || order.payment) throw new AppError(ErrorCode.CONFLICT, 409, 'Order is not awaiting payment.');
        if (order.quotation.currency !== 'NGN' || order.quotation.totalMinor <= 0n ||
          order.quotation.totalMinor > BigInt(Number.MAX_SAFE_INTEGER)) {
          throw new AppError(ErrorCode.CONFLICT, 409, 'This order is not eligible for Paystack payment.');
        }
        const attempt = await tx.paymentAttempt.create({ data: {
          orderId, provider: 'PAYSTACK', providerReference: reference, currency: order.quotation.currency,
          amountMinor: order.quotation.totalMinor, status: PaymentAttemptStatus.INITIALIZING
        } });
        return paymentCheckoutContext(attempt, order.request.customer.email, true);
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (isUniqueOrSerializationError(error)) {
        const existing = await this.findOwnedPaymentAttempt(customerId, orderId);
        if (existing) return existing;
      }
      throw error;
    }
  }

  async savePaymentAuthorizationUrl(reference: string, authorizationUrl: string): Promise<PaymentAttempt['status']> {
    const updated = await this.prisma.paymentAttempt.updateMany({
      where: { providerReference: reference, status: { in: [PaymentAttemptStatus.INITIALIZING, PaymentAttemptStatus.INITIALIZATION_UNKNOWN] } },
      data: { authorizationUrl, status: PaymentAttemptStatus.PENDING }
    });
    if (updated.count) return PaymentAttemptStatus.PENDING;
    const attempt = await this.prisma.paymentAttempt.findUnique({ where: { providerReference: reference } });
    if (attempt?.status === PaymentAttemptStatus.PENDING && attempt.authorizationUrl === authorizationUrl) return PaymentAttemptStatus.PENDING;
    if (attempt?.status === PaymentAttemptStatus.VERIFIED) return PaymentAttemptStatus.VERIFIED;
    throw new AppError(ErrorCode.CONFLICT, 409, 'Payment checkout state changed; request the current payment status.');
  }

  async markPaymentInitializationUnknown(reference: string, now: Date): Promise<void> {
    await this.prisma.paymentAttempt.updateMany({
      where: { providerReference: reference, status: PaymentAttemptStatus.INITIALIZING },
      data: { status: PaymentAttemptStatus.INITIALIZATION_UNKNOWN, updatedAt: now }
    });
  }

  async acceptPaymentWebhook(eventType: string, reference: string): Promise<boolean> {
    const dedupeKey = `paystack:${eventType}:${reference}`;
    try {
      await this.prisma.outboxEvent.create({ data: {
        eventType, aggregateType: 'PAYMENT', aggregateId: reference, dedupeKey, payload: { reference }
      } });
      return true;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' &&
        await this.prisma.outboxEvent.findUnique({ where: { dedupeKey }, select: { id: true } })) return false;
      throw error;
    }
  }

  async claimPaymentWebhook(now: Date, claimToken: string): Promise<PaymentWebhookEvent | null> {
    const staleBefore = new Date(now.getTime() - webhookLeaseMilliseconds);
    return this.prisma.$transaction(async (tx) => {
      await tx.outboxEvent.updateMany({
        where: { status: OutboxStatus.PROCESSING, eventType: { in: paymentWebhookTypes }, attempts: { gte: maximumWebhookAttempts }, claimedAt: { lte: staleBefore } },
        data: { status: OutboxStatus.FAILED, claimToken: null, claimedAt: null, lastErrorCode: 'PAYSTACK_WEBHOOK_CLAIM_EXPIRED' }
      });
      const eligible = {
        eventType: { in: paymentWebhookTypes }, attempts: { lt: maximumWebhookAttempts },
        OR: [
          { status: OutboxStatus.PENDING, availableAt: { lte: now } },
          { status: OutboxStatus.PROCESSING, claimedAt: { lte: staleBefore } }
        ]
      };
      const candidate = await tx.outboxEvent.findFirst({ where: eligible, orderBy: { createdAt: 'asc' } });
      if (!candidate) return null;
      const claimed = await tx.outboxEvent.updateMany({
        where: { id: candidate.id, ...eligible },
        data: { status: OutboxStatus.PROCESSING, claimedAt: now, claimToken, attempts: { increment: 1 } }
      });
      if (!claimed.count) return null;
      const event = await tx.outboxEvent.findUnique({ where: { id: candidate.id } });
      const payload = event?.payload;
      if (!event || !payload || typeof payload !== 'object' || Array.isArray(payload) || typeof payload.reference !== 'string') {
        if (event) await tx.outboxEvent.updateMany({ where: { id: event.id, claimToken }, data: { status: OutboxStatus.FAILED, claimToken: null, claimedAt: null, lastErrorCode: 'INVALID_PAYSTACK_WEBHOOK_EVENT' } });
        return null;
      }
      return { id: event.id, eventType: event.eventType, reference: payload.reference, claimToken, attempts: event.attempts };
    });
  }

  async completePaymentWebhook(id: string, claimToken: string, now: Date): Promise<void> {
    const result = await this.prisma.outboxEvent.updateMany({
      where: { id, claimToken, status: OutboxStatus.PROCESSING },
      data: { status: OutboxStatus.COMPLETED, processedAt: now, claimToken: null, claimedAt: null, payload: {} }
    });
    if (!result.count) throw new AppError(ErrorCode.CONFLICT, 409, 'Payment event lease was lost.');
  }

  async failPaymentWebhook(id: string, claimToken: string, attempts: number, now: Date, permanent: boolean): Promise<void> {
    const terminal = permanent || attempts >= maximumWebhookAttempts;
    const delay = Math.min(60_000 * 2 ** Math.min(attempts, 6), 3_600_000);
    await this.prisma.outboxEvent.updateMany({
      where: { id, claimToken, status: OutboxStatus.PROCESSING },
      data: {
        status: terminal ? OutboxStatus.FAILED : OutboxStatus.PENDING,
        availableAt: new Date(now.getTime() + delay),
        claimToken: null, claimedAt: null, lastErrorCode: 'PAYSTACK_VERIFICATION_FAILED'
      }
    });
  }

  async recordVerifiedPayment(reference: string, transaction: PaymentProviderTransaction, now: Date): Promise<void> {
    if (transaction.reference !== reference || transaction.status !== 'success') throw paymentAmountMismatchError();
    try {
      await this.prisma.$transaction(async (tx) => {
        const attempt = await tx.paymentAttempt.findUnique({
          where: { providerReference: reference },
          include: { order: { include: { quotation: true, payment: true } } }
        });
        if (!attempt || attempt.provider !== 'PAYSTACK') throw paymentAmountMismatchError();
        if (transaction.amountMinor !== attempt.amountMinor || transaction.currency !== attempt.currency ||
          attempt.order.quotation.totalMinor !== attempt.amountMinor || attempt.order.quotation.currency !== attempt.currency ||
          transaction.currency !== 'NGN') throw paymentAmountMismatchError();
        if (attempt.status === PaymentAttemptStatus.VERIFIED && attempt.order.payment?.providerReference === reference) return;
        if (attempt.order.status !== 'AWAITING_PAYMENT' || attempt.order.payment) throw paymentAmountMismatchError();
        await tx.verifiedOrderPayment.create({ data: {
          orderId: attempt.orderId, provider: 'PAYSTACK', providerReference: reference,
          currency: transaction.currency, amountMinor: transaction.amountMinor, verifiedAt: now
        } });
        await tx.paymentAttempt.update({ where: { id: attempt.id }, data: { status: PaymentAttemptStatus.VERIFIED, verifiedAt: now } });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (isUniqueOrSerializationError(error)) {
        const [attempt, verified] = await Promise.all([
          this.prisma.paymentAttempt.findUnique({ where: { providerReference: reference }, select: { orderId: true } }),
          this.prisma.verifiedOrderPayment.findUnique({ where: { providerReference: reference } })
        ]);
        if (attempt && verified?.orderId === attempt.orderId && verified.amountMinor === transaction.amountMinor && verified.currency === transaction.currency) return;
      }
      throw error;
    }
  }

  async markPaymentAttemptFailed(reference: string, now: Date): Promise<void> {
    await this.prisma.paymentAttempt.updateMany({
      where: { providerReference: reference, status: { in: [PaymentAttemptStatus.INITIALIZING, PaymentAttemptStatus.INITIALIZATION_UNKNOWN, PaymentAttemptStatus.PENDING] } },
      data: { status: PaymentAttemptStatus.FAILED, updatedAt: now }
    });
  }

  private async findOwnedPaymentAttempt(customerId: string, orderId: string): Promise<PaymentCheckoutContext | null> {
    const order = await this.prisma.procurementOrder.findFirst({
      where: { id: orderId, request: { customerId } },
      select: { request: { select: { customer: { select: { email: true } } } } }
    });
    if (!order) return null;
    const attempt = await this.prisma.paymentAttempt.findFirst({
      where: { orderId, status: { not: PaymentAttemptStatus.FAILED } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }]
    });
    return attempt ? paymentCheckoutContext(attempt, order.request.customer.email, false) : null;
  }
}

function paymentCheckoutContext(attempt: PaymentAttempt, customerEmail: string, created: boolean): PaymentCheckoutContext {
  return { attempt: { ...attempt, updatedAt: attempt.updatedAt }, customerEmail, created };
}

function isUniqueOrSerializationError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && (error.code === 'P2002' || error.code === 'P2034');
}