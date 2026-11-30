import type { SupportCaseRepository } from '../../../interfaces/supportCases/supportCaseRepository.interface.js';
import type { CreateSupportCaseInput, SupportCaseParticipantRole } from '../../../models/supportCases/supportCase.model.js';
import { validateCreateSupportCaseInput } from '../../../validators/supportCases/supportCase.validator.js';

export function createSupportCaseCommand(
  repository: SupportCaseRepository,
  actorId: string,
  actorRole: SupportCaseParticipantRole,
  input: CreateSupportCaseInput
) {
  return repository.create(actorId, actorRole, validateCreateSupportCaseInput(input));
}
