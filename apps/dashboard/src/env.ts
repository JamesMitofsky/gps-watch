import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PRICE_SHEET: {
		schema: (value) => value || undefined,
		description: 'Path to the private price sheet, relative to apps/dashboard'
	}
});
