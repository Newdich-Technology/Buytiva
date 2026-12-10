import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../../src/generated/prisma/client.js';
import { PrismaStaffInvitationRepository } from '../../../src/repositories/administrators/staffInvitation.repository.js';

const databaseUrl = process.env.AUTH_TEST_DATABASE_URL;
(databaseUrl ? describe : describe.skip)('staff administration concurrency', () => {
  let prisma: PrismaClient;
  const ids: string[] = [];
  const invitationIds: string[] = [];
  beforeAll(() => {
    if (process.env.BUYTIVA_DISPOSABLE_TEST_DB !== '1' || databaseUrl !== process.env.DATABASE_URL || new URL(databaseUrl!).pathname !== '/buytiva_test') throw new Error('Requires explicitly disposable buytiva_test database.');
    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl! }) });
  });
  afterAll(async () => { if (prisma) await prisma.$disconnect(); });
  it('does not remove the final active super administrator under concurrent changes', async () => {
    try {
      for (let i = 0; i < 2; i++) {
        const email = `${randomUUID()}@example.invalid`;
        const user = await prisma.user.create({ data: { email, emailNormalized: email, emailVerifiedAt: new Date(),
          roleAssignments: { create: { role: 'SUPER_ADMIN' } }, staffProfile: { create: { status: 'ACTIVE' } } } });
        ids.push(user.id);
      }
      const before = await prisma.roleAssignment.count({ where: { role: 'SUPER_ADMIN', revokedAt: null, user: { status: 'ACTIVE', staffProfile: { is: { status: 'ACTIVE' } } } } });
      const repo = new PrismaStaffInvitationRepository(prisma);
      const outcomes = await Promise.all(ids.map((id) => repo.suspendStaff({ userId: id, actorId: id, reason: 'Concurrent security test', now: new Date() })));
      const after = await prisma.roleAssignment.count({ where: { role: 'SUPER_ADMIN', revokedAt: null, user: { status: 'ACTIVE', staffProfile: { is: { status: 'ACTIVE' } } } } });
      expect(after).toBeGreaterThanOrEqual(1);
      expect(after).toBe(before - outcomes.filter(Boolean).length);
      if (before === 2) expect(outcomes.filter(Boolean)).toHaveLength(1);
    } finally {
      await prisma.auditLog.deleteMany({ where: { actorId: { in: ids } } });
      await prisma.staffProfile.deleteMany({ where: { userId: { in: ids } } });
      await prisma.roleAssignment.deleteMany({ where: { userId: { in: ids } } });
      await prisma.user.deleteMany({ where: { id: { in: ids } } });
    }
  });
  it('keeps only one usable staff invitation after concurrent issues for the same email and role', async () => {
    const email = `${randomUUID()}@example.invalid`;
    const issuer = await prisma.user.create({ data: { email, emailNormalized: email, emailVerifiedAt: new Date() } });
    const invitationEmail = `${randomUUID()}@example.invalid`;
    const repository = new PrismaStaffInvitationRepository(prisma);
    const now = new Date();
    const invitationInputs = [0, 1].map(() => {
      const id = randomUUID();
      invitationIds.push(id);
      return {
        id,
        role: 'ADMIN' as const,
        email: invitationEmail,
        emailNormalized: invitationEmail,
        displayName: 'Concurrent Admin',
        tokenHash: randomUUID(),
        permissionCodes: [],
        issuerId: issuer.id,
        reason: 'Concurrent invitation regression test',
        expiresAt: new Date(now.getTime() + 60_000),
        outbox: { id: randomUUID(), payload: 'test-encrypted-payload', dedupeKey: randomUUID() }
      };
    });

    try {
      await Promise.all(invitationInputs.map((input) => repository.issueStaffInvitation(input)));
      const usableInvitations = await prisma.accountInvitation.count({
        where: { id: { in: invitationIds }, consumedAt: null, revokedAt: null, expiresAt: { gt: now } }
      });
      expect(usableInvitations).toBe(1);
    } finally {
      await prisma.outboxEvent.deleteMany({ where: { aggregateType: 'STAFF_INVITATION', aggregateId: { in: invitationIds } } });
      await prisma.auditLog.deleteMany({ where: { resourceId: { in: invitationIds } } });
      await prisma.accountInvitation.deleteMany({ where: { id: { in: invitationIds } } });
      await prisma.auditLog.deleteMany({ where: { actorId: issuer.id } });
      await prisma.user.delete({ where: { id: issuer.id } });
    }
  }, 30000);
});
