import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getAuthSession, requestAuthApi } from '../../../../lib/auth/server.js';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const GET: RequestHandler = async ({ cookies, fetch, params }) => {
	const session = getAuthSession(cookies);
	if (!session) error(401, 'Sign in to view messages.');
	if (!uuidPattern.test(params.conversationId)) error(404, 'Conversation unavailable.');
	const result = await requestAuthApi(fetch, `/conversations/${encodeURIComponent(params.conversationId)}/messages?limit=100`, 'GET', undefined, session.accessToken);
	if (!result.ok || !Array.isArray(result.data)) error(result.status || 502, 'Messages could not be loaded.');
	const messages = result.data.map((message: unknown) => {
		if (!message || typeof message !== 'object' || !('id' in message) || typeof message.id !== 'string') return message;
		const item = message as { id: string; attachments?: { id: string }[] };
		return { ...item, attachments: (item.attachments ?? []).map((attachment) => ({
			...attachment,
			url: `/api/messages/media/${encodeURIComponent(attachment.id)}`
		})) };
	});
	return json(messages, { headers: { 'cache-control': 'private, no-store' } });
};
