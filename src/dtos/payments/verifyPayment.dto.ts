export interface PaymentVerificationResult {
  readonly status: 'VERIFIED' | 'FAILED' | 'PENDING';
  readonly reference: string;
}