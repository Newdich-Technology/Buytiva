import type { Logger } from 'pino';
import { SUPPORT_FOLLOW_UP_POLL_MS } from '../../constants/supportCases/supportCase.constants.js';
import type { CreateDueSupportFollowUpRemindersJob } from '../workers/createDueSupportFollowUpReminders.job.js';

export function startSupportFollowUpReminderPolling(
  job: CreateDueSupportFollowUpRemindersJob,
  logger: Logger
): NodeJS.Timeout {
  const run = () => {
    void job.runOnce().catch(() => {
      logger.error({ event: 'SUPPORT_FOLLOW_UP_REMINDER_JOB_FAILURE' }, 'Support follow-up reminder job failed');
    });
  };
  run();
  const timer = setInterval(run, SUPPORT_FOLLOW_UP_POLL_MS);
  timer.unref();
  return timer;
}
