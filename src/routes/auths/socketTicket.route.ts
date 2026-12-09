import type { FastifyPluginAsync } from 'fastify';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import { Type } from 'typebox';
import { AUTH_TOKEN_ISSUER } from '../../constants/auths/auth.constants.js';
import type { AuthDependencies } from '../../types/authDependencies.type.js';
import { createAuthenticateMiddleware, getAuthenticatedPrincipal } from '../../middlewares/authenticate.middleware.js';
import { authenticationRequiredError } from '../../errors/auths/auth.error.js';
import { verifyAccessToken } from '../../lib/security/tokenVerifier.js';
import { signAccessToken } from '../../lib/security/tokenSigner.js';

const response = Type.Object({ ticket: Type.String(), expiresAt: Type.String({ format: 'date-time' }) });

export const socketTicketRoute: FastifyPluginAsync<{ authDependencies: AuthDependencies }> = async (app, { authDependencies }) => {
  const api = app.withTypeProvider<TypeBoxTypeProvider>();
  api.post('/auth/socket-ticket', {
    preHandler: createAuthenticateMiddleware(authDependencies),
    schema: { tags: ['authentication'], security: [{ bearerAuth: [] }], response: { 200: response }, operationId: 'createSocketTicket' }
  }, async (request) => {
    const principal = getAuthenticatedPrincipal(request);
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) throw authenticationRequiredError();
    const claims = verifyAccessToken(authorization.slice('Bearer '.length), authDependencies.config.tokenSecret, AUTH_TOKEN_ISSUER);
    if (!claims || claims.purpose === 'socket') throw authenticationRequiredError();
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = Math.min(now + 60, Math.floor(principal.sessionExpiresAt.getTime() / 1000));
    if (expiresAt <= now) throw authenticationRequiredError();
    return {
      ticket: signAccessToken({ ...claims, purpose: 'socket', iat: now, exp: expiresAt }, authDependencies.config.tokenSecret),
      expiresAt: new Date(expiresAt * 1000).toISOString()
    };
  });
};
