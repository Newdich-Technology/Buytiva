import { Server } from 'socket.io';
import type { Logger } from 'pino';
import type { AuthDependencies } from '../../types/authDependencies.type.js';
import type { ConversationRepository } from '../../interfaces/conversations/conversationRepository.interface.js';
import { authenticateSocket } from './socketAuthenticator.js';
import { SocketIoMessagePublisher } from './socketEmitter.js';
import { conversationSocketRoom } from './socketRooms.js';

export function createConversationSocketServer(
  authDependencies: AuthDependencies,
  conversations: ConversationRepository,
  logger: Logger
) {
  const io = new Server({
    serveClient: false,
    maxHttpBufferSize: 1_000_000,
    cors: {
      origin: (origin, callback) => {
        if (!origin || origin === authDependencies.config.publicBaseUrl) callback(null, true);
        else callback(new Error('Socket origin is not allowed.'));
      }
    }
  });
  io.use((socket, next) => {
    void authenticateSocket(socket, authDependencies).then((session) => {
      socket.data.userId = session.userId;
      socket.data.ticketExpiresAt = session.expiresAt;
      next();
    }).catch(() => next(new Error('Socket authentication failed.')));
  });
  io.on('connection', (socket) => {
    const expiresAt = Number(socket.data.ticketExpiresAt);
    const ticketTimer = setTimeout(() => socket.disconnect(true), Math.max(0, expiresAt * 1000 - Date.now()));
    socket.on('conversation:join', async (conversationId: unknown, acknowledge?: (result: { ok: boolean }) => void) => {
      if (typeof conversationId !== 'string' || !isUuid(conversationId)) {
        if (typeof acknowledge === 'function') acknowledge({ ok: false });
        return;
      }
      try {
        const allowed = await conversations.canAccess(String(socket.data.userId), conversationId);
        if (!allowed) {
          if (typeof acknowledge === 'function') acknowledge({ ok: false });
          return;
        }
        await socket.join(conversationSocketRoom(conversationId));
        if (typeof acknowledge === 'function') acknowledge({ ok: true });
      } catch {
        logger.error({ event: 'SOCKET_CONVERSATION_JOIN_FAILURE' }, 'Conversation room authorization failed.');
        if (typeof acknowledge === 'function') acknowledge({ ok: false });
        socket.disconnect(true);
      }
    });
    socket.on('conversation:leave', (conversationId: unknown) => {
      if (typeof conversationId === 'string' && isUuid(conversationId)) {
        void socket.leave(conversationSocketRoom(conversationId));
      }
    });
    socket.on('disconnect', () => clearTimeout(ticketTimer));
  });
  return {
    io,
    publisher: new SocketIoMessagePublisher(io),
    attach: (httpServer: import('node:http').Server) => io.attach(httpServer)
  };
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}