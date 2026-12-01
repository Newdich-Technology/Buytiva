import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { convertNgnAmountToMinorUnits, formatNgnMinorUnits, isShoppingListItemQuantityValid } from '../src/lib/api/shoppingListsApi.js';

async function authenticateAs(page: Page, testInfo: TestInfo, role: 'CUSTOMER' | 'PROCURER' = 'CUSTOMER', prefix = 'customer') {
	const userId = `${prefix}-${testInfo.testId}`;
	const now = Date.now();
	await page.context().addCookies([{
		name: 'buytiva_session',
		value: JSON.stringify({
			accessToken: userId,
			refreshToken: `refresh-${userId}`,
			accessTokenExpiresAt: new Date(now + 3_600_000).toISOString(),
			refreshTokenExpiresAt: new Date(now + 86_400_000).toISOString(),
			user: { id: userId, email: `${userId}@example.test`, displayName: 'Test User', roles: [role], currentRole: role }
		}),
		domain: '127.0.0.1',
		path: '/',
		httpOnly: true,
		sameSite: 'Lax',
		expires: Math.floor(now / 1000) + 86_400
	}]);
}

test('shopping-list route requires an authenticated customer session', async ({ page }) => {
	await page.goto('/shoppingLists');
	await expect(page).toHaveURL(/\/login$/);
});

test('shopping-list route denies a non-customer role', async ({ page }, testInfo) => {
	await authenticateAs(page, testInfo, 'PROCURER', 'procurer');
	await page.goto('/shoppingLists');
	await expect(page).toHaveURL(/\/overview$/);
});

test('shopping-list API failures remain visible instead of rendering a successful empty state', async ({ page }, testInfo) => {
	await authenticateAs(page, testInfo, 'CUSTOMER', 'failure');
	await page.goto('/shoppingLists');
	await expect(page.getByRole('alert')).toContainText('Shopping-list API is temporarily unavailable.');
	await expect(page.getByText('No saved lists yet. Create one to get started.')).toHaveCount(0);
});

test('customer can persist a draft, edit items and submit it', async ({ page }, testInfo) => {
	await authenticateAs(page, testInfo);
	await page.goto('/shoppingLists');
	await page.getByLabel('List name').fill('Weekend groceries');
	await page.getByRole('button', { name: 'Create list' }).click();
	await expect(page.getByRole('heading', { name: 'Weekend groceries' })).toBeVisible();
	await page.getByLabel('Rename list').fill('Weekend pantry');
	await page.getByRole('button', { name: 'Save name' }).click();
	await expect(page.getByRole('heading', { name: 'Weekend pantry' })).toBeVisible();

	await page.locator('.add-form input[name="name"]').fill('Rice');
	await expect(page.locator('.add-form input[name="name"]')).toHaveValue('Rice');
	await page.locator('.add-form input[name="quantity"]').fill('2.5');
	await expect(page.locator('.add-form input[name="quantity"]')).toHaveValue('2.5');
	await page.locator('.add-form input[name="expectedUnitPrice"]').fill('12.34');
	await expect(page.locator('.add-form input[name="expectedUnitPrice"]')).toHaveValue('12.34');
	await page.locator('.add-form textarea[name="notes"]').fill('Long grain');
	await expect(page.locator('.add-form :invalid')).toHaveCount(0);
	await page.getByRole('button', { name: 'Add item' }).click();
	await expect(page.locator('details summary')).toContainText('Rice');
	await expect(page.getByText('NGN 12.34')).toBeVisible();

	await page.locator('details summary').click();
	await page.locator('details input[name="name"]').fill('Brown rice');
	await page.getByRole('button', { name: 'Save changes' }).click();
	await expect(page.locator('details summary')).toContainText('Brown rice');
	await page.locator('details summary').click();
	await page.getByRole('button', { name: 'Remove Brown rice' }).click();
	await expect(page.getByText('This list is empty. Add at least one item before submitting.')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Submit list' })).toBeDisabled();
});

test('customer can submit a persisted draft with an item', async ({ page }, testInfo) => {
	await authenticateAs(page, testInfo);
	await page.goto('/shoppingLists');
	await page.getByLabel('List name').fill('Weekday dinner');
	await page.getByRole('button', { name: 'Create list' }).click();
	await expect(page.getByRole('heading', { name: 'Weekday dinner' })).toBeVisible();
	await page.locator('.add-form input[name="name"]').fill('Oats');
	await page.locator('.add-form input[name="quantity"]').fill('1');
	await page.locator('.add-form input[name="expectedUnitPrice"]').fill('250.00');
	await page.getByRole('button', { name: 'Add item' }).click();
	await expect(page.locator('details summary')).toContainText('Oats');
	await page.getByRole('button', { name: 'Submit list' }).click();
	await expect(page.getByText('Submitted list', { exact: true })).toBeVisible();
	await expect(page.getByText('This list was submitted on')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Delete draft' })).toHaveCount(0);
});

test('shopping-list editing fits a narrow mobile viewport', async ({ page }, testInfo) => {
	await authenticateAs(page, testInfo);
	await page.setViewportSize({ width: 375, height: 812 });
	await page.goto('/shoppingLists');
	await page.getByLabel('List name').fill('Small screen list');
	await page.getByRole('button', { name: 'Create list' }).click();
	await expect(page.getByRole('heading', { name: 'Small screen list' })).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('NGN amounts convert to minor units exactly and respect the backend bound', () => {
	expect(convertNgnAmountToMinorUnits('12.34')).toBe('1234');
	expect(convertNgnAmountToMinorUnits('0.01')).toBe('1');
	expect(convertNgnAmountToMinorUnits('9999999999999999.99')).toBe('999999999999999999');
	expect(convertNgnAmountToMinorUnits('12.345')).toBeNull();
	expect(convertNgnAmountToMinorUnits('10000000000000000')).toBeNull();
	expect(formatNgnMinorUnits('1234567')).toBe('NGN 12,345.67');
});

test('shopping-list quantity validation follows backend decimal bounds', () => {
	expect(isShoppingListItemQuantityValid('0.001')).toBe(true);
	expect(isShoppingListItemQuantityValid('100000.001')).toBe(true);
	expect(isShoppingListItemQuantityValid('0')).toBe(false);
	expect(isShoppingListItemQuantityValid('1.0001')).toBe(false);
	expect(isShoppingListItemQuantityValid('1000000')).toBe(false);
});
