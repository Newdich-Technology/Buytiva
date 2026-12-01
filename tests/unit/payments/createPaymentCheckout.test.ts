import { describe, expect, it, vi } from 'vitest';
import type { InitializePaymentInput, PaymentGateway } from '../../../src/interfaces/payments/paymentGateway.interface.js';
import type { PaymentRepository } from '../../../src/interfaces/payments/paymentRepository.interface.js';
import type { PaymentAttempt } from '../../../src/models/payments/paymentAttempt.model.js';
import { createPaymentCheckoutCommand } from '../../../src/services/payments/commands/createPaymentCheckout.command.js';

function createAttempt(status: PaymentAttempt['status'] = 'INITIALIZING', authorizationUrl: string | null = null): PaymentAttempt {
  return {
    id: 'attempt-id', orderId: 'order-id', providerReference: 'buytiva_reference',
    currency: 'NGN', amountMinor: 500_000n, status, authorizationUrl, updatedAt: new Date()
  };
}

function createRepository(created: boolean, attempt = createAttempt()) {
  const repository: PaymentRepository = {
    createOrGetPaymentAttempt: vi.fn().mockResolvedValue({ attempt, customerEmail: 'customer@example.invalid', created }),
    savePaymentAuthorizationUrl: vi.fn().mockResolvedValue('PENDING'),
    markPaymentInitializationUnknown: vi.fn(),
    acceptPaymentWebhook: vi.fn(),
    claimPaymentWebhook: vi.fn(),
    completePaymentWebhook: vi.fn(),
    failPaymentWebhook: vi.fn(),
    recordVerifiedPayment: vi.fn(),
    markPaymentAttemptFailed: vi.fn()
  };
  return repository;
}

describe('createPaymentCheckoutCommand', () => {
  it('creates a server-referenced intent and initializes Paystack with exact minor units', async () => {
    const repository = createRepository(true);
    const initializedReferences: string[] = [];
    vi.mocked(repository.createOrGetPaymentAttempt).mockImplementation(async (_customerId, _orderId, reference) => ({
      attempt: { ...createAttempt(), providerReference: reference },
      customerEmail: 'customer@example.invalid',
      created: true
    }));
    const initializeTransaction = vi.fn(async (input: InitializePaymentInput) => {
      initializedReferences.push(input.reference);
      return { reference: input.reference, authorizationUrl: 'https://checkout.paystack.com/example' };
    });
    const gateway: PaymentGateway = { isAvailable: () => true, initializeTransaction, verifyTransaction: vi.fn() };
    const result = await createPaymentCheckoutCommand(repository, gateway, 'customer-id', 'order-id');
    const generatedReference = initializedReferences[0]!;
    expect(result).toEqual({ reference: generatedReference, status: 'PENDING', authorizationUrl: 'https://checkout.paystack.com/example' });
    expect(repository.createOrGetPaymentAttempt).toHaveBeenCalledWith('customer-id', 'order-id', expect.stringMatching(/^buytiva_[0-9a-f-]+$/));
    expect(initializeTransaction).toHaveBeenCalledWith({
      reference: generatedReference, amountMinor: 500_000n, currency: 'NGN', email: 'customer@example.invalid'
    });
  });

  it('reuses an existing pending authorization without creating another provider payment', async () => {
    const authorizationUrl = 'https://checkout.paystack.com/example';
    const repository = createRepository(false, createAttempt('PENDING', authorizationUrl));
    const gateway: PaymentGateway = { isAvailable: () => true, initializeTransaction: vi.fn(), verifyTransaction: vi.fn() };
    const result = await createPaymentCheckoutCommand(repository, gateway, 'customer-id', 'order-id');
    expect(result.authorizationUrl).toBe(authorizationUrl);
    expect(gateway.initializeTransaction).not.toHaveBeenCalled();
  });

  it('fails closed without provider configuration before creating an attempt', async () => {
    const repository = createRepository(true);
    const gateway: PaymentGateway = { isAvailable: () => false, initializeTransaction: vi.fn(), verifyTransaction: vi.fn() };
    await expect(createPaymentCheckoutCommand(repository, gateway, 'customer-id', 'order-id')).rejects.toThrow();
    expect(repository.createOrGetPaymentAttempt).not.toHaveBeenCalled();
  });

  it('creates a new server reference after the previous attempt is definitively failed', async () => {
    const repository = createRepository(true);
    const failedReference = 'buytiva_previous_failed_attempt';
    const references: string[] = [];
    vi.mocked(repository.createOrGetPaymentAttempt).mockImplementation(async (_customerId, _orderId, reference) => {
      references.push(reference);
      return { attempt: { ...createAttempt(), providerReference: reference }, customerEmail: 'customer@example.invalid', created: true };
    });
    const gateway: PaymentGateway = {
      isAvailable: () => true,
      initializeTransaction: vi.fn(async (input: InitializePaymentInput) => ({
        reference: input.reference, authorizationUrl: 'https://checkout.paystack.com/retry'
      })),
      verifyTransaction: vi.fn()
    };
    const result = await createPaymentCheckoutCommand(repository, gateway, 'customer-id', 'order-id');
    expect(result.reference).not.toBe(failedReference);
    expect(references).toHaveLength(1);
    expect(references[0]).toMatch(/^buytiva_[0-9a-f-]+$/);
  });

  it('recovers a stale initialization by verifying first and reusing its reference when no provider transaction exists', async () => {
    const now = new Date();
    const staleAttempt = { ...createAttempt(), updatedAt: new Date(now.getTime() - 120_000) };
    const repository = createRepository(false, staleAttempt);
    const gateway: PaymentGateway = {
      isAvailable: () => true,
      verifyTransaction: vi.fn().mockResolvedValue(null),
      initializeTransaction: vi.fn(async (input: InitializePaymentInput) => ({
        reference: input.reference, authorizationUrl: 'https://checkout.paystack.com/recovered'
      }))
    };
    const result = await createPaymentCheckoutCommand(repository, gateway, 'customer-id', 'order-id', now);
    expect(gateway.verifyTransaction).toHaveBeenCalledWith(staleAttempt.providerReference);
    expect(gateway.initializeTransaction).toHaveBeenCalledWith(expect.objectContaining({ reference: staleAttempt.providerReference }));
    expect(result.reference).toBe(staleAttempt.providerReference);
    expect(repository.markPaymentInitializationUnknown).not.toHaveBeenCalled();
  });

  it('does not retry a fresh initialization while the original provider call may still be running', async () => {
    const repository = createRepository(false, createAttempt('INITIALIZING'));
    const gateway: PaymentGateway = {
      isAvailable: () => true,
      initializeTransaction: vi.fn(),
      verifyTransaction: vi.fn()
    };
    await expect(createPaymentCheckoutCommand(repository, gateway, 'customer-id', 'order-id')).rejects.toThrow();
    expect(gateway.verifyTransaction).not.toHaveBeenCalled();
    expect(gateway.initializeTransaction).not.toHaveBeenCalled();
  });
});
