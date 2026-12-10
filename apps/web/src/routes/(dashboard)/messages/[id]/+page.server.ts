import { fail, redirect } from '@sveltejs/kit';
import type { Cookies } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getAuthApiOrigin, getAuthSession, requestAuthApi, requestAuthApiForm } from '../../../../lib/auth/server.js';
import type { Message } from '../../../../lib/api/messagesApi.js';

function requireMessagingSession(cookies: Cookies) {
	const session = getAuthSession(cookies);
	if (!session) throw redirect(303, '/login');
	if (!session.user.roles.some((role) => role === 'CUSTOMER' || role === 'PROCURER')) throw redirect(303, '/overview');
	return session;
}

function messageFrom(data: unknown, fallback: string): string {
	return data && typeof data === 'object' && 'message' in data && typeof data.message === 'string' ? data.message : fallback;
}

function isMessage(value: unknown): value is Message {
	return Boolean(value && typeof value === 'object' && 'id' in value && typeof value.id === 'string' &&
		'conversationId' in value && typeof value.conversationId === 'string' && 'senderId' in value &&
		typeof value.senderId === 'string' && 'createdAt' in value && typeof value.createdAt === 'string' &&
		'attachments' in value && Array.isArray(value.attachments));
}

function withLocalMediaUrl(message: Message): Message {
	return {
		...message,
		attachments: message.attachments.map((attachment) => ({
			...attachment,
			url: `/api/messages/media/${encodeURIComponent(attachment.id)}`
		}))
	};
}

export const load: PageServerLoad = async ({ cookies, fetch, parent, params }) => {
	const parentData = await parent();
	if (!parentData.user) throw redirect(303, '/login');
	const session = requireMessagingSession(cookies);
	const conversationResult = await requestAuthApi(fetch, `/conversations/${encodeURIComponent(params.id)}`, 'GET', undefined, session.accessToken);
	if (!conversationResult.ok || !isMessageConversation(conversationResult.data)) {
		return { conversation: null, messages: [], error: messageFrom(conversationResult.data, 'This conversation is unavailable.'), socketOrigin: null, userId: session.user.id };
	}
	return {
		conversation: conversationResult.data,
		messages: [],
		error: null,
		socketOrigin: getAuthApiOrigin(),
		userId: session.user.id
	};
};

function isMessageConversation(value: unknown): value is { id: string; requestId: string; otherParticipantName: string | null } {
	return Boolean(value && typeof value === 'object' && 'id' in value && typeof value.id === 'string' &&
		'requestId' in value && typeof value.requestId === 'string');
}

export const actions: Actions = {
	send: async ({ cookies, fetch, request, params }) => {
		const session = requireMessagingSession(cookies);
		const form = await request.formData();
		const content = String(form.get('content') ?? '').trim();
		const replyToId = String(form.get('replyToId') ?? '').trim() || null;
		const clientMessageId = String(form.get('clientMessageId') ?? '');
		if (!content || content.length > 4000) return fail(400, { action: 'send', error: 'Enter a message of up to 4,000 characters.' });
		if (!isUuid(clientMessageId)) return fail(400, { action: 'send', error: 'Refresh and try sending again.' });
		const result = await requestAuthApi(fetch, `/conversations/${encodeURIComponent(params.id)}/messages`, 'POST', { content, replyToId, clientMessageId }, session.accessToken);
		if (!result.ok || !isMessage(result.data)) return fail(result.status || 502, { action: 'send', error: messageFrom(result.data, 'Message could not be sent.') });
		return { action: 'send', message: withLocalMediaUrl(result.data) };
	},
	sendImage: async ({ cookies, fetch, request, params }) => {
		const session = requireMessagingSession(cookies);
		const incoming = await request.formData();
		const file = incoming.get('image');
		const clientMessageId = String(incoming.get('clientMessageId') ?? '');
		if (!(file instanceof File) || !file.size) return fail(400, { action: 'sendImage', error: 'Choose an image to send.' });
		if (file.size > 5 * 1024 * 1024) return fail(400, { action: 'sendImage', error: 'Images must be no larger than 5 MB.' });
		if (!isUuid(clientMessageId)) return fail(400, { action: 'sendImage', error: 'Refresh and try sending again.' });
		const outgoing = new FormData();
		outgoing.set('image', file, file.name);
		outgoing.set('clientMessageId', clientMessageId);
		outgoing.set('content', String(incoming.get('content') ?? '').slice(0, 4000));
		outgoing.set('replyToId', String(incoming.get('replyToId') ?? ''));
		const result = await requestAuthApiForm(fetch, `/conversations/${encodeURIComponent(params.id)}/attachments`, outgoing, session.accessToken);
		if (!result.ok || !isMessage(result.data)) return fail(result.status || 502, { action: 'sendImage', error: messageFrom(result.data, 'Image could not be sent.') });
		return { action: 'sendImage', message: withLocalMediaUrl(result.data) };
	}
};

function isUuid(value: string): boolean {
	return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}