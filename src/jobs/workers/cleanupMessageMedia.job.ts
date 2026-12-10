import type { Logger } from 'pino';
import type { MessageRepository } from '../../interfaces/conversations/messageRepository.interface.js';
import type { MessageMediaStore } from '../../interfaces/conversations/messageMediaStore.interface.js';

const cleanupBatchSize = 100;
const cleanupIntervalMilliseconds = 60 * 60 * 1000;

export class CleanupMessageMediaJob {
  constructor(
    private readonly repository: MessageRepository,
    private readonly mediaStore: MessageMediaStore,
    private readonly logger: Logger
  ) {}

  async runOnce(now = new Date()): Promise<number> {
    let cleaned = 0;
    while (true) {
      const expired = await this.repository.listExpiredAttachments(now, cleanupBatchSize);
      if (!expired.length) return cleaned;
      for (const attachment of expired) await this.mediaStore.remove(attachment.storageKey);
      cleaned += await this.repository.markExpiredAttachmentsDeleted(expired.map(({ id }) => id), now);
      if (expired.length < cleanupBatchSize) return cleaned;
    }
  }
}

export function startMessageMediaCleanup(job: CleanupMessageMediaJob, logger: Logger): { stop: () => Promise<void> } {
  let running: Promise<number> | null = null;
  const runCleanup = () => {
    if (running) return;
    running = job.runOnce()
      .catch((error: unknown) => {
        logger.error({ event: 'MESSAGE_MEDIA_CLEANUP_FAILURE', error }, 'Expired message media cleanup failed.');
        return 0;
      })
      .finally(() => { running = null; });
  };
  runCleanup();
  const timer = setInterval(runCleanup, cleanupIntervalMilliseconds);
  timer.unref();
  return {
    stop: async () => {
      clearInterval(timer);
      if (running) await running;
    }
  };
}
