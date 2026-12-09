import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { listOrders, type OrderRole } from '../../../lib/api/ordersApi.js';
import { getAuthSession } from '../../../lib/auth/server.js';
import { AUTH_WEB_PATHS } from '../../../lib/constants/auth.js';

export const load: PageServerLoad = async ({ parent, cookies, fetch }) => {
	const parentData = await parent();
	if (!parentData.user) throw redirect(303, '/login');
	if (parentData.passwordChangeRequired) throw redirect(303, AUTH_WEB_PATHS.changePassword);

	const session = getAuthSession(cookies);
	if (!session) throw redirect(303, '/login');

	const selectedRole = parentData.user.currentRole;
	if (!isOrderRole(selectedRole) || !parentData.roles.includes(selectedRole)) {
		throw redirect(303, '/overview');
	}

	return {
		orderRole: selectedRole,
		orderList: listOrders(fetch, session.accessToken, selectedRole)
	};
};

function isOrderRole(role: string | null | undefined): role is OrderRole {
	return role === 'CUSTOMER' || role === 'PROCURER';
}
