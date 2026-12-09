import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import pino from 'pino';
import { io } from 'socket.io-client';
import { PrismaClient } from '../../../src/generated/prisma/client.js';
import { createBuytivaFastifyApplication } from '../../../src/app.js';
import { createPrismaAuthRepository } from '../../../src/repositories/auths/auth.repository.js';
import { PrismaProcurerApplicationRepository } from '../../../src/repositories/identity/procurerApplication.repository.js';
import { PrismaStaffInvitationRepository } from '../../../src/repositories/administrators/staffInvitation.repository.js';
import { PrismaConversationRepository } from '../../../src/repositories/conversations/conversation.repository.js';
import { PrismaMessageRepository } from '../../../src/repositories/conversations/message.repository.js';
import { LocalMessageMediaStore } from '../../../src/lib/storage/localMessageMediaStore.js';
import { CleanupMessageMediaJob } from '../../../src/jobs/workers/cleanupMessageMedia.job.js';
import { createConversationSocketServer } from '../../../src/lib/realtime/socketServer.js';
import { Argon2PasswordHasher } from '../../../src/lib/security/passwordHasher.js';
import { MemoryEmailProvider } from '../../../src/lib/email/emailSender.js';
import { signAccessToken } from '../../../src/lib/security/tokenSigner.js';
import { AUTH_TOKEN_ISSUER } from '../../../src/constants/auths/auth.constants.js';
import type { AuthDependencies } from '../../../src/types/authDependencies.type.js';

const databaseUrl = process.env.AUTH_TEST_DATABASE_URL;
const suite = databaseUrl ? describe : describe.skip;
const secret = 'test-secret-long-enough-for-authentication';
const config = {
  tokenSecret: secret, otpPepper: secret, encryptionKey: Buffer.alloc(32, 22),
  publicBaseUrl: 'https://example.test', secureCookies: true, passwordMinLength: 12, passwordMaxLength: 128
};
const imageBytes = Buffer.from([0xff, 0xd8, 0xff, ...Array(9).fill(0)]);

function createMultipartImagePayload(boundary: string, clientMessageId: string): Buffer {
  return Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="message.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`),
    imageBytes,
    Buffer.from(`\r\n--${boundary}\r\nContent-Disposition: form-data; name="clientMessageId"\r\n\r\n${clientMessageId}\r\n--${boundary}\r\nContent-Disposition: form-data; name="content"\r\n\r\nImage reply\r\n--${boundary}--\r\n`)
  ]);
}

