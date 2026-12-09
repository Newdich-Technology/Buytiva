import type { FastifyPluginAsync } from 'fastify';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { AuthDependencies } from '../../types/authDependencies.type.js';
import type { PaymentRepository } from '../../interfaces/payments/paymentRepository.interface.js';
import type { PaymentGateway } from '../../interfaces/payments/paymentGateway.interface.js';
import { createAuthenticateMiddleware, getAuthenticatedPrincipal, requireAuthenticatedRole } from '../../middlewares/authenticate.middleware.js';
import { UserRole } from '../../enums/userRole.enum.js';
import { PaymentController } from '../../controllers/payments/payment.controller.js';
import { paymentCheckoutParams } from '../../validators/payments/checkout.validator.js';
import { paymentCheckoutResponse } from '../../dtos/payments/paymentResponse.dto.js';

interface Options {
  readonly authDependencies: AuthDependencies;
  readonly paymentRepository: PaymentRepository;
  readonly paymentGateway: PaymentGateway;
}

export const paymentRoute: FastifyPluginAsync<Options> = async (app, options) => {
  const api = app.withTypeProvider<TypeBoxTypeProvider>();
  const controller = new PaymentController(options.paymentRepository, options.paymentGateway);
  const preHandler = [createAuthenticateMiddleware(options.authDependencies), requireAuthenticatedRole(UserRole.CUSTOMER)];
  api.post('/orders/:orderId/payments', {
    preHandler,
    schema: {
      tags: ['payments'],
      security: [{ bearerAuth: [] }],
      params: paymentCheckoutParams,
      response: { 200: paymentCheckoutResponse },
      operationId: 'createOrderPaymentCheckout'
    }
  }, async (request, reply) => reply.code(200).send(await controller.createCheckout(getAuthenticatedPrincipal(request).userId, request.params.orderId)));
};