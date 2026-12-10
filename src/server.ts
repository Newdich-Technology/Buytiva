import 'dotenv/config';
import pino from 'pino';
import { createBuytivaFastifyApplication } from './app.js';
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
import { getEnvironmentConfig } from './configs/env.config.js';
import { getPaystackConfig } from './configs/payments.config.js';
import { PaystackPaymentGateway } from './lib/payments/paymentGateway.js';
import { PrismaPaymentRepository } from './repositories/payments/payment.repository.js';
import { ProcessPaystackWebhookJob } from './jobs/workers/processPaystackWebhook.job.js';
import { schedulePaystackWebhookProcessing } from './jobs/schedulers/schedulePaystackWebhookProcessing.js';
import {
  connectDependenciesBeforeStartingServer,
  registerGracefulShutdown
} from './loaders/gracefulShutdown.loader.js';

const logger = pino();
type PrismaClientInstance = typeof import('./databases/prismaClient.js').prismaClient;
let prismaClient: PrismaClientInstance | undefined;
let app: ReturnType<typeof createBuytivaFastifyApplication> | undefined;
let socketRuntime: ReturnType<typeof createConversationSocketServer> | undefined;
let emailPollingTimer: NodeJS.Timeout | undefined;
let paymentWebhookPollingTimer: NodeJS.Timeout | undefined;
let mediaCleanupTimer: { stop: () => Promise<void> } | undefined;
const gracefulShutdown = registerGracefulShutdown(
  async () => {
    if (app) await app.close();
  },
  async () => {
    if (emailPollingTimer) clearInterval(emailPollingTimer);
    if (paymentWebhookPollingTimer) clearInterval(paymentWebhookPollingTimer);
    if (mediaCleanupTimer) await mediaCleanupTimer.stop();
    socketRuntime?.io.disconnectSockets(true);
    if (prismaClient) await prismaClient.$disconnect();
  },
  logger
);

try {
  const serverStartupPromise = (async () => {
    const { server } = getEnvironmentConfig();
    const paystackConfig = getPaystackConfig();
    const paymentGateway = new PaystackPaymentGateway(paystackConfig);
    const database = await import('./databases/prismaClient.js');
    prismaClient = database.prismaClient;
    const paymentRepository = new PrismaPaymentRepository(database.prismaClient);
    await connectDependenciesBeforeStartingServer(
      () => database.prismaClient.$connect(),
      async () => {
        const runtime = createAuthRuntime(database.prismaClient, logger);
        const conversationRepository = new PrismaConversationRepository(database.prismaClient);
        const messageRepository = new PrismaMessageRepository(database.prismaClient);
        const mediaStore = new LocalMessageMediaStore();
        socketRuntime = createConversationSocketServer(
          runtime.dependencies,
          conversationRepository,
          logger
        );
        const application = createBuytivaFastifyApplication({
          authDependencies: runtime.dependencies,
          orderRepository: new PrismaOrderRepository(database.prismaClient),
          reviewRepository: new PrismaReviewRepository(database.prismaClient),
          quotationRepository: new PrismaQuotationRepository(database.prismaClient),
          shoppingRequestRepository: new PrismaShoppingRequestRepository(database.prismaClient),
          addressRepository: new PrismaAddressRepository(database.prismaClient),
          shoppingListRepository: new PrismaShoppingListRepository(database.prismaClient),
          procurerServicesRepository: new PrismaProcurerServicesRepository(database.prismaClient),
          conversationRepository,
          messageRepository,
          messageMediaStore: mediaStore,
          socketPublisher: socketRuntime.publisher,
          paymentRepository,
          paymentGateway,
          paystackSecretKey: paystackConfig?.secretKey,
          paystackWebhookSecret: paystackConfig?.webhookSecret
        });
        app = application;
        socketRuntime.attach(application.server);
        emailPollingTimer = startAuthEmailOutboxPolling(runtime.emailOutboxJob, logger);
        mediaCleanupTimer = startMessageMediaCleanup(
          new CleanupMessageMediaJob(messageRepository, mediaStore, logger),
          logger
        );
        paymentWebhookPollingTimer = paymentGateway.isAvailable()
          ? schedulePaystackWebhookProcessing(new ProcessPaystackWebhookJob(paymentRepository, paymentGateway, logger), logger)
          : undefined;
        await application.listen(server);
      },
      gracefulShutdown.hasShutdownStarted
    );
  })();
  gracefulShutdown.trackStartup(serverStartupPromise);
  await serverStartupPromise;
} catch (error) {
  const shutdownAlreadyStarted = gracefulShutdown.hasShutdownStarted();
  if (!shutdownAlreadyStarted) logger.error({ event: 'SERVER_START_FAILURE', err: error }, 'Server startup failed');
  await gracefulShutdown.shutdown('STARTUP_FAILURE');
  process.exitCode = 1;
}
