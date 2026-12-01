import { describe, expect, it } from 'vitest';
import { getPaystackConfig } from '../../../src/configs/payments.config.js';
import { PaystackPaymentGateway } from '../../../src/lib/payments/paymentGateway.js';
import { verifyPaystackTimestampedWebhookSignature, verifyPaystackWebhookSignature } from '../../../src/lib/payments/paymentWebhookVerifier.js';
import { createHmac } from 'node:crypto';

const config = { secretKey: 'sk_test_placeholder', environment: 'test' as const, webhookSecret: null };

describe('Paystack collection boundary', () => {
  it('sends exact integer NGN minor units and returns only a provider-hosted checkout URL', async () => {
    let requestBody = '';
    const fetchFake: typeof fetch = async (_url, init) => {
      requestBody = String(init?.body);
      return Response.json({ status: true, data: { reference: 'buytiva_server_reference', authorization_url: 'https://checkout.paystack.com/example' } });
    };
    const gateway = new PaystackPaymentGateway(config, fetchFake);
    const result = await gateway.initializeTransaction({
      reference: 'buytiva_server_reference', amountMinor: 500_000n, currency: 'NGN', email: 'customer@example.invalid'
    });
    expect(JSON.parse(requestBody)).toMatchObject({ amount: 500_000, currency: 'NGN', reference: 'buytiva_server_reference' });
    expect(result.authorizationUrl).toBe('https://checkout.paystack.com/example');
  });

  it('refuses minor-unit amounts outside the safe provider integer range', async () => {
    const fetchFake: typeof fetch = async () => {
      throw new Error('Provider must not be called for an unsafe amount.');
    };
    const gateway = new PaystackPaymentGateway(config, fetchFake);
    await expect(gateway.initializeTransaction({
      reference: 'buytiva_server_reference', amountMinor: BigInt(Number.MAX_SAFE_INTEGER) + 1n, currency: 'NGN', email: 'customer@example.invalid'
    })).rejects.toThrow();
  });

  it('normalizes provider amounts without floating-point conversion', async () => {
    const fetchFake: typeof fetch = async () => Response.json({
      status: true, data: { reference: 'buytiva_server_reference', amount: '500000', currency: 'NGN', status: 'success' }
    });
    const transaction = await new PaystackPaymentGateway(config, fetchFake).verifyTransaction('buytiva_server_reference');
    expect(transaction).toEqual({ reference: 'buytiva_server_reference', amountMinor: 500_000n, currency: 'NGN', status: 'success' });
  });

  it('rejects live-key and environment mismatches before startup', () => {
    expect(() => getPaystackConfig({ PAYSTACK_SECRET_KEY: 'sk_live_not-enabled' } as NodeJS.ProcessEnv)).toThrow();
    expect(() => getPaystackConfig({ PAYSTACK_ENVIRONMENT: 'live' } as NodeJS.ProcessEnv)).toThrow();
    expect(() => getPaystackConfig({ PAYSTACK_SECRET_KEY: 'sk_test_placeholder', PAYSTACK_ENVIRONMENT: 'live' } as NodeJS.ProcessEnv)).toThrow();
    expect(() => getPaystackConfig({ PAYSTACK_WEBHOOK_SECRET: 'whsec_test_secret_123456789' } as NodeJS.ProcessEnv)).toThrow();
    expect(getPaystackConfig({} as NodeJS.ProcessEnv)).toBeNull();
  });

  it('checks current timestamped signatures, legacy signatures, raw bytes and freshness', () => {
    const rawBody = Buffer.from('{"event":"charge.success","data":{"reference":"server-ref"}}');
    const timestamp = Math.floor(Date.now() / 1_000);
    const signingSecret = 'whsec_test_signing_secret_123456789';
    const signature = createHmac('sha512', signingSecret).update(`${timestamp}.`).update(rawBody).digest('hex');
    const currentHeader = `t=${timestamp},v1=${signature}`;
    expect(verifyPaystackTimestampedWebhookSignature(rawBody, currentHeader, signingSecret)).toBe(true);
    expect(verifyPaystackTimestampedWebhookSignature(rawBody, currentHeader, signingSecret, (timestamp + 301) * 1_000)).toBe(false);
    expect(verifyPaystackTimestampedWebhookSignature(Buffer.from(`${rawBody.toString()} `), currentHeader, signingSecret)).toBe(false);

    const legacySecret = 'sk_test_placeholder';
    const legacySignature = createHmac('sha512', legacySecret).update(rawBody).digest('hex');
    expect(verifyPaystackWebhookSignature(rawBody, legacySignature, legacySecret)).toBe(true);
  });
});
