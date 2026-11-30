import 'dotenv/config';
import pino from 'pino';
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
import { getEnvironmentConfig } from './configs/env.config.js';
import {
  connectDependenciesBeforeStartingServer,
  registerGracefulShutdown
} from './loaders/gracefulShutdown.loader.js';

const logger = pino();
let app: ReturnType<typeof createBuytivaFastifyApplication> | undefined;
let emailPollingTimer: NodeJS.Timeout | undefined;
let serverStartupPromise: Promise<void> | undefined;
const gracefulShutdown = registerGracefulShutdown(
  async () => {
    if (app) await app.close();
  },
  async () => {
    if (emailPollingTimer) clearInterval(emailPollingTimer);
    await prismaClient.$disconnect();
  },
  logger
);

try {
  const { server } = getEnvironmentConfig();
  serverStartupPromise = connectDependenciesBeforeStartingServer(
    () => prismaClient.$connect(),
    async () => {
      const runtime = createAuthRuntime(prismaClient, logger);
      app = createBuytivaFastifyApplication({ authDependencies: runtime.dependencies, orderRepository: new PrismaOrderRepository(prismaClient), reviewRepository: new PrismaReviewRepository(prismaClient), quotationRepository: new PrismaQuotationRepository(prismaClient), shoppingRequestRepository: new PrismaShoppingRequestRepository(prismaClient), addressRepository: new PrismaAddressRepository(prismaClient), shoppingListRepository: new PrismaShoppingListRepository(prismaClient), procurerServicesRepository: new PrismaProcurerServicesRepository(prismaClient) });
      emailPollingTimer = startAuthEmailOutboxPolling(runtime.emailOutboxJob, logger);
      await app.listen(server);
    },
    gracefulShutdown.hasShutdownStarted
  );
  gracefulShutdown.trackStartup(serverStartupPromise);
  await serverStartupPromise;
} catch (error) {
  const shutdownAlreadyStarted = gracefulShutdown.hasShutdownStarted();
  if (!shutdownAlreadyStarted) logger.error({ event: 'SERVER_START_FAILURE', err: error }, 'Server startup failed');
  await gracefulShutdown.shutdown('STARTUP_FAILURE');
  process.exitCode = 1;
}
