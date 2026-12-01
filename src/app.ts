import Fastify from 'fastify';
import type { FastifyInstance } from 'fastify';
import { registerRoutes } from './apis/v1/registerRoutes.js';
import { registerErrorMapper } from './errors/errorMapper.js';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import rateLimit from '@fastify/rate-limit';
import multipart from '@fastify/multipart';
import { openApiDocumentOptions } from './configs/swagger.config.js';
import { AUTH_GLOBAL_RATE_LIMIT_PER_MINUTE, AUTH_RATE_WINDOW_MS } from './constants/auths/auth.constants.js';
import { OPENAPI_ROUTE_PREFIX } from './constants/api.constants.js';
import { registerAuthenticationRequestContext } from './middlewares/authenticate.middleware.js';
import type { AuthDependencies } from './types/authDependencies.type.js';
import type { ProcurerServicesRepository } from './interfaces/procurerServices/procurerServicesRepository.interface.js';
import type { ReviewRepository } from './interfaces/reviews/reviewRepository.interface.js';
import type { OrderRepository } from './interfaces/orders/orderRepository.interface.js';
import type { QuotationRepository } from './interfaces/quotations/quotationRepository.interface.js';
import type { ShoppingRequestRepository } from './interfaces/shoppingRequests/shoppingRequestRepository.interface.js';
import type { AddressRepository } from './interfaces/addresses/addressRepository.interface.js';
import type { ShoppingListRepository } from './interfaces/shoppingLists/shoppingListRepository.interface.js';
import type { ConversationRepository } from './interfaces/conversations/conversationRepository.interface.js';
import type { MessageRepository } from './interfaces/conversations/messageRepository.interface.js';
import type { MessageMediaStore } from './interfaces/conversations/messageMediaStore.interface.js';
import type { SocketPublisher } from './interfaces/conversations/socketPublisher.interface.js';
import type { PaymentRepository } from './interfaces/payments/paymentRepository.interface.js';
import type { PaymentGateway } from './interfaces/payments/paymentGateway.interface.js';
import { registerWebhookRoutes } from './apis/webhooks/registerWebhookRoutes.js';

export function createBuytivaFastifyApplication(options: {
  authDependencies?: AuthDependencies;
  orderRepository?: OrderRepository;
  reviewRepository?: ReviewRepository;
  quotationRepository?: QuotationRepository;
  shoppingRequestRepository?: ShoppingRequestRepository;
  addressRepository?: AddressRepository;
  shoppingListRepository?: ShoppingListRepository;
  procurerServicesRepository?: ProcurerServicesRepository;
  conversationRepository?: ConversationRepository;
  messageRepository?: MessageRepository;
  messageMediaStore?: MessageMediaStore;
  socketPublisher?: SocketPublisher;
  paymentRepository?: PaymentRepository;
  paymentGateway?: PaymentGateway;
  paystackSecretKey?: string;
  paystackWebhookSecret?: string | null;
} = {}): FastifyInstance {
  const app = Fastify({ logger: { serializers: { req: (request) => ({ method: request.method, url: request.url.split('?')[0] }) } }, ajv: { customOptions: { removeAdditional: false } } });
  registerErrorMapper(app);
  app.register(rateLimit, { global: true, max: AUTH_GLOBAL_RATE_LIMIT_PER_MINUTE, timeWindow: AUTH_RATE_WINDOW_MS });
  app.register(multipart, { limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 4, parts: 5 } });
  app.register(swagger, openApiDocumentOptions);
  app.register(swaggerUi, { routePrefix: OPENAPI_ROUTE_PREFIX, uiConfig: { docExpansion: 'list' } });
  registerAuthenticationRequestContext(app);
  app.register(registerRoutes, options);
  if (options.paymentRepository && options.paystackSecretKey) {
    app.register(registerWebhookRoutes, {
      prefix: '/webhooks',
      paymentRepository: options.paymentRepository,
      secretKey: options.paystackSecretKey,
      signingSecret: options.paystackWebhookSecret ?? null
    });
  }
  return app;
}
