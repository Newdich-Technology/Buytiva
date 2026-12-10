import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getAuthSession } from '../../../lib/auth/server.js';
import {
	createCustomerAddress,
	deleteCustomerAddress,
	getPreferredCustomerAddress,
	listCustomerAddresses,
	setPreferredCustomerAddress,
	updateCustomerAddress,
	type CustomerAddressInput
} from '../../../lib/api/customerAddressesApi.js';

export const load: PageServerLoad = async ({ parent, cookies, fetch }) => {
	const parentData = await parent();
	if (!parentData.user) throw redirect(303, '/login');
	if (!parentData.roles.includes('CUSTOMER')) throw redirect(303, '/overview');
	const session = requireCustomerAddressSession(cookies);
	return {
		addressScreenData: loadCustomerAddressScreenData(fetch, session.accessToken)
	};
};

export const actions: Actions = {
	save: async ({ cookies, fetch, request }) => {
		const session = requireCustomerAddressSession(cookies);
		const formData = await request.formData();
		const addressId = String(formData.get('addressId') ?? '').trim();
		const addressInput = readCustomerAddressInput(formData);
		const fieldErrors = validateCustomerAddressInput(addressInput);
		if (Object.keys(fieldErrors).length > 0) return fail(400, { fieldErrors });
		const result = addressId
			? await updateCustomerAddress(fetch, session.accessToken, addressId, addressInput)
			: await createCustomerAddress(fetch, session.accessToken, addressInput);
		if (!result.ok) return fail(result.status, { error: getAddressApiErrorMessage(result, 'The address could not be saved.') });
		return { success: addressId ? 'Address updated.' : 'Address added.' };
	},
	prefer: async ({ cookies, fetch, request }) => {
		const session = requireCustomerAddressSession(cookies);
		const formData = await request.formData();
		const result = await setPreferredCustomerAddress(fetch, session.accessToken, String(formData.get('addressId') ?? ''));
		if (!result.ok) return fail(result.status, { error: getAddressApiErrorMessage(result, 'Preferred address could not be updated.') });
		return { success: 'Preferred address updated.' };
	},
	remove: async ({ cookies, fetch, request }) => {
		const session = requireCustomerAddressSession(cookies);
		const formData = await request.formData();
		const result = await deleteCustomerAddress(fetch, session.accessToken, String(formData.get('addressId') ?? ''));
		if (!result.ok) return fail(result.status, { error: getAddressApiErrorMessage(result, 'The address could not be deleted.') });
		return { success: 'Address deleted.' };
	}
};

function requireCustomerAddressSession(cookies: Parameters<PageServerLoad>[0]['cookies']) {
	const session = getAuthSession(cookies);
	if (!session) throw redirect(303, '/login');
	if (!session.user.roles.includes('CUSTOMER')) throw redirect(303, '/overview');
	return session;
}

function readCustomerAddressInput(formData: FormData): CustomerAddressInput {
	return {
		label: String(formData.get('label') ?? ''),
		line1: String(formData.get('line1') ?? ''),
		line2: String(formData.get('line2') ?? '').trim() || null,
		country: String(formData.get('country') ?? ''),
		region: String(formData.get('region') ?? ''),
		city: String(formData.get('city') ?? ''),
		area: String(formData.get('area') ?? '')
	};
}

function validateCustomerAddressInput(addressInput: CustomerAddressInput) {
	const fieldErrors: Partial<Record<keyof CustomerAddressInput, string>> = {};
	if (!addressInput.label.trim()) fieldErrors.label = 'Enter a label for this address.';
	else if (addressInput.label.length > 80) fieldErrors.label = 'Use 80 characters or fewer.';
	if (!addressInput.line1.trim()) fieldErrors.line1 = 'Enter the first address line.';
	else if (addressInput.line1.length > 200) fieldErrors.line1 = 'Use 200 characters or fewer.';
	if ((addressInput.line2?.length ?? 0) > 200) fieldErrors.line2 = 'Use 200 characters or fewer.';
	if (!/^[a-zA-Z]{2}$/.test(addressInput.country.trim())) fieldErrors.country = 'Enter a two-letter country code.';
	if (!addressInput.region.trim()) fieldErrors.region = 'Enter a region or state.';
	else if (addressInput.region.length > 100) fieldErrors.region = 'Use 100 characters or fewer.';
	if (!addressInput.city.trim()) fieldErrors.city = 'Enter a city.';
	else if (addressInput.city.length > 100) fieldErrors.city = 'Use 100 characters or fewer.';
	if (!addressInput.area.trim()) fieldErrors.area = 'Enter an area.';
	else if (addressInput.area.length > 100) fieldErrors.area = 'Use 100 characters or fewer.';
	return fieldErrors;
}

async function loadCustomerAddressScreenData(fetcher: typeof fetch, accessToken: string) {
	const [addresses, preferred] = await Promise.all([
		listCustomerAddresses(fetcher, accessToken),
		getPreferredCustomerAddress(fetcher, accessToken)
	]);
	return {
		addresses: addresses.ok ? addresses.data : [],
		preferredAddressId: preferred.ok ? preferred.data?.id ?? null : null,
		addressError: addresses.ok ? null : getAddressApiErrorMessage(addresses, 'Your addresses could not be loaded.'),
		preferredError: preferred.ok ? null : getAddressApiErrorMessage(preferred, 'Preferred-address details could not be loaded.')
	};
}

function getAddressApiErrorMessage<T>(result: { data: T | { message?: string } }, fallbackMessage: string) {
	const data = result.data;
	return typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string'
		? data.message
		: fallbackMessage;
}
