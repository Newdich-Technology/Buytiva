import { ErrorCode } from '../enums/errorCode.enum.js';
import { AppError } from './app.error.js';

export function paymentProviderUnavailableError(): AppError {
  return new AppError(ErrorCode.PAYMENT_UNAVAILABLE, 503, 'Online payments are not currently available.');
}

export function paymentProviderFailureError(): AppError {
  return new AppError(ErrorCode.PAYMENT_PROVIDER_FAILURE, 502, 'The payment provider could not complete the request.');
}