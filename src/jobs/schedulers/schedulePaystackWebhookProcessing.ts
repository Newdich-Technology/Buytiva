import type { Logger } from 'pino';
import type { ProcessPaystackWebhookJob } from '../workers/processPaystackWebhook.job.js';

const PAYSTACK_WEBHOOK_POLL_INTERVAL_MS = 2_000;

export function schedulePaystackWebhookProcessing(job: ProcessPaystackWebhookJob, logger: Logger): NodeJS.Timeout {
  const timer = setInterval(() => {
    void job.drainAvailable(20).catch(() => logger.error({ event: 'PAYSTACK_WEBHOOK_POLL_FAILURE' }, 'Paystack webhook polling failed'));
  }, PAYSTACK_WEBHOOK_POLL_INTERVAL_MS);
  timer.unref();
  return timer;
}
