import type { PaymentGateway } from '../../../interfaces/payments/paymentGateway.interface.js';
import type { PaymentRepository } from '../../../interfaces/payments/paymentRepository.interface.js';

export type PaymentVerificationStatus = 'VERIFIED' | 'FAILED' | 'PENDING';

export async function verifyPaymentCommand(repository: PaymentRepository, gateway: PaymentGateway, reference: string, now = new Date()): Promise<PaymentVerificationStatus> {
  const transaction = await gateway.verifyTransaction(reference);
  if (!transaction) return 'PENDING';
  if (transaction.status === 'success') {
    await repository.recordVerifiedPayment(reference, transaction, now);
    return 'VERIFIED';
  }
  if (transaction.status === 'failed' || transaction.status === 'abandoned') {
    await repository.markPaymentAttemptFailed(reference, now);
    return 'FAILED';
  }
  return 'PENDING';
}