import { expect, test, type Page } from '@playwright/test';

async function addSuperAdminSession(page: Page, accessToken = 'super-admin-test-token') {
	const session = {
		accessToken,
		refreshToken: 'unused-refresh-token',
		accessTokenExpiresAt: '2027-01-01T00:00:00.000Z',
		refreshTokenExpiresAt: '2027-01-01T00:00:00.000Z',
		user: {
			id: accessToken === 'admin-test-token' ? 'admin-test-user' : 'super-admin-test-user',
			email: 'admin@example.test',
			displayName: 'Test Administrator',
			roles: [accessToken === 'admin-test-token' ? 'ADMIN' : 'SUPER_ADMIN'],
			currentRole: accessToken === 'admin-test-token' ? 'ADMIN' : 'SUPER_ADMIN'
		}
	};
	await page.context().addCookies([{
		name: 'buytiva_session',
		value: encodeURIComponent(JSON.stringify(session)),
		url: 'http://127.0.0.1:4173'
	}]);
}

test('super administrator can review safe audit event fields', async ({ page }) => {
	await addSuperAdminSession(page);
	await page.goto('/auditLogs');

	await expect(page.getByRole('heading', { name: 'Audit log' })).toBeVisible();
	await expect(page.getByRole('table')).toContainText('STAFF_PERMISSIONS_CHANGED');
	await expect(page.getByRole('table')).toContainText('staff-42');
	await expect(page.getByRole('table')).toContainText('admin-7');
	await expect(page.getByRole('table')).toContainText('PROCURER_APPLICATION_APPROVED');
	await expect(page.getByText('private-audit-metadata')).toHaveCount(0);
});

test('non-super administrators are redirected away from the audit log', async ({ page }) => {
	await addSuperAdminSession(page, 'admin-test-token');
	await page.goto('/auditLogs');

	await expect(page).toHaveURL(/\/overview$/);
	await expect(page.getByRole('heading', { name: 'A clear view of the work.' })).toBeVisible();
});

test('unauthenticated visitors are redirected to sign in', async ({ page }) => {
	await page.goto('/auditLogs');

	await expect(page).toHaveURL(/\/login$/);
});

test('an empty audit log has a distinct accessible empty state', async ({ page }) => {
	await addSuperAdminSession(page, 'super-admin-empty-test-token');
	await page.goto('/auditLogs');

	await expect(page.getByRole('status')).toContainText('No audit events are available.');
});

test('recent-MFA API errors are explicit and never shown as an empty audit log', async ({ page }) => {
	await addSuperAdminSession(page, 'super-admin-mfa-required-token');
	await page.goto('/auditLogs');

	await expect(page.getByRole('alert')).toContainText('Recent multi-factor authentication is required.');
	await expect(page.getByRole('status', { name: 'No audit events are available.' })).toHaveCount(0);
});