suite('conversation and message API with PostgreSQL', () => {
  let prisma: PrismaClient;
  let app: ReturnType<typeof createBuytivaFastifyApplication>;
  let mediaDirectory: string;
  let serverAddress: string;
  let socketRuntime: ReturnType<typeof createConversationSocketServer>;
  let messageRepository: PrismaMessageRepository;
  const userIds: string[] = [];
  const procurerIds: string[] = [];
  const applicationIds: string[] = [];
  const requestIds: string[] = [];
  const listIds: string[] = [];

  beforeAll(async () => {
    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl! }) });
    const authDependencies: AuthDependencies = {
      config,
      repository: createPrismaAuthRepository(prisma),
      identityRepository: new PrismaProcurerApplicationRepository(prisma),
      staffRepository: new PrismaStaffInvitationRepository(prisma),
      passwordHasher: new Argon2PasswordHasher(),
      emailProvider: new MemoryEmailProvider()
    };
    mediaDirectory = await mkdtemp(join(tmpdir(), 'buytiva-message-media-'));
    const mediaStore = new LocalMessageMediaStore(mediaDirectory);
    const conversationRepository = new PrismaConversationRepository(prisma);
    messageRepository = new PrismaMessageRepository(prisma);
    socketRuntime = createConversationSocketServer(authDependencies, conversationRepository, pino({ enabled: false }));
    app = createBuytivaFastifyApplication({
      authDependencies,
      conversationRepository,
      messageRepository,
      messageMediaStore: mediaStore,
      socketPublisher: socketRuntime.publisher
    });
    socketRuntime.attach(app.server);
    serverAddress = await app.listen({ port: 0, host: '127.0.0.1' });
  });

  afterAll(async () => {
    await app?.close();
    if (requestIds.length) {
      await prisma.conversation.deleteMany({ where: { requestId: { in: requestIds } } });
      await prisma.shoppingRequest.deleteMany({ where: { id: { in: requestIds } } });
    }
    if (listIds.length) await prisma.shoppingList.deleteMany({ where: { id: { in: listIds } } });
    if (procurerIds.length) await prisma.procurerProfile.deleteMany({ where: { userId: { in: procurerIds } } });
    if (applicationIds.length) await prisma.procurerApplication.deleteMany({ where: { id: { in: applicationIds } } });
    if (userIds.length) {
      await prisma.authSession.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.roleAssignment.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await prisma.$disconnect();
    await rm(mediaDirectory, { recursive: true, force: true });
  });

  async function createSession(role: 'CUSTOMER' | 'PROCURER') {
    const id = randomUUID();
    userIds.push(id);
    if (role === 'PROCURER') procurerIds.push(id);
    await prisma.user.create({
      data: {
        id, email: `${id}@example.test`, emailNormalized: `${id}@example.test`,
        displayName: role, emailVerifiedAt: new Date(), roleAssignments: { create: { role } }
      }
    });
    const session = await prisma.authSession.create({
      data: { userId: id, tokenHash: randomUUID(), expiresAt: new Date(Date.now() + 3600000) }
    });
    const now = Math.floor(Date.now() / 1000);
    const token = signAccessToken({
      sub: id, sid: session.id, iss: AUTH_TOKEN_ISSUER, iat: now, exp: now + 3600, auth_time: now, amr: ['pwd']
    }, secret);
    return { id, headers: { authorization: `Bearer ${token}` } };
  }

  async function createRequest(customerId: string, procurerId: string) {
    const applicationId = randomUUID();
    applicationIds.push(applicationId);
    await prisma.procurerApplication.create({
      data: {
        id: applicationId, applicantEmail: `${procurerId}@example.test`, applicantEmailNormalized: `${procurerId}@example.test`,
        firstName: 'Procurer', lastName: 'Test', proposedCountry: 'NG', proposedCity: 'Lagos',
        categories: ['GROCERIES'], consentAt: new Date(), status: 'APPROVED', emailVerifiedAt: new Date(),
        identityVerifiedAt: new Date(), complianceVerifiedAt: new Date(), linkedUserId: procurerId
      }
    });
    await prisma.procurerProfile.create({
      data: { id: randomUUID(), userId: procurerId, applicationId, status: 'ACTIVE', publicName: 'Test Procurer' }
    });
    const list = await prisma.shoppingList.create({
      data: { id: randomUUID(), customerId, title: 'Conversation test', currency: 'NGN' }
    });
    listIds.push(list.id);
    const request = await prisma.shoppingRequest.create({
      data: {
        id: randomUUID(), customerId, procurerId, shoppingListId: list.id,
        addressSnapshot: { city: 'Lagos' }, listSnapshot: { title: list.title }, status: 'REQUESTED'
      }
    });
    requestIds.push(request.id);
    return request.id;
  }

  it('persists replies, retries idempotently, and denies nonparticipants', async () => {
    const customer = await createSession('CUSTOMER');
    const procurer = await createSession('PROCURER');
    const outsider = await createSession('CUSTOMER');
    const requestId = await createRequest(customer.id, procurer.id);
    const created = await app.inject({
      method: 'POST', url: '/api/v1/conversations', headers: customer.headers, payload: { requestId }
    });
    expect(created.statusCode).toBe(201);
    const conversationId = created.json<{ id: string }>().id;
    const firstId = randomUUID();
    const firstPath = `/api/v1/conversations/${conversationId}/messages`;
    const first = await app.inject({
      method: 'POST', url: firstPath, headers: customer.headers,
      payload: { clientMessageId: firstId, content: 'Can you help?', replyToId: null }
    });
    expect(first.statusCode).toBe(201);
    const retry = await app.inject({
      method: 'POST', url: firstPath, headers: customer.headers,
      payload: { clientMessageId: firstId, content: 'Can you help?', replyToId: null }
    });
    expect(retry.json<{ id: string }>().id).toBe(first.json<{ id: string }>().id);
    const reply = await app.inject({
      method: 'POST', url: firstPath, headers: procurer.headers,
      payload: { clientMessageId: randomUUID(), content: 'Yes, I can.', replyToId: first.json<{ id: string }>().id }
    });
    expect(reply.statusCode).toBe(201);
    expect(reply.json()).toMatchObject({ replyTo: { id: first.json<{ id: string }>().id } });
    expect((await app.inject({ method: 'GET', url: firstPath, headers: customer.headers })).json()).toHaveLength(2);
    expect((await app.inject({ method: 'GET', url: firstPath, headers: outsider.headers })).statusCode).toBe(404);
    expect((await app.inject({
      method: 'POST', url: '/api/v1/conversations', headers: outsider.headers, payload: { requestId }
    })).statusCode).toBe(404);
    const ticketResponse = await app.inject({
      method: 'POST', url: '/api/v1/auth/socket-ticket', headers: customer.headers
    });
    expect(ticketResponse.statusCode).toBe(200);
    const socket = io(serverAddress, {
      transports: ['websocket'],
      auth: { token: ticketResponse.json<{ ticket: string }>().ticket },
      reconnection: false,
      timeout: 5000
    });
    try {
      await new Promise<void>((resolve, reject) => {
        socket.once('connect', resolve);
        socket.once('connect_error', reject);
      });
      const joined = await new Promise<{ ok: boolean }>((resolve) => {
        socket.emit('conversation:join', conversationId, resolve);
      });
      expect(joined).toEqual({ ok: true });
      const liveMessage = new Promise<unknown>((resolve) => {
        socket.once('conversation.message.created', resolve);
      });
      const liveResponse = await app.inject({
        method: 'POST', url: firstPath, headers: procurer.headers,
        payload: { clientMessageId: randomUUID(), content: 'Live update', replyToId: null }
      });
      expect(liveResponse.statusCode).toBe(201);
      expect(await liveMessage).toMatchObject({ content: 'Live update', conversationId });
    } finally {
      socket.disconnect();
    }
    const boundary = `Buytiva-${randomUUID()}`;
    const imageResponse = await app.inject({
      method: 'POST', url: `/api/v1/conversations/${conversationId}/attachments`,
      headers: { ...customer.headers, 'content-type': `multipart/form-data; boundary=${boundary}` },
      payload: createMultipartImagePayload(boundary, randomUUID())
    });
    expect(imageResponse.statusCode).toBe(201);
    const imageMessage = imageResponse.json<{ attachments: { id: string; expiresAt: string }[] }>();
    expect(imageMessage.attachments).toHaveLength(1);
    const attachmentId = imageMessage.attachments[0]!.id;
    const expiry = new Date(imageMessage.attachments[0]!.expiresAt).getTime();
    expect(expiry).toBeGreaterThan(Date.now() + 13 * 24 * 60 * 60 * 1000);
    expect(expiry).toBeLessThan(Date.now() + 15 * 24 * 60 * 60 * 1000);
    const downloaded = await app.inject({
      method: 'GET', url: `/api/v1/conversations/attachments/${attachmentId}`, headers: customer.headers
    });
    expect(downloaded.statusCode).toBe(200);
    expect(downloaded.rawPayload).toEqual(imageBytes);
    const mediaStore = new LocalMessageMediaStore(mediaDirectory);
    await prisma.messageAttachment.update({
      where: { id: attachmentId }, data: { expiresAt: new Date(Date.now() - 1000) }
    });
    const cleanup = new CleanupMessageMediaJob(messageRepository, mediaStore, pino({ enabled: false }));
    expect(await cleanup.runOnce()).toBe(1);
    expect((await app.inject({
      method: 'GET', url: `/api/v1/conversations/attachments/${attachmentId}`, headers: customer.headers
    })).statusCode).toBe(404);
    expect(await prisma.messageAttachment.findUniqueOrThrow({ where: { id: attachmentId } })).toMatchObject({
      mediaDeletedAt: expect.any(Date)
    });
    expect(await prisma.message.count({ where: { conversationId } })).toBe(4);
  });
});
