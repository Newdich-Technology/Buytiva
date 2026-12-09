import type { PaystackConfig } from '../../configs/payments.config.js';
import { paymentProviderFailureError, paymentProviderUnavailableError } from '../../errors/paymentProvider.error.js';
import type { InitializePaymentInput, PaymentGateway, PaymentProviderTransaction } from '../../interfaces/payments/paymentGateway.interface.js';

const PAYSTACK_API_BASE_URL = 'https://api.paystack.co';
const PAYSTACK_CHECKOUT_HOST = 'checkout.paystack.com';

export class PaystackPaymentGateway implements PaymentGateway {
  constructor(private readonly config: PaystackConfig | null, private readonly fetchImplementation: typeof fetch = fetch) {}

  isAvailable(): boolean {
    return this.config !== null;
  }

  async initializeTransaction(input: InitializePaymentInput): Promise<{ reference: string; authorizationUrl: string }> {
    if (input.amountMinor <= 0n || input.amountMinor > BigInt(Number.MAX_SAFE_INTEGER) || input.currency !== 'NGN') throw paymentProviderFailureError();
    const response = await this.sendRequest('/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({ email: input.email, amount: Number(input.amountMinor), currency: input.currency, reference: input.reference })
    });
    if (!response) throw paymentProviderFailureError();
    const data = getRecord(response.data);
    const reference = getString(data.reference);
    const authorizationUrl = getString(data.authorization_url);
    if (reference !== input.reference || !isPaystackCheckoutUrl(authorizationUrl)) throw paymentProviderFailureError();
    return { reference, authorizationUrl };
  }

  async verifyTransaction(reference: string): Promise<PaymentProviderTransaction | null> {
    const response = await this.sendRequest(`/transaction/verify/${encodeURIComponent(reference)}`, { method: 'GET' }, true);
    if (!response) return null;
    const data = getRecord(response.data);
    const verifiedReference = getString(data.reference);
    const amountMinor = parseMinorUnits(data.amount);
    const currency = getString(data.currency);
    const status = getString(data.status);
    if (verifiedReference !== reference || amountMinor === null || !currency || !status) throw paymentProviderFailureError();
    return { reference: verifiedReference, amountMinor, currency, status };
  }

  private async sendRequest(path: string, init: RequestInit, missingIsEmpty = false): Promise<Record<string, unknown> | null> {
    if (!this.config) throw paymentProviderUnavailableError();
    let response: Response;
    try {
      response = await this.fetchImplementation(`${PAYSTACK_API_BASE_URL}${path}`, {
        ...init,
        headers: { authorization: `Bearer ${this.config.secretKey}`, 'content-type': 'application/json' },
        signal: AbortSignal.timeout(10_000)
      });
    } catch {
      throw paymentProviderFailureError();
    }
    if (missingIsEmpty && response.status === 404) return null;
    if (!response.ok) throw paymentProviderFailureError();
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw paymentProviderFailureError();
    }
    const envelope = getRecord(body);
    if (envelope.status !== true) throw paymentProviderFailureError();
    return envelope;
  }
}

function getRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function getString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function parseMinorUnits(value: unknown): bigint | null {
  if (typeof value === 'number') return Number.isSafeInteger(value) && value >= 0 ? BigInt(value) : null;
  if (typeof value === 'string' && /^\d+$/.test(value)) return BigInt(value);
  return null;
}

function isPaystackCheckoutUrl(value: string | null): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === PAYSTACK_CHECKOUT_HOST && !url.username && !url.password;
  } catch {
    return false;
  }
}