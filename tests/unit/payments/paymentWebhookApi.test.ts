import Fastify from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import pino from 'pino';
import type { PaymentRepository } from '../../../src/interfaces/payments/paymentRepository.interface.js';
import type { PaymentGateway } from '../../../src/interfaces/payments/paymentGateway.interface.js';
import { ProcessPaystackWebhookJob } from '../../../src/jobs/workers/processPaystackWebhook.job.js';
import { registerWebhookRoutes } from '../../../src/apis/webhooks/registerWebhookRoutes.js';

const apps: ReturnType<typeof Fastify>[] = [];
const secretKey = 'sk_test_placeholder';
const signingSecret = 'whsec_test_signing_secret_123456789';

function createPaymentRepository(): PaymentRepository {
  return {
    createOrGetPaymentAttempt: vi.fn(),
    savePaymentAuthorizationUrl: vi.fn(),
    markPaymentInitializationUnknown: vi.fn(),
    acceptPaymentWebhook: vi.fn().mockResolvedValueOnce(true).mockResolvedValue(false),
    claimPaymentWebhook: vi.fn(),
    completePaymentWebhook: vi.fn(),
    failPaymentWebhook: vi.fn(),
    recordVerifiedPayment: vi.fn(),
    markPaymentAttemptFailed: vi.fn()
  };
}

function createWebhookApplication(repository: PaymentRepository, webhookSecret: string | null) {
  const app = Fastify();
  apps.push(app);
  void app.register(registerWebhookRoutes, { prefix: '/webhooks', paymentRepository: repository, secretKey, signingSecret: webhookSecret });
  return app;
}

function signPayload(rawBody: Buffer, timestamp: number): string {
  const digest = createHmac('sha512', signingSecret).update(`${timestamp}.`).update(rawBody).digest('hex');
  return `t=${timestamp},v1=${digest}`;
}

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});

describe('Paystack webhook endpoint', () => {
  it('durably accepts and deduplicates signed success notifications before asynchronous verification', async () => {
    const repository = createPaymentRepository();
    const app = createWebhookApplication(repository, signingSecret);
    await app.ready();
    const rawBody = Buffer.from('{"event":"charge.success","data":{"reference":"buytiva_server_reference"}}');
    const signature = signPayload(rawBody, Math.floor(Date.now() / 1_000));
    for (let request = 0; request < 2; request += 1) {
      const response = await app.inject({
        method: 'POST', url: '/webhooks/paystack', headers: { 'content-type': 'application/json', 'paystack-signature': signature }, payload: rawBody
      });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ received: true });
    }
    expect(repository.acceptPaymentWebhook).toHaveBeenCalledTimes(2);
    expect(repository.recordVerifiedPayment).not.toHaveBeenCalled();
  });

  it('rejects forged signatures before persisting webhook events', async () => {
    const repository = createPaymentRepository();
    const app = createWebhookApplication(repository, signingSecret);
    await app.ready();
    const response = await app.inject({
      method: 'POST',
      url: '/webhooks/paystack',
      headers: { 'content-type': 'application/json', 'paystack-signature': `t=${Math.floor(Date.now() / 1_000)},v1=${'0'.repeat(128)}` },
      payload: '{"event":"charge.success","data":{"reference":"buytiva_server_reference"}}'
    });
    expect(response.statusCode).toBe(401);
    expect(repository.acceptPaymentWebhook).not.toHaveBeenCalled();
  });

  it('does not accept the legacy signature when the current signing secret is configured', async () => {
    const repository = createPaymentRepository();
    const app = createWebhookApplication(repository, signingSecret);
    await app.ready();
    const rawBody = Buffer.from('{"event":"charge.success","data":{"reference":"buytiva_server_reference"}}');
    const legacySignature = createHmac('sha512', secretKey).update(rawBody).digest('hex');
    const response = await app.inject({
      method: 'POST', url: '/webhooks/paystack',
      headers: { 'content-type': 'application/json', 'x-paystack-signature': legacySignature }, payload: rawBody
    });
    expect(response.statusCode).toBe(401);
    expect(repository.acceptPaymentWebhook).not.toHaveBeenCalled();
  });

  it('supports legacy signatures only when no webhook signing secret is configured', async () => {
    const repository = createPaymentRepository();
    const app = createWebhookApplication(repository, null);
    await app.ready();
    const rawBody = Buffer.from('{"event":"charge.success","data":{"reference":"buytiva_server_reference"}}');
    const signature = createHmac('sha512', secretKey).update(rawBody).digest('hex');
    const response = await app.inject({
      method: 'POST', url: '/webhooks/paystack', headers: { 'content-type': 'application/json', 'x-paystack-signature': signature }, payload: rawBody
    });
    expect(response.statusCode).toBe(200);
    expect(repository.acceptPaymentWebhook).toHaveBeenCalledTimes(1);
  });

  it('verifies accepted events asynchronously and completes only after writing the verified-payment gate', async () => {
    const repository = createPaymentRepository();
    vi.mocked(repository.claimPaymentWebhook).mockResolvedValue({
      id: 'event-id', eventType: 'PAYSTACK_CHARGE_SUCCESS', reference: 'buytiva_server_reference',
      claimToken: 'claim-token', attempts: 1
    });
    const gateway: PaymentGateway = {
      isAvailable: () => true,
      initializeTransaction: vi.fn(),
      verifyTransaction: vi.fn().mockResolvedValue({
        reference: 'buytiva_server_reference', amountMinor: 500_000n, currency: 'NGN', status: 'success'
      })
    };
    const job = new ProcessPaystackWebhookJob(repository, gateway, pino({ enabled: false }));
    expect(await job.runOnce()).toBe(true);
    expect(gateway.verifyTransaction).toHaveBeenCalledWith('buytiva_server_reference');
    expect(repository.recordVerifiedPayment).toHaveBeenCalledWith('buytiva_server_reference', {
      reference: 'buytiva_server_reference', amountMinor: 500_000n, currency: 'NGN', status: 'success'
    }, expect.any(Date));
    expect(repository.completePaymentWebhook).toHaveBeenCalledWith('event-id', 'claim-token', expect.any(Date));
  });
});
