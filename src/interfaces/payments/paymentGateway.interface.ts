export interface InitializePaymentInput {
  readonly reference: string;
  readonly amountMinor: bigint;
  readonly currency: string;
  readonly email: string;
}

export interface PaymentProviderTransaction {
  readonly reference: string;
  readonly amountMinor: bigint;
  readonly currency: string;
  readonly status: string;
}

export interface PaymentGateway {
  isAvailable(): boolean;
  initializeTransaction(input: InitializePaymentInput): Promise<{ readonly reference: string; readonly authorizationUrl: string }>;
  verifyTransaction(reference: string): Promise<PaymentProviderTransaction | null>;
}