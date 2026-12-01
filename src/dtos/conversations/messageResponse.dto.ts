import { Type } from 'typebox';

const uuid = Type.String({ format: 'uuid' });
export const messageResponse = Type.Object({
  id: uuid,
  conversationId: uuid,
  senderId: uuid,
  senderName: Type.Union([Type.String(), Type.Null()]),
  clientMessageId: uuid,
  content: Type.Union([Type.String(), Type.Null()]),
  replyTo: Type.Union([Type.Object({
    id: uuid,
    senderId: uuid,
    senderName: Type.Union([Type.String(), Type.Null()]),
    content: Type.Union([Type.String(), Type.Null()])
  }), Type.Null()]),
  attachments: Type.Array(Type.Object({
    id: uuid,
    mediaType: Type.Union([Type.Literal('image/jpeg'), Type.Literal('image/png'), Type.Literal('image/webp')]),
    fileName: Type.String(),
    byteSize: Type.Integer(),
    expiresAt: Type.String({ format: 'date-time' }),
    url: Type.String()
  })),
  createdAt: Type.String({ format: 'date-time' })
});