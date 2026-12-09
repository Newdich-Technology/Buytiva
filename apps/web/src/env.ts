import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	API_BASE_URL: { schema: (value) => value },
	BUYTIVA_DEMO_MODE: {
		schema: (value) => {
			if (value === undefined || value === 'false') return false;
			if (value === 'true') return true;
			throw new Error('BUYTIVA_DEMO_MODE must be true or false');
		}
	}
});
