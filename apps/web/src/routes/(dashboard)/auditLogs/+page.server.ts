import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { STAFF_API_PATHS } from '../../../lib/constants/auth.js';
import { getAuthSession, requestAuthApi } from '../../../lib/auth/server.js';

type AuditLogEvent = {
	action: string;
	resourceType: string;
	resourceId: string | null;
	actorId: string | null;
	createdAt: string;
};

type AuditLogResult =
	| { events: AuditLogEvent[]; error: null }
	| { events: null; error: string };

export const load: PageServerLoad = ({ cookies, fetch }) => {
	const session = getAuthSession(cookies);
	if (!session) throw redirect(303, '/login');
	if (!session.user.roles.includes('SUPER_ADMIN')) throw redirect(303, '/overview');

	return { auditLogResult: loadAuditLogEvents(fetch, session.accessToken) };
};

async function loadAuditLogEvents(fetcher: typeof fetch, accessToken: string): Promise<AuditLogResult> {
	const result = await requestAuthApi(fetcher, STAFF_API_PATHS.auditLogs, 'GET', undefined, accessToken);
	if (!result.ok) return { events: null, error: getAuditLogErrorMessage(result.data) };
	if (!isAuditLogEventList(result.data)) {
		return { events: null, error: 'The audit log service returned an invalid response.' };
	}

	return {
		events: result.data.map(({ action, resourceType, resourceId, actorId, createdAt }) => ({
			action,
			resourceType,
			resourceId,
			actorId,
			createdAt
		})),
		error: null
	};
}

function isAuditLogEventList(value: unknown): value is AuditLogEvent[] {
	return Array.isArray(value) && value.every((event: unknown) => {
		if (!event || typeof event !== 'object') return false;
		const record = event as Record<string, unknown>;
		return typeof record.action === 'string'
			&& typeof record.resourceType === 'string'
			&& (typeof record.resourceId === 'string' || record.resourceId === null)
			&& (typeof record.actorId === 'string' || record.actorId === null)
			&& typeof record.createdAt === 'string';
	});
}

function getAuditLogErrorMessage(value: unknown): string {
	if (value && typeof value === 'object' && 'message' in value && typeof value.message === 'string') {
		return value.message;
	}
	return 'Audit log events could not be loaded.';
}
