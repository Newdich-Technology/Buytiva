import type { PaymentRepository } from '../../../interfaces/payments/paymentRepository.interface.js';

export function recordPaymentWebhookCommand(repository: PaymentRepository, eventType: string, reference: string): Promise<boolean> {
  return repository.acceptPaymentWebhook(eventType, reference);
}