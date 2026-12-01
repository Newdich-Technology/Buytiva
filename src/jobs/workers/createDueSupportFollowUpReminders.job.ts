import type { SupportFollowUpRepository } from '../../interfaces/supportCases/supportFollowUpRepository.interface.js';
import { SUPPORT_FOLLOW_UP_BATCH_SIZE } from '../../constants/supportCases/supportCase.constants.js';

export class CreateDueSupportFollowUpRemindersJob {
  constructor(private readonly repository: SupportFollowUpRepository) {}

  runOnce(now: Date = new Date()): Promise<number> {
    return this.repository.createDueReminders(now, SUPPORT_FOLLOW_UP_BATCH_SIZE);
  }
}
