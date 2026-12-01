import { AppError } from '../app.error.js';
import { ErrorCode } from '../../enums/errorCode.enum.js';

export function conversationUnavailableError(): AppError {
  return new AppError(ErrorCode.NOT_FOUND, 404, 'Conversation or message unavailable.');
}