import { Type } from 'typebox';
import { messageResponse } from './messageResponse.dto.js';

const uuid = Type.String({ format: 'uuid' });
export const createConversationBody = Type.Object({ requestId: uuid }, { additionalProperties: false });
export const conversationParams = Type.Object({ conversationId: uuid });
export const conversationResponse = Type.Object({
  id: uuid,
  requestId: uuid,
  otherParticipantName: Type.Union([Type.String(), Type.Null()]),
  lastMessage: Type.Union([messageResponse, Type.Null()]),
  updatedAt: Type.String({ format: 'date-time' })
});