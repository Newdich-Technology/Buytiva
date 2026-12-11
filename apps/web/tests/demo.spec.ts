import { expect, test, type Page } from '@playwright/test';

async function login(page: Page, role = 'Customer') {
	await page.goto('/demo');
	await page.getByRole('button', { name: role, exact: true }).click();
	await page.getByRole('button', { name: 'Enter demo workspace' }).click();
	await expect(page.getByRole('heading', { name: /^Hello,/ })).toBeVisible();
}

async function navigate(page: Page, section: string) {
	const toggle = page.getByRole('button', { name: 'Open demo navigation', exact: true });
	if (await toggle.isVisible()) await toggle.click();
	await page.getByRole('navigation', { name: 'Demo workspace' }).getByRole('button', { name: section, exact: true }).click();
}

test('demo is opt-in and does not create a real authentication session', async ({ request, page }) => {
	const response = await request.get('http://127.0.0.1:4184/demo');
	expect(response.status()).toBe(404);
	await login(page);
	expect((await page.context().cookies()).find((cookie) => cookie.name === 'buytiva_session')).toBeUndefined();
	await page.goto('/overview');
	await expect(page).toHaveURL(/\/login/);
});

test('invalid demo credentials show an error and customer edits are resettable', async ({ page }) => {
	await page.goto('/demo');
	await page.getByLabel('Email address').fill('customer@demo.buytiva.test');
	await page.getByLabel('Password', { exact: true }).fill('incorrect');
	await page.getByRole('button', { name: 'Enter demo workspace' }).click();
	await expect(page.getByRole('alert')).toContainText('demo accounts');
	await page.getByRole('button', { name: 'Customer', exact: true }).click();
	await page.getByRole('button', { name: 'Enter demo workspace' }).click();
	await navigate(page, 'Shopping lists');
	await page.getByLabel('New list name').fill('Birthday dinner');
	await page.getByRole('button', { name: 'Create sample list' }).click();
	await page.getByLabel('Item name').fill('Plantain');
	await page.getByLabel('Quantity').fill('3');
	await page.getByRole('button', { name: 'Add item', exact: true }).click();
	await expect(page.getByText('Quantity: 3')).toBeVisible();
	await page.getByRole('button', { name: 'Remove Plantain' }).click();
	await expect(page.getByText('No items yet.')).toBeVisible();
	await page.getByRole('button', { name: 'Reset sample data' }).click();
	await page.getByRole('button', { name: 'Yes, reset demo' }).click();
	await expect(page.getByRole('button', { name: /Birthday dinner/ })).toHaveCount(0);
});

