import { demoAccounts, demoPassword } from './fixtures';
import type { DemoAccount } from './types';

export const demoSessionKey = 'buytiva-ui-demo-account-v1';

export function authenticateDemo(email: string, password: string): DemoAccount | null {
	if (password !== demoPassword) return null;
	return demoAccounts.find((account) => account.email === email.trim().toLowerCase()) ?? null;
}

export function restoreDemoAccount(value: string | null): DemoAccount | null {
	return demoAccounts.find((account) => account.email === value) ?? null;
}
