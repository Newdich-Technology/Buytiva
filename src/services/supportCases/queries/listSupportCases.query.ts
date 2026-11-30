import type { SupportCaseRepository } from '../../../interfaces/supportCases/supportCaseRepository.interface.js';
import type { SupportCaseParticipantRole } from '../../../models/supportCases/supportCase.model.js';

export function listOwnedSupportCasesQuery(
  repository: SupportCaseRepository,
  actorId: string,
  actorRole: SupportCaseParticipantRole,
  offset: number,
  limit: number
) {
  return repository.listOwned(actorId, actorRole, offset, limit);
}

export function listStaffSupportCasesQuery(
  repository: SupportCaseRepository,
  offset: number,
  limit: number
) {
  return repository.listStaff(offset, limit);
}
