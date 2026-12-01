export type PaymentAttemptStatus = 'INITIALIZING' | 'INITIALIZATION_UNKNOWN' | 'PENDING' | 'VERIFIED' | 'FAILED';

export interface PaymentAttempt {
  readonly id: string;
  readonly orderId: string;
  readonly providerReference: string;
  readonly currency: string;
  readonly amountMinor: bigint;
  readonly status: PaymentAttemptStatus;
  readonly authorizationUrl: string | null;
  readonly updatedAt: Date;
}

export interface PaymentCheckoutContext {
  readonly attempt: PaymentAttempt;
  readonly customerEmail: string;
  readonly created: boolean;
}

export interface PaymentCheckoutResult {
  readonly reference: string;
  readonly status: PaymentAttemptStatus;
  readonly authorizationUrl: string | null;
}