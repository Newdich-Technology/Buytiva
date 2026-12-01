import type { SupportCaseRepository } from '../../../interfaces/supportCases/supportCaseRepository.interface.js';
import type { SupportCaseStaffRole } from '../../../models/supportCases/supportCase.model.js';

export function assignSupportCaseCommand(
  repository: SupportCaseRepository,
  actorId: string,
  actorRole: SupportCaseStaffRole,
  caseId: string,
  adminUserId: string
) {
  return repository.assign(actorId, actorRole, caseId, adminUserId);
}
