import { Type } from 'typebox';

const uuid = Type.String({ format: 'uuid' });
export const conversationMessageParams = Type.Object({ conversationId: uuid });
export const attachmentParams = Type.Object({ attachmentId: uuid });
export const listMessagesQuery = Type.Object({
  before: Type.Optional(Type.String({ format: 'date-time' })),
  limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 }))
});