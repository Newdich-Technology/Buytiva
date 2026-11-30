import { expect, test } from '@playwright/test';
import { buildApplicationReasonBody, buildIdentityCheckRequestBody } from '../src/lib/auth/procurerApplicationReview.ts';

test('identity-check action body contains only accepted evidence references', () => {
	const form = new FormData();
	form.set('identityEvidenceReference', 'identity-reference-12345');
	form.set('complianceEvidenceReference', 'compliance-reference-12345');
	form.set('reason', 'Reason entered on the old form');

	expect(buildIdentityCheckRequestBody(form)).toEqual({
		identityEvidenceReference: 'identity-reference-12345',
		complianceEvidenceReference: 'compliance-reference-12345'
	});
});

test('decision actions continue to include their recorded reason', () => {
	const form = new FormData();
	form.set('reason', 'Verified documents satisfy review.');

	expect(buildApplicationReasonBody(form)).toEqual({
		reason: 'Verified documents satisfy review.'
	});
});
