import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../../src/generated/prisma/client.js';
import { createBuytivaFastifyApplication } from '../../../src/app.js';
import { createPrismaAuthRepository } from '../../../src/repositories/auths/auth.repository.js';
import { PrismaProcurerApplicationRepository } from '../../../src/repositories/identity/procurerApplication.repository.js';
import { PrismaStaffInvitationRepository } from '../../../src/repositories/administrators/staffInvitation.repository.js';
import { PrismaSupportCaseRepository } from '../../../src/repositories/supportCases/supportCase.repository.js';
import { PrismaSupportFollowUpRepository } from '../../../src/repositories/supportCases/supportFollowUp.repository.js';
import { CreateDueSupportFollowUpRemindersJob } from '../../../src/jobs/workers/createDueSupportFollowUpReminders.job.js';
import { Argon2PasswordHasher } from '../../../src/lib/security/passwordHasher.js';
import { MemoryEmailProvider } from '../../../src/lib/email/emailSender.js';
import { signAccessToken } from '../../../src/lib/security/tokenSigner.js';
import { AUTH_TOKEN_ISSUER } from '../../../src/constants/auths/auth.constants.js';
import type { AuthDependencies } from '../../../src/types/authDependencies.type.js';
import { verifySupportCaseAssignmentOutboxAndParticipantPrivacy } from './supportCaseAssertions.js';

const databaseUrl = process.env.AUTH_TEST_DATABASE_URL;
const useDisposableDatabase = process.env.BUYTIVA_DISPOSABLE_TEST_DB === '1'
  && databaseUrl !== undefined
  && databaseUrl === process.env.DATABASE_URL
  && new URL(databaseUrl).pathname === '/buytiva_test';
const suite = useDisposableDatabase ? describe : describe.skip;
const secret = 'support-test-secret-with-enough-entropy';
const permissions = ['support.read', 'support.case.manage', 'support.case.assign', 'support.case.notes', 'support.case.followUp'];
const config = {
  tokenSecret: secret, otpPepper: secret, encryptionKey: Buffer.alloc(32, 31),
  publicBaseUrl: 'https://example.test', secureCookies: true, passwordMinLength: 12, passwordMaxLength: 128
};

