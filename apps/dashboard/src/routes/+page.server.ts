import { board, intro, openItems, watchCase } from '#lib/server/design.ts';
import { loadPrices } from '#lib/server/prices.ts';
import type { PageServerLoad } from './$types';

// Prices must never end up in a prerendered file.
export const prerender = false;

export const load: PageServerLoad = async () => ({
	intro,
	openItems,
	watchCase,
	board: { revision: board.revision, width: board.width, height: board.height },
	prices: await loadPrices()
});
