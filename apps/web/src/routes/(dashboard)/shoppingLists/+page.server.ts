import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import type { Cookies } from '@sveltejs/kit';
import { getAuthSession, requestAuthApi } from '../../../lib/auth/server.js';
import { convertNgnAmountToMinorUnits, isShoppingList, isShoppingListItemQuantityValid, type ShoppingList } from '../../../lib/api/shoppingListsApi.js';

const shoppingListsPath = '/shopping-lists';
const listLimit = 100;

function getErrorMessage(data: unknown, fallback: string) {
	if (data && typeof data === 'object' && 'message' in data && typeof data.message === 'string') return data.message;
	return fallback;
}

function requireCustomerSession(cookies: Cookies) {
	const session = getAuthSession(cookies);
	if (!session) throw redirect(303, '/login');
	if (!session.user.roles.includes('CUSTOMER')) throw redirect(303, '/overview');
	return session;
}

function getOffset(value: string | null) {
	const offset = Number(value);
	return Number.isInteger(offset) && offset >= 0 && offset <= 100000 ? offset : 0;
}

function getSelectedListPath(listId: string) {
	return `/shoppingLists?list=${encodeURIComponent(listId)}`;
}

function getItemFormValues(form: FormData) {
	const values = {
		name: String(form.get('name') ?? '').trim(),
		quantity: String(form.get('quantity') ?? '').trim(),
		expectedUnitPrice: String(form.get('expectedUnitPrice') ?? '').trim(),
		notes: String(form.get('notes') ?? '').trim()
	};
	const expectedUnitPriceMinor = convertNgnAmountToMinorUnits(values.expectedUnitPrice);
	const fieldErrors: Record<string, string> = {};
	if (!values.name || values.name.length > 160) fieldErrors.name = 'Enter an item name of up to 160 characters.';
	if (!isShoppingListItemQuantityValid(values.quantity)) fieldErrors.quantity = 'Enter a quantity above 0 with up to 3 decimal places.';
	if (expectedUnitPriceMinor === null) fieldErrors.expectedUnitPrice = 'Enter an NGN amount with up to 2 decimal places.';
	if (values.notes.length > 1000) fieldErrors.notes = 'Notes must be 1,000 characters or fewer.';
	return {
		values,
		fieldErrors,
		input: { name: values.name, quantity: values.quantity, expectedUnitPriceMinor: expectedUnitPriceMinor ?? '', notes: values.notes || null }
	};
}

export const load: PageServerLoad = async ({ cookies, fetch, parent, url }) => {
	const parentData = await parent();
	if (!parentData.user) throw redirect(303, '/login');
	if (!parentData.roles.includes('CUSTOMER')) throw redirect(303, '/overview');
	const session = requireCustomerSession(cookies);
	const offset = getOffset(url.searchParams.get('offset'));
	const result = await requestAuthApi(fetch, `${shoppingListsPath}?offset=${offset}&limit=${listLimit}`, 'GET', undefined, session.accessToken);
	if (!result.ok) return { lists: null, selectedList: null, offset, error: getErrorMessage(result.data, 'Shopping lists could not be loaded.') };
	if (!Array.isArray(result.data) || !result.data.every(isShoppingList)) {
		return { lists: null, selectedList: null, offset, error: 'The shopping-list service returned an invalid response.' };
	}
	const lists = result.data as ShoppingList[];
	const requestedId = url.searchParams.get('list');
	let selectedList = lists.find((list) => list.id === requestedId) ?? (requestedId ? null : lists[0] ?? null);
	if (requestedId && !selectedList) {
		const detail = await requestAuthApi(fetch, `${shoppingListsPath}/${encodeURIComponent(requestedId)}`, 'GET', undefined, session.accessToken);
		if (!detail.ok) return { lists, selectedList: null, offset, error: getErrorMessage(detail.data, 'That shopping list could not be loaded.') };
		if (!isShoppingList(detail.data)) return { lists, selectedList: null, offset, error: 'The shopping-list service returned an invalid response.' };
		selectedList = detail.data;
	}
	return { lists, selectedList, offset, hasNext: lists.length === listLimit, error: null };
};

