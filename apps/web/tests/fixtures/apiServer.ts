import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

type Item = { id: string; name: string; quantity: string; expectedUnitPriceMinor: string; notes: string | null };
type List = {
	id: string; title: string; currency: 'NGN'; notes: string | null;
	status: 'DRAFT' | 'SUBMITTED'; createdAt: string; updatedAt: string;
	submittedAt: string | null; items: Item[];
};
type Address = { id: string; createdAt: string; updatedAt: string; [key: string]: unknown };

const userLists = new Map<string, List[]>();
let addresses: Address[] = [];
let preferredAddressId: string | null = null;
let addressRole = 'CUSTOMER';
let failAddressList = false;
let orders: Record<string, unknown>[] = [];
let failOrderList = false;
let orderListDelayMs = 0;
const now = () => new Date().toISOString();
const server = createServer(async (request, response) => {
	const url = new URL(request.url ?? '/', 'http://127.0.0.1');
	const token = request.headers.authorization?.replace(/^Bearer /, '') ?? '';
	const send = (status: number, body: unknown) => {
		if (status === 204) {
			response.writeHead(status);
			response.end();
			return;
		}
		response.writeHead(status, { 'content-type': 'application/json' });
		response.end(JSON.stringify(body));
	};
	if (url.pathname === '/health') return send(200, { ok: true });
	if (url.pathname === '/__test/health') return send(200, { ready: true });
	if (url.pathname === '/__test/reset' && request.method === 'POST') {
		const settings = await readJson(request);
		addresses = [];
		preferredAddressId = null;
		addressRole = String(settings.role ?? 'CUSTOMER');
		failAddressList = Boolean(settings.failAddressList);
		orders = (settings.orders as Record<string, unknown>[] | undefined) ?? [];
		failOrderList = Boolean(settings.failOrderList);
		orderListDelayMs = Number(settings.orderListDelayMs ?? 0);
		return send(200, { reset: true });
	}
	if (!token) return send(401, { message: 'Sign in required.' });
	if (url.pathname === '/api/v1/super-admin/audit-logs' && request.method === 'GET') {
		if (!token.startsWith('super-admin-')) return send(403, { message: 'A super administrator account is required.' });
		if (token === 'super-admin-mfa-required-token') {
			return send(403, { message: 'Recent multi-factor authentication is required.' });
		}
		if (token === 'super-admin-empty-test-token') return send(200, []);
		return send(200, [
			{
				id: 'audit-1',
				action: 'STAFF_PERMISSIONS_CHANGED',
				resourceType: 'STAFF',
				resourceId: 'staff-42',
				actorId: 'admin-7',
				createdAt: '2026-12-01T10:00:00.000Z',
				metadata: { note: 'private-audit-metadata' }
			},
			{
				id: 'audit-2',
				action: 'PROCURER_APPLICATION_APPROVED',
				resourceType: 'PROCURER_APPLICATION',
				resourceId: 'application-12',
				actorId: 'admin-7',
				createdAt: '2026-12-01T09:00:00.000Z'
			}
		]);
	}
	const role = token.startsWith('procurer-') ? 'PROCURER' : token.startsWith('admin-') ? 'ADMIN' : 'CUSTOMER';
	const user = { id: token, email: `${token}@example.test`, displayName: 'Test customer', roles: [role], currentRole: role };
	if (url.pathname === '/api/v1/me' && request.method === 'GET') {
		if (token === 'customer-test-token') return send(200, { ...user, id: 'customer-test-user', email: 'customer@example.test', displayName: 'Test Customer', roles: [addressRole], currentRole: addressRole });
		return send(200, user);
	}
	if ((url.pathname === '/api/v1/orders' || url.pathname === '/api/v1/procurer-services/me/orders') && request.method === 'GET') {
		const requiredRole = url.pathname === '/api/v1/orders' ? 'CUSTOMER' : 'PROCURER';
		if (role !== requiredRole) return send(403, { message: `A ${requiredRole.toLowerCase()} account is required.` });
		if (failOrderList) return send(503, { message: 'Order service is unavailable.' });
		if (orderListDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, orderListDelayMs));
		const offset = Number(url.searchParams.get('offset') ?? 0);
		const limit = Number(url.searchParams.get('limit') ?? 20);
		return send(200, orders.slice(offset, offset + limit));
	}
	if (url.pathname === '/api/v1/addresses' || url.pathname.startsWith('/api/v1/addresses/')) {
		if (token !== 'customer-test-token' || addressRole !== 'CUSTOMER') return send(403, { message: 'A customer account is required.' });
		if (url.pathname === '/api/v1/addresses' && request.method === 'GET') {
			if (failAddressList) return send(503, { message: 'Address service is unavailable.' });
			const offset = Number(url.searchParams.get('offset') ?? 0);
			const limit = Number(url.searchParams.get('limit') ?? 20);
			return send(200, addresses.slice(offset, offset + limit));
		}
		if (url.pathname === '/api/v1/addresses' && request.method === 'POST') {
			const body = await readJson(request);
			const address = { ...body, id: randomUUID(), createdAt: now(), updatedAt: now() } as Address;
			addresses.push(address);
			return send(201, address);
		}
		if (url.pathname === '/api/v1/addresses/preferred' && request.method === 'GET') {
			return send(200, addresses.find((address) => address.id === preferredAddressId) ?? null);
		}
		const match = url.pathname.match(/^\/api\/v1\/addresses\/([^/]+)(?:\/preferred)?$/);
		if (!match) return send(404, { message: 'Route not found.' });
		const addressId = decodeURIComponent(match[1]!);
		const address = addresses.find((candidate) => candidate.id === addressId);
		if (url.pathname.endsWith('/preferred') && request.method === 'PUT') {
			if (!address) return send(404, { message: 'Address not found.' });
			preferredAddressId = addressId;
			return send(200, address);
		}
		if (request.method === 'PUT') {
			if (!address) return send(404, { message: 'Address not found.' });
			Object.assign(address, await readJson(request), { updatedAt: now() });
			return send(200, address);
		}
		if (request.method === 'DELETE') {
			if (!address) return send(404, { message: 'Address not found.' });
			addresses = addresses.filter((candidate) => candidate.id !== addressId);
			if (preferredAddressId === addressId) preferredAddressId = null;
			return send(200, { deleted: true });
		}
		return send(404, { message: 'Route not found.' });
	}
	if (url.pathname === '/api/v1/shopping-lists' && token.startsWith('failure-')) return send(503, { message: 'Shopping-list API is temporarily unavailable.' });
	const lists = userLists.get(token) ?? [];
	userLists.set(token, lists);
	const parts = url.pathname.replace(/^\/api\/v1\/shopping-lists\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
	if (url.pathname === '/api/v1/shopping-lists' && request.method === 'GET') return send(200, lists);
	if (url.pathname === '/api/v1/shopping-lists' && request.method === 'POST') {
		const body = await readJson(request);
		const list: List = { id: randomUUID(), title: String(body.title), currency: 'NGN', notes: body.notes as string | null, status: 'DRAFT', createdAt: now(), updatedAt: now(), submittedAt: null, items: [] };
		lists.unshift(list);
		return send(201, list);
	}
	const [listId, resource, itemId] = parts;
	const list = lists.find((candidate) => candidate.id === listId);
	if (!list) return send(404, { message: 'List not found.' });
	if (request.method === 'GET' && !resource) return send(200, list);
	if (request.method === 'PATCH' && !resource) {
		list.title = String((await readJson(request)).title);
		list.updatedAt = now();
		return send(200, list);
	}
	if (request.method === 'DELETE' && !resource) {
		userLists.set(token, lists.filter((candidate) => candidate.id !== listId));
		return send(204, null);
	}
	if (resource === 'items' && request.method === 'POST') {
		const body = await readJson(request);
		list.items.push({ id: randomUUID(), name: String(body.name), quantity: String(body.quantity), expectedUnitPriceMinor: String(body.expectedUnitPriceMinor), notes: body.notes as string | null });
		return send(201, list);
	}
	if (resource === 'items' && request.method === 'PUT') {
		const item = list.items.find((candidate) => candidate.id === itemId);
		if (!item) return send(404, { message: 'Item not found.' });
		const body = await readJson(request);
		Object.assign(item, { name: body.name, quantity: body.quantity, expectedUnitPriceMinor: body.expectedUnitPriceMinor, notes: body.notes });
		return send(200, list);
	}
	if (resource === 'items' && request.method === 'DELETE') {
		list.items = list.items.filter((item) => item.id !== itemId);
		return send(200, list);
	}
	if (resource === 'submit' && request.method === 'POST' && list.items.length) {
		list.status = 'SUBMITTED';
		list.submittedAt = now();
		list.updatedAt = list.submittedAt;
		return send(200, list);
	}
	return send(404, { message: 'Route not found.' });
});

async function readJson(request: import('node:http').IncomingMessage): Promise<Record<string, unknown>> {
	const chunks: Buffer[] = [];
	for await (const chunk of request) chunks.push(Buffer.from(chunk));
	return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
}

server.listen(4174, '127.0.0.1');
