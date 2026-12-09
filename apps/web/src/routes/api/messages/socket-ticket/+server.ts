import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getAuthSession, requestAuthApi } from '../../../../lib/auth/server.js';

export const POST: RequestHandler = async ({ cookies, fetch }) => {
	const session = getAuthSession(cookies);
	if (!session) return json({ message: 'Sign in to use messaging.' }, { status: 401 });
	const result = await requestAuthApi(fetch, '/auth/socket-ticket', 'POST', undefined, session.accessToken);
	return json(result.data, { status: result.status });
};
