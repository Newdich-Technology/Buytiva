import type { Server } from 'socket.io';
import type { SocketPublisher } from '../../interfaces/conversations/socketPublisher.interface.js';
import { conversationSocketRoom } from './socketRooms.js';

export class SocketIoMessagePublisher implements SocketPublisher {
  constructor(private readonly io: Server) {}

  publishMessage(conversationId: string, message: Parameters<SocketPublisher['publishMessage']>[1]): void {
    this.io.to(conversationSocketRoom(conversationId)).emit('conversation.message.created', message);
  }
}