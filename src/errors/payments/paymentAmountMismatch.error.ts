import { ErrorCode } from '../../enums/errorCode.enum.js';
import { AppError } from '../app.error.js';

export function paymentAmountMismatchError(): AppError {
  return new AppError(ErrorCode.PAYMENT_AMOUNT_MISMATCH, 409, 'The verified transaction does not match the order payment.');
}