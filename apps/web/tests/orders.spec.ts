import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ mode: 'serial' });

const orderRecord = {
	id: '123e4567-e89b-12d3-a456-426614174000',
	quotationId: '123e4567-e89b-12d3-a456-426614174001',
	requestId: '123e4567-e89b-12d3-a456-426614174002',
	status: 'IN_PROGRESS',
	currency: 'NGN',
	totalMinor: '1234567',
	createdAt: '2026-11-30T12:00:00.000Z',
	updatedAt: '2026-11-30T12:00:00.000Z',
	history: []
};

async function resetOrderApi(page: Page, settings: Record<string, unknown> = {}) {
	await page.request.post('http://127.0.0.1:4174/__test/reset', { data: settings });
}

async function addOrderSession(page: Page, role: 'CUSTOMER' | 'PROCURER' | 'ADMIN') {
	const token = role === 'PROCURER'
		? 'procurer-order-test-token'
		: role === 'ADMIN'
			? 'admin-order-test-token'
			: 'customer-order-test-token';
	const session = {
		accessToken: token,
		refreshToken: 'unused-refresh-token',
		accessTokenExpiresAt: '2027-01-01T00:00:00.000Z',
		refreshTokenExpiresAt: '2027-01-01T00:00:00.000Z',
		user: { id: 'customer-test-user', email: 'customer@example.test', displayName: 'Test User', roles: [role], currentRole: role }
	};
	await page.context().addCookies([{
		name: 'buytiva_session',
		value: encodeURIComponent(JSON.stringify(session)),
		url: 'http://127.0.0.1:4173'
	}]);
}

test('customer sees persisted order data without payment or transition actions', async ({ page }) => {
	await resetOrderApi(page, { orders: [orderRecord] });
	await addOrderSession(page, 'CUSTOMER');
	await page.goto('/dashboard/orders');

	await expect(page.getByRole('heading', { name: 'Your orders' })).toBeVisible();
	await expect(page.getByRole('heading', { name: /Order #123e4567/ })).toBeVisible();
	await expect(page.getByText('In progress').first()).toBeVisible();
	await expect(page.getByText(/12,345.67/)).toBeVisible();
	await expect(page.getByText('This list is read-only. Payment and order updates are not available here.')).toBeVisible();
	await expect(page.locator('.order-list').getByRole('button')).toHaveCount(0);
});

test('procurer sees orders from the procurer-owned API endpoint', async ({ page }) => {
	await resetOrderApi(page, { orders: [orderRecord] });
	await addOrderSession(page, 'PROCURER');
	await page.goto('/dashboard/orders');

	await expect(page.getByRole('heading', { name: 'Assigned orders' })).toBeVisible();
	await expect(page.getByRole('heading', { name: /Order #123e4567/ })).toBeVisible();
});

test('shows an accessible loading status while orders are being fetched', async ({ page }) => {
	await resetOrderApi(page, { orders: [orderRecord], orderListDelayMs: 1200 });
	await addOrderSession(page, 'CUSTOMER');
	await page.goto('/dashboard/orders', { waitUntil: 'commit' });

	await expect(page.getByRole('status')).toContainText('Loading your orders…');
	await expect(page.getByRole('heading', { name: /Order #123e4567/ })).toBeVisible();
});

test('shows an empty state distinct from API failures', async ({ page }) => {
	await resetOrderApi(page);
	await addOrderSession(page, 'CUSTOMER');
	await page.goto('/dashboard/orders');

	await expect(page.getByRole('status')).toContainText('No orders to show yet.');
	await expect(page.getByRole('alert')).toHaveCount(0);
});

test('shows an API error instead of a false empty state', async ({ page }) => {
	await resetOrderApi(page, { failOrderList: true });
	await addOrderSession(page, 'CUSTOMER');
	await page.goto('/dashboard/orders');

	await expect(page.getByRole('alert')).toContainText('Order service is unavailable.');
	await expect(page.getByText('No orders to show yet.')).toHaveCount(0);
});

test('redirects staff roles away from the order list', async ({ page }) => {
	await resetOrderApi(page);
	await addOrderSession(page, 'ADMIN');
	await page.goto('/dashboard/orders');

	await expect(page).toHaveURL(/\/overview$/);
});

test('redirects unauthenticated visitors to sign in', async ({ page }) => {
	await resetOrderApi(page);
	await page.goto('/dashboard/orders');

	await expect(page).toHaveURL(/\/login$/);
});

test('keeps the original order route as a redirect to the dashboard list', async ({ page }) => {
	await resetOrderApi(page, { orders: [orderRecord] });
	await addOrderSession(page, 'CUSTOMER');
	await page.goto('/orders');

	await expect(page).toHaveURL(/\/dashboard\/orders$/);
	await expect(page.getByRole('heading', { name: 'Your orders' })).toBeVisible();
});

test('order cards reflow on narrow screens', async ({ page }) => {
	await resetOrderApi(page, { orders: [orderRecord] });
	await addOrderSession(page, 'CUSTOMER');
	await page.setViewportSize({ width: 375, height: 812 });
	await page.goto('/dashboard/orders');

	await expect(page.getByRole('heading', { name: /Order #123e4567/ })).toBeVisible();
	expect(await page.locator('dl').evaluate((list) => getComputedStyle(list).gridTemplateColumns.split(' ').length)).toBe(2);
});
