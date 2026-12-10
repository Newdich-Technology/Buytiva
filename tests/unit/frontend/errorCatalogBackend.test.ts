import { describe, expect, it } from 'vitest';
import { BACKEND_ERROR_STATE_MAP, ERROR_CATALOG, resolveBuytivaError } from '../../../apps/web/src/lib/constants/errorCatalog.js';
import { createBuytivaFastifyApplication } from '../../../src/app.js';
import { AppError } from '../../../src/errors/app.error.js';
import { ErrorCode } from '../../../src/enums/errorCode.enum.js';

describe('frontend error contract', () => {
	it('resolves every backend error code to a catalog state', () => {
		for (const code of Object.values(ErrorCode)) {
			const state = resolveBuytivaError(code, 500);
			expect(ERROR_CATALOG[state.id]).toBeDefined();
			expect(BACKEND_ERROR_STATE_MAP[code]).toBe(state.id);
		}
	});

	it('keeps a semantic illustration identifier on every shared catalog state', () => {
		for (const state of Object.values(ERROR_CATALOG)) {
			expect(state.illustration).toMatch(/^[a-z]+(?:_[a-z]+)*$/);
		}
	});

	it('has usable titles and recovery actions for every catalog entry', () => {
		for (const state of Object.values(ERROR_CATALOG)) {
			expect(state.title.trim()).not.toBe('');
			expect(state.body.trim()).not.toBe('');
			expect(state.primaryAction.trim()).not.toBe('');
		}
	});

	it('uses stable backend codes before generic HTTP status fallbacks', () => {
		expect(resolveBuytivaError('EMAIL_NOT_VERIFIED', 401).id).toBe('email_verification_required');
		expect(resolveBuytivaError('MFA_REQUIRED', 401).id).toBe('mfa_required');
		expect(resolveBuytivaError('RATE_LIMITED', 429).id).toBe('rate_limited');
	});

	it('maps payment failures to specific recovery states', () => {
		expect(resolveBuytivaError('PAYMENT_UNAVAILABLE', 503).id).toBe('service_unavailable');
		expect(resolveBuytivaError('PAYMENT_PROVIDER_FAILURE', 502).id).toBe('bad_gateway');
		expect(resolveBuytivaError('PAYMENT_AMOUNT_MISMATCH', 409).id).toBe('payment_failed');
	});

	it('renders the backend serialized error with the matching frontend state', async () => {
		const app = createBuytivaFastifyApplication();
		app.get('/api/v1/frontend-error-contract', () => {
			throw new AppError(ErrorCode.EMAIL_NOT_VERIFIED, 403, 'Email verification is required.');
		});
		const response = await app.inject({ method: 'GET', url: '/api/v1/frontend-error-contract' });
		const backendCode = response.json<{ error: { code: string } }>().error.code;
		expect(response.statusCode).toBe(403);
		expect(resolveBuytivaError(backendCode, response.statusCode).id).toBe('email_verification_required');
		await app.close();
	});
});
