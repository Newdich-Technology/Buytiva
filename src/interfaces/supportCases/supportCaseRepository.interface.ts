import type {
  CreateSupportCaseInput,
  SupportCaseActorRole,
  SupportCaseParticipantRole,
  SupportCasePriority,
  SupportCaseStaffRole,
  SupportCaseStatus,
  SupportCaseSummary,
  SupportCaseView
} from '../../models/supportCases/supportCase.model.js';

export interface SupportCaseRepository {
  create(actorId: string, actorRole: SupportCaseParticipantRole, input: CreateSupportCaseInput): Promise<SupportCaseView>;
  listOwned(actorId: string, actorRole: SupportCaseParticipantRole, offset: number, limit: number): Promise<SupportCaseSummary[]>;
  getOwned(actorId: string, actorRole: SupportCaseParticipantRole, caseId: string): Promise<SupportCaseView | null>;
  listStaff(offset: number, limit: number): Promise<SupportCaseSummary[]>;
  getForStaff(caseId: string, includeInternalNotes: boolean): Promise<SupportCaseView | null>;
  addMessage(actorId: string, actorRole: SupportCaseActorRole, caseId: string, body: string, internal: boolean): Promise<SupportCaseView | null>;
  transition(actorId: string, actorRole: SupportCaseActorRole, caseId: string, target: SupportCaseStatus, resolutionDetails?: string): Promise<SupportCaseView | null>;
  assign(actorId: string, actorRole: SupportCaseStaffRole, caseId: string, adminUserId: string): Promise<SupportCaseView | null>;
  setPriority(actorId: string, actorRole: SupportCaseStaffRole, caseId: string, priority: SupportCasePriority): Promise<SupportCaseView | null>;
  scheduleFollowUp(actorId: string, actorRole: SupportCaseStaffRole, caseId: string, dueAt: Date): Promise<SupportCaseView | null>;
}