suite('support case API with disposable PostgreSQL', () => {
  let prisma: PrismaClient;
  let app: ReturnType<typeof createBuytivaFastifyApplication>;
  const userIds: string[] = [];
  const caseIds: string[] = [];
  const applicationIds: string[] = [];

  beforeAll(async () => {
    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl! }) });
    const followUps = new PrismaSupportFollowUpRepository(prisma);
    const authDependencies: AuthDependencies = {
      config,
      repository: createPrismaAuthRepository(prisma),
      identityRepository: new PrismaProcurerApplicationRepository(prisma),
      staffRepository: new PrismaStaffInvitationRepository(prisma),
      passwordHasher: new Argon2PasswordHasher(),
      emailProvider: new MemoryEmailProvider()
    };
    app = createBuytivaFastifyApplication({
      authDependencies,
      supportCaseRepository: new PrismaSupportCaseRepository(prisma, followUps)
    });
    await app.ready();
  });

  afterAll(async () => {
    if (!prisma) return;
    await app?.close();
    const ownedCases = await prisma.supportCase.findMany({
      where: { OR: [{ customerId: { in: userIds } }, { procurerId: { in: userIds } }] },
      select: { id: true }
    });
    const cleanupCaseIds = [...new Set([...caseIds, ...ownedCases.map(({ id }) => id)])];
    const followUps = await prisma.supportCaseFollowUp.findMany({ where: { caseId: { in: cleanupCaseIds } }, select: { id: true } });
    await prisma.outboxEvent.deleteMany({
      where: { OR: [
        { aggregateType: 'support_case', aggregateId: { in: cleanupCaseIds } },
        { aggregateType: 'support_case_follow_up', aggregateId: { in: followUps.map(({ id }) => id) } }
      ] }
    });
    await prisma.supportCase.deleteMany({ where: { id: { in: cleanupCaseIds } } });
    await prisma.procurerProfile.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.procurerApplication.deleteMany({ where: { id: { in: applicationIds } } });
    await prisma.authSession.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.userPermissionGrant.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.staffProfile.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.roleAssignment.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.$disconnect();
  });

  async function createActor(role: 'CUSTOMER' | 'PROCURER' | 'ADMIN', grants: string[] = []) {
    const id = randomUUID();
    const email = `${id}@example.test`;
    userIds.push(id);
    await prisma.user.create({
      data: {
        id, email, emailNormalized: email, emailVerifiedAt: new Date(),
        roleAssignments: { create: { role } },
        ...(role === 'ADMIN' ? {
          staffProfile: { create: { status: 'ACTIVE' } },
          permissionGrants: { create: grants.map((permission) => ({ permission })) }
        } : {})
      }
    });
    if (role === 'PROCURER') {
      const application = await prisma.procurerApplication.create({
        data: {
          applicantEmail: email, applicantEmailNormalized: email, firstName: 'Test', lastName: 'Procurer',
          proposedCountry: 'NG', proposedCity: 'Lagos', categories: [], consentAt: new Date(),
          status: 'APPROVED', emailVerifiedAt: new Date(), linkedUserId: id
        }
      });
      applicationIds.push(application.id);
      await prisma.procurerProfile.create({ data: { userId: id, applicationId: application.id, status: 'ACTIVE' } });
    }
    const elevated = role !== 'CUSTOMER';
    const session = await prisma.authSession.create({
      data: { userId: id, tokenHash: randomUUID(), expiresAt: new Date(Date.now() + 3_600_000), mfaVerifiedAt: elevated ? new Date() : null }
    });
    const now = Math.floor(Date.now() / 1000);
    const token = signAccessToken({
      sub: id, sid: session.id, iss: AUTH_TOKEN_ISSUER, iat: now, exp: now + 3600,
      auth_time: now, amr: elevated ? ['pwd', 'mfa'] : ['pwd']
    }, secret);
    return { id, headers: { authorization: `Bearer ${token}` } };
  }

  it('enforces ownership, granular staff permissions, history, notes, transitions, and due reminders', async () => {
    const customer = await createActor('CUSTOMER');
    const otherCustomer = await createActor('CUSTOMER');
    const procurer = await createActor('PROCURER');
    const otherProcurer = await createActor('PROCURER');
    const writer = await createActor('ADMIN', permissions);
    const reader = await createActor('ADMIN', ['support.read']);
    const unprivileged = await createActor('ADMIN');

    const created = await app.inject({
      method: 'POST', url: '/api/v1/support/cases', headers: customer.headers,
      payload: { category: 'Account', subject: 'Access issue', description: 'Cannot update my profile.' }
    });
    expect(created.statusCode).toBe(201);
    const supportCase = created.json<{ id: string; reference: string; status: string }>();
    caseIds.push(supportCase.id);
    expect(supportCase).toMatchObject({ reference: expect.any(String), status: 'OPEN' });
    expect(await prisma.outboxEvent.count({ where: { eventType: 'SUPPORT_CASE_CREATED', aggregateId: supportCase.id } })).toBe(1);
    expect((await app.inject({
      method: 'POST', url: '/api/v1/support/cases', headers: customer.headers,
      payload: { category: 'Order', subject: 'Unowned order', description: 'Check this order.', orderId: randomUUID() }
    })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: `/api/v1/support/cases/${supportCase.id}`, headers: otherCustomer.headers })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: `/api/v1/admin/support/cases/${supportCase.id}`, headers: unprivileged.headers })).statusCode).toBe(403);

    const procurerCaseResponse = await app.inject({
      method: 'POST', url: '/api/v1/procurer-services/me/support-cases', headers: procurer.headers,
      payload: { category: 'Service', subject: 'Service issue', description: 'I need help with my profile.' }
    });
    expect(procurerCaseResponse.statusCode).toBe(201);
    const procurerCase = procurerCaseResponse.json<{ id: string }>();
    caseIds.push(procurerCase.id);
    expect(procurerCaseResponse.json<{ reference: string }>().reference).not.toBe(supportCase.reference);
    expect((await app.inject({ method: 'GET', url: `/api/v1/procurer-services/me/support-cases/${procurerCase.id}`, headers: otherProcurer.headers })).statusCode).toBe(404);

    expect((await app.inject({
      method: 'POST', url: `/api/v1/admin/support/cases/${supportCase.id}/notes`, headers: reader.headers,
      payload: { body: 'Restricted staff note.' }
    })).statusCode).toBe(403);
    const note = await app.inject({
      method: 'POST', url: `/api/v1/admin/support/cases/${supportCase.id}/notes`, headers: writer.headers,
      payload: { body: 'Internal investigation note.' }
    });
    expect(note.statusCode).toBe(200);
    expect(note.json<{ messages: { visibility: string }[] }>().messages.some((message) => message.visibility === 'INTERNAL')).toBe(true);
    const customerView = await app.inject({ method: 'GET', url: `/api/v1/support/cases/${supportCase.id}`, headers: customer.headers });
    expect(customerView.body).not.toContain('Internal investigation note.');
    expect(customerView.body).not.toContain('INTERNAL_NOTE_ADDED');
    const readerView = await app.inject({ method: 'GET', url: `/api/v1/admin/support/cases/${supportCase.id}`, headers: reader.headers });
    expect(readerView.body).not.toContain('Internal investigation note.');

    const assignment = await app.inject({
      method: 'PATCH', url: `/api/v1/admin/support/cases/${supportCase.id}/assignee`, headers: writer.headers,
      payload: { adminUserId: reader.id }
    });
    expect(assignment.json<{ status: string }>().status).toBe('ASSIGNED');
    expect(await prisma.supportCaseHistory.count({
      where: { caseId: supportCase.id, actorId: writer.id, actorRole: 'ADMIN', action: 'ASSIGNED' }
    })).toBe(1);
    expect((await app.inject({
      method: 'PATCH', url: `/api/v1/admin/support/cases/${supportCase.id}/priority`, headers: writer.headers,
      payload: { priority: 'HIGH' }
    })).json<{ priority: string }>().priority).toBe('HIGH');
    expect((await app.inject({
      method: 'POST', url: `/api/v1/admin/support/cases/${supportCase.id}/follow-ups`, headers: reader.headers,
      payload: { dueAt: new Date(Date.now() + 60_000).toISOString() }
    })).statusCode).toBe(403);
    expect((await app.inject({
      method: 'PATCH', url: `/api/v1/admin/support/cases/${supportCase.id}/status`, headers: writer.headers,
      payload: { status: 'CLOSED' }
    })).statusCode).toBe(409);

    for (const status of ['IN_PROGRESS', 'INVESTIGATING', 'ESCALATED'] as const) {
      expect((await app.inject({
        method: 'PATCH', url: `/api/v1/admin/support/cases/${supportCase.id}/status`, headers: writer.headers,
        payload: { status }
      })).statusCode).toBe(200);
    }
    expect(await prisma.outboxEvent.count({ where: { eventType: 'SUPPORT_CASE_ESCALATED', aggregateId: supportCase.id } })).toBe(1);
    const dueAt = new Date(Date.now() + 60_000);
    expect((await app.inject({
      method: 'POST', url: `/api/v1/admin/support/cases/${supportCase.id}/follow-ups`, headers: writer.headers,
      payload: { dueAt: dueAt.toISOString() }
    })).statusCode).toBe(201);
    const storedFollowUp = await prisma.supportCaseFollowUp.findFirstOrThrow({ where: { caseId: supportCase.id } });
    await prisma.supportCaseFollowUp.update({ where: { id: storedFollowUp.id }, data: { dueAt: new Date(Date.now() - 1000) } });
    const job = new CreateDueSupportFollowUpRemindersJob(new PrismaSupportFollowUpRepository(prisma));
    const reminderResults = await Promise.all([job.runOnce(), job.runOnce()]);
    expect(reminderResults.reduce((total, result) => total + result, 0)).toBe(1);
    expect(await prisma.outboxEvent.count({ where: { eventType: 'SUPPORT_CASE_FOLLOW_UP_DUE', aggregateId: storedFollowUp.id } })).toBe(1);
    await verifySupportCaseAssignmentOutboxAndParticipantPrivacy(prisma, app, supportCase.id, writer, customer, reader, storedFollowUp.id);

    expect((await app.inject({
      method: 'POST', url: `/api/v1/support/cases/${supportCase.id}/messages`, headers: customer.headers,
      payload: { body: 'Any update?' }
    })).statusCode).toBe(200);
    expect(await prisma.outboxEvent.count({ where: { eventType: 'SUPPORT_CASE_REPLY', aggregateId: supportCase.id } })).toBe(1);
    expect(await prisma.supportCaseHistory.count({ where: { caseId: supportCase.id, actorId: customer.id, action: 'MESSAGE_SENT' } })).toBe(1);

    expect((await app.inject({
      method: 'PATCH', url: `/api/v1/admin/support/cases/${supportCase.id}/status`, headers: writer.headers,
      payload: { status: 'RESOLVED', resolutionDetails: 'Profile access restored.' }
    })).statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: `/api/v1/support/cases/${supportCase.id}/reopen`, headers: customer.headers })).statusCode).toBe(200);
    expect((await app.inject({
      method: 'PATCH', url: `/api/v1/admin/support/cases/${supportCase.id}/status`, headers: writer.headers,
      payload: { status: 'RESOLVED', resolutionDetails: 'Confirmed the issue is resolved.' }
    })).statusCode).toBe(200);
    expect((await app.inject({
      method: 'PATCH', url: `/api/v1/admin/support/cases/${supportCase.id}/status`, headers: writer.headers,
      payload: { status: 'CLOSED' }
    })).statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: `/api/v1/support/cases/${supportCase.id}/reopen`, headers: customer.headers })).statusCode).toBe(409);
    expect(await prisma.supportCaseHistory.count({ where: { caseId: supportCase.id, actorRole: 'SYSTEM', action: 'FOLLOW_UP_REMINDER_DUE' } })).toBe(1);
  });
});
