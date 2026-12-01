import { AppError } from '../errors/app.error.js';
import { ErrorCode } from '../enums/errorCode.enum.js';

export interface PaystackConfig {
  readonly secretKey: string;
  readonly environment: 'test';
  readonly webhookSecret: string | null;
}

export function getPaystackConfig(environment: NodeJS.ProcessEnv = process.env): PaystackConfig | null {
  const secretKey = environment.PAYSTACK_SECRET_KEY?.trim();
  const configuredEnvironment = environment.PAYSTACK_ENVIRONMENT?.trim().toLowerCase();
  const webhookSecret = environment.PAYSTACK_WEBHOOK_SECRET?.trim();
  if (!secretKey && !configuredEnvironment && !webhookSecret) return null;
  if (configuredEnvironment && configuredEnvironment !== 'test') throw invalidPaystackConfigurationError();
  if (secretKey && !/^sk_test_[A-Za-z0-9_-]+$/.test(secretKey)) throw invalidPaystackConfigurationError();
  if (webhookSecret && (!secretKey || !/^whsec_[A-Za-z0-9_-]{16,}$/.test(webhookSecret))) throw invalidPaystackConfigurationError();
  if (!secretKey) return null;
  return { secretKey, environment: 'test', webhookSecret: webhookSecret ?? null };
}

function invalidPaystackConfigurationError(): AppError {
  return new AppError(ErrorCode.INTERNAL, 500, 'Paystack payment configuration is invalid.');
}