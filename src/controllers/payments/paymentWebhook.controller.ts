import { AppError } from '../../errors/app.error.js';
import { ErrorCode } from '../../enums/errorCode.enum.js';
import type { PaymentRepository } from '../../interfaces/payments/paymentRepository.interface.js';
import { verifyPaystackTimestampedWebhookSignature, verifyPaystackWebhookSignature } from '../../lib/payments/paymentWebhookVerifier.js';
import { recordPaymentWebhookCommand } from '../../services/payments/commands/recordPaymentWebhook.command.js';
import { parsePaystackWebhookEvent } from '../../validators/payments/paymentWebhook.validator.js';

export class PaymentWebhookController {
  constructor(private readonly repository: PaymentRepository, private readonly secretKey: string, private readonly signingSecret: string | null) {}

  async receive(rawBody: Buffer, signature: string | undefined, legacySignature: string | undefined): Promise<{ received: true }> {
    const isValid = this.signingSecret
      ? Boolean(signature && verifyPaystackTimestampedWebhookSignature(rawBody, signature, this.signingSecret))
      : Boolean(legacySignature && verifyPaystackWebhookSignature(rawBody, legacySignature, this.secretKey));
    if (!isValid) {
      throw new AppError(ErrorCode.UNAUTHORIZED, 401, 'Invalid payment webhook signature.');
    }
    const event = parsePaystackWebhookEvent(rawBody);
    if (!event) throw new AppError(ErrorCode.VALIDATION, 400, 'Invalid payment webhook payload.');
    if (event.eventType === 'PAYSTACK_CHARGE_SUCCESS' || event.eventType === 'PAYSTACK_CHARGE_FAILED') {
      await recordPaymentWebhookCommand(this.repository, event.eventType, event.reference);
    }
    return { received: true };
  }
}