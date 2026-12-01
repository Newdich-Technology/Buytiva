import type { FastifyPluginAsync } from 'fastify';
import type { PaymentRepository } from '../../interfaces/payments/paymentRepository.interface.js';
import { paymentWebhookRoute } from '../../routes/payments/paymentWebhook.route.js';

interface Options {
  readonly paymentRepository: PaymentRepository;
  readonly secretKey: string;
  readonly signingSecret: string | null;
}

export const registerWebhookRoutes: FastifyPluginAsync<Options> = async (app, options) => {
  await app.register(paymentWebhookRoute, {
    paymentRepository: options.paymentRepository,
    secretKey: options.secretKey,
    signingSecret: options.signingSecret
  });
};