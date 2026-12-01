import type { SupportCaseRepository } from '../../../interfaces/supportCases/supportCaseRepository.interface.js';
import type { SupportCaseActorRole } from '../../../models/supportCases/supportCase.model.js';
import { validateSupportCaseMessage } from '../../../validators/supportCases/supportCase.validator.js';

export function addSupportCaseMessageCommand(
  repository: SupportCaseRepository,
  actorId: string,
  actorRole: SupportCaseActorRole,
  caseId: string,
  body: string,
  internal = false
) {
  return repository.addMessage(actorId, actorRole, caseId, validateSupportCaseMessage(body), internal);
}
