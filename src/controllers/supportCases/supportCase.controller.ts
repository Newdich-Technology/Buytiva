import type { SupportCaseRepository } from '../../interfaces/supportCases/supportCaseRepository.interface.js';
import { supportCaseNotFoundError } from '../../errors/supportCases/supportCase.error.js';
import type {
  CreateSupportCaseInput,
  SupportCaseActorRole,
  SupportCaseParticipantRole,
  SupportCasePriority,
  SupportCaseStaffRole,
  SupportCaseStatus
} from '../../models/supportCases/supportCase.model.js';
import { createSupportCaseCommand } from '../../services/supportCases/commands/createSupportCase.command.js';
import { addSupportCaseMessageCommand } from '../../services/supportCases/commands/addSupportCaseMessage.command.js';
import { transitionSupportCaseCommand } from '../../services/supportCases/commands/transitionSupportCase.command.js';
import { assignSupportCaseCommand } from '../../services/supportCases/commands/assignSupportCase.command.js';
import { updateSupportCasePriorityCommand } from '../../services/supportCases/commands/updateSupportCasePriority.command.js';
import { scheduleSupportCaseFollowUpCommand } from '../../services/supportCases/commands/scheduleSupportCaseFollowUp.command.js';
import { getOwnedSupportCaseQuery, getStaffSupportCaseQuery } from '../../services/supportCases/queries/getSupportCase.query.js';
import { listOwnedSupportCasesQuery, listStaffSupportCasesQuery } from '../../services/supportCases/queries/listSupportCases.query.js';

export class SupportCaseController {
  constructor(private readonly repository: SupportCaseRepository) {}
  create(actorId: string, role: SupportCaseParticipantRole, input: CreateSupportCaseInput) {
    return createSupportCaseCommand(this.repository, actorId, role, input);
  }
  listOwned(actorId: string, role: SupportCaseParticipantRole, offset: number, limit: number) {
    return listOwnedSupportCasesQuery(this.repository, actorId, role, offset, limit);
  }
  getOwned(actorId: string, role: SupportCaseParticipantRole, caseId: string) {
    return getOwnedSupportCaseQuery(this.repository, actorId, role, caseId);
  }
  listStaff(offset: number, limit: number) {
    return listStaffSupportCasesQuery(this.repository, offset, limit);
  }
  getForStaff(caseId: string, includeInternalNotes: boolean) {
    return getStaffSupportCaseQuery(this.repository, caseId, includeInternalNotes);
  }
  async addMessage(actorId: string, role: SupportCaseActorRole, caseId: string, body: string, internal = false) {
    const supportCase = await addSupportCaseMessageCommand(this.repository, actorId, role, caseId, body, internal);
    if (!supportCase) throw supportCaseNotFoundError();
    return supportCase;
  }
  async transition(actorId: string, role: SupportCaseActorRole, caseId: string, target: SupportCaseStatus, resolutionDetails?: string) {
    const supportCase = await transitionSupportCaseCommand(this.repository, actorId, role, caseId, target, resolutionDetails);
    if (!supportCase) throw supportCaseNotFoundError();
    return supportCase;
  }
  async assign(actorId: string, role: SupportCaseStaffRole, caseId: string, adminUserId: string) {
    const supportCase = await assignSupportCaseCommand(this.repository, actorId, role, caseId, adminUserId);
    if (!supportCase) throw supportCaseNotFoundError();
    return supportCase;
  }
  async updatePriority(actorId: string, role: SupportCaseStaffRole, caseId: string, priority: SupportCasePriority) {
    const supportCase = await updateSupportCasePriorityCommand(this.repository, actorId, role, caseId, priority);
    if (!supportCase) throw supportCaseNotFoundError();
    return supportCase;
  }
  async scheduleFollowUp(actorId: string, role: SupportCaseStaffRole, caseId: string, dueAt: string) {
    const supportCase = await scheduleSupportCaseFollowUpCommand(this.repository, actorId, role, caseId, dueAt);
    if (!supportCase) throw supportCaseNotFoundError();
    return supportCase;
  }
}
