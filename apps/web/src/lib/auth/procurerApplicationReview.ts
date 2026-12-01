export function buildIdentityCheckRequestBody(form: FormData) {
	return {
		identityEvidenceReference: String(form.get('identityEvidenceReference') ?? ''),
		complianceEvidenceReference: String(form.get('complianceEvidenceReference') ?? '')
	};
}

export function buildApplicationReasonBody(form: FormData) {
	return { reason: String(form.get('reason') ?? '') };
}
