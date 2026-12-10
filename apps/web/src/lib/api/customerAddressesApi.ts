import { requestAuthApi } from '../auth/server.js';

export interface CustomerAddressInput {
	label: string;
	line1: string;
	line2: string | null;
	country: string;
	region: string;
	city: string;
	area: string;
}

export interface CustomerAddress extends CustomerAddressInput {
	id: string;
	createdAt: string;
	updatedAt: string;
}

export type CustomerAddressApiResult<T> =
	| { ok: true; status: number; data: T }
	| { ok: false; status: number; data: { message?: string } };

const CUSTOMER_ADDRESS_API_PATHS = {
	list: '/addresses?offset=0&limit=100',
	create: '/addresses',
	preferred: '/addresses/preferred',
	address: (addressId: string) => `/addresses/${encodeURIComponent(addressId)}`,
	setPreferred: (addressId: string) => `/addresses/${encodeURIComponent(addressId)}/preferred`
} as const;

async function requestCustomerAddressApi<T>(
	fetcher: typeof fetch,
	path: string,
	method: string,
	accessToken: string,
	body?: unknown
): Promise<CustomerAddressApiResult<T>> {
	return (await requestAuthApi(fetcher, path, method, body, accessToken)) as CustomerAddressApiResult<T>;
}

export function listCustomerAddresses(fetcher: typeof fetch, accessToken: string) {
	return requestCustomerAddressApi<CustomerAddress[]>(fetcher, CUSTOMER_ADDRESS_API_PATHS.list, 'GET', accessToken);
}

export function getPreferredCustomerAddress(fetcher: typeof fetch, accessToken: string) {
	return requestCustomerAddressApi<CustomerAddress | null>(fetcher, CUSTOMER_ADDRESS_API_PATHS.preferred, 'GET', accessToken);
}

export function createCustomerAddress(fetcher: typeof fetch, accessToken: string, address: CustomerAddressInput) {
	return requestCustomerAddressApi<CustomerAddress>(fetcher, CUSTOMER_ADDRESS_API_PATHS.create, 'POST', accessToken, address);
}

export function updateCustomerAddress(fetcher: typeof fetch, accessToken: string, addressId: string, address: CustomerAddressInput) {
	return requestCustomerAddressApi<CustomerAddress>(fetcher, CUSTOMER_ADDRESS_API_PATHS.address(addressId), 'PUT', accessToken, address);
}

export function setPreferredCustomerAddress(fetcher: typeof fetch, accessToken: string, addressId: string) {
	return requestCustomerAddressApi<CustomerAddress>(fetcher, CUSTOMER_ADDRESS_API_PATHS.setPreferred(addressId), 'PUT', accessToken);
}

export function deleteCustomerAddress(fetcher: typeof fetch, accessToken: string, addressId: string) {
	return requestCustomerAddressApi<{ deleted: true }>(fetcher, CUSTOMER_ADDRESS_API_PATHS.address(addressId), 'DELETE', accessToken);
}
