import { randomUUID } from 'node:crypto';
import type { Logger } from 'pino';
import type { PaymentGateway } from '../../interfaces/payments/paymentGateway.interface.js';
import type { PaymentRepository } from '../../interfaces/payments/paymentRepository.interface.js';
import { AppError } from '../../errors/app.error.js';
import { ErrorCode } from '../../enums/errorCode.enum.js';
import { verifyPaymentCommand } from '../../services/payments/commands/verifyPayment.command.js';

export class ProcessPaystackWebhookJob {
  constructor(private readonly repository: PaymentRepository, private readonly gateway: PaymentGateway, private readonly logger: Logger) {}

  async runOnce(): Promise<boolean> {
    const event = await this.repository.claimPaymentWebhook(new Date(), randomUUID());
    if (!event) return false;
    try {
      const status = await verifyPaymentCommand(this.repository, this.gateway, event.reference);
      if (status === 'PENDING') throw new AppError(ErrorCode.PAYMENT_PROVIDER_FAILURE, 502, 'Payment verification is still pending.');
      await this.repository.completePaymentWebhook(event.id, event.claimToken, new Date());
    } catch (error) {
      const permanent = error instanceof AppError && error.code === ErrorCode.PAYMENT_AMOUNT_MISMATCH;
      await this.repository.failPaymentWebhook(event.id, event.claimToken, event.attempts, new Date(), permanent);
      this.logger.warn({ eventId: event.id, code: error instanceof AppError ? error.code : ErrorCode.PAYMENT_PROVIDER_FAILURE }, 'Paystack webhook processing failed');
    }
    return true;
  }

  async drainAvailable(maximumEvents: number): Promise<number> {
    let processed = 0;
    while (processed < maximumEvents && await this.runOnce()) processed += 1;
    return processed;
  }
}
