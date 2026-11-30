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
import { PrismaSupportCaseRepository } from './repositories/supportCases/supportCase.repository.js';
import { PrismaSupportFollowUpRepository } from './repositories/supportCases/supportFollowUp.repository.js';
import { CreateDueSupportFollowUpRemindersJob } from './jobs/workers/createDueSupportFollowUpReminders.job.js';
import { startSupportFollowUpReminderPolling } from './jobs/schedulers/scheduleSupportFollowUpReminders.js';
import { createAuthRuntime, startAuthEmailOutboxPolling } from './loaders/auth.loader.js';
import { getPaystackConfig } from './configs/payments.config.js';
import { PaystackPaymentGateway } from './lib/payments/paymentGateway.js';
import { PrismaPaymentRepository } from './repositories/payments/payment.repository.js';
import { ProcessPaystackWebhookJob } from './jobs/workers/processPaystackWebhook.job.js';
import { schedulePaystackWebhookProcessing } from './jobs/schedulers/schedulePaystackWebhookProcessing.js';

const logger = pino();
const port = Number(process.env.PORT ?? DEFAULT_SERVER_PORT);
const host = process.env.HOST ?? DEFAULT_SERVER_HOST;

let app: ReturnType<typeof createBuytivaFastifyApplication> | undefined;
try {
  const paystackConfig = getPaystackConfig();
  const paymentGateway = new PaystackPaymentGateway(paystackConfig);
  const paymentRepository = new PrismaPaymentRepository(prismaClient);
  await prismaClient.$connect();
  const runtime = createAuthRuntime(prismaClient, logger);
  const supportFollowUpRepository = new PrismaSupportFollowUpRepository(prismaClient);
  const supportCaseRepository = new PrismaSupportCaseRepository(prismaClient, supportFollowUpRepository);
  app = createBuytivaFastifyApplication({
    authDependencies: runtime.dependencies,
    orderRepository: new PrismaOrderRepository(prismaClient),
    reviewRepository: new PrismaReviewRepository(prismaClient),
    quotationRepository: new PrismaQuotationRepository(prismaClient),
    shoppingRequestRepository: new PrismaShoppingRequestRepository(prismaClient),
    addressRepository: new PrismaAddressRepository(prismaClient),
    shoppingListRepository: new PrismaShoppingListRepository(prismaClient),
    procurerServicesRepository: new PrismaProcurerServicesRepository(prismaClient),
    paymentRepository,
    paymentGateway,
    paystackSecretKey: paystackConfig?.secretKey,
    paystackWebhookSecret: paystackConfig?.webhookSecret,
    supportCaseRepository
  });
  const emailPollingTimer = startAuthEmailOutboxPolling(runtime.emailOutboxJob, logger);
  const paymentWebhookPollingTimer = paymentGateway.isAvailable()
    ? schedulePaystackWebhookProcessing(new ProcessPaystackWebhookJob(paymentRepository, paymentGateway, logger), logger)
    : null;
  const supportFollowUpTimer = startSupportFollowUpReminderPolling(new CreateDueSupportFollowUpRemindersJob(supportFollowUpRepository), logger);
  app.addHook('onClose', async () => {
    clearInterval(emailPollingTimer);
    if (paymentWebhookPollingTimer) clearInterval(paymentWebhookPollingTimer);
    clearInterval(supportFollowUpTimer);
    await prismaClient.$disconnect();
  });
  const shutdown = () => { void app?.close().catch(() => { logger.error({ event: 'SERVER_SHUTDOWN_FAILURE' }); process.exitCode = 1; }); };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
  await app.listen({ port, host });
} catch (error) {
  logger.error({ event: 'SERVER_START_FAILURE' });
  if (app) await app.close().catch(() => undefined);
  await prismaClient.$disconnect().catch(() => undefined);
  process.exitCode = 1;
}
