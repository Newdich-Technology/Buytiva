import type { SupportCaseRepository } from '../../../interfaces/supportCases/supportCaseRepository.interface.js';
import type { SupportCasePriority, SupportCaseStaffRole } from '../../../models/supportCases/supportCase.model.js';
import { validateSupportCasePriority } from '../../../validators/supportCases/supportCase.validator.js';

export function updateSupportCasePriorityCommand(
  repository: SupportCaseRepository,
  actorId: string,
  actorRole: SupportCaseStaffRole,
  caseId: string,
  priority: SupportCasePriority
) {
  return repository.setPriority(actorId, actorRole, caseId, validateSupportCasePriority(priority));
}