test('customer messages, support, notifications and profile are functional without network calls', async ({ page }) => {
	const requests: string[] = [];
	page.on('request', (request) => { if (/\/api\//.test(request.url())) requests.push(request.url()); });
	await login(page);
	await navigate(page, 'Messages');
	await page.getByLabel('Your message').fill('<script>sample only</script>');
	await page.getByRole('button', { name: 'Add sample message' }).click();
	await expect(page.getByRole('log')).toContainText('<script>sample only</script>');
	await navigate(page, 'Support');
	await page.getByLabel('Subject', { exact: true }).fill('Sample delivery question');
	await page.getByLabel('How can we help?').fill('Could you use the side gate?');
	await page.getByRole('button', { name: 'Create sample case' }).click();
	await expect(page.getByRole('heading', { name: 'Sample delivery question' })).toBeVisible();
	await navigate(page, 'Profile & address');
	await page.getByLabel('Display name').fill('Ada Sample');
	await page.getByRole('button', { name: 'Save sample profile' }).click();
	await navigate(page, 'Overview');
	await expect(page.getByRole('heading', { name: 'Hello, Ada.' })).toBeVisible();
	await navigate(page, 'Notifications');
	await page.getByRole('button', { name: 'Mark read' }).first().click();
	await expect(page.getByText('Sample notification marked read.')).toBeVisible();
	expect(requests).toEqual([]);
});

test('procurer can explore orders, advance sample status and manage coverage', async ({ page }) => {
	await login(page, 'Procurer');
	await navigate(page, 'Shopping requests');
	await page.getByRole('button', { name: /Weekly market shop/ }).click();
	await page.getByRole('button', { name: 'Simulate next status' }).click();
	await expect(page.getByText('Delivering (current)')).toBeVisible();
	await navigate(page, 'Coverage & availability');
	await page.getByRole('button', { name: 'Pause availability' }).click();
	await expect(page.getByText('Your demo profile is paused.')).toBeVisible();
	await page.getByLabel('New service area').fill('Lekki, Lagos');
	await page.getByRole('button', { name: 'Add sample area' }).click();
	await expect(page.getByRole('button', { name: 'Pause Lekki, Lagos', exact: true })).toBeVisible();
});

test('admin reviews require a reason and do not expose super-admin controls', async ({ page }) => {
	await login(page, 'Admin');
	const navigation = page.getByRole('navigation', { name: 'Demo workspace' });
	await expect(navigation.getByRole('button', { name: 'Staff', exact: true })).toHaveCount(0);
	await navigate(page, 'Applications');
	await expect(page.getByRole('button', { name: 'Simulate approval' }).first()).toBeDisabled();
	await page.getByLabel('Reason for sample decision').fill('Documents checked in demo');
	await page.getByRole('button', { name: 'Simulate approval' }).first().click();
	await expect(page.getByText(/Simulated approved application APP-101/)).toBeVisible();
	await navigate(page, 'Support queue');
	await page.getByRole('button', { name: 'Simulate resolution' }).first().click();
	await expect(page.getByText('Resolved', { exact: true })).toBeVisible();
});

test('super-admin sample staff changes appear in the local audit trail', async ({ page }) => {
	await login(page, 'Super Admin');
	await navigate(page, 'Staff');
	await page.getByRole('button', { name: 'Simulate suspension' }).click();
	await navigate(page, 'Audit trail');
	await expect(page.getByText('Simulated suspension for Zara Musa.')).toBeVisible();
	await page.getByRole('button', { name: 'Switch account / sign out' }).click();
	await expect(page.getByRole('heading', { name: 'Try Buytiva' })).toBeVisible();
	await page.reload();
	await expect(page.getByRole('heading', { name: 'Try Buytiva' })).toBeVisible();
});

for (const role of ['Customer', 'Procurer', 'Admin', 'Super Admin']) {
	test(`${role} screens fit small phones through desktop without overflow or console errors`, async ({ page }) => {
		const errors: string[] = [];
		page.on('pageerror', (error) => errors.push(error.message));
		page.on('console', (message) => { if (message.type() === 'warning' && message.text().includes('ownership')) errors.push(message.text()); });
		await login(page, role);
		for (const width of [320, 375, 768, 1024, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			const sections = role === 'Customer' ? ['Overview', 'Shopping lists', 'Find a procurer', 'Quotations', 'My orders', 'Messages', 'Support', 'Profile & address', 'Notifications']
				: role === 'Procurer' ? ['Overview', 'Shopping requests', 'Quotations', 'Earnings preview', 'Coverage & availability', 'Messages', 'Support', 'Profile', 'Notifications']
				: role === 'Admin' ? ['Overview', 'Applications', 'Support queue'] : ['Overview', 'Applications', 'Staff', 'Audit trail'];
			for (const section of sections) {
				await navigate(page, section);
				const size = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
				expect(size.document, `${role}/${section} overflows at ${width}px`).toBeLessThanOrEqual(size.viewport);
			}
		}
		await navigate(page, 'Overview');
		await page.screenshot({ path: `test-results/demo-${role.replace(' ', '-').toLowerCase()}.png`, fullPage: true });
		await page.setViewportSize({ width: 320, height: 900 });
		await page.screenshot({ path: `test-results/demo-${role.replace(' ', '-').toLowerCase()}-mobile.png`, fullPage: true });
		expect(errors).toEqual([]);
	});
}

test('public navigation recovers when an open mobile menu is resized to desktop', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 800 });
	await page.goto('/');
	await expect(page.locator('.theme-toggle')).toHaveAttribute('data-theme-ready', 'true');
	await page.getByRole('button', { name: 'Open navigation' }).click();
	await expect(page.locator('button[aria-controls="main-navigation"]')).toHaveAttribute('aria-expanded', 'true');
	await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).overflow)).toBe('hidden');
	await page.setViewportSize({ width: 1440, height: 900 });
	await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe('hidden');
	await page.setViewportSize({ width: 375, height: 800 });
	await expect(page.getByRole('button', { name: 'Open navigation' })).toHaveAttribute('aria-expanded', 'false');
});

test('public pages and account forms fit phone, tablet and desktop widths', async ({ page }) => {
	test.setTimeout(120_000);
	for (const route of ['/', '/login', '/register', '/forgotPassword', '/apply/procurer', '/coverage', '/about', '/faq', '/contact']) {
		await page.goto(route);
		for (const width of [320, 375, 768, 821, 900, 1024, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			const size = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
			expect(size.document, `${route} overflows at ${width}px`).toBeLessThanOrEqual(size.viewport);
		}
	}
});

test('discovery filtering, non-payable quotes, dark theme and large text work on a small phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 900 });
	await login(page);
	await navigate(page, 'Find a procurer');
	await page.getByLabel('Search name or location').fill('Abuja');
	await expect(page.getByRole('heading', { name: 'Nneka Obi' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Tomi Bello' })).toHaveCount(0);
	await page.getByRole('button', { name: 'Preview procurer' }).click();
	await expect(page.getByRole('button', { name: 'Selected for preview' })).toBeVisible();
	await navigate(page, 'Quotations');
	await expect(page.getByRole('button', { name: 'Accept & pay unavailable' })).toBeDisabled();
	await page.getByRole('button', { name: 'Open demo navigation', exact: true }).click();
	await page.locator('.theme-toggle').click();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	await page.getByRole('button', { name: 'Close demo navigation', exact: true }).click();
	await page.addStyleTag({ content: 'html { font-size: 200%; }' });
	const size = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
	expect(size.document).toBeLessThanOrEqual(size.viewport);
});
