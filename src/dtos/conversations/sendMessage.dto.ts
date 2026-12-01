import { Type } from 'typebox';

const uuid = Type.String({ format: 'uuid' });
export const sendMessageBody = Type.Object({
  clientMessageId: uuid,
  content: Type.String({ minLength: 1, maxLength: 4000 }),
  replyToId: Type.Optional(Type.Union([uuid, Type.Null()]))
}, { additionalProperties: false });