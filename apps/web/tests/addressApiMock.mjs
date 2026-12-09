import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

/** @typedef {{ id: string, createdAt: string, updatedAt: string, [key: string]: any }} AddressRecord */

/** @type {AddressRecord[]} */
let addresses = [];
/** @type {string | null} */
let preferredAddressId = null;
let currentRole = 'CUSTOMER';
let failAddressList = false;
/** @type {Record<string, unknown>[]} */
let orders = [];
let failOrderList = false;
let orderListDelayMs = 0;
const auditLogRecords = [
	{
		action: 'STAFF_PERMISSIONS_CHANGED',
		resourceType: 'USER',
		resourceId: 'staff-42',
		actorId: 'admin-7',
		createdAt: '2026-11-30T12:15:00.000Z',
		metadata: { secret: 'private-audit-metadata' }
	},
	{
		action: 'PROCURER_APPLICATION_APPROVED',
		resourceType: 'PROCURER_APPLICATION',
		resourceId: null,
		actorId: null,
		createdAt: '2026-11-29T09:00:00.000Z'
	}
];

/** @param {import('node:http').IncomingMessage} request */
function getRequestRole(request) {
	if (request.headers.authorization === 'Bearer super-admin-test-token'
		|| request.headers.authorization === 'Bearer super-admin-empty-test-token'
		|| request.headers.authorization === 'Bearer super-admin-mfa-required-token') return 'SUPER_ADMIN';
	if (request.headers.authorization === 'Bearer admin-test-token') return 'ADMIN';
	if (request.headers.authorization === 'Bearer procurer-order-test-token') return 'PROCURER';
	if (request.headers.authorization === 'Bearer customer-order-test-token') return 'CUSTOMER';
	if (request.headers.authorization === 'Bearer admin-order-test-token') return 'ADMIN';
	return currentRole;
}

/**
 * @param {import('node:http').ServerResponse} response
 * @param {number} status
 * @param {unknown} body
 */
function sendJson(response, status, body) {
	response.writeHead(status, { 'content-type': 'application/json' });
	response.end(JSON.stringify(body));
}

/** @param {import('node:http').IncomingMessage} request */
async function readRequestBody(request) {
	let rawBody = '';
	for await (const chunk of request) rawBody += chunk;
	return rawBody ? JSON.parse(rawBody) : {};
}

/** @param {string | null} addressId */
function findAddress(addressId) {
	return addresses.find((address) => address.id === addressId);
}

/**
 * @param {import('node:http').IncomingMessage} request
 * @param {import('node:http').ServerResponse} response
 */
