import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ request }) => {
	await request.post('http://127.0.0.1:4174/__test/reset', { data: { role: 'CUSTOMER' } });
});

async function addCustomerSession(page: Page) {
	const session = {
		accessToken: 'customer-test-token',
		refreshToken: 'unused-refresh-token',
		accessTokenExpiresAt: '2027-01-01T00:00:00.000Z',
		refreshTokenExpiresAt: '2027-01-01T00:00:00.000Z',
		user: { id: 'customer-test-user', email: 'customer@example.test', displayName: 'Test Customer', roles: ['CUSTOMER'], currentRole: 'CUSTOMER' }
	};
	await page.context().addCookies([{
		name: 'buytiva_session',
		value: encodeURIComponent(JSON.stringify(session)),
		url: 'http://127.0.0.1:4173'
	}]);
}

test('customer can create, edit, prefer, and delete an address', async ({ page }) => {
	await addCustomerSession(page);
	await page.goto('/addresses');
	await expect(page.getByRole('heading', { name: 'Your delivery addresses' })).toBeVisible();
	await expect(page.getByText('You have no saved addresses yet.')).toBeVisible({ timeout: 15_000 });

	await page.getByLabel('Label').fill('   ');
	await page.getByLabel('Address line 1').fill('12 Market Road');
	await page.getByLabel('Country code').fill('NG');
	await page.getByLabel('Region or state').fill('Lagos');
	await page.getByLabel('City').fill('Lagos');
	await page.getByLabel('Area').fill('Ikeja');
	await page.getByRole('button', { name: 'Add address' }).click();
	await expect(page.getByText('Enter a label for this address.')).toBeVisible();
	await expect(page.getByLabel('Label')).toHaveAttribute('aria-invalid', 'true');

	await page.getByLabel('Label').fill('Home');
	await page.getByRole('button', { name: 'Add address' }).click();
	await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible();
	await expect(page.getByRole('status')).toContainText('Address added.');

	await page.getByRole('button', { name: 'Make preferred' }).click();
	await expect(page.getByText('Preferred', { exact: true })).toBeVisible();

	await page.getByRole('button', { name: 'Edit Home' }).click();
	await page.getByLabel('Label').fill('Home updated');
	await page.getByRole('button', { name: 'Save changes' }).click();
	await expect(page.getByRole('heading', { name: 'Home updated', exact: true })).toBeVisible();

	await page.getByRole('button', { name: 'Delete Home updated' }).click();
	await expect(page.getByText('You have no saved addresses yet.')).toBeVisible();
});

test('customer sees an API error instead of a false empty state', async ({ page, request }) => {
	await request.post('http://127.0.0.1:4174/__test/reset', { data: { failAddressList: true } });
	await addCustomerSession(page);
	await page.goto('/addresses');

	await expect(page.getByRole('alert')).toContainText('Address service is unavailable.');
	await expect(page.getByText('You have no saved addresses yet.')).toHaveCount(0);
});

test('non-customers are redirected away from customer address management', async ({ page, request }) => {
	await request.post('http://127.0.0.1:4174/__test/reset', { data: { role: 'PROCURER' } });
	await addCustomerSession(page);
	await page.goto('/addresses');

	await expect(page).toHaveURL(/\/overview$/);
	await expect(page.getByRole('heading', { name: 'Your work, in one place.' })).toBeVisible();
});

test('address form stays single-column and keyboard focus remains visible on narrow screens', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 812 });
	await addCustomerSession(page);
	await page.goto('/addresses');

	expect(await page.locator('.fields').evaluate((fields) => getComputedStyle(fields).gridTemplateColumns.split(' ').length)).toBe(1);
	await page.getByLabel('Label').focus();
	await expect(page.getByLabel('Label')).toHaveCSS('outline-style', 'solid');
	await expect(page.getByLabel('Label')).toHaveCSS('outline-width', '3px');
});
