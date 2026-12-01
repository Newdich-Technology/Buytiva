export interface ShoppingListItem {
	id: string;
	name: string;
	quantity: string;
	expectedUnitPriceMinor: string;
	notes: string | null;
}

export interface ShoppingList {
	id: string;
	title: string;
	currency: 'NGN';
	notes: string | null;
	status: 'DRAFT' | 'SUBMITTED';
	createdAt: string;
	updatedAt: string;
	submittedAt: string | null;
	items: ShoppingListItem[];
}

export function isShoppingList(value: unknown): value is ShoppingList {
	if (!value || typeof value !== 'object') return false;
	const list = value as Record<string, unknown>;
	return typeof list.id === 'string' && typeof list.title === 'string' && list.currency === 'NGN' &&
		(list.status === 'DRAFT' || list.status === 'SUBMITTED') && Array.isArray(list.items) &&
		list.items.every((item) => item && typeof item === 'object' &&
			typeof item.id === 'string' && typeof item.name === 'string' &&
			typeof item.quantity === 'string' && typeof item.expectedUnitPriceMinor === 'string');
}

export function isShoppingListItemQuantityValid(value: string) {
	if (!/^(0|[1-9]\d{0,5})(\.\d{1,3})?$/.test(value)) return false;
	const [whole, fraction = ''] = value.split('.');
	return BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, '0')) > 0n;
}

export function convertNgnAmountToMinorUnits(value: string): string | null {
	const match = /^(0|[1-9]\d{0,15})(?:\.(\d{1,2}))?$/.exec(value.trim());
	if (!match) return null;
	const minorUnits = BigInt(match[1]) * 100n + BigInt((match[2] ?? '').padEnd(2, '0'));
	return minorUnits <= 999999999999999999n ? minorUnits.toString() : null;
}

export function formatNgnMinorUnits(value: string) {
	if (!/^(0|[1-9]\d{0,17})$/.test(value)) return 'unavailable';
	const amount = BigInt(value);
	const whole = (amount / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
	return `NGN ${whole}.${(amount % 100n).toString().padStart(2, '0')}`;
}
