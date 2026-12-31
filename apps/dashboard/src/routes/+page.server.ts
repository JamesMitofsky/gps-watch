import { board, openItems, updated, watchCase } from '#lib/server/design.ts';
import { loadPrices } from '#lib/server/prices.ts';
import type { PageServerLoad } from './$types';

// Prices must never end up in a prerendered file.
export const prerender = false;

export const load: PageServerLoad = async () => ({
	updated,
	// The watch and its board always share one revision, and the board file is where it's kept.
	revision: board.revision,
	openItems,
	watchCase,
	board: { width: board.width, height: board.height },
	prices: await loadPrices()
});
