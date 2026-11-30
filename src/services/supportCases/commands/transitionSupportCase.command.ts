import type { SupportCaseRepository } from '../../../interfaces/supportCases/supportCaseRepository.interface.js';
import type { SupportCaseActorRole, SupportCaseStatus } from '../../../models/supportCases/supportCase.model.js';
import { validateResolutionDetails } from '../../../validators/supportCases/supportCase.validator.js';

export function transitionSupportCaseCommand(
  repository: SupportCaseRepository,
  actorId: string,
  actorRole: SupportCaseActorRole,
  caseId: string,
  target: SupportCaseStatus,
  resolutionDetails?: string
) {
  return repository.transition(
    actorId,
    actorRole,
    caseId,
    target,
    validateResolutionDetails(resolutionDetails, target)
  );
}
