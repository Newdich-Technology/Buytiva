import { fail, redirect } from '@sveltejs/kit';
import type { Cookies } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getAuthSession, requestAuthApi } from '../../../lib/auth/server.js';

const apiPath = '/conversations';

function messageFrom(data: unknown, fallback: string): string {
	return data && typeof data === 'object' && 'message' in data && typeof data.message === 'string' ? data.message : fallback;
}

function requireMessagingSession(cookies: Cookies) {
	const session = getAuthSession(cookies);
	if (!session) throw redirect(303, '/login');
	if (!session.user.roles.some((role) => role === 'CUSTOMER' || role === 'PROCURER')) throw redirect(303, '/overview');
	return session;
}

function isConversation(value: unknown): value is { id: string; requestId: string; otherParticipantName: string | null; lastMessage: { content?: string | null; attachments?: unknown[] } | null; updatedAt: string } {
	return Boolean(value && typeof value === 'object' && 'id' in value && typeof value.id === 'string' && 'requestId' in value &&
		typeof value.requestId === 'string' && 'updatedAt' in value && typeof value.updatedAt === 'string');
}

export const load: PageServerLoad = async ({ cookies, fetch, parent }) => {
	const parentData = await parent();
	if (!parentData.user) throw redirect(303, '/login');
	if (!parentData.roles.some((role) => role === 'CUSTOMER' || role === 'PROCURER')) throw redirect(303, '/overview');
	const session = requireMessagingSession(cookies);
	const activeRole = session.user.currentRole ?? session.user.roles[0];
	const requestPath = activeRole === 'PROCURER'
		? '/procurer-services/me/requests?offset=0&limit=100'
		: '/shopping-requests?offset=0&limit=100';
	const [conversationResult, requestResult] = await Promise.all([
		requestAuthApi(fetch, apiPath, 'GET', undefined, session.accessToken),
		requestAuthApi(fetch, requestPath, 'GET', undefined, session.accessToken)
	]);
	if (!conversationResult.ok || !Array.isArray(conversationResult.data) || !conversationResult.data.every(isConversation)) {
		return { conversations: [], requests: [], error: messageFrom(conversationResult.data, 'Your conversations could not be loaded.'), requestError: null };
	}
	if (!requestResult.ok || !Array.isArray(requestResult.data)) {
		return { conversations: conversationResult.data, requests: [], error: null, requestError: messageFrom(requestResult.data, 'Related shopping requests could not be loaded.') };
	}
	const requests = requestResult.data.filter((request): request is { id: string; status: string; createdAt: string; list: { title: string } } =>
		Boolean(request && typeof request === 'object' && 'id' in request && typeof request.id === 'string' &&
			'status' in request && typeof request.status === 'string' && 'createdAt' in request && typeof request.createdAt === 'string' &&
			'list' in request && request.list && typeof request.list === 'object' && 'title' in request.list && typeof request.list.title === 'string'));
	return { conversations: conversationResult.data, requests, error: null, requestError: null };
};

export const actions: Actions = {
	startConversation: async ({ cookies, fetch, request }) => {
		const session = requireMessagingSession(cookies);
		const form = await request.formData();
		const requestId = String(form.get('requestId') ?? '');
		if (!requestId) return fail(400, { action: 'startConversation', error: 'Choose a shopping request.' });
		const result = await requestAuthApi(fetch, apiPath, 'POST', { requestId }, session.accessToken);
		if (!result.ok || !isConversation(result.data)) return fail(result.status || 502, { action: 'startConversation', error: messageFrom(result.data, 'Conversation could not be opened.') });
		throw redirect(303, `/messages/${encodeURIComponent(result.data.id)}`);
	},
};