async function handleAddressApiRequest(request, response) {
	const requestUrl = new URL(request.url ?? '/', 'http://127.0.0.1');
	if (requestUrl.pathname === '/__test/health') return sendJson(response, 200, { ready: true });
	if (requestUrl.pathname === '/__test/reset' && request.method === 'POST') {
		const settings = await readRequestBody(request);
		addresses = [];
		preferredAddressId = null;
		currentRole = settings.role ?? 'CUSTOMER';
		failAddressList = settings.failAddressList ?? false;
		orders = settings.orders ?? [];
		failOrderList = settings.failOrderList ?? false;
		orderListDelayMs = settings.orderListDelayMs ?? 0;
		return sendJson(response, 200, { reset: true });
	}
	if (requestUrl.pathname === '/api/v1/me') {
		const role = getRequestRole(request);
		return sendJson(response, 200, {
			id: role === 'SUPER_ADMIN' ? 'super-admin-test-user' : 'customer-test-user',
			email: role === 'SUPER_ADMIN' ? 'super-admin@example.test' : 'customer@example.test',
			displayName: role === 'SUPER_ADMIN' ? 'Test Super Admin' : 'Test Customer',
			roles: [role],
			currentRole: role
		});
	}
	const authorization = request.headers.authorization;
	const requestRole = getRequestRole(request);
	if (requestUrl.pathname === '/api/v1/super-admin/audit-logs') {
		if (authorization === 'Bearer super-admin-mfa-required-token') {
			return sendJson(response, 403, { message: 'Recent multi-factor authentication is required.' });
		}
		if (authorization === 'Bearer super-admin-empty-test-token') return sendJson(response, 200, []);
		if (authorization !== 'Bearer super-admin-test-token') {
			return sendJson(response, 403, { message: 'A super administrator account is required.' });
		}
		return sendJson(response, 200, auditLogRecords);
	}
	if (!['Bearer customer-test-token', 'Bearer customer-order-test-token', 'Bearer procurer-order-test-token', 'Bearer admin-order-test-token'].includes(authorization ?? '')) {
		return sendJson(response, 403, { message: 'An authenticated account is required.' });
	}
	if (requestUrl.pathname === '/api/v1/orders' && request.method === 'GET') {
		if (requestRole !== 'CUSTOMER') return sendJson(response, 403, { message: 'A customer account is required.' });
		if (failOrderList) return sendJson(response, 503, { message: 'Order service is unavailable.' });
		if (orderListDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, orderListDelayMs));
		const offset = Number(requestUrl.searchParams.get('offset') ?? 0);
		const limit = Number(requestUrl.searchParams.get('limit') ?? 20);
		return sendJson(response, 200, orders.slice(offset, offset + limit));
	}
	if (requestUrl.pathname === '/api/v1/procurer-services/me/orders' && request.method === 'GET') {
		if (requestRole !== 'PROCURER') return sendJson(response, 403, { message: 'A procurer account is required.' });
		if (failOrderList) return sendJson(response, 503, { message: 'Order service is unavailable.' });
		if (orderListDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, orderListDelayMs));
		const offset = Number(requestUrl.searchParams.get('offset') ?? 0);
		const limit = Number(requestUrl.searchParams.get('limit') ?? 20);
		return sendJson(response, 200, orders.slice(offset, offset + limit));
	}
	if (requestRole !== 'CUSTOMER') {
		return sendJson(response, 403, { message: 'A customer account is required.' });
	}
	if (requestUrl.pathname === '/api/v1/addresses' && request.method === 'GET') {
		if (failAddressList) return sendJson(response, 503, { message: 'Address service is unavailable.' });
		const offset = Number(requestUrl.searchParams.get('offset') ?? 0);
		const limit = Number(requestUrl.searchParams.get('limit') ?? 20);
		return sendJson(response, 200, addresses.slice(offset, offset + limit));
	}
	if (requestUrl.pathname === '/api/v1/addresses' && request.method === 'POST') {
		const address = { ...await readRequestBody(request), id: randomUUID(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
		addresses.push(address);
		return sendJson(response, 201, address);
	}
	if (requestUrl.pathname === '/api/v1/addresses/preferred' && request.method === 'GET') {
		return sendJson(response, 200, findAddress(preferredAddressId) ?? null);
	}
	const addressRouteMatch = requestUrl.pathname.match(/^\/api\/v1\/addresses\/([^/]+)(?:\/preferred)?$/);
	if (!addressRouteMatch) return sendJson(response, 404, { message: 'Route not found.' });
	const addressId = decodeURIComponent(addressRouteMatch[1]);
	if (requestUrl.pathname.endsWith('/preferred') && request.method === 'PUT') {
		const address = findAddress(addressId);
		if (!address) return sendJson(response, 404, { message: 'Address not found.' });
		preferredAddressId = addressId;
		return sendJson(response, 200, address);
	}
	if (request.method === 'PUT') {
		const existingAddress = findAddress(addressId);
		if (!existingAddress) return sendJson(response, 404, { message: 'Address not found.' });
		Object.assign(existingAddress, await readRequestBody(request), { updatedAt: new Date().toISOString() });
		return sendJson(response, 200, existingAddress);
	}
	if (request.method === 'DELETE') {
		const oldAddressCount = addresses.length;
		addresses = addresses.filter((address) => address.id !== addressId);
		if (addresses.length === oldAddressCount) return sendJson(response, 404, { message: 'Address not found.' });
		if (preferredAddressId === addressId) preferredAddressId = null;
		return sendJson(response, 200, { deleted: true });
	}
	return sendJson(response, 404, { message: 'Route not found.' });
}

createServer((request, response) => {
	handleAddressApiRequest(request, response).catch(() => sendJson(response, 500, { message: 'Mock API failure.' }));
}).listen(4174, '127.0.0.1');
