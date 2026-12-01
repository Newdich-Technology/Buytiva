import { invalidInputError } from '../../errors/auths/auth.error.js';
import type { MessageMediaType, NewMessageInput } from '../../models/conversations/conversation.model.js';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function parseConversationMessageInput(input: unknown): NewMessageInput {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw invalidInputError('Invalid message.');
  const body = input as Record<string, unknown>;
  if (typeof body.clientMessageId !== 'string' || !uuidPattern.test(body.clientMessageId)) {
    throw invalidInputError('A valid client message ID is required.');
  }
  const content = typeof body.content === 'string' ? body.content.trim() : null;
  if (content !== null && content.length > 4000) throw invalidInputError('Message is too long.');
  if (typeof body.replyToId === 'string' && !uuidPattern.test(body.replyToId)) {
    throw invalidInputError('Reply target is invalid.');
  }
  if (body.replyToId !== undefined && body.replyToId !== null && typeof body.replyToId !== 'string') {
    throw invalidInputError('Reply target is invalid.');
  }
  if (!content) throw invalidInputError('Enter a message.');
  return { clientMessageId: body.clientMessageId, content, replyToId: typeof body.replyToId === 'string' ? body.replyToId : null };
}

export function parseOptionalMessageText(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || value.trim().length > 4000) throw invalidInputError('Message is too long.');
  return value.trim() || null;
}

export function parseMediaMessageMetadata(input: unknown): NewMessageInput {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw invalidInputError('Invalid image message.');
  const body = input as Record<string, unknown>;
  if (typeof body.clientMessageId !== 'string' || !uuidPattern.test(body.clientMessageId)) {
    throw invalidInputError('A valid client message ID is required.');
  }
  if (typeof body.replyToId === 'string' && !uuidPattern.test(body.replyToId)) {
    throw invalidInputError('Reply target is invalid.');
  }
  if (body.replyToId !== undefined && body.replyToId !== null && typeof body.replyToId !== 'string') {
    throw invalidInputError('Reply target is invalid.');
  }
  return {
    clientMessageId: body.clientMessageId,
    content: parseOptionalMessageText(body.content),
    replyToId: typeof body.replyToId === 'string' ? body.replyToId : null
  };
}

export function sanitizeMessageFileName(value: string | undefined): string {
  const fileName = (value ?? 'image').split(/[\\/]/).pop()?.replace(/[\u0000-\u001f\u007f]/g, '').trim() ?? '';
  return fileName.slice(0, 180) || 'image';
}

export function parseMessageMediaType(value: string): MessageMediaType {
  if (value === 'image/jpeg' || value === 'image/png' || value === 'image/webp') return value;
  throw invalidInputError('Upload a JPEG, PNG, or WebP image.');
}

export function validateImageBytes(bytes: Buffer, mediaType: MessageMediaType): void {
  if (bytes.length < 12 || bytes.length > 5 * 1024 * 1024) throw invalidInputError('Image must be no larger than 5 MB.');
  const validSignature = mediaType === 'image/jpeg'
    ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    : mediaType === 'image/png'
      ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (!validSignature) throw invalidInputError('Upload a valid JPEG, PNG, or WebP image.');
}