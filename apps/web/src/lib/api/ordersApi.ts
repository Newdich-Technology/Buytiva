import { requestAuthApi } from '../auth/server.js';

export type OrderRole = 'CUSTOMER' | 'PROCURER';
export type OrderStatus =
	| 'AWAITING_PAYMENT'
	| 'IN_PROGRESS'
	| 'DELIVERY_REPORTED'
	| 'COMPLETED'
	| 'DISPUTED'
	| 'CANCELLED';

export interface Order {
	id: string;
	quotationId: string;
	requestId: string;
	status: OrderStatus;
	currency: string;
	totalMinor: string;
	createdAt: string;
	updatedAt: string;
	history: {
		fromStatus: OrderStatus | null;
		toStatus: OrderStatus;
		actorId: string;
		createdAt: string;
	}[];
}

export type OrderApiResult<T> =
	| { ok: true; status: number; data: T }
	| { ok: false; status: number; data: { message?: string } };

const ORDER_API_PATHS = {
	customerOrders: '/orders?offset=0&limit=100',
	procurerOrders: '/procurer-services/me/orders?offset=0&limit=100'
} as const;

export function listOrders(fetcher: typeof fetch, accessToken: string, role: OrderRole) {
	const path = role === 'CUSTOMER' ? ORDER_API_PATHS.customerOrders : ORDER_API_PATHS.procurerOrders;
	return requestAuthApi(fetcher, path, 'GET', undefined, accessToken) as Promise<OrderApiResult<Order[]>>;
}