import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

type Item = { id: string; name: string; quantity: string; expectedUnitPriceMinor: string; notes: string | null };
type List = {
	id: string; title: string; currency: 'NGN'; notes: string | null;
	status: 'DRAFT' | 'SUBMITTED'; createdAt: string; updatedAt: string;
	submittedAt: string | null; items: Item[];
};

const userLists = new Map<string, List[]>();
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
	if (!token) return send(401, { message: 'Sign in required.' });
	const user = { id: token, email: `${token}@example.test`, displayName: 'Test customer', roles: [token.startsWith('procurer-') ? 'PROCURER' : 'CUSTOMER'], currentRole: token.startsWith('procurer-') ? 'PROCURER' : 'CUSTOMER' };
	if (url.pathname === '/api/v1/me' && request.method === 'GET') return send(200, user);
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
