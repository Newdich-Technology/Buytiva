import type { FastifyPluginAsync } from 'fastify';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import { Type } from 'typebox';
import type { AuthDependencies } from '../../types/authDependencies.type.js';
import type { MessageRepository } from '../../interfaces/conversations/messageRepository.interface.js';
import type { MessageMediaStore } from '../../interfaces/conversations/messageMediaStore.interface.js';
import type { SocketPublisher } from '../../interfaces/conversations/socketPublisher.interface.js';
import { createAuthenticateMiddleware, getAuthenticatedPrincipal } from '../../middlewares/authenticate.middleware.js';
import { MessageController } from '../../controllers/conversations/message.controller.js';
import { attachmentParams, conversationMessageParams, listMessagesQuery, messageResponse, sendMessageBody } from '../../dtos/conversations/index.js';
import { invalidInputError } from '../../errors/auths/auth.error.js';
import { parseConversationMessageInput, parseMediaMessageMetadata, parseMessageMediaType, sanitizeMessageFileName } from '../../validators/conversations/message.validator.js';
import type { MessageMediaType } from '../../models/conversations/conversation.model.js';

interface Options {
  authDependencies: AuthDependencies;
  messageRepository: MessageRepository;
  mediaStore: MessageMediaStore;
  socketPublisher: SocketPublisher;
}

const maximumUploadBytes = 5 * 1024 * 1024;
export const messageRoute: FastifyPluginAsync<Options> = async (app, options) => {
  const api = app.withTypeProvider<TypeBoxTypeProvider>();
  const controller = new MessageController(options.messageRepository, options.mediaStore, options.socketPublisher);
  const auth = createAuthenticateMiddleware(options.authDependencies);
  const common = { tags: ['conversations'], security: [{ bearerAuth: [] }] };

  api.get('/conversations/:conversationId/messages', {
    preHandler: auth,
    schema: {
      ...common,
      params: conversationMessageParams,
      querystring: listMessagesQuery,
      response: { 200: Type.Array(messageResponse) },
      operationId: 'listConversationMessages'
    }
  }, async (request) => controller.list(
    getAuthenticatedPrincipal(request).userId,
    request.params.conversationId,
    request.query.before ? new Date(request.query.before) : null,
    request.query.limit ?? 50
  ));

  api.post('/conversations/:conversationId/messages', {
    preHandler: auth,
    schema: {
      ...common,
      params: conversationMessageParams,
      body: sendMessageBody,
      response: { 201: messageResponse },
      operationId: 'sendConversationMessage'
    }
  }, async (request, reply) => reply.code(201).send(
    await controller.send(
      getAuthenticatedPrincipal(request).userId,
      request.params.conversationId,
      parseConversationMessageInput(request.body)
    )
  ));

  api.post('/conversations/:conversationId/attachments', {
    preHandler: auth,
    bodyLimit: maximumUploadBytes + 64 * 1024,
    schema: { ...common, params: conversationMessageParams, consumes: ['multipart/form-data'], response: { 201: messageResponse }, operationId: 'sendConversationImage' }
  }, async (request, reply) => {
    let bytes: Buffer | null = null;
    let mediaType: MessageMediaType | null = null;
    let fileName = 'image';
    const fields: Record<string, string> = {};
    for await (const part of request.parts({ limits: { fileSize: maximumUploadBytes, files: 1, fields: 3, parts: 4 } })) {
      if (part.type === 'file') {
        if (part.fieldname !== 'image' || bytes) throw invalidInputError('Upload one image.');
        mediaType = parseMessageMediaType(part.mimetype);
        bytes = await part.toBuffer();
        fileName = sanitizeMessageFileName(part.filename);
      } else {
        if (!['clientMessageId', 'content', 'replyToId'].includes(part.fieldname)) throw invalidInputError('Unexpected image message field.');
        if (typeof part.value !== 'string') throw invalidInputError('Image message fields must be text.');
        fields[part.fieldname] = part.value;
      }
    }
    if (!bytes || !mediaType) throw invalidInputError('Choose an image to send.');
    const message = parseMediaMessageMetadata(fields);
    return reply.code(201).send(await controller.sendImage(
      getAuthenticatedPrincipal(request).userId,
      request.params.conversationId,
      { ...message, bytes, mediaType, fileName }
    ));
  });

  api.get('/conversations/attachments/:attachmentId', {
    preHandler: auth,
    schema: { ...common, params: attachmentParams, operationId: 'getConversationImage' }
  }, async (request, reply) => {
    const attachment = await controller.readAttachment(
      getAuthenticatedPrincipal(request).userId,
      request.params.attachmentId
    );
    return reply.type(attachment.mediaType)
      .header('cache-control', 'private, no-store')
      .header('x-content-type-options', 'nosniff')
      .send(attachment.bytes);
  });
};