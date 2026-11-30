import type { SupportCaseStaffRole, SupportCaseView } from '../../models/supportCases/supportCase.model.js';

export interface SupportFollowUpRepository {
  createDueReminders(now: Date, limit: number): Promise<number>;
  schedule(actorId: string, actorRole: SupportCaseStaffRole, caseId: string, dueAt: Date): Promise<SupportCaseView | null>;
}
