import type { SupportCaseRepository } from '../../../interfaces/supportCases/supportCaseRepository.interface.js';
import type { SupportCaseStaffRole } from '../../../models/supportCases/supportCase.model.js';
import { validateSupportCaseFollowUpDate } from '../../../validators/supportCases/supportCase.validator.js';

export function scheduleSupportCaseFollowUpCommand(
  repository: SupportCaseRepository,
  actorId: string,
  actorRole: SupportCaseStaffRole,
  caseId: string,
  dueAt: string,
  now: Date = new Date()
) {
  return repository.scheduleFollowUp(actorId, actorRole, caseId, validateSupportCaseFollowUpDate(dueAt, now));
}
