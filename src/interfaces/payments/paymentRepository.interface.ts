import type { PaymentCheckoutContext } from '../../models/payments/paymentAttempt.model.js';
import type { PaymentAttemptStatus } from '../../models/payments/paymentAttempt.model.js';
import type { PaymentProviderTransaction } from './paymentGateway.interface.js';

export interface PaymentWebhookEvent {
  readonly id: string;
  readonly eventType: string;
  readonly reference: string;
  readonly claimToken: string;
  readonly attempts: number;
}

export interface PaymentRepository {
  createOrGetPaymentAttempt(customerId: string, orderId: string, reference: string): Promise<PaymentCheckoutContext>;
  savePaymentAuthorizationUrl(reference: string, authorizationUrl: string): Promise<PaymentAttemptStatus>;
  markPaymentInitializationUnknown(reference: string, now: Date): Promise<void>;
  acceptPaymentWebhook(eventType: string, reference: string): Promise<boolean>;
  claimPaymentWebhook(now: Date, claimToken: string): Promise<PaymentWebhookEvent | null>;
  completePaymentWebhook(id: string, claimToken: string, now: Date): Promise<void>;
  failPaymentWebhook(id: string, claimToken: string, attempts: number, now: Date, permanent: boolean): Promise<void>;
  recordVerifiedPayment(reference: string, transaction: PaymentProviderTransaction, now: Date): Promise<void>;
  markPaymentAttemptFailed(reference: string, now: Date): Promise<void>;
}