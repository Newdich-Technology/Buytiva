import type { Socket } from 'socket.io';
import { AUTH_TOKEN_ISSUER } from '../../constants/auths/auth.constants.js';
import type { AuthDependencies } from '../../types/authDependencies.type.js';
import { verifyAccessToken } from '../security/tokenVerifier.js';

export async function authenticateSocket(socket: Socket, dependencies: AuthDependencies): Promise<{ userId: string; expiresAt: number }> {
  const token = socket.handshake.auth?.token;
  if (typeof token !== 'string') throw new Error('Socket authentication is required.');
  const claims = verifyAccessToken(token, dependencies.config.tokenSecret, AUTH_TOKEN_ISSUER);
  if (!claims || claims.purpose !== 'socket') throw new Error('Socket ticket is invalid or expired.');
  const principal = await dependencies.repository.getAccessPrincipal(claims.sid, claims.sub, new Date());
  if (!principal || principal.userStatus !== 'ACTIVE' || !principal.emailVerifiedAt || principal.mustChangePassword) {
    throw new Error('Socket session is unavailable.');
  }
  return { userId: principal.userId, expiresAt: claims.exp };
}