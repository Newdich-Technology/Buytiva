import { invalidSupportCaseError } from '../../errors/supportCases/supportCase.error.js';
import type { CreateSupportCaseInput, SupportCasePriority } from '../../models/supportCases/supportCase.model.js';
import { SUPPORT_CASE_PRIORITIES } from '../../models/supportCases/supportCase.model.js';

export function validateCreateSupportCaseInput(input: CreateSupportCaseInput): CreateSupportCaseInput {
  const category = input.category.trim();
  const subject = input.subject.trim();
  const description = input.description.trim();
  if (!category || !subject || !description) throw invalidSupportCaseError('Category, subject, and description are required.');
  return { category, subject, description, orderId: input.orderId };
}

export function validateSupportCaseMessage(body: string): string {
  const message = body.trim();
  if (!message) throw invalidSupportCaseError('Message cannot be empty.');
  return message;
}

export function validateResolutionDetails(details: string | undefined, target: string): string | undefined {
  const normalized = details?.trim();
  if (target === 'RESOLVED' && !normalized) throw invalidSupportCaseError('Resolution details are required when resolving a support case.');
  if (normalized && normalized.length > 2000) throw invalidSupportCaseError('Resolution details are too long.');
  return normalized;
}

export function validateSupportCasePriority(priority: SupportCasePriority): SupportCasePriority {
  if (!SUPPORT_CASE_PRIORITIES.includes(priority)) throw invalidSupportCaseError('Priority is not supported.');
  return priority;
}

export function validateSupportCaseFollowUpDate(dueAt: string, now: Date): Date {
  const parsed = new Date(dueAt);
  if (!Number.isFinite(parsed.getTime()) || parsed <= now) {
    throw invalidSupportCaseError('Follow-up date must be in the future.');
  }
  return parsed;
}
