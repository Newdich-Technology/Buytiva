import type { SupportCaseRepository } from '../../../interfaces/supportCases/supportCaseRepository.interface.js';
import type { SupportCaseParticipantRole } from '../../../models/supportCases/supportCase.model.js';
import { supportCaseNotFoundError } from '../../../errors/supportCases/supportCase.error.js';

export async function getOwnedSupportCaseQuery(
  repository: SupportCaseRepository,
  actorId: string,
  actorRole: SupportCaseParticipantRole,
  caseId: string
) {
  const supportCase = await repository.getOwned(actorId, actorRole, caseId);
  if (!supportCase) throw supportCaseNotFoundError();
  return supportCase;
}

export async function getStaffSupportCaseQuery(
  repository: SupportCaseRepository,
  caseId: string,
  includeInternalNotes: boolean
) {
  const supportCase = await repository.getForStaff(caseId, includeInternalNotes);
  if (!supportCase) throw supportCaseNotFoundError();
  return supportCase;
}
