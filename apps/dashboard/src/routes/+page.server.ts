import { board, priceSheet, status, watchCase } from '#lib/server/design.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	updated: status.updated,
	// The watch and its board always share one revision, and the board file is where it's kept.
	revision: board.revision,
	openItems: status.items.length,
	watchCase,
	board: { width: board.width, height: board.height },
	total: { amount: priceSheet.total, label: priceSheet.totalLabel }
});
