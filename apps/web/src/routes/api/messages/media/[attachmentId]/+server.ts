import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getAuthSession, requestAuthApiMedia } from '../../../../../lib/auth/server.js';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const GET: RequestHandler = async ({ cookies, fetch, params }) => {
	const session = getAuthSession(cookies);
	if (!session) error(401, 'Sign in to view this image.');
	if (!uuidPattern.test(params.attachmentId)) error(404, 'Image unavailable.');
	const result = await requestAuthApiMedia(fetch, `/conversations/attachments/${encodeURIComponent(params.attachmentId)}`, session.accessToken);
	if (!result.ok || !result.body) error(result.status, 'Image unavailable or expired.');
	if (!['image/jpeg', 'image/png', 'image/webp'].includes(result.contentType ?? '')) error(502, 'Image service returned an unsupported file.');
	return new Response(result.body, {
		headers: {
			'content-type': result.contentType!,
			'cache-control': 'private, no-store',
			'x-content-type-options': 'nosniff'
		}
	});
};