export const actions: Actions = {
	create: async ({ cookies, fetch, request }) => {
		const session = requireCustomerSession(cookies);
		const form = await request.formData();
		const title = String(form.get('title') ?? '').trim();
		if (!title || title.length > 120) return fail(400, { action: 'create', error: 'Enter a list name of up to 120 characters.', title });
		const notes = String(form.get('notes') ?? '').trim();
		if (notes.length > 2000) return fail(400, { action: 'create', error: 'List notes must be 2,000 characters or fewer.', title });
		const result = await requestAuthApi(fetch, shoppingListsPath, 'POST', { title, currency: 'NGN', notes: notes || null }, session.accessToken);
		if (!result.ok) return fail(result.status, { action: 'create', error: getErrorMessage(result.data, 'The list could not be created.'), title });
		if (!isShoppingList(result.data)) return fail(502, { action: 'create', error: 'The shopping-list service returned an invalid response.', title });
		throw redirect(303, getSelectedListPath(result.data.id));
	},
	rename: async ({ cookies, fetch, request }) => {
		const session = requireCustomerSession(cookies);
		const form = await request.formData();
		const listId = String(form.get('listId') ?? '');
		const title = String(form.get('title') ?? '').trim();
		if (!title || title.length > 120) return fail(400, { action: 'rename', error: 'Enter a list name of up to 120 characters.', title });
		const result = await requestAuthApi(fetch, `${shoppingListsPath}/${encodeURIComponent(listId)}`, 'PATCH', { title }, session.accessToken);
		if (!result.ok) return fail(result.status, { action: 'rename', error: getErrorMessage(result.data, 'The list could not be renamed.'), title });
		if (!isShoppingList(result.data)) return fail(502, { action: 'rename', error: 'The shopping-list service returned an invalid response.', title });
		throw redirect(303, getSelectedListPath(listId));
	},
	delete: async ({ cookies, fetch, request }) => {
		const session = requireCustomerSession(cookies);
		const form = await request.formData();
		const listId = String(form.get('listId') ?? '');
		const result = await requestAuthApi(fetch, `${shoppingListsPath}/${encodeURIComponent(listId)}`, 'DELETE', undefined, session.accessToken);
		if (!result.ok) return fail(result.status, { action: 'delete', error: getErrorMessage(result.data, 'The draft list could not be deleted.') });
		throw redirect(303, '/shoppingLists');
	},
	addItem: async ({ cookies, fetch, request }) => {
		const session = requireCustomerSession(cookies);
		const form = await request.formData();
		const listId = String(form.get('listId') ?? '');
		const parsed = getItemFormValues(form);
		if (Object.keys(parsed.fieldErrors).length) return fail(400, { action: 'addItem', error: 'Check the item details below.', ...parsed });
		const result = await requestAuthApi(fetch, `${shoppingListsPath}/${encodeURIComponent(listId)}/items`, 'POST', parsed.input, session.accessToken);
		if (!result.ok) return fail(result.status, { action: 'addItem', error: getErrorMessage(result.data, 'The item could not be added.'), ...parsed });
		if (!isShoppingList(result.data)) return fail(502, { action: 'addItem', error: 'The shopping-list service returned an invalid response.', ...parsed });
		throw redirect(303, getSelectedListPath(listId));
	},
	updateItem: async ({ cookies, fetch, request }) => {
		const session = requireCustomerSession(cookies);
		const form = await request.formData();
		const listId = String(form.get('listId') ?? '');
		const itemId = String(form.get('itemId') ?? '');
		const parsed = getItemFormValues(form);
		if (Object.keys(parsed.fieldErrors).length) return fail(400, { action: 'updateItem', itemId, error: 'Check the item details below.', ...parsed });
		const result = await requestAuthApi(fetch, `${shoppingListsPath}/${encodeURIComponent(listId)}/items/${encodeURIComponent(itemId)}`, 'PUT', parsed.input, session.accessToken);
		if (!result.ok) return fail(result.status, { action: 'updateItem', itemId, error: getErrorMessage(result.data, 'The item could not be updated.'), ...parsed });
		if (!isShoppingList(result.data)) return fail(502, { action: 'updateItem', itemId, error: 'The shopping-list service returned an invalid response.', ...parsed });
		throw redirect(303, getSelectedListPath(listId));
	},
	removeItem: async ({ cookies, fetch, request }) => {
		const session = requireCustomerSession(cookies);
		const form = await request.formData();
		const listId = String(form.get('listId') ?? '');
		const itemId = String(form.get('itemId') ?? '');
		const result = await requestAuthApi(fetch, `${shoppingListsPath}/${encodeURIComponent(listId)}/items/${encodeURIComponent(itemId)}`, 'DELETE', undefined, session.accessToken);
		if (!result.ok) return fail(result.status, { action: 'removeItem', error: getErrorMessage(result.data, 'The item could not be removed.') });
		if (!isShoppingList(result.data)) return fail(502, { action: 'removeItem', error: 'The shopping-list service returned an invalid response.' });
		throw redirect(303, getSelectedListPath(listId));
	},
	submit: async ({ cookies, fetch, request }) => {
		const session = requireCustomerSession(cookies);
		const form = await request.formData();
		const listId = String(form.get('listId') ?? '');
		const result = await requestAuthApi(fetch, `${shoppingListsPath}/${encodeURIComponent(listId)}/submit`, 'POST', undefined, session.accessToken);
		if (!result.ok) return fail(result.status, { action: 'submit', error: getErrorMessage(result.data, 'The list could not be submitted.') });
		if (!isShoppingList(result.data)) return fail(502, { action: 'submit', error: 'The shopping-list service returned an invalid response.' });
		throw redirect(303, getSelectedListPath(listId));
	}
};
