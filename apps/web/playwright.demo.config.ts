import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: './tests',
	testMatch: 'demo.spec.ts',
	fullyParallel: true,
	timeout: 90_000,
	reporter: 'list',
	use: { baseURL: 'http://127.0.0.1:4183', trace: 'retain-on-failure' },
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: [
		{
			command: 'pnpm dev --host 127.0.0.1 --port 4183 --strictPort',
			url: 'http://127.0.0.1:4183/demo',
			timeout: 120_000,
			env: { BUYTIVA_DEMO_MODE: 'true', API_BASE_URL: '' }
		},
		{
			command: 'pnpm dev --host 127.0.0.1 --port 4184 --strictPort',
			url: 'http://127.0.0.1:4184',
			timeout: 120_000,
			env: { BUYTIVA_DEMO_MODE: 'false', API_BASE_URL: '' }
		}
	]
});
