import type { FastifyPluginAsync } from 'fastify';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import { Type } from 'typebox';
import type { AuthDependencies } from '../../types/authDependencies.type.js';
import type { ConversationRepository } from '../../interfaces/conversations/conversationRepository.interface.js';
import { createAuthenticateMiddleware, getAuthenticatedPrincipal } from '../../middlewares/authenticate.middleware.js';
import { ConversationController } from '../../controllers/conversations/conversation.controller.js';
import { conversationResponse, createConversationBody, conversationParams } from '../../dtos/conversations/index.js';

interface Options {
  authDependencies: AuthDependencies;
  conversationRepository: ConversationRepository;
}

export const conversationRoute: FastifyPluginAsync<Options> = async (app, options) => {
  const api = app.withTypeProvider<TypeBoxTypeProvider>();
  const controller = new ConversationController(options.conversationRepository);
  const auth = createAuthenticateMiddleware(options.authDependencies);
  const common = { tags: ['conversations'], security: [{ bearerAuth: [] }] };

  api.get('/conversations', {
    preHandler: auth,
    schema: { ...common, response: { 200: Type.Array(conversationResponse) }, operationId: 'listConversations' }
  }, async (request) => controller.list(getAuthenticatedPrincipal(request).userId));

  api.post('/conversations', {
    preHandler: auth,
    schema: { ...common, body: createConversationBody, response: { 201: conversationResponse }, operationId: 'startConversation' }
  }, async (request, reply) => reply.code(201).send(
    await controller.create(getAuthenticatedPrincipal(request).userId, request.body.requestId)
  ));

  api.get('/conversations/:conversationId', {
    preHandler: auth,
    schema: { ...common, params: conversationParams, response: { 200: conversationResponse }, operationId: 'getConversation' }
  }, async (request) => controller.get(getAuthenticatedPrincipal(request).userId, request.params.conversationId));
};