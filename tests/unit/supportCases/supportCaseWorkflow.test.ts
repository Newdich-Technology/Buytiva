import { describe, expect, it } from 'vitest';
import { isSupportCaseTransitionAllowed } from '../../../src/models/supportCases/supportCase.model.js';
import {
  validateResolutionDetails,
  validateSupportCaseFollowUpDate
} from '../../../src/validators/supportCases/supportCase.validator.js';

describe('support case workflow', () => {
  it('allows only validated workflow transitions and participant reopen from resolved', () => {
    expect(isSupportCaseTransitionAllowed('OPEN', 'ASSIGNED', 'ADMIN')).toBe(true);
    expect(isSupportCaseTransitionAllowed('IN_PROGRESS', 'INVESTIGATING', 'ADMIN')).toBe(true);
    expect(isSupportCaseTransitionAllowed('RESOLVED', 'REOPENED', 'CUSTOMER')).toBe(true);
    expect(isSupportCaseTransitionAllowed('OPEN', 'CLOSED', 'ADMIN')).toBe(false);
    expect(isSupportCaseTransitionAllowed('CLOSED', 'REOPENED', 'CUSTOMER')).toBe(false);
    expect(isSupportCaseTransitionAllowed('RESOLVED', 'REOPENED', 'SYSTEM')).toBe(false);
  });

  it('requires a future follow-up and a resolution note for resolving a case', () => {
    const now = new Date('2026-11-30T12:00:00.000Z');
    expect(validateSupportCaseFollowUpDate('2026-12-01T12:00:00.000Z', now).toISOString()).toBe('2026-12-01T12:00:00.000Z');
    expect(() => validateSupportCaseFollowUpDate('2026-11-30T11:00:00.000Z', now)).toThrow();
    expect(validateResolutionDetails('Issue steps completed.', 'RESOLVED')).toBe('Issue steps completed.');
    expect(() => validateResolutionDetails('  ', 'RESOLVED')).toThrow();
    expect(validateResolutionDetails(undefined, 'IN_PROGRESS')).toBeUndefined();
  });
});
