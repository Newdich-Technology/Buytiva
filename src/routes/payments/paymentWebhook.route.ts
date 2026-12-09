import type { FastifyPluginAsync } from 'fastify';
import type { PaymentRepository } from '../../interfaces/payments/paymentRepository.interface.js';
import { PaymentWebhookController } from '../../controllers/payments/paymentWebhook.controller.js';

interface Options {
  readonly paymentRepository: PaymentRepository;
  readonly secretKey: string;
  readonly signingSecret: string | null;
}

export const paymentWebhookRoute: FastifyPluginAsync<Options> = async (app, options) => {
  app.removeContentTypeParser('application/json');
  app.addContentTypeParser('application/json', { parseAs: 'buffer', bodyLimit: 65_536 }, (_request, body, done) => done(null, body));
  const controller = new PaymentWebhookController(options.paymentRepository, options.secretKey, options.signingSecret);
  app.post('/paystack', async (request, reply) => {
    if (!Buffer.isBuffer(request.body)) return reply.code(400).send({ received: false });
    const signature = request.headers['x-paystack-signature'];
    const currentSignature = request.headers['paystack-signature'];
    const result = await controller.receive(request.body, typeof currentSignature === 'string' ? currentSignature : undefined, typeof signature === 'string' ? signature : undefined);
    return reply.code(200).send(result);
  });
};