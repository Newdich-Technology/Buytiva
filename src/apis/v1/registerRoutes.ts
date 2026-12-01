import type { FastifyPluginAsync } from 'fastify';
import { API_VERSION_PREFIX } from '../../constants/api.constants.js';
import { healthRoute } from '../../routes/health/health.route.js';
import { registerAuthenticationApi } from './auth.api.js';
import type { AuthDependencies } from '../../types/authDependencies.type.js';
import type { OrderRepository } from '../../interfaces/orders/orderRepository.interface.js';
import type { ReviewRepository } from '../../interfaces/reviews/reviewRepository.interface.js';
import { reviewRoute } from '../../routes/reviews/review.route.js';
import { orderRoute } from '../../routes/orders/order.route.js';
import type { QuotationRepository } from '../../interfaces/quotations/quotationRepository.interface.js';
import { quotationRoute } from '../../routes/quotations/quotation.route.js';
import type { ShoppingRequestRepository } from '../../interfaces/shoppingRequests/shoppingRequestRepository.interface.js';
import { shoppingRequestRoute } from '../../routes/shoppingRequests/shoppingRequest.route.js';
import type { AddressRepository } from '../../interfaces/addresses/addressRepository.interface.js';
import { pricingPreviewRoute } from '../../routes/pricing/pricingPreview.route.js';
import { addressRoute } from '../../routes/addresses/address.route.js';
import type { ShoppingListRepository } from '../../interfaces/shoppingLists/shoppingListRepository.interface.js';
import type { ProcurerServicesRepository } from '../../interfaces/procurerServices/procurerServicesRepository.interface.js';
import { procurerServicesRoute } from '../../routes/procurerServices/procurerServices.route.js';
import { shoppingListRoute } from '../../routes/shoppingLists/shoppingList.route.js';
import type { ConversationRepository } from '../../interfaces/conversations/conversationRepository.interface.js';
import type { MessageRepository } from '../../interfaces/conversations/messageRepository.interface.js';
import type { MessageMediaStore } from '../../interfaces/conversations/messageMediaStore.interface.js';
import type { SocketPublisher } from '../../interfaces/conversations/socketPublisher.interface.js';
import { conversationRoute } from '../../routes/conversations/conversation.route.js';
import { messageRoute } from '../../routes/conversations/message.route.js';
import type { PaymentRepository } from '../../interfaces/payments/paymentRepository.interface.js';
import type { PaymentGateway } from '../../interfaces/payments/paymentGateway.interface.js';
import { paymentRoute } from '../../routes/payments/payment.route.js';

export interface VersionedApiOptions {
  readonly authDependencies?: AuthDependencies;
  readonly orderRepository?: OrderRepository;
  readonly reviewRepository?: ReviewRepository;
  readonly quotationRepository?: QuotationRepository;
  readonly shoppingRequestRepository?: ShoppingRequestRepository;
  readonly addressRepository?: AddressRepository;
  readonly shoppingListRepository?: ShoppingListRepository;
  readonly procurerServicesRepository?: ProcurerServicesRepository;
  readonly conversationRepository?: ConversationRepository;
  readonly messageRepository?: MessageRepository;
  readonly messageMediaStore?: MessageMediaStore;
  readonly socketPublisher?: SocketPublisher;
  readonly paymentRepository?: PaymentRepository;
  readonly paymentGateway?: PaymentGateway;
}

export const registerRoutes: FastifyPluginAsync<VersionedApiOptions> = async (app, options) => {
  await app.register(healthRoute, { prefix: API_VERSION_PREFIX });
  if (options.authDependencies) {
    await app.register(registerAuthenticationApi, {
      prefix: API_VERSION_PREFIX,
      authDependencies: options.authDependencies
    });
    if (options.reviewRepository) await app.register(reviewRoute, { prefix: API_VERSION_PREFIX, authDependencies: options.authDependencies, reviewRepository: options.reviewRepository });
    if (options.orderRepository) await app.register(orderRoute, { prefix: API_VERSION_PREFIX, authDependencies: options.authDependencies, orderRepository: options.orderRepository });
    if (options.paymentRepository && options.paymentGateway) await app.register(paymentRoute, { prefix: API_VERSION_PREFIX, authDependencies: options.authDependencies, paymentRepository: options.paymentRepository, paymentGateway: options.paymentGateway });
    if (options.quotationRepository) await app.register(quotationRoute, { prefix: API_VERSION_PREFIX, authDependencies: options.authDependencies, quotationRepository: options.quotationRepository });
    if (options.shoppingRequestRepository) await app.register(shoppingRequestRoute, { prefix: API_VERSION_PREFIX, authDependencies: options.authDependencies, shoppingRequestRepository: options.shoppingRequestRepository });
    if (options.addressRepository && options.procurerServicesRepository && options.shoppingListRepository) await app.register(pricingPreviewRoute, { prefix: API_VERSION_PREFIX, authDependencies: options.authDependencies, addressRepository: options.addressRepository, procurerServicesRepository: options.procurerServicesRepository, shoppingListRepository: options.shoppingListRepository });
    if (options.addressRepository && options.procurerServicesRepository) await app.register(addressRoute, { prefix: API_VERSION_PREFIX, authDependencies: options.authDependencies, addressRepository: options.addressRepository, procurerServicesRepository: options.procurerServicesRepository });
    if (options.procurerServicesRepository) await app.register(procurerServicesRoute, { prefix: API_VERSION_PREFIX, authDependencies: options.authDependencies, procurerServicesRepository: options.procurerServicesRepository });
    if (options.shoppingListRepository) {
      await app.register(shoppingListRoute, { prefix: API_VERSION_PREFIX, authDependencies: options.authDependencies, shoppingListRepository: options.shoppingListRepository });
    }
    if (options.conversationRepository && options.messageRepository && options.messageMediaStore && options.socketPublisher) {
      await app.register(conversationRoute, { prefix: API_VERSION_PREFIX, authDependencies: options.authDependencies, conversationRepository: options.conversationRepository });
      await app.register(messageRoute, { prefix: API_VERSION_PREFIX, authDependencies: options.authDependencies, messageRepository: options.messageRepository, mediaStore: options.messageMediaStore, socketPublisher: options.socketPublisher });
    }
  }
};
