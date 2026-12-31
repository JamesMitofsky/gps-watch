import type { Tokens } from 'marked';
import type { PriceSheet, Shop } from '../types.ts';
import { lex, plain, section, tables, toSpans } from './markdown.ts';

export class PriceSheetError extends Error {}

const spansOf = (cell: Tokens.TableCell) => toSpans(cell.tokens);

function dollars(text: string): number | null {
	if (/^free$/i.test(text)) return 0;
	const amount = text.match(/\$([\d,]+(?:\.\d+)?)/);
	return amount ? Number(amount[1].replaceAll(',', '')) : null;
}

function readShop(table: Tokens.Table): Shop {
	const name = spansOf(table.header[0]);
	const rows = table.rows.map((row) => ({
		label: spansOf(row[0]),
		quantity: plain(spansOf(row[1])),
		cost: plain(spansOf(row[2]))
	}));
	const totalRow = rows.find((row) => plain(row.label) === 'Total');
	const items = rows
		.filter((row) => row !== totalRow)
		.map((row) => ({ ...row, shipping: /shipping/i.test(plain(row.label)) }));

	const total = totalRow ? dollars(totalRow.cost) : null;
	if (total !== null) {
		const sum = items.reduce((sum, item) => sum + (dollars(item.cost) ?? 0), 0);
		if (Math.abs(sum - total) > 0.011) {
			throw new PriceSheetError(
				`${plain(name)} says $${total.toFixed(2)}, but its rows add up to $${sum.toFixed(2)}`
			);
		}
	}
	return { name, items, total };
}

/**
 * Reads the markdown price sheet: one three-column table for each shop, then a two-column table of
 * totals. Throws when the totals don't add up, so a wrong number is never shown.
 */
export function readPriceSheet(markdown: string): PriceSheet {
	const tokens = lex(markdown);
	const all = tables(tokens);
	const shops = all.filter((table) => table.header.length === 3).map(readShop);
	const summary = all.find((table) => table.header.length === 2);
	if (!shops.length || !summary) {
		throw new PriceSheetError('The shop tables or the totals table are missing');
	}

	const totals = summary.rows.map((row) => ({
		label: plain(spansOf(row[0])),
		amount: dollars(plain(spansOf(row[1])))
	}));
	const grand = totals.findLast(({ label }) => /^total/i.test(label));
	if (!grand || grand.amount === null) throw new PriceSheetError('The overall total is missing');

	const duty = totals.find(({ label }) => /duty/i.test(label))?.amount ?? 0;
	const bought = shops.reduce((sum, shop) => sum + (shop.total ?? 0), 0);
	// The totals table is in whole dollars, so allow for its rounding.
	if (Math.abs(bought + duty - grand.amount) > 1.5) {
		throw new PriceSheetError(
			`The total says $${grand.amount}, but the shops and duty add up to $${(bought + duty).toFixed(2)}`
		);
	}

	const heading = tokens.find((token): token is Tokens.Heading => token.type === 'heading');
	const list = section(tokens, 'What could change the total').find(
		(token): token is Tokens.List => token.type === 'list'
	);
	const text = markdown.replaceAll('**', '');
	return {
		title: heading?.text ?? 'Price sheet',
		date: markdown.match(/^date: (\S+)/m)?.[1] ?? null,
		total: grand.amount,
		totalLabel: grand.label,
		perWatch: text.match(/about (\$[\d,.]*\d) each/i)?.[1] ?? null,
		estimated: text.match(/about (\$[\d,.]*\d) of that is estimated/i)?.[1] ?? null,
		duty,
		shops,
		notes: (list?.items ?? []).map((item) => toSpans(item.tokens))
	};
}
