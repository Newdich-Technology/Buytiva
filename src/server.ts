import 'dotenv/config';
import pino from 'pino';
import { DEFAULT_SERVER_HOST, DEFAULT_SERVER_PORT } from './constants/app.constants.js';
import { createBuytivaFastifyApplication } from './app.js';
import { prismaClient } from './databases/prismaClient.js';
import { PrismaProcurerServicesRepository } from './repositories/procurerServices/procurerServices.repository.js';
import { PrismaReviewRepository } from './repositories/reviews/review.repository.js';
import { PrismaOrderRepository } from './repositories/orders/order.repository.js';
import { PrismaQuotationRepository } from './repositories/quotations/quotation.repository.js';
import { PrismaShoppingRequestRepository } from './repositories/shoppingRequests/shoppingRequest.repository.js';
import { PrismaAddressRepository } from './repositories/addresses/address.repository.js';
import { PrismaShoppingListRepository } from './repositories/shoppingLists/shoppingList.repository.js';
import { createAuthRuntime, startAuthEmailOutboxPolling } from './loaders/auth.loader.js';
import { PrismaConversationRepository } from './repositories/conversations/conversation.repository.js';
import { PrismaMessageRepository } from './repositories/conversations/message.repository.js';
import { LocalMessageMediaStore } from './lib/storage/localMessageMediaStore.js';
import { createConversationSocketServer } from './lib/realtime/socketServer.js';
import { CleanupMessageMediaJob, startMessageMediaCleanup } from './jobs/workers/cleanupMessageMedia.job.js';

const logger = pino();
const port = Number(process.env.PORT ?? DEFAULT_SERVER_PORT);
const host = process.env.HOST ?? DEFAULT_SERVER_HOST;

let app: ReturnType<typeof createBuytivaFastifyApplication> | undefined;
try {
  await prismaClient.$connect();
  const runtime = createAuthRuntime(prismaClient, logger);
  const conversationRepository = new PrismaConversationRepository(prismaClient);
  const messageRepository = new PrismaMessageRepository(prismaClient);
  const mediaStore = new LocalMessageMediaStore();
  const socketRuntime = createConversationSocketServer(runtime.dependencies, conversationRepository, logger);
  app = createBuytivaFastifyApplication({
    authDependencies: runtime.dependencies,
    orderRepository: new PrismaOrderRepository(prismaClient),
    reviewRepository: new PrismaReviewRepository(prismaClient),
    quotationRepository: new PrismaQuotationRepository(prismaClient),
    shoppingRequestRepository: new PrismaShoppingRequestRepository(prismaClient),
    addressRepository: new PrismaAddressRepository(prismaClient),
    shoppingListRepository: new PrismaShoppingListRepository(prismaClient),
    procurerServicesRepository: new PrismaProcurerServicesRepository(prismaClient),
    conversationRepository,
    messageRepository,
    messageMediaStore: mediaStore,
    socketPublisher: socketRuntime.publisher
  });
  socketRuntime.attach(app.server);
  const emailPollingTimer = startAuthEmailOutboxPolling(runtime.emailOutboxJob, logger);
  const mediaCleanupTimer = startMessageMediaCleanup(new CleanupMessageMediaJob(messageRepository, mediaStore, logger), logger);
  app.addHook('onClose', async () => {
    clearInterval(emailPollingTimer);
    await mediaCleanupTimer.stop();
    socketRuntime.io.disconnectSockets(true);
    await prismaClient.$disconnect();
  });
  const shutdown = () => {
    void app?.close().catch((error: unknown) => {
      logger.error({ event: 'SERVER_SHUTDOWN_FAILURE', error }, 'Server shutdown failed.');
      process.exitCode = 1;
    });
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
  await app.listen({ port, host });
} catch (error) {
  logger.error({ event: 'SERVER_START_FAILURE', error }, 'Server startup failed.');
  if (app) {
    await app.close().catch((closeError: unknown) => {
      logger.error({ event: 'SERVER_START_CLEANUP_FAILURE', error: closeError }, 'Server cleanup after startup failure failed.');
    });
  }
  await prismaClient.$disconnect().catch((disconnectError: unknown) => {
    logger.error({ event: 'DATABASE_DISCONNECT_FAILURE', error: disconnectError }, 'Database disconnect after startup failure failed.');
  });
  process.exitCode = 1;
}
