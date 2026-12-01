import { AppError } from '../app.error.js';
import { ErrorCode } from '../../enums/errorCode.enum.js';

export function supportCaseNotFoundError(): AppError {
  return new AppError(ErrorCode.NOT_FOUND, 404, 'Support case not found.');
}

export function invalidSupportCaseError(message: string): AppError {
  return new AppError(ErrorCode.VALIDATION, 400, message);
}

export function supportCaseConflictError(message: string): AppError {
  return new AppError(ErrorCode.CONFLICT, 409, message);
}
