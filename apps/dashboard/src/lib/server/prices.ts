import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { building } from '$app/env';
import { PRICE_SHEET } from '$app/env/private';
import type { Prices } from '../types.ts';
import { PriceSheetError, readPriceSheet } from './price-sheet.ts';

/**
 * Prices are private and this repo is public, so they are only ever read from a file outside it,
 * when someone opens the page. Never during a build: that could write them into the output.
 */
export async function loadPrices(): Promise<Prices> {
	if (building || !PRICE_SHEET) return { status: 'not-set' };

	const path = resolve(PRICE_SHEET.replace(/^~(?=\/)/, homedir()));
	try {
		return { status: 'ready', sheet: readPriceSheet(await readFile(path, 'utf8')) };
	} catch (error) {
		console.error(`Couldn't use the price sheet at ${path}:`, error);
		const reason =
			error instanceof PriceSheetError
				? error.message
				: 'The file that PRICE_SHEET points to couldn’t be read';
		return { status: 'failed', reason };
	}
}
