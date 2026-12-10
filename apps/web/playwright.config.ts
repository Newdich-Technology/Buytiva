import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: './tests',
	testIgnore: 'demo.spec.ts',
	fullyParallel: true,
	reporter: 'list',
	use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: [
		{
			command: 'pnpm exec tsx tests/fixtures/apiServer.ts',
			url: 'http://127.0.0.1:4174/health',
			reuseExistingServer: !process.env.CI,
			timeout: 60_000
		},
		{
			command: 'pnpm dev --host 127.0.0.1 --port 4173',
			url: 'http://127.0.0.1:4173',
			env: { API_BASE_URL: 'http://127.0.0.1:4174' },
			reuseExistingServer: !process.env.CI,
			timeout: 60_000
		}
	]
});
