import { expect, test } from 'vitest';
import costs from '@gps-watch/docs/costs.md?raw';
import { plain } from './markdown.ts';
import { readPriceSheet } from './price-sheet.ts';

// Made-up shops and amounts.
const sheet = `# Costs for two examples

Last updated 2000-01-02.

It should cost about **$1,021**, or about $510 each. About $9 of that is estimated.

| [Shop A](https://a.example) | Quantity | Cost |
| --- | --- | --- |
| [Widget](https://a.example/widget), blue | 2 | $1,000.00 |
| Shipping |  | Free |
| **Total** |  | **$1,000.00** |

| Shop B | Quantity | Cost |
| --- | --- | --- |
| Gadget | 1 roll | $12.34 |
| **Total** |  | **$12.34** |

| Shop C | Quantity | Cost |
| --- | --- | --- |
| Strap | 2 | TBD |

| Total for two | Cost |
| --- | --- |
| Bought | $1,012 |
| Import duty, estimated | $9 |
| **Total, without straps** | **$1,021** |

## What could change the total

- **Widgets:** the shop's [page](https://a.example) is old.
`;

test('reads shops, totals and notes', () => {
	const prices = readPriceSheet(sheet);
	expect(prices).toMatchObject({
		title: 'Costs for two examples',
		updated: '2000-01-02',
		total: 1021,
		totalLabel: 'Total, without straps',
		perWatch: '$510',
		estimated: '$9',
		duty: 9
	});
	expect(prices.shops.map((shop) => shop.total)).toEqual([1000, 12.34, null]);
	expect(prices.shops[0].name).toEqual([{ text: 'Shop A', href: 'https://a.example' }]);
	expect(prices.shops[0].items.map((item) => item.shipping)).toEqual([false, true]);
	expect(plain(prices.notes[0])).toBe("Widgets: the shop's page is old.");
});

test('the real price sheet adds up', () => {
	const { updated, perWatch, estimated } = readPriceSheet(costs);
	expect([updated, perWatch, estimated]).not.toContain(null);
});

test('refuses a sheet that doesn’t add up', () => {
	expect(() => readPriceSheet(sheet.replace('$12.34 |\n| **Total', '$13.34 |\n| **Total'))).toThrow(
		'Shop B says $12.34, but its rows add up to $13.34'
	);
	expect(() => readPriceSheet(sheet.replace('**$1,021** |', '**$1,121** |'))).toThrow('$1121');
	expect(() => readPriceSheet('# Nothing here')).toThrow('missing');
});
