import { BUYTIVA_DEMO_MODE } from '$app/env/private';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ setHeaders }) => {
	if (!BUYTIVA_DEMO_MODE) error(404, 'Not found');
	setHeaders({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' });
	return {};
};
