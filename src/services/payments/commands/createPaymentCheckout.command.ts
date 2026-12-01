import { randomUUID } from 'node:crypto';
import type { PaymentGateway } from '../../../interfaces/payments/paymentGateway.interface.js';
import type { PaymentRepository } from '../../../interfaces/payments/paymentRepository.interface.js';
import type { PaymentCheckoutResult } from '../../../models/payments/paymentAttempt.model.js';
import { paymentProviderUnavailableError } from '../../../errors/paymentProvider.error.js';
import { AppError } from '../../../errors/app.error.js';
import { ErrorCode } from '../../../enums/errorCode.enum.js';

const paymentInitializationStaleAfterMs = 60_000;

export async function createPaymentCheckoutCommand(repository: PaymentRepository, gateway: PaymentGateway, customerId: string, orderId: string, now = new Date()): Promise<PaymentCheckoutResult> {
  if (!gateway.isAvailable()) throw paymentProviderUnavailableError();
  const context = await repository.createOrGetPaymentAttempt(customerId, orderId, `buytiva_${randomUUID()}`);
  const { attempt } = context;
  if (!context.created) {
    if (attempt.status === 'PENDING' && attempt.authorizationUrl) return checkoutResult(attempt.providerReference, attempt.status, attempt.authorizationUrl);
    if (attempt.status === 'VERIFIED') return checkoutResult(attempt.providerReference, attempt.status, null);
    if (attempt.status === 'INITIALIZING' && now.getTime() - attempt.updatedAt.getTime() < paymentInitializationStaleAfterMs) {
      throw new AppError(ErrorCode.CONFLICT, 409, 'Payment initialization is still in progress.');
    }
    if (attempt.status === 'INITIALIZING' || attempt.status === 'INITIALIZATION_UNKNOWN') {
      return recoverPaymentInitialization(repository, gateway, context, now);
    }
    if (attempt.status === 'FAILED') return checkoutResult(attempt.providerReference, 'FAILED', null);
    throw new AppError(ErrorCode.CONFLICT, 409, 'Payment checkout state is unavailable.');
  }
  return initializePaymentAttempt(repository, gateway, context);
}

async function recoverPaymentInitialization(repository: PaymentRepository, gateway: PaymentGateway, context: Awaited<ReturnType<PaymentRepository['createOrGetPaymentAttempt']>>, now: Date): Promise<PaymentCheckoutResult> {
  const { attempt } = context;
  const transaction = await gateway.verifyTransaction(attempt.providerReference);
  if (transaction?.status === 'success') {
    await repository.recordVerifiedPayment(attempt.providerReference, transaction, now);
    return checkoutResult(attempt.providerReference, 'VERIFIED', null);
  }
  if (transaction?.status === 'failed' || transaction?.status === 'abandoned') {
    await repository.markPaymentAttemptFailed(attempt.providerReference, now);
    return checkoutResult(attempt.providerReference, 'FAILED', null);
  }
  if (transaction) return checkoutResult(attempt.providerReference, 'INITIALIZATION_UNKNOWN', null);
  return initializePaymentAttempt(repository, gateway, context);
}

async function initializePaymentAttempt(repository: PaymentRepository, gateway: PaymentGateway, context: Awaited<ReturnType<PaymentRepository['createOrGetPaymentAttempt']>>): Promise<PaymentCheckoutResult> {
  const { attempt } = context;
  let initialized: Awaited<ReturnType<PaymentGateway['initializeTransaction']>>;
  try {
    initialized = await gateway.initializeTransaction({
      reference: attempt.providerReference,
      amountMinor: attempt.amountMinor,
      currency: attempt.currency,
      email: context.customerEmail
    });
  } catch (error) {
    await repository.markPaymentInitializationUnknown(attempt.providerReference, new Date());
    throw error;
  }
  const status = await repository.savePaymentAuthorizationUrl(initialized.reference, initialized.authorizationUrl);
  return checkoutResult(initialized.reference, status, status === 'PENDING' ? initialized.authorizationUrl : null);
}

function checkoutResult(reference: string, status: PaymentCheckoutResult['status'], authorizationUrl: string | null): PaymentCheckoutResult {
  return { reference, status, authorizationUrl };
}